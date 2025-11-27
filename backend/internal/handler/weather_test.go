package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"weather-proxy/internal/cache"
	"weather-proxy/internal/errors"
	"weather-proxy/internal/models"
)

// mockProvider implements provider.WeatherProvider for testing.
type mockProvider struct {
	result *models.WeatherResult
	err    *errors.ApiError
}

func (m *mockProvider) GetCurrentWeather(query models.CityQuery) (*models.WeatherResult, *errors.ApiError) {
	return m.result, m.err
}

func TestGetWeather_Success(t *testing.T) {
	// Setup mock provider
	provider := &mockProvider{
		result: &models.WeatherResult{
			LocationName:    "London",
			Temperature:     15.5,
			TemperatureUnit: "C",
			ConditionText:   "Partly cloudy",
			Country:         "United Kingdom",
		},
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	// Create request
	req := httptest.NewRequest(http.MethodGet, "/api/weather?q=London", nil)
	rec := httptest.NewRecorder()

	// Call handler
	handler.GetWeather(rec, req)

	// Check response
	if rec.Code != http.StatusOK {
		t.Errorf("Expected status 200, got %d", rec.Code)
	}

	var result models.WeatherResult
	if err := json.NewDecoder(rec.Body).Decode(&result); err != nil {
		t.Fatalf("Failed to decode response: %v", err)
	}

	if result.LocationName != "London" {
		t.Errorf("Expected LocationName 'London', got %q", result.LocationName)
	}

	if result.Temperature != 15.5 {
		t.Errorf("Expected Temperature 15.5, got %f", result.Temperature)
	}
}

func TestGetWeather_EmptyQuery(t *testing.T) {
	provider := &mockProvider{}
	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	// Create request without query parameter
	req := httptest.NewRequest(http.MethodGet, "/api/weather", nil)
	rec := httptest.NewRecorder()

	handler.GetWeather(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("Expected status 400, got %d", rec.Code)
	}

	var apiErr errors.ApiError
	if err := json.NewDecoder(rec.Body).Decode(&apiErr); err != nil {
		t.Fatalf("Failed to decode error response: %v", err)
	}

	if apiErr.Type != errors.ErrValidation {
		t.Errorf("Expected error type 'validation_error', got %q", apiErr.Type)
	}
}

func TestGetWeather_CityNotFound(t *testing.T) {
	provider := &mockProvider{
		err: errors.NewCityNotFoundError("asdfghj"),
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	req := httptest.NewRequest(http.MethodGet, "/api/weather?q=asdfghj", nil)
	rec := httptest.NewRecorder()

	handler.GetWeather(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Errorf("Expected status 404, got %d", rec.Code)
	}

	var apiErr errors.ApiError
	if err := json.NewDecoder(rec.Body).Decode(&apiErr); err != nil {
		t.Fatalf("Failed to decode error response: %v", err)
	}

	if apiErr.Type != errors.ErrCityNotFound {
		t.Errorf("Expected error type 'city_not_found', got %q", apiErr.Type)
	}
}

func TestGetWeather_MethodNotAllowed(t *testing.T) {
	provider := &mockProvider{}
	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	// POST instead of GET
	req := httptest.NewRequest(http.MethodPost, "/api/weather?q=London", nil)
	rec := httptest.NewRecorder()

	handler.GetWeather(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("Expected status 400, got %d", rec.Code)
	}
}

func TestGetWeather_CacheHit(t *testing.T) {
	callCount := 0
	provider := &mockProvider{
		result: &models.WeatherResult{
			LocationName:    "Paris",
			Temperature:     20.0,
			TemperatureUnit: "C",
			ConditionText:   "Sunny",
		},
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	// First request - cache miss
	req1 := httptest.NewRequest(http.MethodGet, "/api/weather?q=Paris", nil)
	rec1 := httptest.NewRecorder()
	handler.GetWeather(rec1, req1)

	if rec1.Code != http.StatusOK {
		t.Errorf("First request: expected status 200, got %d", rec1.Code)
	}

	// Verify cache was populated
	if c.Size() != 1 {
		t.Errorf("Expected cache size 1, got %d", c.Size())
	}

	// Reset the provider to return different data
	provider.result = &models.WeatherResult{
		LocationName:    "Paris",
		Temperature:     25.0, // Different temp
		TemperatureUnit: "C",
		ConditionText:   "Hot",
	}

	// Second request - should use cache
	req2 := httptest.NewRequest(http.MethodGet, "/api/weather?q=Paris", nil)
	rec2 := httptest.NewRecorder()
	handler.GetWeather(rec2, req2)

	var result models.WeatherResult
	json.NewDecoder(rec2.Body).Decode(&result)

	// Should still have the original cached temperature
	if result.Temperature != 20.0 {
		t.Errorf("Expected cached temperature 20.0, got %f (cache miss)", result.Temperature)
	}

	_ = callCount // Silence unused variable warning
}
