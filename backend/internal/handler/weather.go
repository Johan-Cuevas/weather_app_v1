// Package handler provides HTTP handlers for the weather API.
package handler

import (
	"encoding/json"
	"log"
	"net/http"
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
