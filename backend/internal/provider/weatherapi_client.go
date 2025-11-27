// Package provider implements weather data provider clients.
package provider

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"time"

	"weather-proxy/internal/errors"
	"weather-proxy/internal/models"
)

// WeatherProvider defines the interface for weather data providers.
type WeatherProvider interface {
	// GetCurrentWeather fetches current weather for the given city query.
	GetCurrentWeather(query models.CityQuery) (*models.WeatherResult, *errors.ApiError)
}

// WeatherAPIClient implements WeatherProvider using WeatherAPI.com.
type WeatherAPIClient struct {
	apiKey     string
	baseURL    string
	httpClient *http.Client
}

// WeatherAPIResponse represents the response from WeatherAPI.com.
type WeatherAPIResponse struct {
	Location struct {
		Name    string `json:"name"`
		Region  string `json:"region"`
		Country string `json:"country"`
	} `json:"location"`
	Current struct {
		TempC     float64 `json:"temp_c"`
		TempF     float64 `json:"temp_f"`
		Condition struct {
			Text string `json:"text"`
			Icon string `json:"icon"`
		} `json:"condition"`
	} `json:"current"`
}

// WeatherAPIError represents an error response from WeatherAPI.com.
type WeatherAPIError struct {
	Error struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
}

// NewWeatherAPIClient creates a new WeatherAPIClient with the given API key.
func NewWeatherAPIClient(apiKey string) *WeatherAPIClient {
	return &WeatherAPIClient{
		apiKey:  apiKey,
		baseURL: "https://api.weatherapi.com/v1",
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

// GetCurrentWeather fetches current weather from WeatherAPI.com.
func (c *WeatherAPIClient) GetCurrentWeather(query models.CityQuery) (*models.WeatherResult, *errors.ApiError) {
	// Build URL
	endpoint := fmt.Sprintf("%s/current.json", c.baseURL)
	params := url.Values{}
	params.Set("key", c.apiKey)
	params.Set("q", query.NormalizedInput)
	params.Set("aqi", "no")

	fullURL := fmt.Sprintf("%s?%s", endpoint, params.Encode())

	// Make request
	resp, err := c.httpClient.Get(fullURL)
	if err != nil {
		return nil, errors.NewNetworkError()
	}
	defer resp.Body.Close()

	// Read body
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, errors.NewNetworkError()
	}

	// Handle non-200 responses - log provider response body for debugging
	if resp.StatusCode != http.StatusOK {
		// log the raw provider response body so we can see the upstream error
		log.Printf("provider response status=%d body=%s", resp.StatusCode, string(body))
		return nil, c.mapErrorResponse(resp.StatusCode, body, query.RawInput)
	}

	// Parse successful response
	var apiResp WeatherAPIResponse
	if err := json.Unmarshal(body, &apiResp); err != nil {
		return nil, errors.NewUnknownError(resp.StatusCode)
	}

	// Map to WeatherResult
	result := c.mapToWeatherResult(apiResp)
	return &result, nil
}

// mapErrorResponse maps WeatherAPI error responses to ApiError.
func (c *WeatherAPIClient) mapErrorResponse(statusCode int, body []byte, city string) *errors.ApiError {
	// Try to parse WeatherAPI error response
	var apiErr WeatherAPIError
	if err := json.Unmarshal(body, &apiErr); err == nil {
		// WeatherAPI error codes:
		// 1002 - API key not provided
		// 1003 - Parameter 'q' not provided
		// 1005 - API request URL is invalid
		// 1006 - No location found matching parameter 'q'
		// 2006 - API key provided is invalid
		// 2007 - API key has exceeded calls per month quota
		// 2008 - API key has been disabled
		switch apiErr.Error.Code {
		case 1006: // No location found
			return errors.NewCityNotFoundError(city)
		case 1002, 2006, 2008: // API key issues
			return errors.NewApiKeyInvalidError()
		case 2007: // Quota exceeded - treat as rate limited
			return errors.NewRateLimitedError()
		}
	}

	// Check HTTP status code for rate limiting
	if statusCode == 429 {
		return errors.NewRateLimitedError()
	}

	// Fall back to HTTP status code mapping
	return errors.MapProviderError(statusCode, city)
}

// mapToWeatherResult converts a WeatherAPI response to a WeatherResult.
func (c *WeatherAPIClient) mapToWeatherResult(resp WeatherAPIResponse) models.WeatherResult {
	// Fix icon URL if it starts with // (WeatherAPI returns protocol-relative URLs)
	iconURL := resp.Current.Condition.Icon
	if len(iconURL) >= 2 && iconURL[0] == '/' && iconURL[1] == '/' {
		iconURL = "https:" + iconURL
	}

	return models.WeatherResult{
		LocationName:    resp.Location.Name,
		Temperature:     resp.Current.TempC,
		TemperatureUnit: "C",
		ConditionText:   resp.Current.Condition.Text,
		ConditionIcon:   iconURL,
		Country:         resp.Location.Country,
		Region:          resp.Location.Region,
		RetrievedAt:     time.Now().UTC(),
	}
}
