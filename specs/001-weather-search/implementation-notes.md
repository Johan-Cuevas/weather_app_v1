# Implementation Notes (non-normative)

These notes contain implementation details and example endpoints for developers. They are intentionally non-normative and should not be treated as part of the formal feature contract.

## Provider: WeatherAPI.com

The backend uses [WeatherAPI.com](https://www.weatherapi.com/) as the weather data provider for the MVP.

### Endpoints

**Current Weather**

```
GET https://api.weatherapi.com/v1/current.json?key=<API_KEY>&q=<CITY>&aqi=no
```

- `key`: Your WeatherAPI.com API key (required)
- `q`: City name, postal code, or coordinates (required)
- `aqi`: Air quality data (set to `no` for MVP)

### Example Response

```json
{
  "location": {
    "name": "London",
    "region": "City of London, Greater London",
    "country": "United Kingdom",
    "lat": 51.52,
    "lon": -0.11,
    "tz_id": "Europe/London",
    "localtime_epoch": 1732546145,
    "localtime": "2025-11-25 15:09"
  },
  "current": {
    "temp_c": 15.0,
    "temp_f": 59.0,
    "condition": {
      "text": "Partly cloudy",
      "icon": "//cdn.weatherapi.com/weather/64x64/day/116.png",
      "code": 1003
    }
  }
}
```

### Error Response

```json
{
  "error": {
    "code": 1006,
    "message": "No matching location found."
  }
}
```

## Error Mapping

The backend maps WeatherAPI error codes to `ApiError` types:

| WeatherAPI Code | HTTP Status | `ApiError.type` | Description |
|-----------------|-------------|-----------------|-------------|
| 1006 | 404 | `city_not_found` | No location found matching query |
| 1002, 2006, 2007, 2008 | 401 | `api_key_invalid` | API key issues (missing, invalid, quota exceeded) |
| (HTTP 429) | 429 | `rate_limited` | Rate limit exceeded |
| (network error) | 502 | `network_error` | Network timeout or connectivity issue |
| (other) | 500 | `unknown` | Unexpected error |

### Example Error Mapping Code

```go
switch apiErr.Error.Code {
case 1006:
    return NewCityNotFoundError(city)
case 1002, 2006, 2007, 2008:
    return NewApiKeyInvalidError()
}
```

## Backend Architecture

```
backend/
├── cmd/weather-proxy/
│   └── main.go           # Entry point, wires dependencies
├── internal/
│   ├── cache/
│   │   └── cache.go      # In-memory cache with TTL
│   ├── errors/
│   │   └── apierror.go   # ApiError types and mapping
│   ├── handler/
│   │   └── weather.go    # HTTP handler for /api/weather
│   ├── middleware/
│   │   └── rate_limit.go # Per-IP rate limiting
│   ├── models/
│   │   └── weather.go    # CityQuery, WeatherResult
│   ├── provider/
│   │   └── weatherapi_client.go  # WeatherAPI.com client
│   └── server/
│       └── observability.go      # /healthz, /metrics
└── go.mod
```

## Frontend Architecture

```
frontend/
├── src/
│   ├── components/
│   │   ├── ErrorBanner.tsx   # Error display component
│   │   ├── UnitToggle.tsx    # C/F temperature toggle
│   │   └── WeatherCard.tsx   # Weather result display
│   ├── lib/
│   │   ├── api.ts            # API client and validation
│   │   └── userPreferences.ts # localStorage persistence
│   └── pages/
│       ├── weather-search/
│       │   └── index.tsx     # Main search page
│       ├── _app.tsx          # App wrapper
│       └── _document.tsx     # Document template
└── package.json
```

## Alternatives

If WeatherAPI.com is unavailable or unsuitable, alternative providers include:

- **OpenWeatherMap** (openweathermap.org)
- **Tomorrow.io** (tomorrow.io)
- **Visual Crossing** (visualcrossing.com)

Update the provider client implementation and these notes when changing providers.
