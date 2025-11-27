# Data Model — Weather Search

## Entities

### CityQuery
- Type: object
- Fields:
  - `rawInput`: string — the original user-entered value
  - `normalizedInput`: string — trimmed, NFC-normalized, lowercased (for caching/lookup)
- Validation:
  - required
  - non-empty
  - max length: 200 characters
  - reject purely punctuation or control characters

### WeatherResult
- Type: object
- Fields:
  - `locationName`: string — resolved location returned by provider (e.g., "London")
  - `temperature`: number — numeric temperature value
  - `temperatureUnit`: string — e.g., "C" or "F" (document default in contract)
  - `conditionText`: string — short description (e.g., "Partly cloudy")
  - `conditionIcon`: string | null — provider icon URL or null if not available
  - `country`: string | null — country name or short code (optional, helps disambiguation)
  - `region`: string | null — administrative region/state (optional)
  - `retrievedAt`: string (ISO 8601) — timestamp when data was fetched
  - `retrievedAt`: string (ISO 8601, UTC `Z` suffix) — timestamp when data was fetched (e.g., `2025-11-25T15:04:05Z`)
- Invariants:
  - `temperature` must be a finite number
  - `locationName` must be present and non-empty

### ApiError
- Type: object
- Fields:
  - `type`: string — one of: `city_not_found`, `api_key_invalid`, `rate_limited`, `network_error`, `unknown`
  - `message`: string — user-facing concise description
  - `code`: number | null — optional numeric HTTP or provider code for debugging/observability

## Validation Rules
- Empty input is rejected client-side with message: "Please enter a city name" and no API call is made.
- Client submits `rawInput` (trimmed for basic validation only); the backend is the authoritative source for normalization (`normalizedInput`).
- Backend normalizes the input (trim, NFC-normalize, lowercase) for caching/lookup and returns `400` for invalid requests.

## Provider → ApiError mapping

The backend MUST map upstream provider responses and network errors to `ApiError.type` using the following rules (deterministic mapping eases testing and UI behaviour):

- HTTP `401` or provider payload indicating invalid credentials → `api_key_invalid`. Set `code` to `401` and `message` to a concise user-facing text (e.g., "Service credentials invalid").
- HTTP `404` indicating location not found → `city_not_found`. Set `code` to `404`.
- HTTP `429` or provider rate-limit response → `rate_limited`. Set `code` to provider status or rate limit code and include guidance in `message` (e.g., "Rate limit exceeded — try again soon").
- Network errors, timeouts, DNS failures → `network_error`. `code` may be null; include a short `message` (e.g., "Network error — please try again").
- Any other non-success responses or unexpected payloads → `unknown`. Include provider status in `code` where available and a concise `message`.

The backend SHOULD also set HTTP status codes appropriate to the mapped `ApiError.type` (e.g., 401 for `api_key_invalid`, 404 for `city_not_found`, 429 for `rate_limited`, 502/503 for upstream failures mapped to `network_error` or `unknown`).

## State Transitions
- Idle -> Loading: on submit with valid input
- Loading -> Success: on 200 response with mapped `WeatherResult`
- Loading -> Error: on any non-success response mapped to `ApiError`

## Notes
- The frontend should never display raw provider payloads; map to `WeatherResult` and `ApiError` before rendering.
- Temperature unit: default to Celsius for display; include toggle later if requested.
