## Feature Specification: Multi-Day Hourly Weather View

**Feature Branch**: `002-future-weather-days`  
**Created**: 2025-11-28  
**Status**: Draft  
**Input**: User description: "Build a new feature that will allow one to view weather for a whole day, two days, or three days into the future base on current date and give hourly updates. The searchbar will give current weather then a button to view weather by day up to 2 days in future. A user will enter in a city and then choose the time range they want. The values returned should be weather, uv, wind in miles per hour and chance of rain from (0 to 100). Also give sunrise and sunset for the day or day ranges."

### Title

Multi-day hourly weather view (today + up to 2 days ahead)

### Summary

Enable users to search for a city, see current conditions, and then view hourly weather details (including UV index, wind speed in miles per hour, chance of rain, and sunrise/sunset times) for a 1–3 day range starting from the current date (see FR-003 for exact mapping).

### Problem Statement

Currently, users can view only current or limited near-term weather, which makes it difficult to plan activities across full days or multiple days in advance. Users need an easy way to see detailed, hour-by-hour forecasts for the next few days so they can plan work, travel, or outdoor activities with confidence.

### Goals

- Provide a simple flow for selecting a city and a 1–3 day forecast range starting from the current date (see FR-003 for exact mapping).
- Display current conditions clearly before users choose a multi-day forecast range.
- Present hourly forecast data (weather, UV, wind in mph, chance of rain) for each selected day.
- Show sunrise and sunset times for each day included in the chosen range.
- Ensure the experience is fast and understandable to non-technical users on both desktop and mobile.

### User Stories

- As a casual user planning my day, I want to see today’s weather for every hour so that I can decide when to run errands or exercise.
- As a user planning a short trip, I want to see hourly forecasts for today and tomorrow and the day after so that I can choose the best time windows for outdoor activities.
- As a weather-conscious user, I want to see UV index and chance of rain by hour so that I can prepare appropriate clothing and sun protection.
- As a user concerned about wind, I want to see wind speed in miles per hour by hour so that I can decide whether conditions are safe for cycling or other wind-sensitive activities.

### Acceptance Criteria

- [ ] From the weather search page, a user can enter a city, submit the search, and see current weather for that location.
- [ ] After current weather is shown, the user can choose a forecast length of 1, 2, or 3 total days as defined in FR-003.
- [ ] When a forecast length is selected, the user sees hourly data for each included calendar day (midnight to 23:59 local time for the searched location), from the start of that day to the end of that day, using all hourly entries the provider returns for that day. When the provider omits some hours, the system shows only the available hours and indicates that the day’s forecast is partial.
- [ ] Each hourly entry shows: temperature/conditions summary, UV index value, wind speed in miles per hour, and chance of rain as a percentage from 0 to 100.
- [ ] For each day in the chosen range, sunrise and sunset times are visible alongside the hourly information for that day.
- [ ] If the user changes the city or the selected number of days, the view updates to reflect the new selection.
- [ ] If the user requests more than the maximum allowed days (3), the system clearly limits the range to 3 days and communicates this limit to the user.
- [ ] Error or empty-state messages are shown when a location cannot be found, when data for some future hours is unavailable, or when the user is temporarily rate-limited.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View today’s hourly forecast (Priority: P1)

A user wants to quickly understand the weather for the rest of today for a particular city, broken down by hour, including UV, wind in mph, and chance of rain.

**Why this priority**: Viewing today’s hourly forecast meets the most immediate planning need and is the baseline value for this feature.

**Independent Test**: Can be fully tested by searching for a city, selecting a 1-day forecast, and verifying that all required hourly data fields for today are displayed and correct.

**Acceptance Scenarios**:

1. **Given** the user is on the weather search page, **When** they enter a valid city and submit, **Then** the system shows the current weather for that city.
2. **Given** current weather is visible for a valid city, **When** the user chooses a 1-day forecast option, **Then** the system shows an hourly forecast for the current day including weather conditions, UV index, wind speed in mph, and chance of rain for each hour.
3. **Given** the hourly forecast for today is shown, **When** the user looks at the top of the day’s forecast, **Then** sunrise and sunset times for that day are displayed.

---

### User Story 2 - View 1–3 day hourly range (Priority: P2)

A user wants to review hourly forecasts for up to 3 total days (today plus the next 2 days) for a given city, including sunrise and sunset per day, to plan a short trip.

**Why this priority**: Multi-day planning is the main extension beyond today’s forecast and makes the feature significantly more useful for trips and events.

**Independent Test**: Can be fully tested by selecting the 3-day option for a valid city and verifying that both days (today and tomorrow and the day after that) and their hourly entries appear with the required details and correct date boundaries.

**Acceptance Scenarios**:

1. **Given** current weather is visible for a valid city, **When** the user selects a 2-day forecast option, **Then** the system shows hourly forecasts for the current day and the following day, each with sunrise and sunset.
2. **Given** the user (or client) attempts to request more than 3 days, **When** that input is applied, **Then** the system limits the forecast to a maximum of 3 total days (today plus 2 future days) and communicates that 3 days is the maximum supported range for this feature.

---

### User Story 3 - Handle invalid searches and missing data (Priority: P3)

A user may enter an invalid city name or search at a time when forecast data is partially unavailable, and needs clear feedback rather than a broken or empty view.

**Why this priority**: Good error handling protects user trust and reduces confusion when data cannot be returned.

**Independent Test**: Can be fully tested by searching for invalid locations or simulating missing forecast data and verifying that clear, user-friendly messages appear without breaking the main search and selection flow.

**Acceptance Scenarios**:

1. **Given** the user enters a city name that cannot be resolved, **When** they submit the search, **Then** the system shows a clear “location not found” message (based on the structured `location_not_found` error model) and prompts the user to try again, without showing stale data.
2. **Given** the user has selected a valid city and a forecast range, **When** forecast data for some hours or days is temporarily unavailable, **Then** the system displays a clear message explaining that some data is missing and shows whatever portion of the forecast is available, using the partial-data (`isPartial=true`) error model and message.
3. **Given** the system is temporarily rate-limiting requests, **When** the user submits a search or changes the day range, **Then** the system shows a friendly message asking the user to try again shortly, based on the structured `rate_limited` error model.

---

### Edge Cases

- When the user’s local date/time (browser) is close to midnight and the “current day” contains very few remaining hours, the system MUST still treat "today" as the calendar day of the searched location (using the provider’s `location.tz_id`) and simply show whatever hours remain for that location’s current day. This MUST NOT be treated as a partial day for the purposes of FR-012.
- For locations in time zones that are significantly ahead or behind the user’s time zone, hours and day boundaries MUST always align to the searched location’s local date/time (using `location.tz_id`), not the user’s device time zone.
- If sunrise or sunset times are not available for a specific day (for example, polar regions or provider data gaps), the system MUST still return the day and its hourly data, and the UI MUST show a clear fallback label such as “Sunrise/sunset not available” instead of leaving the values blank.
- When the user performs multiple searches quickly for different cities or day ranges, the UI MUST ensure that only the latest search parameters are reflected in the visible forecast (for example, by cancelling or ignoring outdated responses) and MUST show a clear loading state while a new request is in flight.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow the user to enter a city name and initiate a weather search.
- **FR-002**: System MUST display current weather for the searched city before any multi-day forecast is shown.
- **FR-003**: System MUST allow the user to select a forecast duration of 1, 2, or 3 total days (today plus up to 2 days in the future), starting from the current date, where 1 day means today only, 2 days means today and the following day, and 3 days means today plus the next 2 days. If any client or internal value requests more than 3 days, the backend MUST clamp the request to 3 days and return a clear informational message indicating this limit.
- **FR-004**: System MUST retrieve and display hourly forecast data for each selected day, with clearly separated day groupings.
- **FR-005**: For each hourly entry, the system MUST display at minimum: overall weather condition (e.g., clear, rainy), temperature or feel-like summary, UV index, wind speed in miles per hour, and chance of rain as a value from 0 to 100.
- **FR-006**: For each day in the selected range, the system MUST display sunrise and sunset times associated with that date.
- **FR-007**: System MUST prevent users from requesting more than 3 total days of forecast (today plus up to 2 days in the future) through this feature and clearly indicate this maximum.
- **FR-008**: System MUST update the displayed forecast when the user changes the city or changes the selected number of days.
- **FR-009**: System MUST display user-friendly error messages when a city cannot be found, the forecast cannot be loaded, or requests are being rate-limited.
- **FR-010**: System MUST ensure that chance of rain values are shown as percentages between 0 and 100, inclusive.
- **FR-011**: System MUST handle time zones so that hours and day boundaries reflect the local time for the searched location using the provider’s `location.tz_id`. All displayed times for forecasts MUST be labeled as local to the searched location (for example, “Times shown in local time for {city}, {tz_id}”).
 - **FR-012**: When a forecast day has fewer than the provider’s expected number of hourly entries that the provider would normally supply for that date in the searched location’s time zone (that is, some expected hours are missing from the provider response), the system MUST mark that day as partial in the API response (for example, `isPartial=true`) and visually indicate in the UI that some hours are unavailable while still showing the hours that exist. Days that naturally have fewer remaining hours (for example, late in the local evening when viewing “today”) MUST NOT be treated as partial solely for that reason.

### Key Entities *(include if feature involves data)*

- **Location**: Represents the city or area for which weather is displayed; includes fields such as name, country/region, and time zone information.
- **DailyForecast**: Represents a single calendar day of forecast for a specific location; includes date, sunrise time, sunset time, and a collection of hourly forecasts.
- **HourlyForecast**: Represents conditions for a specific hour within a day; includes local date/time, weather condition summary, temperature/feels-like summary, UV index, wind speed in mph, and chance of rain (0–100).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 90% of users in usability tests can successfully search for a city and view today’s hourly forecast on their first attempt without guidance.
- **SC-002**: At least 80% of users planning over multiple days can successfully view a 1-, 2-, or 3-day total hourly forecast (today only, today plus 1 future day, or today plus 2 future days) and correctly identify sunrise and sunset times for a selected day.
- **SC-003**: In a representative staging environment under typical network conditions (for example, simulated 4G mobile network or equivalent latency constraints), the time from submitting a city search to seeing the initial hourly forecast MUST have a p95 end-to-end latency of 3 seconds or less, as measured by synthetic or automated tests that exercise the `/api/weather/forecast` endpoint and the corresponding frontend flow.
- **SC-004**: Support or feedback channels report a reduction in “cannot tell weather for my trip” complaints for this product area by at least 30% within one release cycle after the feature launches.
- **SC-005**: Error rates for invalid city searches and unavailable forecast data are clearly communicated in the UI, with at least 95% of observed error events resulting in a visible, user-friendly message.

Additionally, the backend SHOULD expose basic metrics for `/api/weather/forecast` (request counts, error rates, and latencies) that can be consumed by the project’s monitoring tools, supporting SC-003 and overall observability requirements.

### Dependencies

- Availability of a weather data provider that can supply hourly forecasts, UV index, wind speed, chance of rain, and sunrise/sunset times for up to 2 days into the future.
- Existing weather search page and current weather display from `specs/001-weather-search` (FR-001 and FR-002 are provided by that feature and reused here).
- Time zone and date handling consistent with the project’s existing weather features.

### Error Model

To support User Story 3 and FR-009, errors are modeled as structured JSON responses consistent with existing `APIError` patterns:

- **Invalid city / location not found**:
	- HTTP 404
	- `code`: for example, `"location_not_found"`
	- UI message: “We couldn’t find that location. Please check the spelling and try again.”

- **Rate-limited request**:
	- HTTP 429
	- `code`: for example, `"rate_limited"`
	- MAY include a `retryAfter` hint (seconds).
	- UI message: “We’re getting a lot of requests right now. Please try again in a moment.”

- **Partial forecast data**:
	- HTTP 200 (successful overall request)
	- Days with missing hours have `isPartial=true`.
	- MAY include an informational `message` field indicating that some hours are missing.
	- UI message (banner or inline note): “Some forecast hours are temporarily unavailable. We’re showing what we have.”

The frontend MUST present distinct user-facing messages for each of these cases and MUST NOT reuse the same generic error text for all.

### Assumptions

- Users are primarily interested in short-range forecasts (up to 3 days), so longer ranges are intentionally out of scope.
- Weather data providers used by the system can reliably deliver hourly forecasts and sunrise/sunset times for the next 2 days for most populated locations.
- Users will tolerate small discrepancies between provider data and other public sources as long as information is consistent and clearly presented.
 - For “today”, hourly values come from the forecast data source rather than extrapolating from a single current-conditions response.
 - If the provider cannot supply a full third day of hourly data, the system shows only the hours returned and indicates that later hours are unavailable.

### Out of Scope

- Forecasts beyond 3 days into the future.
- Severe weather alerts, notifications, or push-based warnings.
- Historical weather data or comparisons with past days.
- Advanced visualization such as radar maps or interactive charts beyond basic hourly lists.

### Constitution Compliance

- [x] Aligns with the project constitution principles (security, API design, observability).
- [x] Security & Resilience considerations noted where relevant.
- [x] No secrets or credentials in the spec.

### Spec-Driven Development Checklist

- [x] Spec contains user stories, acceptance criteria, and testable scenarios.
- [x] Spec will be committed under `specs/002-future-weather-days/spec.md` and referenced by the feature branch/PR.
- [x] Spec avoids implementation details; implementation notes go in a separate file (e.g., `implementation-notes.md`).
