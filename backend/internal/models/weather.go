// Package models defines the data structures for the Weather Search feature.
package models

import "time"

// CityQuery represents a user's city search query.
type CityQuery struct {
	// RawInput is the original user-entered value
	RawInput string `json:"rawInput"`
	// NormalizedInput is trimmed, NFC-normalized, lowercased (for caching/lookup)
	NormalizedInput string `json:"normalizedInput"`
}

// Location represents the city or area for which weather is displayed.
type Location struct {
	Name    string `json:"name"`
	Region  string `json:"region"`
	Country string `json:"country"`
	TzID    string `json:"tzId"`
}

// DailyForecast represents a single calendar day of forecast for a specific location.
type DailyForecast struct {
	Date      string           `json:"date"`
	Sunrise   string           `json:"sunrise"`
	Sunset    string           `json:"sunset"`
	IsPartial bool             `json:"isPartial"`
	Hours     []HourlyForecast `json:"hours"`
}

// HourlyForecast represents conditions for a specific hour within a day.
type HourlyForecast struct {
	Time         string  `json:"time"`
	Condition    string  `json:"condition"`
	IconURL      string  `json:"iconUrl,omitempty"`
	Temperature  float64 `json:"temperature"`
	FeelsLike    float64 `json:"feelsLike"`
	UVIndex      float64 `json:"uvIndex"`
	WindMph      float64 `json:"windMph"`
	ChanceOfRain int     `json:"chanceOfRain"`
}

// ForecastResponse represents the forecast response DTO.
type ForecastResponse struct {
	Location Location        `json:"location"`
	Days     []DailyForecast `json:"days"`
	MaxDays  int             `json:"maxDays"`
	Message  string          `json:"message,omitempty"`
}

// ClampChanceOfRain clamps a chance-of-rain value to 0-100 range.
func ClampChanceOfRain(value int) int {
	if value < 0 {
		return 0
	}
	if value > 100 {
		return 100
	}
	return value
}

// WeatherResult represents the weather data returned to the user.
type WeatherResult struct {
	// LocationName is the resolved location returned by provider (e.g., "London")
	LocationName string `json:"locationName"`
	// Temperature is the numeric temperature value
	Temperature float64 `json:"temperature"`
	// TemperatureUnit is the unit of temperature, e.g., "C" or "F"
	TemperatureUnit string `json:"temperatureUnit"`
	// ConditionText is a short description (e.g., "Partly cloudy")
	ConditionText string `json:"conditionText"`
	// ConditionIcon is the provider icon URL or empty if not available
	ConditionIcon string `json:"conditionIcon,omitempty"`
	// Country is the country name or short code (optional, helps disambiguation)
	Country string `json:"country,omitempty"`
	// Region is the administrative region/state (optional)
	Region string `json:"region,omitempty"`
	// RetrievedAt is the timestamp when data was fetched (ISO 8601 UTC)
	RetrievedAt time.Time `json:"retrievedAt"`
}

// NewCityQuery creates a CityQuery from raw user input.
// It normalizes the input by trimming whitespace and converting to lowercase.
func NewCityQuery(rawInput string) CityQuery {
	normalized := normalizeInput(rawInput)
	return CityQuery{
		RawInput:        rawInput,
		NormalizedInput: normalized,
	}
}

// normalizeInput trims whitespace and converts to lowercase for consistent caching.
func normalizeInput(input string) string {
	// Trim leading/trailing whitespace
	trimmed := ""
	start := 0
	end := len(input)

	// Find first non-space character
	for start < end && (input[start] == ' ' || input[start] == '\t' || input[start] == '\n' || input[start] == '\r') {
		start++
	}
	// Find last non-space character
	for end > start && (input[end-1] == ' ' || input[end-1] == '\t' || input[end-1] == '\n' || input[end-1] == '\r') {
		end--
	}

	if start >= end {
		return ""
	}

	trimmed = input[start:end]

	// Convert to lowercase
	result := make([]byte, len(trimmed))
	for i := 0; i < len(trimmed); i++ {
		c := trimmed[i]
		if c >= 'A' && c <= 'Z' {
			result[i] = c + 32
		} else {
			result[i] = c
		}
	}

	return string(result)
}

// IsValid checks if the CityQuery has a valid non-empty normalized input.
func (q CityQuery) IsValid() bool {
	return len(q.NormalizedInput) > 0 && len(q.NormalizedInput) <= 200
}
