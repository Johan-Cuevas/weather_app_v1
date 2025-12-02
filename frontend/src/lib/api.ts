// API client for weather data

export interface WeatherResult {
  locationName: string;
  temperature: number;
  temperatureUnit: 'C' | 'F';
  conditionText: string;
  conditionIcon: string | null;
  country: string | null;
  region: string | null;
  retrievedAt: string;
}

export interface Location {
  name: string;
  region: string;
  country: string;
  tzId: string;
  /** The location's current local time, format: "YYYY-MM-DD HH:mm" */
  localtime?: string;
}

export interface HourlyForecast {
  time: string;
  condition: string;
  iconUrl: string | null;
  temperature: number;
  feelsLike: number;
  uvIndex: number;
  windMph: number;
  chanceOfRain: number;
}

export interface DailyForecast {
  date: string;
  sunrise: string;
  sunset: string;
  isPartial: boolean;
  hours: HourlyForecast[];
}

export interface ForecastResponse {
  location: Location;
  days: DailyForecast[];
  maxDays: number;
  message?: string;
}

export interface ApiError {
  type: 'city_not_found' | 'location_not_found' | 'api_key_invalid' | 'rate_limited' | 'network_error' | 'validation_error' | 'unknown';
  message: string;
  code: number | null;
}

export type WeatherApiResponse = 
  | { success: true; data: WeatherResult }
  | { success: false; error: ApiError };

export type ForecastApiResponse =
  | { success: true; data: ForecastResponse }
  | { success: false; error: ApiError };

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

/**
 * Normalize user input for the city query.
 * Trims whitespace and performs basic validation.
 */
export function normalizeInput(input: string): string {
  return input.trim();
}

/**
 * Validate the city input.
 * Returns an error message if invalid, or null if valid.
 */
export function validateInput(input: string): string | null {
  const normalized = normalizeInput(input);
  
  if (!normalized) {
    return 'Please enter a city name';
  }
  
  if (normalized.length > 200) {
    return 'City name must be 200 characters or less';
  }
  
  // Check for purely punctuation or control characters
  if (!/[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF]/.test(normalized)) {
    return 'Please enter a valid city name';
  }
  
  return null;
}

/**
 * Fetch weather data for a city.
 */
export async function fetchWeather(city: string): Promise<WeatherApiResponse> {
  const normalized = normalizeInput(city);
  
  // Client-side validation
  const validationError = validateInput(normalized);
  if (validationError) {
    return {
      success: false,
      error: {
        type: 'validation_error',
        message: validationError,
        code: 400,
      },
    };
  }
  
  try {
    const url = `${API_BASE_URL}/api/weather?q=${encodeURIComponent(normalized)}`;
    const response = await fetch(url);
    
    const data = await response.json();
    
    if (!response.ok) {
      // The API returns ApiError format for errors
      return {
        success: false,
        error: data as ApiError,
      };
    }
    
    return {
      success: true,
      data: data as WeatherResult,
    };
  } catch (error) {
    // Network error or other fetch failure
    return {
      success: false,
      error: {
        type: 'network_error',
        message: 'Network error — please try again.',
        code: null,
      },
    };
  }
}

/**
 * Fetch forecast data for a city.
 * @param city - The city name to search for
 * @param days - Number of days (1-3), defaults to 1
 */
export async function fetchForecast(city: string, days: number = 1): Promise<ForecastApiResponse> {
  const normalized = normalizeInput(city);
  
  // Client-side validation
  const validationError = validateInput(normalized);
  if (validationError) {
    return {
      success: false,
      error: {
        type: 'validation_error',
        message: validationError,
        code: 400,
      },
    };
  }
  
  try {
    const url = `${API_BASE_URL}/api/weather/forecast?city=${encodeURIComponent(normalized)}&days=${days}`;
    const response = await fetch(url);
    
    const data = await response.json();
    
    if (!response.ok) {
      // The API returns ApiError format for errors
      return {
        success: false,
        error: data as ApiError,
      };
    }
    
    return {
      success: true,
      data: data as ForecastResponse,
    };
  } catch (error) {
    // Network error or other fetch failure
    return {
      success: false,
      error: {
        type: 'network_error',
        message: 'Network error — please try again.',
        code: null,
      },
    };
  }
}
