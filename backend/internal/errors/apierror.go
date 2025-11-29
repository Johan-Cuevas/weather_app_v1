// Package errors defines structured error types for the Weather Proxy API.
package errors

import "fmt"

// ApiErrorType represents the type of API error.
type ApiErrorType string

const (
	// ErrCityNotFound indicates the city was not found by the provider.
	ErrCityNotFound ApiErrorType = "city_not_found"
	// ErrLocationNotFound indicates the location was not found (alias for city_not_found for forecast).
	ErrLocationNotFound ApiErrorType = "location_not_found"
	// ErrApiKeyInvalid indicates the API key is invalid or missing.
	ErrApiKeyInvalid ApiErrorType = "api_key_invalid"
	// ErrRateLimited indicates the rate limit has been exceeded.
	ErrRateLimited ApiErrorType = "rate_limited"
	// ErrNetworkError indicates a network error occurred.
	ErrNetworkError ApiErrorType = "network_error"
	// ErrUnknown indicates an unknown error occurred.
	ErrUnknown ApiErrorType = "unknown"
	// ErrValidation indicates a validation error occurred.
	ErrValidation ApiErrorType = "validation_error"
)

// ApiError represents a structured error response.
type ApiError struct {
	// Type is one of: city_not_found, api_key_invalid, rate_limited, network_error, unknown
	Type ApiErrorType `json:"type"`
	// Message is a user-facing concise description
	Message string `json:"message"`
	// Code is an optional numeric HTTP or provider code for debugging/observability
	Code *int `json:"code,omitempty"`
}

// Error implements the error interface.
func (e *ApiError) Error() string {
	if e.Code != nil {
		return fmt.Sprintf("%s: %s (code: %d)", e.Type, e.Message, *e.Code)
	}
	return fmt.Sprintf("%s: %s", e.Type, e.Message)
}

// HTTPStatusCode returns the appropriate HTTP status code for the error type.
func (e *ApiError) HTTPStatusCode() int {
	switch e.Type {
	case ErrCityNotFound, ErrLocationNotFound:
		return 404
	case ErrApiKeyInvalid:
		return 401
	case ErrRateLimited:
		return 429
	case ErrNetworkError:
		return 502
	case ErrValidation:
		return 400
	default:
		return 500
	}
}

// NewCityNotFoundError creates an error for when a city is not found.
func NewCityNotFoundError(city string) *ApiError {
	code := 404
	return &ApiError{
		Type:    ErrCityNotFound,
		Message: fmt.Sprintf("City '%s' not found. Please check the spelling and try again.", city),
		Code:    &code,
	}
}

// NewLocationNotFoundError creates an error for when a location is not found (forecast).
func NewLocationNotFoundError(location string) *ApiError {
	code := 404
	return &ApiError{
		Type:    ErrLocationNotFound,
		Message: "We couldn't find that location. Please check the spelling and try again.",
		Code:    &code,
	}
}

// NewApiKeyInvalidError creates an error for invalid API credentials.
func NewApiKeyInvalidError() *ApiError {
	code := 401
	return &ApiError{
		Type:    ErrApiKeyInvalid,
		Message: "Service credentials invalid. Please contact support.",
		Code:    &code,
	}
}

// NewRateLimitedError creates an error for rate limiting.
func NewRateLimitedError() *ApiError {
	code := 429
	return &ApiError{
		Type:    ErrRateLimited,
		Message: "Rate limit exceeded — please try again soon.",
		Code:    &code,
	}
}

// NewNetworkError creates an error for network issues.
func NewNetworkError() *ApiError {
	return &ApiError{
		Type:    ErrNetworkError,
		Message: "Network error — please try again.",
		Code:    nil,
	}
}

// NewUnknownError creates an error for unexpected issues.
func NewUnknownError(statusCode int) *ApiError {
	return &ApiError{
		Type:    ErrUnknown,
		Message: "An unexpected error occurred. Please try again later.",
		Code:    &statusCode,
	}
}

// NewValidationError creates an error for validation failures.
func NewValidationError(message string) *ApiError {
	code := 400
	return &ApiError{
		Type:    ErrValidation,
		Message: message,
		Code:    &code,
	}
}

// MapProviderError maps a provider HTTP status code to an ApiError.
func MapProviderError(statusCode int, city string) *ApiError {
	switch statusCode {
	case 401:
		return NewApiKeyInvalidError()
	case 404, 400: // WeatherAPI returns 400 for city not found
		return NewCityNotFoundError(city)
	case 429:
		return NewRateLimitedError()
	default:
		if statusCode >= 500 {
			return NewUnknownError(statusCode)
		}
		return NewUnknownError(statusCode)
	}
}
