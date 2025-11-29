package models

import (
	"testing"
)

func TestNewCityQuery(t *testing.T) {
	tests := []struct {
		name          string
		rawInput      string
		expectedNorm  string
		expectedValid bool
	}{
		{
			name:          "simple city",
			rawInput:      "London",
			expectedNorm:  "london",
			expectedValid: true,
		},
		{
			name:          "city with spaces",
			rawInput:      "  New York  ",
			expectedNorm:  "new york",
			expectedValid: true,
		},
		{
			name:          "city with mixed case",
			rawInput:      "Los Angeles",
			expectedNorm:  "los angeles",
			expectedValid: true,
		},
		{
			name:          "empty input",
			rawInput:      "",
			expectedNorm:  "",
			expectedValid: false,
		},
		{
			name:          "only whitespace",
			rawInput:      "   ",
			expectedNorm:  "",
			expectedValid: false,
		},
		{
			name:          "unicode city",
			rawInput:      "München",
			expectedNorm:  "münchen",
			expectedValid: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			query := NewCityQuery(tt.rawInput)

			if query.RawInput != tt.rawInput {
				t.Errorf("RawInput = %q, want %q", query.RawInput, tt.rawInput)
			}

			if query.NormalizedInput != tt.expectedNorm {
				t.Errorf("NormalizedInput = %q, want %q", query.NormalizedInput, tt.expectedNorm)
			}

			if query.IsValid() != tt.expectedValid {
				t.Errorf("IsValid() = %v, want %v", query.IsValid(), tt.expectedValid)
			}
		})
	}
}

func TestCityQueryMaxLength(t *testing.T) {
	// Test max length validation (200 chars)
	longInput := ""
	for i := 0; i < 201; i++ {
		longInput += "a"
	}

	query := NewCityQuery(longInput)
	if query.IsValid() {
		t.Error("IsValid() should return false for input > 200 chars")
	}

	// Exactly 200 should be valid
	exactInput := ""
	for i := 0; i < 200; i++ {
		exactInput += "a"
	}
	query = NewCityQuery(exactInput)
	if !query.IsValid() {
		t.Error("IsValid() should return true for input = 200 chars")
	}
}

func TestClampChanceOfRain(t *testing.T) {
	tests := []struct {
		name     string
		input    int
		expected int
	}{
		{"negative value", -10, 0},
		{"zero", 0, 0},
		{"mid-range", 50, 50},
		{"exact 100", 100, 100},
		{"over 100", 150, 100},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := ClampChanceOfRain(tt.input)
			if result != tt.expected {
				t.Errorf("ClampChanceOfRain(%d) = %d, want %d", tt.input, result, tt.expected)
			}
		})
	}
}
