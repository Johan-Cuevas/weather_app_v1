# Research: Auto-select Current Day Weather

## Overview

This document captures research and decisions for implementing auto-selection of the current-day forecast for a searched location, building on existing WeatherAPI usage and the weather search/future days features.

## Unknowns & Questions (from Technical Context)

All core technologies and stack choices are known from the constitution and existing repo:
- Frontend: Next.js + React + TypeScript
- Backend: Go service `weather-proxy` using WeatherAPI
- Testing: Jest/RTL for frontend, Go tests for backend

No remaining NEEDS CLARIFICATION markers for core stack; research focuses on behavior and data mapping.

## WeatherAPI Forecast Shape

- The existing project already integrates WeatherAPI for current and forecast data (`backend/internal/provider/weatherapi_client.go`).
- WeatherAPI's forecast API returns an array of forecast days with local dates for the requested location.
- Each forecast day typically includes:
  - `date` (string, local date)
  - `day` summary (high/low temps, condition text/icon)
  - `astro` and `hour` arrays (for hourly data) when requested.

**Decision**: For the purpose of this feature, we treat each forecast day as a single "Forecast Day" entity keyed by its calendar date in the location's local timezone.

## Determining "Current Day" for a Location

### Options Considered

1. **Use server-side `location.localtime` from WeatherAPI**
   - Map `location.localtime` to a local calendar date and select the forecast day with matching `date`.
2. **Compute location local date in frontend using timezone offset**
   - Use JavaScript `Date` and timezone utilities, based on offset information from the API.
3. **Assume first forecast day is current day**
   - Simplest but fails for partial forecasts or off-by-one edge cases.

### Decision

- **Decision**: Prefer server-provided local date/time for the location (e.g., `location.localtime` from WeatherAPI) and map it to the forecast day with a matching `date` field.
- **Rationale**: Keeps timezone logic centralized and consistent with the provider; reduces complexity in the frontend.
- **Alternatives considered**:
  - Client-side timezone calculations could work but add complexity and risk inconsistencies with the provider.
  - Always using the first forecast day ignores nuances in partial forecasts and special cases.

## Handling Multiple Overlapping Forecast Entries (FR-009)

In some data shapes, there could be multiple entries that might overlap the current calendar day.

- For daily forecasts from WeatherAPI, the primary shape is one entry per calendar day, so conflicts are unlikely.
- However, FR-009 requires behavior when multiple forecast entries could represent the current day.

**Decision**:
- When more than one candidate Forecast Day or time range overlaps the location's current calendar day:
  - Compute overlap in hours between each entry's time range and the location's current calendar day (00:00–23:59 local).
  - Select the entry with the largest overlap.
  - If there is a tie, select the entry with the earliest start time.

**Rationale**:
- Aligns directly with FR-009 and ensures deterministic selection.

## Default Selection When No Clear Current-Day Entry Exists (FR-005)

### Options Considered

1. **First available forecast entry**
2. **Nearest future entry**
3. **Nearest past entry**

**Decision**:
- Select the **first available forecast day** in the list when no entry matches the current calendar day or when forecast data is partial.
- **Rationale**: Simple, deterministic, and easy for users to understand; aligns with spec wording.
- **Alternatives**: Nearest future or past entries add complexity without significant user benefit in most cases.

## Preserving Manual Selection (FR-003, FR-004, FR-008)

- After the initial auto-select on a successful search, the frontend must treat any user click/tap on another day as the new selected state.
- Subsequent rerenders (e.g., due to unit toggle changes or layout changes) must not override the manually selected day unless a **new search** is performed.

**Decision**:
- Maintain a `selectedDayId`/`selectedDate` state in the weather search page that is:
  - Set by auto-select exactly once per successful search result payload.
  - Overridden only by explicit user interactions (click/tap on a forecast day) or when a new search result arrives.
- Track a search context identifier or compare the latest search result object to avoid race conditions.

**Rationale**:
- Clean separation between system default behavior and user choice, matching FR-003 and FR-004.

## Handling Concurrent Searches and Race Conditions (FR-006, FR-008)

- A new search can be triggered while a previous search is still loading.
- We must ensure auto-selection only applies to the **latest** search result.

**Decision**:
- Associate each search request with a monotonically increasing `requestId` (or reuse existing fetch abstraction if present).
- Only apply auto-selection when the response corresponds to the latest `requestId` known to the UI.
- Ignore or discard selection-side effects from earlier, now-stale responses.

**Rationale**:
- Directly satisfies FR-008 and avoids confusing flickers or incorrect selections.

## Frontend Integration Points

- `frontend/src/pages/weather-search/index.tsx` is responsible for orchestrating the search and displaying results.
- `frontend/src/components/WeatherCard.tsx` and `WeatherDayForecast.tsx` handle current conditions and daily forecasts.

**Decision**:
- Implement selection state and auto-select logic at the page/container level (`weather-search` page) and pass `selectedDay` and `onSelectDay` props to components.
- Ensure `WeatherDayForecast` supports a "selected" visual state based on props and does not make autonomous selection decisions.

## Observability & Testing

- Add or extend Jest tests in `frontend/src/__tests__/weather-search.test.tsx` to cover:
  - Auto-selection of current day after a search.
  - Respecting manual selection.
  - Handling of single-day forecasts and missing/partial data.
  - Ignoring stale search responses.
- For backend, ensure any date/time mapping logic (if on server) has corresponding Go unit tests.

## Summary of Key Decisions

- Use WeatherAPI-provided local time/date to determine the current calendar day for the location.
- Map current calendar day to forecast entries by date; if multiple entries can apply, use maximum overlap/earliest start.
- Fallback to first available forecast day when no exact current-day entry exists.
- Manage selection state in the frontend at the page level with clear separation between auto-select and manual selection.
- Guard against race conditions by tying selection updates to the latest search context.
