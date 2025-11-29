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
	result         *models.WeatherResult
	err            *errors.ApiError
	forecastResult *models.ForecastResponse
	forecastErr    *errors.ApiError
}

func (m *mockProvider) GetCurrentWeather(query models.CityQuery) (*models.WeatherResult, *errors.ApiError) {
	return m.result, m.err
}

func (m *mockProvider) GetForecast(query models.CityQuery, days int) (*models.ForecastResponse, *errors.ApiError) {
	return m.forecastResult, m.forecastErr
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

// Forecast handler tests

func TestGetForecast_Success(t *testing.T) {
	provider := &mockProvider{
		forecastResult: &models.ForecastResponse{
			Location: models.Location{
				Name:    "Dallas",
				Region:  "Texas",
				Country: "United States of America",
				TzID:    "America/Chicago",
			},
			Days: []models.DailyForecast{
				{
					Date:      "2025-11-28",
					Sunrise:   "07:08 AM",
					Sunset:    "05:21 PM",
					IsPartial: false,
					Hours: []models.HourlyForecast{
						{
							Time:         "2025-11-28 00:00",
							Condition:    "Clear",
							Temperature:  10.0,
							FeelsLike:    8.5,
							UVIndex:      0,
							WindMph:      5.0,
							ChanceOfRain: 0,
						},
					},
				},
			},
			MaxDays: 3,
		},
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast?city=Dallas&days=1", nil)
	rec := httptest.NewRecorder()

	handler.GetForecast(rec, req)

	if rec.Code != http.StatusOK {
		t.Errorf("Expected status 200, got %d", rec.Code)
	}

	var result models.ForecastResponse
	if err := json.NewDecoder(rec.Body).Decode(&result); err != nil {
		t.Fatalf("Failed to decode response: %v", err)
	}

	if result.Location.Name != "Dallas" {
		t.Errorf("Expected location name 'Dallas', got %q", result.Location.Name)
	}

	if len(result.Days) != 1 {
		t.Errorf("Expected 1 day, got %d", len(result.Days))
	}

	if result.MaxDays != 3 {
		t.Errorf("Expected maxDays 3, got %d", result.MaxDays)
	}
}

func TestGetForecast_MissingCity(t *testing.T) {
	provider := &mockProvider{}
	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast", nil)
	rec := httptest.NewRecorder()

	handler.GetForecast(rec, req)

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

func TestGetForecast_InvalidDays(t *testing.T) {
	provider := &mockProvider{}
	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast?city=Dallas&days=abc", nil)
	rec := httptest.NewRecorder()

	handler.GetForecast(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("Expected status 400, got %d", rec.Code)
	}
}

func TestGetForecast_CityNotFound(t *testing.T) {
	provider := &mockProvider{
		forecastErr: errors.NewCityNotFoundError("invalidcity"),
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast?city=invalidcity&days=1", nil)
	rec := httptest.NewRecorder()

	handler.GetForecast(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Errorf("Expected status 404, got %d", rec.Code)
	}
}

func TestGetForecast_RateLimited(t *testing.T) {
	provider := &mockProvider{
		forecastErr: errors.NewRateLimitedError(),
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast?city=Dallas&days=1", nil)
	rec := httptest.NewRecorder()

	handler.GetForecast(rec, req)

	if rec.Code != http.StatusTooManyRequests {
		t.Errorf("Expected status 429, got %d", rec.Code)
	}
}

func TestGetForecast_DaysClamped(t *testing.T) {
	provider := &mockProvider{
		forecastResult: &models.ForecastResponse{
			Location: models.Location{
				Name:    "Dallas",
				Region:  "Texas",
				Country: "United States of America",
				TzID:    "America/Chicago",
			},
			Days:    []models.DailyForecast{{Date: "2025-11-28"}, {Date: "2025-11-29"}, {Date: "2025-11-30"}},
			MaxDays: 3,
			Message: "Requested 5 days, but maximum is 3 days. Showing 3 days.",
		},
	}

	c := cache.New(60)
	defer c.Stop()

	handler := NewWeatherHandler(provider, c)

	// Request more than 3 days
	req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast?city=Dallas&days=5", nil)
	rec := httptest.NewRecorder()

	handler.GetForecast(rec, req)

	if rec.Code != http.StatusOK {
		t.Errorf("Expected status 200, got %d", rec.Code)
	}

	var result models.ForecastResponse
	if err := json.NewDecoder(rec.Body).Decode(&result); err != nil {
		t.Fatalf("Failed to decode response: %v", err)
	}

	// Should have clamping message
	if result.Message == "" {
		t.Error("Expected message about days being clamped")
	}
}

func TestGetForecast_Days1To3(t *testing.T) {
	tests := []struct {
		days         int
		expectedDays int
	}{
		{1, 1},
		{2, 2},
		{3, 3},
	}

	for _, tt := range tests {
		t.Run("days="+string(rune('0'+tt.days)), func(t *testing.T) {
			days := make([]models.DailyForecast, tt.expectedDays)
			for i := 0; i < tt.expectedDays; i++ {
				days[i] = models.DailyForecast{Date: "2025-11-28"}
			}

			provider := &mockProvider{
				forecastResult: &models.ForecastResponse{
					Location: models.Location{Name: "Dallas", TzID: "America/Chicago"},
					Days:     days,
					MaxDays:  3,
				},
			}

			c := cache.New(60)
			defer c.Stop()

			handler := NewWeatherHandler(provider, c)

			req := httptest.NewRequest(http.MethodGet, "/api/weather/forecast?city=Dallas&days="+string(rune('0'+tt.days)), nil)
			rec := httptest.NewRecorder()

			handler.GetForecast(rec, req)

			if rec.Code != http.StatusOK {
				t.Errorf("Expected status 200, got %d", rec.Code)
			}
		})
	}
}
