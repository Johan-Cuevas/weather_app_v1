// Package middleware provides HTTP middleware for the weather proxy.
package middleware

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"weather-proxy/internal/errors"
)

// clientInfo tracks rate limiting information for a client.
type clientInfo struct {
	requests  int
	windowEnd time.Time
}

// RateLimiter implements per-IP rate limiting.
type RateLimiter struct {
	mu             sync.Mutex
	clients        map[string]*clientInfo
	requestsPerMin int
	windowDuration time.Duration
}

// NewRateLimiter creates a new RateLimiter with the specified requests per minute limit.
func NewRateLimiter(requestsPerMinute int) *RateLimiter {
	rl := &RateLimiter{
		clients:        make(map[string]*clientInfo),
		requestsPerMin: requestsPerMinute,
		windowDuration: time.Minute,
	}

	// Start background cleanup
	go rl.cleanup()

	return rl
}

// Middleware returns an HTTP middleware that enforces rate limiting.
func (rl *RateLimiter) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Skip rate limiting for health and metrics endpoints
		if r.URL.Path == "/healthz" || r.URL.Path == "/metrics" {
			next.ServeHTTP(w, r)
			return
		}

		ip := getClientIP(r)

		if !rl.allow(ip) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusTooManyRequests)
			apiErr := errors.NewRateLimitedError()
			json.NewEncoder(w).Encode(apiErr)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// allow checks if a request from the given IP is allowed.
func (rl *RateLimiter) allow(ip string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	now := time.Now()

	client, exists := rl.clients[ip]
	if !exists || now.After(client.windowEnd) {
		// New window
		rl.clients[ip] = &clientInfo{
			requests:  1,
			windowEnd: now.Add(rl.windowDuration),
		}
		return true
	}

	if client.requests >= rl.requestsPerMin {
		return false
	}

	client.requests++
	return true
}

// cleanup periodically removes old client entries.
func (rl *RateLimiter) cleanup() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()

	for range ticker.C {
		rl.mu.Lock()
		now := time.Now()
		for ip, client := range rl.clients {
			if now.After(client.windowEnd) {
				delete(rl.clients, ip)
			}
		}
		rl.mu.Unlock()
	}
}

// getClientIP extracts the client IP from the request.
func getClientIP(r *http.Request) string {
	// Check X-Forwarded-For header first (for proxied requests)
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		// Return the first IP in the chain
		for i := 0; i < len(xff); i++ {
			if xff[i] == ',' {
				return xff[:i]
			}
		}
		return xff
	}

	// Check X-Real-IP header
	if xri := r.Header.Get("X-Real-IP"); xri != "" {
		return xri
	}

	// Fall back to RemoteAddr
	addr := r.RemoteAddr
	// Remove port if present
	for i := len(addr) - 1; i >= 0; i-- {
		if addr[i] == ':' {
			return addr[:i]
		}
	}
	return addr
}
