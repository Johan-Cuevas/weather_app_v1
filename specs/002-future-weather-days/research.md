## Research: Multi-day Hourly Weather View

### WeatherAPI capabilities and constraints

- **Decision**: Use WeatherAPI `forecast.json` endpoint as the single source for hourly forecasts and sunrise/sunset data for up to 3 days.
- **Rationale**: The documented API supports `days` up to 10 for paid plans and returns both `forecastday[].hour[]` and `forecastday[].astro` blocks, which cover all required fields (conditions, temperature/feels-like, UV index, wind speed mph, chance of rain via `chance_of_rain`/`chance_of_precip`, and sunrise/sunset times).
- **Alternatives considered**: Combining a current-conditions endpoint with separate astronomy/time APIs was rejected because it complicates contracts and time zone handling without adding value for a 3-day horizon.

### Days range handling (1–3 days)

- **Decision**: Map UI selections to `days` query param as: 1 → `days=1`, 2 → `days=2`, 3 → `days=3`, and enforce a hard maximum of 3 at the backend.
- **Rationale**: This aligns with FR-003/FR-007 and keeps the backend simple: any client requesting >3 days is clamped to 3 and returns a clear message in the response or status code that the maximum is 3.
- **Alternatives considered**: Allowing an arbitrary range parameter and internally mapping to 3 days was rejected because it hides constraints and may confuse consumers.

### Time zone & day-boundary strategy

- **Decision**: Trust WeatherAPI’s local times (`location.tz_id`, `forecastday[].date`, and `hour[].time`) and group hours by `forecastday[].date` to form calendar-day sections for the searched location.
- **Rationale**: This avoids manual time zone math and supports locations far from the user’s own time zone. It also matches FR-011 and the edge-case requirement that day boundaries respect the location’s local date.
- **Alternatives considered**: Converting all times to the user’s local time was rejected because it makes sunrise/sunset semantics confusing and diverges from the provider’s natural grouping.
- **Time-zone** “All times are displayed in the searched location’s local time zone, not converted to the user’s local time.”


### Handling partial or missing data

- **Decision**: If WeatherAPI returns fewer than 24 hours for a day (e.g., for the 3rd day or due to provider gaps), the UI will render only returned hours and show a single banner per affected day indicating that later hours are unavailable.
- **Rationale**: This matches the spec assumption that partial data is acceptable as long as the absence is clearly communicated.
- **Alternatives considered**: Synthesizing/mirroring missing hours or hiding the entire day was rejected to avoid misleading users.

### Error and rate-limit handling

- **Decision**: Reuse the existing error abstraction in `backend/internal/errors` and rate-limiting middleware, adding specific error codes/messages for invalid city, missing forecast data, and upstream rate-limits, and surface these to the frontend via structured JSON.
- **Rationale**: Keeps behavior consistent across endpoints and satisfies FR-009 while honoring the constitution’s Security & Resilience and Observability principles.
- **Alternatives considered**: Implementing a separate error layer for this feature was rejected as unnecessary complexity.

### Frontend UX patterns

- **Decision**: Keep the multi-day view as an extension of the existing weather search page, adding a simple 1/2/3 day toggle or segmented control beneath the current-conditions card and rendering day-grouped hourly lists in a vertically scrollable layout.
- **Rationale**: Aligns with the constitution’s user-centric simplicity and leverages existing routing and page structure.
- **Alternatives considered**: Creating a separate route for multi-day view was rejected for now to minimize navigation steps and complexity.

### Testing strategy

- **Decision**: Add focused Go tests for WeatherAPI client mapping (days=1–3, partial days, timezone grouping) and for the new handler, plus Jest tests for day selection, rendering of hourly entries, sunrise/sunset per day, and error states.
- **Rationale**: Aligns with constitution requirements for unit and integration tests and ensures FR-001–FR-011 and SC-001–SC-005 are verifiable.
- **Alternatives considered**: Relying solely on manual or E2E testing was rejected because it weakens regression safety.
