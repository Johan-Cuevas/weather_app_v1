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

// Forecast tests

func TestWeatherAPIClient_GetForecast_Success(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Verify request parameters
		if r.URL.Query().Get("q") != "dallas" {
			t.Errorf("Expected query 'dallas', got %q", r.URL.Query().Get("q"))
		}
		if r.URL.Query().Get("days") != "3" {
			t.Errorf("Expected days '3', got %q", r.URL.Query().Get("days"))
		}

		response := map[string]interface{}{
			"location": map[string]interface{}{
				"name":    "Dallas",
				"region":  "Texas",
				"country": "United States of America",
				"tz_id":   "America/Chicago",
			},
			"forecast": map[string]interface{}{
				"forecastday": []map[string]interface{}{
					{
						"date": "2025-11-28",
						"astro": map[string]interface{}{
							"sunrise": "07:08 AM",
							"sunset":  "05:21 PM",
						},
						"hour": []map[string]interface{}{
							{
								"time":           "2025-11-28 00:00",
								"temp_c":         10.0,
								"temp_f":         50.0,
								"feelslike_c":    8.5,
								"feelslike_f":    47.3,
								"condition":      map[string]interface{}{"text": "Clear", "icon": "//cdn.weatherapi.com/weather/64x64/night/113.png"},
								"uv":             0.0,
								"wind_mph":       5.0,
								"chance_of_rain": 0,
							},
							{
								"time":           "2025-11-28 12:00",
								"temp_c":         20.0,
								"temp_f":         68.0,
								"feelslike_c":    19.0,
								"feelslike_f":    66.2,
								"condition":      map[string]interface{}{"text": "Sunny", "icon": "//cdn.weatherapi.com/weather/64x64/day/113.png"},
								"uv":             5.0,
								"wind_mph":       10.0,
								"chance_of_rain": 10,
							},
						},
					},
				},
			},
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("Dallas")
	result, apiErr := client.GetForecast(query, 3)

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	if result.Location.Name != "Dallas" {
		t.Errorf("Expected location name 'Dallas', got %q", result.Location.Name)
	}

	if result.Location.TzID != "America/Chicago" {
		t.Errorf("Expected tz_id 'America/Chicago', got %q", result.Location.TzID)
	}

	if len(result.Days) != 1 {
		t.Errorf("Expected 1 day, got %d", len(result.Days))
	}

	day := result.Days[0]
	if day.Date != "2025-11-28" {
		t.Errorf("Expected date '2025-11-28', got %q", day.Date)
	}

	if day.Sunrise != "07:08 AM" {
		t.Errorf("Expected sunrise '07:08 AM', got %q", day.Sunrise)
	}

	if len(day.Hours) != 2 {
		t.Errorf("Expected 2 hours, got %d", len(day.Hours))
	}

	// Check first hour
	hour := day.Hours[0]
	if hour.Temperature != 10.0 {
		t.Errorf("Expected temperature 10.0, got %f", hour.Temperature)
	}
	if hour.WindMph != 5.0 {
		t.Errorf("Expected wind_mph 5.0, got %f", hour.WindMph)
	}
	if hour.ChanceOfRain != 0 {
		t.Errorf("Expected chance_of_rain 0, got %d", hour.ChanceOfRain)
	}
}

func TestWeatherAPIClient_GetForecast_ClampsDays(t *testing.T) {
	callCount := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		callCount++
		// Should clamp to 3
		if r.URL.Query().Get("days") != "3" {
			t.Errorf("Expected days '3' (clamped), got %q", r.URL.Query().Get("days"))
		}

		response := map[string]interface{}{
			"location": map[string]interface{}{"name": "Dallas", "region": "Texas", "country": "USA", "tz_id": "America/Chicago"},
			"forecast": map[string]interface{}{
				"forecastday": []map[string]interface{}{
					{"date": "2025-11-28", "astro": map[string]interface{}{"sunrise": "07:08 AM", "sunset": "05:21 PM"}, "hour": []map[string]interface{}{}},
					{"date": "2025-11-29", "astro": map[string]interface{}{"sunrise": "07:09 AM", "sunset": "05:20 PM"}, "hour": []map[string]interface{}{}},
					{"date": "2025-11-30", "astro": map[string]interface{}{"sunrise": "07:10 AM", "sunset": "05:19 PM"}, "hour": []map[string]interface{}{}},
				},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("Dallas")
	result, apiErr := client.GetForecast(query, 10) // Request 10 days

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	if callCount != 1 {
		t.Errorf("Expected 1 call, got %d", callCount)
	}

	// Should have clamping message
	if result.Message == "" {
		t.Error("Expected clamping message")
	}
}

func TestWeatherAPIClient_GetForecast_ChanceOfRainClamped(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		response := map[string]interface{}{
			"location": map[string]interface{}{"name": "Dallas", "region": "Texas", "country": "USA", "tz_id": "America/Chicago"},
			"forecast": map[string]interface{}{
				"forecastday": []map[string]interface{}{
					{
						"date":  "2025-11-28",
						"astro": map[string]interface{}{"sunrise": "07:08 AM", "sunset": "05:21 PM"},
						"hour": []map[string]interface{}{
							{"time": "2025-11-28 00:00", "temp_c": 10.0, "feelslike_c": 8.5, "condition": map[string]interface{}{"text": "Clear"}, "uv": 0.0, "wind_mph": 5.0, "chance_of_rain": -10},
							{"time": "2025-11-28 12:00", "temp_c": 20.0, "feelslike_c": 19.0, "condition": map[string]interface{}{"text": "Rain"}, "uv": 5.0, "wind_mph": 10.0, "chance_of_rain": 150},
						},
					},
				},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("Dallas")
	result, apiErr := client.GetForecast(query, 1)

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	// First hour should be clamped to 0
	if result.Days[0].Hours[0].ChanceOfRain != 0 {
		t.Errorf("Expected clamped chance_of_rain 0, got %d", result.Days[0].Hours[0].ChanceOfRain)
	}

	// Second hour should be clamped to 100
	if result.Days[0].Hours[1].ChanceOfRain != 100 {
		t.Errorf("Expected clamped chance_of_rain 100, got %d", result.Days[0].Hours[1].ChanceOfRain)
	}
}

func TestWeatherAPIClient_GetForecast_PartialDay(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Return fewer than 24 hours for a day
		hours := make([]map[string]interface{}, 10) // Only 10 hours
		for i := 0; i < 10; i++ {
			hours[i] = map[string]interface{}{
				"time":   "2025-11-28 " + string(rune('0'+i/10)) + string(rune('0'+i%10)) + ":00",
				"temp_c": 15.0, "feelslike_c": 14.0, "condition": map[string]interface{}{"text": "Clear"},
				"uv": 0.0, "wind_mph": 5.0, "chance_of_rain": 0,
			}
		}

		response := map[string]interface{}{
			"location": map[string]interface{}{"name": "Dallas", "tz_id": "America/Chicago"},
			"forecast": map[string]interface{}{
				"forecastday": []map[string]interface{}{
					{"date": "2025-11-28", "astro": map[string]interface{}{"sunrise": "07:08 AM", "sunset": "05:21 PM"}, "hour": hours},
				},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("Dallas")
	result, apiErr := client.GetForecast(query, 1)

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	// Day should be marked as partial
	if !result.Days[0].IsPartial {
		t.Error("Expected day to be marked as partial (< 24 hours)")
	}
}

func TestWeatherAPIClient_GetForecast_MissingSunriseSunset(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		response := map[string]interface{}{
			"location": map[string]interface{}{"name": "North Pole", "tz_id": "Arctic/Longyearbyen"},
			"forecast": map[string]interface{}{
				"forecastday": []map[string]interface{}{
					{
						"date":  "2025-11-28",
						"astro": map[string]interface{}{"sunrise": "", "sunset": ""}, // Missing
						"hour":  []map[string]interface{}{},
					},
				},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("North Pole")
	result, apiErr := client.GetForecast(query, 1)

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	// Should have fallback messages
	if result.Days[0].Sunrise != "Sunrise not available" {
		t.Errorf("Expected fallback sunrise message, got %q", result.Days[0].Sunrise)
	}
	if result.Days[0].Sunset != "Sunset not available" {
		t.Errorf("Expected fallback sunset message, got %q", result.Days[0].Sunset)
	}
}

func TestWeatherAPIClient_GetForecast_TimezoneHandling(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		response := map[string]interface{}{
			"location": map[string]interface{}{
				"name":  "Tokyo",
				"tz_id": "Asia/Tokyo",
			},
			"forecast": map[string]interface{}{
				"forecastday": []map[string]interface{}{
					{
						"date":  "2025-11-28",
						"astro": map[string]interface{}{"sunrise": "06:30 AM", "sunset": "04:45 PM"},
						"hour":  []map[string]interface{}{},
					},
				},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}))
	defer server.Close()

	client := &WeatherAPIClient{
		apiKey:     "test-key",
		baseURL:    server.URL,
		httpClient: http.DefaultClient,
	}

	query := models.NewCityQuery("Tokyo")
	result, apiErr := client.GetForecast(query, 1)

	if apiErr != nil {
		t.Fatalf("Unexpected error: %v", apiErr)
	}

	// Verify timezone is captured
	if result.Location.TzID != "Asia/Tokyo" {
		t.Errorf("Expected tz_id 'Asia/Tokyo', got %q", result.Location.TzID)
	}
}
