// Package cache provides an in-memory cache with TTL for weather data.
package cache

import (
	"sync"
	"time"

	"weather-proxy/internal/models"
)

// cacheEntry represents a cached weather result with expiration.
type cacheEntry struct {
	result    models.WeatherResult
	expiresAt time.Time
}

// forecastCacheEntry represents a cached forecast result with expiration.
type forecastCacheEntry struct {
	result    models.ForecastResponse
	expiresAt time.Time
}

// Cache is an in-memory cache for weather results.
type Cache struct {
	mu              sync.RWMutex
	entries         map[string]cacheEntry
	forecastEntries map[string]forecastCacheEntry
	ttlSecs         int
	stopChan        chan struct{}
}

// New creates a new Cache with the specified TTL in seconds.
func New(ttlSeconds int) *Cache {
	c := &Cache{
		entries:         make(map[string]cacheEntry),
		forecastEntries: make(map[string]forecastCacheEntry),
		ttlSecs:         ttlSeconds,
		stopChan:        make(chan struct{}),
	}

	// Start background cleanup goroutine
	go c.cleanup()

	return c
}

// Get retrieves a cached weather result by normalized query key.
// Returns the result and true if found and not expired, otherwise nil and false.
func (c *Cache) Get(key string) (*models.WeatherResult, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()

	entry, exists := c.entries[key]
	if !exists {
		return nil, false
	}

	if time.Now().After(entry.expiresAt) {
		return nil, false
	}

	return &entry.result, true
}

// Set stores a weather result in the cache with the configured TTL.
func (c *Cache) Set(key string, result models.WeatherResult) {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.entries[key] = cacheEntry{
		result:    result,
		expiresAt: time.Now().Add(time.Duration(c.ttlSecs) * time.Second),
	}
}

// GetForecast retrieves a cached forecast result by key.
// Returns the result and true if found and not expired, otherwise nil and false.
func (c *Cache) GetForecast(key string) (*models.ForecastResponse, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()

	entry, exists := c.forecastEntries[key]
	if !exists {
		return nil, false
	}

	if time.Now().After(entry.expiresAt) {
		return nil, false
	}

	return &entry.result, true
}

// SetForecast stores a forecast result in the cache with the configured TTL.
func (c *Cache) SetForecast(key string, result models.ForecastResponse) {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.forecastEntries[key] = forecastCacheEntry{
		result:    result,
		expiresAt: time.Now().Add(time.Duration(c.ttlSecs) * time.Second),
	}
}

// cleanup periodically removes expired entries from the cache.
func (c *Cache) cleanup() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			c.removeExpired()
		case <-c.stopChan:
			return
		}
	}
}

// removeExpired removes all expired entries from the cache.
func (c *Cache) removeExpired() {
	c.mu.Lock()
	defer c.mu.Unlock()

	now := time.Now()
	for key, entry := range c.entries {
		if now.After(entry.expiresAt) {
			delete(c.entries, key)
		}
	}
	for key, entry := range c.forecastEntries {
		if now.After(entry.expiresAt) {
			delete(c.forecastEntries, key)
		}
	}
}

// Stop stops the background cleanup goroutine.
func (c *Cache) Stop() {
	close(c.stopChan)
}

// Size returns the current number of entries in the cache.
func (c *Cache) Size() int {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return len(c.entries)
}
