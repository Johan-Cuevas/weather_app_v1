package provider

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"weather-proxy/internal/errors"
	"weather-proxy/internal/models"
)

func TestWeatherAPIClient_GetCurrentWeather_Success(t *testing.T) {
	// Create mock server
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Verify request
		if r.URL.Query().Get("q") != "london" {
			t.Errorf("Expected query 'london', got %q", r.URL.Query().Get("q"))
		}

		// Return mock response
		response := WeatherAPIResponse{
			Location: struct {
				Name    string `json:"name"`
				Region  string `json:"region"`
				Country string `json:"country"`
			}{
				Name:    "London",
				Region:  "City of London, Greater London",
				Country: "United Kingdom",
			},
			Current: struct {
				TempC     float64 `json:"temp_c"`
				TempF     float64 `json:"temp_f"`
				Condition struct {
					Text string `json:"text"`
					Icon string `json:"icon"`
				} `json:"condition"`
			}{
				TempC: 15.0,
				TempF: 59.0,
				Condition: struct {
					Text string `json:"text"`
					Icon string `json:"icon"`
				}{
					Text: "Partly cloudy",
					Icon: "//cdn.weatherapi.com/weather/64x64/day/116.png",
				},
			},
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	// Create client with mock server URL
	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	// Test
	query := models.NewCityQuery("London")
	result, apiErr := client.GetCurrentWeather(query)

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	if result.LocationName != "London" {
		t.Errorf("Expected LocationName 'London', got %q", result.LocationName)
	}

	if result.Temperature != 15.0 {
		t.Errorf("Expected Temperature 15.0, got %f", result.Temperature)
	}

	if result.TemperatureUnit != "C" {
		t.Errorf("Expected TemperatureUnit 'C', got %q", result.TemperatureUnit)
	}

	if result.ConditionText != "Partly cloudy" {
		t.Errorf("Expected ConditionText 'Partly cloudy', got %q", result.ConditionText)
	}

	if result.Country != "United Kingdom" {
		t.Errorf("Expected Country 'United Kingdom', got %q", result.Country)
	}

	// Icon URL should be prefixed with https:
	expectedIcon := "https://cdn.weatherapi.com/weather/64x64/day/116.png"
	if result.ConditionIcon != expectedIcon {
		t.Errorf("Expected ConditionIcon %q, got %q", expectedIcon, result.ConditionIcon)
	}
}

func TestWeatherAPIClient_GetCurrentWeather_CityNotFound(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(WeatherAPIError{
			Error: struct {
				Code    int    `json:"code"`
				Message string `json:"message"`
			}{
				Code:    1006,
				Message: "No matching location found.",
			},
		})
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("asdfghj")
	result, apiErr := client.GetCurrentWeather(query)

	if result != nil {
		t.Errorf("Expected nil result, got %v", result)
	}

	if apiErr == nil {
		t.Fatal("Expected error, got nil")
	}

	if apiErr.Type != errors.ErrCityNotFound {
		t.Errorf("Expected error type 'city_not_found', got %q", apiErr.Type)
	}
}

func TestWeatherAPIClient_GetCurrentWeather_InvalidApiKey(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusUnauthorized)
		json.NewEncoder(w).Encode(WeatherAPIError{
			Error: struct {
				Code    int    `json:"code"`
				Message string `json:"message"`
			}{
				Code:    2006,
				Message: "API key provided is invalid.",
			},
		})
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "invalid-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("London")
	result, apiErr := client.GetCurrentWeather(query)

	if result != nil {
		t.Errorf("Expected nil result, got %v", result)
	}

	if apiErr == nil {
		t.Fatal("Expected error, got nil")
	}

	if apiErr.Type != errors.ErrApiKeyInvalid {
		t.Errorf("Expected error type 'api_key_invalid', got %q", apiErr.Type)
	}
}

func TestWeatherAPIClient_GetCurrentWeather_RateLimited(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusTooManyRequests)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"error": map[string]interface{}{
				"code":    2007,
				"message": "API key has exceeded calls per month quota.",
			},
		})
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("London")
	result, apiErr := client.GetCurrentWeather(query)

	if result != nil {
		t.Errorf("Expected nil result, got %v", result)
	}

	if apiErr == nil {
		t.Fatal("Expected error, got nil")
	}

	if apiErr.Type != errors.ErrRateLimited {
		t.Errorf("Expected error type 'rate_limited', got %q", apiErr.Type)
	}
}

func TestMapToWeatherResult(t *testing.T) {
	client := &WeatherAPIClient{}

	resp := WeatherAPIResponse{
		Location: struct {
			Name    string `json:"name"`
			Region  string `json:"region"`
			Country string `json:"country"`
		}{
			Name:    "Tokyo",
			Region:  "Tokyo",
			Country: "Japan",
		},
		Current: struct {
			TempC     float64 `json:"temp_c"`
			TempF     float64 `json:"temp_f"`
			Condition struct {
				Text string `json:"text"`
				Icon string `json:"icon"`
			} `json:"condition"`
		}{
			TempC: 22.5,
			TempF: 72.5,
			Condition: struct {
				Text string `json:"text"`
				Icon string `json:"icon"`
			}{
				Text: "Clear",
				Icon: "//cdn.weatherapi.com/weather/64x64/day/113.png",
			},
		},
	}

	result := client.mapToWeatherResult(resp)

	if result.LocationName != "Tokyo" {
		t.Errorf("Expected LocationName 'Tokyo', got %q", result.LocationName)
	}

	if result.Temperature != 22.5 {
		t.Errorf("Expected Temperature 22.5, got %f", result.Temperature)
	}

	if result.TemperatureUnit != "C" {
		t.Errorf("Expected TemperatureUnit 'C', got %q", result.TemperatureUnit)
	}

	if result.Country != "Japan" {
		t.Errorf("Expected Country 'Japan', got %q", result.Country)
	}

	if result.Region != "Tokyo" {
		t.Errorf("Expected Region 'Tokyo', got %q", result.Region)
	}

	if result.RetrievedAt.IsZero() {
		t.Error("Expected RetrievedAt to be set")
	}
}
