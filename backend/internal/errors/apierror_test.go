package errors

import (
	"testing"
)

func TestApiError_Error(t *testing.T) {
	code := 404
	err := &ApiError{
		Type:    ErrCityNotFound,
		Message: "City 'xyz' not found",
		Code:    &code,
	}

	expected := "city_not_found: City 'xyz' not found (code: 404)"
	if err.Error() != expected {
		t.Errorf("Error() = %q, want %q", err.Error(), expected)
	}
}

func TestApiError_ErrorWithoutCode(t *testing.T) {
	err := &ApiError{
		Type:    ErrNetworkError,
		Message: "Network error — please try again.",
		Code:    nil,
	}

	expected := "network_error: Network error — please try again."
	if err.Error() != expected {
		t.Errorf("Error() = %q, want %q", err.Error(), expected)
	}
}

func TestApiError_HTTPStatusCode(t *testing.T) {
	tests := []struct {
		errType      ApiErrorType
		expectedCode int
	}{
		{ErrCityNotFound, 404},
		{ErrLocationNotFound, 404},
		{ErrApiKeyInvalid, 401},
		{ErrRateLimited, 429},
		{ErrNetworkError, 502},
		{ErrValidation, 400},
		{ErrUnknown, 500},
	}

	for _, tt := range tests {
		t.Run(string(tt.errType), func(t *testing.T) {
			err := &ApiError{Type: tt.errType}
			if got := err.HTTPStatusCode(); got != tt.expectedCode {
				t.Errorf("HTTPStatusCode() = %d, want %d", got, tt.expectedCode)
			}
		})
	}
}

func TestNewCityNotFoundError(t *testing.T) {
	err := NewCityNotFoundError("London")

	if err.Type != ErrCityNotFound {
		t.Errorf("Type = %q, want %q", err.Type, ErrCityNotFound)
	}

	if err.Code == nil || *err.Code != 404 {
		t.Errorf("Code = %v, want 404", err.Code)
	}
}

func TestNewLocationNotFoundError(t *testing.T) {
	err := NewLocationNotFoundError("InvalidCity")

	if err.Type != ErrLocationNotFound {
		t.Errorf("Type = %q, want %q", err.Type, ErrLocationNotFound)
	}

	if err.Code == nil || *err.Code != 404 {
		t.Errorf("Code = %v, want 404", err.Code)
	}

	if err.Message == "" {
		t.Error("Expected non-empty error message")
	}
}

func TestNewApiKeyInvalidError(t *testing.T) {
	err := NewApiKeyInvalidError()

	if err.Type != ErrApiKeyInvalid {
		t.Errorf("Type = %q, want %q", err.Type, ErrApiKeyInvalid)
	}

	if err.Code == nil || *err.Code != 401 {
		t.Errorf("Code = %v, want 401", err.Code)
	}
}

func TestNewRateLimitedError(t *testing.T) {
	err := NewRateLimitedError()

	if err.Type != ErrRateLimited {
		t.Errorf("Type = %q, want %q", err.Type, ErrRateLimited)
	}

	if err.Code == nil || *err.Code != 429 {
		t.Errorf("Code = %v, want 429", err.Code)
	}
}

func TestNewNetworkError(t *testing.T) {
	err := NewNetworkError()

	if err.Type != ErrNetworkError {
		t.Errorf("Type = %q, want %q", err.Type, ErrNetworkError)
	}

	if err.Code != nil {
		t.Errorf("Code = %v, want nil", err.Code)
	}
}

func TestNewUnknownError(t *testing.T) {
	err := NewUnknownError(503)

	if err.Type != ErrUnknown {
		t.Errorf("Type = %q, want %q", err.Type, ErrUnknown)
	}

	if err.Code == nil || *err.Code != 503 {
		t.Errorf("Code = %v, want 503", err.Code)
	}
}

func TestNewValidationError(t *testing.T) {
	err := NewValidationError("Please enter a city name")

	if err.Type != ErrValidation {
		t.Errorf("Type = %q, want %q", err.Type, ErrValidation)
	}

	if err.Message != "Please enter a city name" {
		t.Errorf("Message = %q, want 'Please enter a city name'", err.Message)
	}

	if err.Code == nil || *err.Code != 400 {
		t.Errorf("Code = %v, want 400", err.Code)
	}
}

func TestMapProviderError(t *testing.T) {
	tests := []struct {
		statusCode   int
		city         string
		expectedType ApiErrorType
	}{
		{401, "London", ErrApiKeyInvalid},
		{404, "Unknown", ErrCityNotFound},
		{400, "Invalid", ErrCityNotFound}, // WeatherAPI returns 400 for city not found
		{429, "London", ErrRateLimited},
		{500, "London", ErrUnknown},
		{502, "London", ErrUnknown},
		{503, "London", ErrUnknown},
	}

	for _, tt := range tests {
		t.Run(string(tt.expectedType), func(t *testing.T) {
			err := MapProviderError(tt.statusCode, tt.city)
			if err.Type != tt.expectedType {
				t.Errorf("MapProviderError(%d) Type = %q, want %q", tt.statusCode, err.Type, tt.expectedType)
			}
		})
	}
}
