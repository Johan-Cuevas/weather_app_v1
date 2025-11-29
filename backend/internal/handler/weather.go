// Package handler provides HTTP handlers for the weather API.
package handler

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"

	"weather-proxy/internal/cache"
	"weather-proxy/internal/errors"
	"weather-proxy/internal/models"
	"weather-proxy/internal/provider"
)

// WeatherHandler handles weather API requests.
type WeatherHandler struct {
	provider provider.WeatherProvider
	cache    *cache.Cache
}

// NewWeatherHandler creates a new WeatherHandler.
func NewWeatherHandler(p provider.WeatherProvider, c *cache.Cache) *WeatherHandler {
	return &WeatherHandler{
		provider: p,
		cache:    c,
	}
}

// GetWeather handles GET /api/weather requests.
func (h *WeatherHandler) GetWeather(w http.ResponseWriter, r *http.Request) {
	start := time.Now()

	// Only allow GET requests
	if r.Method != http.MethodGet {
		h.respondError(w, errors.NewValidationError("Method not allowed"), start)
		return
	}

	// Get query parameter
	query := r.URL.Query().Get("q")
	if query == "" {
		h.respondError(w, errors.NewValidationError("Please enter a city name"), start)
		return
	}

	// Create and validate city query
	cityQuery := models.NewCityQuery(query)
	if !cityQuery.IsValid() {
		h.respondError(w, errors.NewValidationError("City name must be between 1 and 200 characters"), start)
		return
	}

	// Check cache first
	if cached, found := h.cache.Get(cityQuery.NormalizedInput); found {
		log.Printf(`{"level":"info","path":"/api/weather","query":"%s","status":200,"duration_ms":%d,"cache":"hit"}`,
			cityQuery.NormalizedInput, time.Since(start).Milliseconds())
		h.respondJSON(w, http.StatusOK, cached)
		return
	}

	// Fetch from provider
	result, apiErr := h.provider.GetCurrentWeather(cityQuery)
	if apiErr != nil {
		h.respondError(w, apiErr, start)
		return
	}

	// Store in cache
	h.cache.Set(cityQuery.NormalizedInput, *result)

	// Log success
	log.Printf(`{"level":"info","path":"/api/weather","query":"%s","status":200,"duration_ms":%d,"cache":"miss"}`,
		cityQuery.NormalizedInput, time.Since(start).Milliseconds())

	h.respondJSON(w, http.StatusOK, result)
}

// respondJSON writes a JSON response.
func (h *WeatherHandler) respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

// respondError writes an error response and logs it.
func (h *WeatherHandler) respondError(w http.ResponseWriter, apiErr *errors.ApiError, start time.Time) {
	status := apiErr.HTTPStatusCode()

	log.Printf(`{"level":"error","path":"/api/weather","status":%d,"duration_ms":%d,"error_type":"%s","error_message":"%s"}`,
		status, time.Since(start).Milliseconds(), apiErr.Type, apiErr.Message)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(apiErr)
}

// GetForecast handles GET /api/weather/forecast requests.
func (h *WeatherHandler) GetForecast(w http.ResponseWriter, r *http.Request) {
	start := time.Now()

	// Only allow GET requests
	if r.Method != http.MethodGet {
		h.respondForecastError(w, errors.NewValidationError("Method not allowed"), start)
		return
	}

	// Get city parameter
	city := r.URL.Query().Get("city")
	if city == "" {
		h.respondForecastError(w, errors.NewValidationError("Please provide a city parameter"), start)
		return
	}

	// Get days parameter (default to 1)
	daysStr := r.URL.Query().Get("days")
	days := 1
	if daysStr != "" {
		parsedDays, err := strconv.Atoi(daysStr)
		if err != nil || parsedDays < 1 {
			h.respondForecastError(w, errors.NewValidationError("Days must be a positive integer"), start)
			return
		}
		days = parsedDays
	}

	// Clamp days to max 3
	clampedDays := days
	if clampedDays > 3 {
		clampedDays = 3
	}

	// Create and validate city query
	cityQuery := models.NewCityQuery(city)
	if !cityQuery.IsValid() {
		h.respondForecastError(w, errors.NewValidationError("City name must be between 1 and 200 characters"), start)
		return
	}

	// Check cache first (key: city+days)
	cacheKey := fmt.Sprintf("forecast:%s:%d", cityQuery.NormalizedInput, clampedDays)
	if cached, found := h.cache.GetForecast(cacheKey); found {
		// If original request was clamped, add the message
		if days > 3 {
			cached.Message = fmt.Sprintf("Requested %d days, but maximum is 3 days. Showing 3 days.", days)
		}
		log.Printf(`{"level":"info","path":"/api/weather/forecast","city":"%s","days":%d,"status":200,"duration_ms":%d,"cache":"hit"}`,
			cityQuery.NormalizedInput, clampedDays, time.Since(start).Milliseconds())
		h.respondJSON(w, http.StatusOK, cached)
		return
	}

	// Fetch from provider
	result, apiErr := h.provider.GetForecast(cityQuery, days)
	if apiErr != nil {
		h.respondForecastError(w, apiErr, start)
		return
	}

	// Store in cache
	h.cache.SetForecast(cacheKey, *result)

	// Log success
	log.Printf(`{"level":"info","path":"/api/weather/forecast","city":"%s","days":%d,"status":200,"duration_ms":%d,"cache":"miss"}`,
		cityQuery.NormalizedInput, clampedDays, time.Since(start).Milliseconds())

	h.respondJSON(w, http.StatusOK, result)
}

// respondForecastError writes an error response for forecast endpoint and logs it.
func (h *WeatherHandler) respondForecastError(w http.ResponseWriter, apiErr *errors.ApiError, start time.Time) {
	status := apiErr.HTTPStatusCode()

	log.Printf(`{"level":"error","path":"/api/weather/forecast","status":%d,"duration_ms":%d,"error_type":"%s","error_message":"%s"}`,
		status, time.Since(start).Milliseconds(), apiErr.Type, apiErr.Message)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(apiErr)
}
