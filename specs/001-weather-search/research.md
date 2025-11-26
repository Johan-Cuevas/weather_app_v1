# Research — Weather Search (Phase 0)

## Decisions

- Decision: Use WeatherAPI (https://www.weatherapi.com/) for MVP provider.
  - Rationale: `implementation-notes.md` already cites WeatherAPI as an example and the constitution's constraints list it among third-party services. WeatherAPI provides a simple current conditions endpoint and predictable responses for minimal parsing.
  - Contract: backend proxy will call `https://api.weatherapi.com/v1/forecast.json?key=<KEY>&q={query}&days=1` and extract current conditions.

- Decision: Implement a small backend proxy in Go to hold the API key server-side.
  - Rationale: Constitution and implementation notes require secrets not be exposed client-side. A minimal proxy centralizes calls, enforces input validation, and provides a single OpenAPI contract for the frontend.

- Decision: Frontend stack: Next.js + React + TypeScript; use native `fetch` or `undici` for network calls.
  - Rationale: Matches project constitution and provides easy testing and SSR capability if needed.

- Decision: Router & middleware: use `chi` for Go backend; add simple structured logging middleware.
  - Rationale: `chi` is small, idiomatic, and integrates well with middleware for logging and rate-limiting.

- Decision: Caching: add optional in-memory cache on the proxy with short TTL (e.g., 60s) for identical queries to reduce API calls during rapid re-requests.
  - Rationale: Reduces external API usage and improves responsiveness for repeated queries. Note: in-memory cache is suitable for single-instance staging; a distributed cache (Redis) is a later improvement.

- Decision: Error mapping: map provider errors to `ApiError` values defined in the spec (type, message, code). Distinguish: `city_not_found`, `api_key_invalid`, `rate_limited`, `network_error`, `unknown`.

- Decision: Input validation: reject empty inputs and input strings longer than 200 chars; sanitize leading/trailing whitespace and normalize to Unicode NFC.

- Decision: Observability: backend exposes `/healthz` and logs structured JSON for requests and errors (timestamp, path, duration, status, error_code).

- Decision: Tests: Frontend unit tests for component behavior (loading, success, error states). Backend unit tests for error mapping and integration test hitting a local mock of the third-party API.

## Alternatives Considered

- OpenWeatherMap: widely used and feature-rich, but WeatherAPI was chosen because it's already referenced in project notes and provides a straightforward JSON shape for current conditions.
- Direct client-side API calls: rejected because secrets would be exposed, violating constitution.
- Persistent caching (DB): unnecessary for MVP; in-memory cache is sufficient.

## Unresolved Items / Clarifications (now resolved)

- Where to store API keys: resolved — use environment variables or secrets manager per constitution; CI quickstart will include instructions to set `WEATHERAPI_KEY` locally for development.
- Rate-limiting policy: implementation will include guidance to add rate-limiting middleware in the backend (e.g., simple token bucket) if the endpoint becomes public. For MVP, document as follow-up.

## Next Steps (Phase 1 inputs)

- Produce `data-model.md` with `CityQuery`, `WeatherResult`, and `ApiError` shapes and validation rules.
- Create an OpenAPI contract for the proxy endpoint describing inputs, outputs, and error responses.
- Draft `quickstart.md` describing how to run frontend and backend locally with a development key.

---

Generated: 2025-11-25
