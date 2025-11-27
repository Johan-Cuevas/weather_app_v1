package middleware

import (
	"net/http"
)

// CORSMiddleware provides a simple CORS handler for development.
type CORSMiddleware struct {
	AllowedOrigin string
}

// NewCORS creates a new CORSMiddleware. If allowedOrigin is empty, it will default to "*".
func NewCORS(allowedOrigin string) *CORSMiddleware {
	if allowedOrigin == "" {
		allowedOrigin = "*"
	}
	return &CORSMiddleware{AllowedOrigin: allowedOrigin}
}

// Middleware wraps an http.Handler and injects CORS headers.
func (c *CORSMiddleware) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", c.AllowedOrigin)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		// Preflight request
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}
