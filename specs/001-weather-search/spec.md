# Feature Specification: Weather Search

**Feature Branch**: `001-weather-search`  
**Created**: 2025-11-24  
**Status**: Draft  
**Input**: User description: "For the first feature we will build a simple searchbox that allows a user to enter in text of a city, and then display the current weather. The goal is to create a simple page called 'Weather Search' where a user can enter a city and see the current conditions."

## Summary *(mandatory)*

Provide a minimal page where users can look up current weather by city name and receive a concise summary of current conditions.

## Clarifications

### Session 2025-11-25
 - Q: What format should `temperatureUnit` use? → A: Use short tokens `"C"` or `"F"` (default `"C"`).
 - Q: How should ambiguous city queries be handled? → A: Return the primary match as a single `WeatherResult` (frontend shows that result and prompts refinement if needed).
 - Q: What caching strategy should the backend use for identical queries? → A: In-memory cache keyed by `normalizedInput` with TTL = 60s.
 - Q: Should the backend return lightweight location metadata to help disambiguation? → A: Yes — include `country` and `region` fields on `WeatherResult`.
 - Q: What rate-limiting policy should the proxy enforce? → A: Simple per-IP rate limiting (configurable; default 60 requests/minute).
 - Q: What observability signals should the backend expose? → A: Expose `/metrics` (Prometheus) and emit structured JSON logs.
 - Q: Should `retrievedAt` use a canonical timestamp format? → A: Yes — use UTC ISO‑8601 timestamps (e.g., `2025-11-25T15:04:05Z`).
 - Q: How should provider errors be mapped to `ApiError`? → A: Add an explicit mapping table: 401 -> `api_key_invalid`; 404 -> `city_not_found`; 429 -> `rate_limited`; network/timeouts -> `network_error`; otherwise -> `unknown`. Populate `ApiError.code` with provider HTTP/status or provider code when available and `message` with a concise, user‑facing string.
 - Q: How should API keys be stored for CI/staging and local development? → A: Use a secrets manager (vault or cloud secret store) for staging/prod; require `WEATHERAPI_KEY` env var for local development and CI (documented in `quickstart.md`).
 - Q: Which third-party provider should we use for the MVP? → A: WeatherAPI.com (chosen for MVP integration).
 - Q: Should the frontend allow users to toggle temperature units and persist their choice? → A: Yes — provide a C/F toggle in the UI and persist the choice in `localStorage` (per-device preference).
 - Q: Should the proxy require client authentication or be public? → A: Public: no client authentication; rely on per-IP rate-limiting (default 60 requests/minute).

## Problem Statement *(mandatory)*

Users currently have no simple, integrated way in this app to look up the current weather for a city from a single, focused page. This feature provides a fast, low-friction search flow to obtain current conditions.

## Goals *(mandatory)*

- Deliver a single-page MVP that allows searching by city and viewing current weather.
- Provide clear user-facing error handling for invalid input or external failures.
- Keep the feature accessible, minimal, and testable.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Search city weather (Priority: P1)

A user visits the Weather Search page, types the name of a city into a search box, and submits the query. The page shows the current weather summary for that city.

**Why this priority**: This is the core value of the feature — letting users look up current weather by city.

**Independent Test**: Enter a valid city name (e.g., "London") and verify a weather summary (location, temperature, condition) is displayed.

**Acceptance Scenarios**:

1. **Given** the Weather Search page is open and the user enters "London", **When** they submit the search, **Then** the page displays the location name, current temperature, short condition text (e.g., "Partly cloudy"), and an icon or label representing the condition.
2. **Given** the user enters a valid city and network is slow, **When** they submit, **Then** a loading indicator is shown until the response or an error is shown.

---

### User Story 2 - Handle invalid or unknown city (Priority: P2)

If the user enters an invalid or unknown city, the app shows a clear, actionable error message.

**Why this priority**: Required for good user experience and to confirm error handling.

**Independent Test**: Enter a nonsense city string and verify an error message is displayed (e.g., "City not found") and no blank or confusing UI appears.

**Acceptance Scenarios**:

1. **Given** the Weather Search page is open, **When** the user submits "asdfghj", **Then** the page shows an error message explaining the city was not found and prompts the user to try again.

---

### User Story 3 - Empty input validation (Priority: P3)

The search box requires non-empty input; submitting an empty query shows a validation message.

**Why this priority**: Prevents unnecessary API calls and improves UX.

**Independent Test**: Submit the search with an empty input and verify a validation message is shown.

**Acceptance Scenarios**:

1. **Given** the input box is empty, **When** the user submits, **Then** the page shows "Please enter a city name" and no API call is made.

---

### Edge Cases

- Network timeouts or intermittent failures: show a retry-friendly error message and allow the user to try again.
- API rate limits or API key errors: show a clear message (e.g., "Service temporarily unavailable or API key invalid").
- API rate limits or API key errors: show a clear message (e.g., "Service temporarily unavailable or API key invalid"). The backend will enforce a simple per-IP rate limit (configurable, default: 60 requests/minute) to reduce abuse and protect the upstream provider.
 - Ambiguous city names (multiple matches): backend returns the primary match as a single `WeatherResult`; the frontend displays that result and suggests refining the query if the user meant a different location.
- Very long inputs or injection-like inputs: sanitize or reject with a validation message.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The page MUST present a single-line search box labeled "City" and a submit action (button or Enter key).
- **FR-002**: The system MUST call a third-party weather API using the provided city query and a configured API key (the specific provider and endpoints are implementation details).
- **FR-003**: The system MUST display at minimum: resolved location name, current temperature (with unit), and short condition text.
- **FR-004**: The system MUST display a loading state while waiting for the API response and show user-friendly error messages on failures.
- **FR-005**: The system MUST validate that input is not empty before making a request.
- **FR-006**: The system MUST handle and display errors for API responses indicating "city not found", rate limiting, or invalid API key.

### Key Entities *(include if feature involves data)*

- **CityQuery**: the user-provided query string (attributes: rawInput, normalizedInput).
- **WeatherResult**: what is shown to the user (attributes: locationName, temperature, temperatureUnit, conditionText, conditionIcon, retrievedAt).
- Clarification: `temperatureUnit` must be a short token: `"C"` or `"F"`. Default for display is `"C"` (Celsius).
 - Clarification: `WeatherResult` will include lightweight location metadata: `country` and `region` (optional) to aid disambiguation.
 - Clarification: `WeatherResult` will include lightweight location metadata: `country` and `region` (optional) to aid disambiguation.
 - Clarification: `retrievedAt` MUST be an ISO‑8601 UTC timestamp (Z suffix), e.g. `2025-11-25T15:04:05Z`.
- **ApiError**: structured error data to present (attributes: type, message, code).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of valid city searches return a weather summary within 5 seconds under normal network conditions.
- **SC-002**: For valid city names, the UI shows a weather summary and no error in 99% of test queries against a known working API key.
- **SC-003**: Validation messages appear immediately for empty input submissions (measurable by UI tests).
- **SC-004**: Error states (city not found, API key error, network failure) produce clear messages and guidance in 100% of observed test cases.

## Assumptions

- The feature is a single web page (frontend) delivered as part of the project.
- A third-party forecast endpoint is acceptable to return current conditions for this MVP; exact provider and endpoint details are recorded in implementation notes.
 - Clarification: For the MVP, use `WeatherAPI.com` as the chosen third-party provider (document provider-specific endpoints in `implementation-notes.md`).
 - Clarification: For the MVP, use `WeatherAPI.com` as the chosen third-party provider (document provider-specific endpoints in `implementation-notes.md`).
 - Clarification: The frontend will provide a temperature unit toggle (C/F) and persist the user's preference to `localStorage` (per-device). Display default unit is `C` when no preference exists.
- Localization (units, languages) is out of scope for the initial implementation unless requested.

## Constitution Compliance

- [ ] Aligns with the project constitution principles (security, API design, observability).
- [ ] Security & Resilience considerations noted where relevant (input validation, error messaging, no client-side secrets).
- [ ] Spec location: `specs/001-weather-search/spec.md` and implementation notes in `specs/001-weather-search/implementation-notes.md`.

- Observability: backend MUST expose a Prometheus-compatible `/metrics` endpoint and emit structured JSON logs for requests and errors (timestamp, path, duration, status, error_code).

## Spec-Driven Development Checklist

- [ ] Spec contains user stories, acceptance criteria, and testable scenarios.
- [ ] Spec will be committed under `specs/001-weather-search/spec.md` and referenced by the feature branch/PR.
- [ ] Implementation notes are separate and contain provider examples and integration guidance.

## Notes

- Keep the UI minimal: a header "Weather Search", search input, submit control, and a compact results card.
 - Avoid showing raw API payloads to users; present a concise summary.
