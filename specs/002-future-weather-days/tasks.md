# Tasks: 002-future-weather-days – Multi-day Hourly Weather View

**Input**: Design documents from `specs/002-future-weather-days/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/forecast-hourly.yaml`

**Tests**: This feature expects backend and frontend unit/integration tests as called out below.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- All tasks include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Ensure routing and configuration are ready for the new forecast feature.

- [x] T001 Ensure forecast contract file matches intended API response in `specs/002-future-weather-days/contracts/forecast-hourly.yaml`
- [x] T002 Wire forecast endpoint path `/api/weather/forecast` into HTTP server/router in `backend/cmd/weather-proxy/main.go`
- [x] T003 Verify WeatherAPI config and environment variables support `forecast.json` usage in `backend/internal/provider/weatherapi_client.go`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core backend models, provider logic, and handlers that all user stories depend on.

- [x] T004 Define `Location`, `DailyForecast`, and `HourlyForecast` structs for multi-day forecasts in `backend/internal/models/weather.go`
- [x] T005 Add helper to clamp chance-of-rain values to 0–100 range in `backend/internal/models/weather.go`
- [x] T006 Implement forecast response DTO (location + days + maxDays + message) in `backend/internal/models/weather.go`
- [x] T007 Extend WeatherAPI client to call `forecast.json` with `days` parameter (1–3) in `backend/internal/provider/weatherapi_client.go`
- [x] T008 Map WeatherAPI `location`, `forecastday`, `hour`, and `astro` fields into new forecast models in `backend/internal/provider/weatherapi_client.go`
- [x] T009 Add unit tests for WeatherAPI forecast mapping (days=1–3, partial day, clamped chanceOfRain) in `backend/internal/provider/weatherapi_client_test.go`
- [x] T010 Implement new forecast handler that uses provider + models and returns forecast JSON in `backend/internal/handler/weather.go`
- [x] T011 Wire forecast handler function to `/api/weather/forecast` route registration in `backend/internal/handler/weather.go`
- [x] T012 Add Go unit tests for forecast handler success and error cases (400, 404, 429, 500) in `backend/internal/handler/weather_test.go`
- [x] T013 Integrate new forecast error codes with existing `APIError` patterns in `backend/internal/errors/apierror.go`
- [x] T014 Add tests for new forecast-related error codes and messages in `backend/internal/errors/apierror_test.go`
- [x] T015 Add caching for forecast responses keyed by `city+days` in `backend/internal/cache/cache.go`
- [x] T016 Verify rate-limit middleware covers `/api/weather/forecast` path in `backend/internal/middleware/rate_limit.go`

**Checkpoint**: Backend foundation ready – user story implementation can now begin.

---

## Phase 3: User Story 1 – Today's Hourly Forecast (Priority: P1) 🎯 MVP

**Goal**: After searching for a city, a user can choose a 1-day forecast and see today's hourly weather (including UV, wind mph, chance of rain, and sunrise/sunset) in the location's local time.

**Independent Test**: Search for a valid city, select 1-day forecast, and verify that all required hourly fields for today plus sunrise/sunset are displayed and correct.

### Implementation for User Story 1

- [x] T017 [US1] Extend frontend API client to call `/api/weather/forecast?city={city}&days=1` and parse forecast response in `frontend/src/lib/api.ts`
- [x] T018 [US1] Add TypeScript interfaces for `Location`, `DailyForecast`, and `HourlyForecast` that mirror backend contract in `frontend/src/lib/api.ts`
- [x] T019 [US1] Update weather search page to track selected forecast `days` state (initially none) in `frontend/src/pages/weather-search/index.tsx`
- [x] T020 [P] [US1] Add 1-day forecast selection control (button/toggle) under current weather section in `frontend/src/pages/weather-search/index.tsx`
- [x] T021 [US1] Trigger forecast fetch for `days=1` after current weather loads and user selects 1-day option in `frontend/src/pages/weather-search/index.tsx`
- [x] T022 [P] [US1] Create reusable component to render a single day's hourly forecast with sunrise/sunset and location-local times in `frontend/src/components/WeatherDayForecast.tsx`
- [x] T023 [US1] Render today's hourly forecast beneath the current weather card when 1-day forecast data is available in `frontend/src/pages/weather-search/index.tsx`
- [x] T024 [US1] Ensure each hourly entry shows condition, temperature/feels-like, UV index, wind mph, and chance of rain (0–100) displayed as a whole-number percentage (including correct handling of 0% and 100%) in `frontend/src/components/WeatherDayForecast.tsx`
- [x] T025 [US1] Show a label indicating times are in the searched location's local time zone in `frontend/src/components/WeatherDayForecast.tsx`
- [x] T026 [US1] Add Jest tests for 1-day forecast fetch and render path for a valid city in `frontend/src/__tests__/weather-search.test.tsx`, including assertions that chance-of-rain values at 0 and 100 are clamped and rendered correctly and that the time-label indicates the searched location's local time zone.

**Checkpoint**: User Story 1 independently testable end-to-end.

---

## Phase 4: User Story 2 – 1–3 Day Hourly Range (Priority: P2)

**Goal**: Users can select 1, 2, or 3 total days (today plus up to 2 future days) and see separate daily sections with hourly forecasts and sunrise/sunset per day; requests above 3 days are clamped with a clear message.

**Independent Test**: For a valid city, select 2- and 3-day options and verify separate day groupings, correct dates and sunrise/sunset per day, and visible indication when a requested range is clamped to 3 days.

### Implementation for User Story 2

- [x] T027 [US2] Extend backend forecast handler to accept and validate `days` query param (default 1, min 1, max 3, clamp >3) in `backend/internal/handler/weather.go`
- [x] T028 [US2] Include `maxDays` and optional `message` fields in forecast JSON when a requested range is clamped in `backend/internal/handler/weather.go`
- [x] T029 [US2] Add handler tests for days=1,2,3 and clamped >3 behavior in `backend/internal/handler/weather_test.go`
- [x] T030 [US2] Update frontend API helper to accept a `days` argument (1–3) when requesting forecast in `frontend/src/lib/api.ts`
- [x] T031 [P] [US2] Extend day-range selector UI to support 1-, 2-, and 3-day options in `frontend/src/pages/weather-search/index.tsx`
- [x] T032 [US2] Render multiple `DailyForecast` sections (today + future days) using the day component in `frontend/src/pages/weather-search/index.tsx`
- [x] T033 [US2] Ensure each day section shows its own sunrise and sunset values (no cross-day reuse) in `frontend/src/components/WeatherDayForecast.tsx`
- [x] T034 [US2] Display any clamping/info message from the backend (e.g., max 3 days) near the day selector in `frontend/src/pages/weather-search/index.tsx`
- [x] T035 [US2] Add Jest tests covering 2-day and 3-day selections and verifying daily group boundaries, sunrise/sunset per day, and that the time-label and displayed hours reflect the searched location's local time zone in `frontend/src/__tests__/weather-search.test.tsx`
- [x] T036 [US2] Add Go test validating that time zone-based grouping uses `forecastday.date` and `location.tz_id` for day boundaries in `backend/internal/provider/weatherapi_client_test.go`

**Checkpoint**: User Stories 1 and 2 both independently functional and testable.

---

## Phase 5: User Story 3 – Errors, Missing Data, and Rate Limits (Priority: P3)

**Goal**: Users receive clear feedback when cities are invalid, forecasts are partially unavailable, or requests are rate-limited, without breaking the primary search and forecast flow.

**Independent Test**: Use invalid city and simulated partial/missing data and rate-limit responses to verify that appropriate UI messages are shown while the app remains usable.

### Implementation for User Story 3

- [x] T037 [US3] Map WeatherAPI location-not-found and similar errors to 404 `APIError` codes suitable for frontend display in `backend/internal/errors/apierror.go`
- [x] T038 [US3] Map WeatherAPI or internal rate-limit conditions to 429 responses with structured error bodies in `backend/internal/errors/apierror.go`
- [x] T039 [US3] When a day has fewer than 24 hours, set `isPartial=true` and propagate this flag in the forecast response in `backend/internal/provider/weatherapi_client.go`
- [x] T040 [US3] Add Go tests verifying `isPartial` behavior for days with fewer than 24 hourly entries in `backend/internal/provider/weatherapi_client_test.go`
- [x] T041 [US3] Surface distinct UI messages for invalid city, partial forecast, and rate-limit errors (aligned with `location_not_found`, `rate_limited`, and `isPartial` error cases) using `ErrorBanner` in `frontend/src/components/ErrorBanner.tsx`
- [x] T042 [US3] Wire forecast-related error states into the weather search page so banners appear near search and results in `frontend/src/pages/weather-search/index.tsx`
- [x] T043 [US3] Add Jest tests for invalid city, partial data (`isPartial=true`), and rate-limited forecast responses in `frontend/src/__tests__/weather-search.test.tsx`, verifying that each case shows the correct, distinct error message as defined in the Error Model.

**Additional Edge Case Tasks (derived from Edge Cases and FR-011/FR-012)**

- [x] T052 [US1][US2] Add backend tests covering timezone edge cases around midnight and extreme `location.tz_id` offsets, ensuring that "today" is interpreted using the searched location's local date and that day boundaries align to `location.tz_id` in `backend/internal/provider/weatherapi_client_test.go`.
- [x] T053 [US1][US2] Add frontend tests ensuring that forecast times are labeled as local to the searched location (for example, "Times shown in local time for {city}, {tz_id}") and that near-midnight scenarios still show only the remaining hours for the current local day in `frontend/src/__tests__/weather-search.test.tsx`.
- [x] T054 [US3] Implement sunrise/sunset fallback behavior when those values are missing for a given day (for example, showing "Sunrise/sunset not available") in `backend/internal/provider/weatherapi_client.go` and `frontend/src/components/WeatherDayForecast.tsx`.
- [x] T055 [US3] Add Jest and Go tests verifying that days with missing sunrise/sunset values still return hourly data and display the fallback label instead of blank or misleading values in `backend/internal/provider/weatherapi_client_test.go` and `frontend/src/__tests__/weather-search.test.tsx`.

**Checkpoint**: All three user stories independently functional and resilient.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Observability, performance, responsiveness, and documentation.

- [x] T044 Add logging and basic timing metrics around forecast provider call (including `city`, `days`, and partial flags) in `backend/internal/server/observability.go`
- [x] T045 Ensure forecast endpoint is covered by existing CORS configuration in `backend/internal/middleware/cors.go`
- [x] T046 Review and adjust backend caching TTL for forecast responses to balance freshness and rate-limit protection in `backend/internal/cache/cache.go`
- [x] T047 Ensure hourly forecast UI is usable on small screens (scrolling and spacing) in `frontend/src/components/WeatherDayForecast.tsx`
- [x] T048 Run backend and frontend test suites and record quick verification steps in `specs/002-future-weather-days/quickstart.md`
- [x] T049 Update high-level feature summary to include `/api/weather/forecast` and multi-day UI behavior in `IMPLEMENTATION_SUMMARY.md`
- [x] T050 Align `specs/002-future-weather-days/spec.md`, `specs/002-future-weather-days/plan.md`, and `specs/002-future-weather-days/tasks.md` with final implementation details
- [x] T051 Confirm existing current-weather flow still works with forecast changes (search -> current -> forecast) via regression tests in `frontend/src/__tests__/weather-search.test.tsx`

**Constitution & Spec-Driven Compliance**

- [ ] T056 Add a lightweight "Spec & Constitution Compliance" checklist to the project's PR template (or contribution guide) requiring authors to confirm that: (a) a spec exists under `specs/` for the feature, (b) `plan.md` and `tasks.md` are in sync with `spec.md`, and (c) any changes impacting security, observability, or API contracts reference the relevant constitution sections.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 – Setup**: No dependencies – can start immediately.
- **Phase 2 – Foundational**: Depends on Phase 1 – blocks all user stories.
- **Phase 3 – User Story 1 (P1)**: Depends on Phase 2.
- **Phase 4 – User Story 2 (P2)**: Depends on Phase 2; may reuse components from US1 but should remain independently testable.
- **Phase 5 – User Story 3 (P3)**: Depends on Phase 2; integrates with prior stories but keeps its error flows independently testable.
- **Phase 6 – Polish**: Depends on desired user stories being complete.

### Parallel Opportunities

- Tasks marked `[P]` can run in parallel with other non-conflicting tasks.
- Backend provider/handler work (T007–T012) can proceed in parallel with initial frontend typing and component scaffolding (T018, T022).
- Once contracts are stable, backend tests (T009, T012, T029, T036, T040) and frontend Jest tests (T026, T035, T043) can be developed in parallel.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup).
2. Complete Phase 2 (Foundational backend work).
3. Complete Phase 3 (User Story 1 – today's hourly forecast).
4. Validate end-to-end via manual run and Jest/Go tests.

### Incremental Delivery

1. Ship MVP (User Story 1) once stable.
2. Add User Story 2 (multi-day range) and validate independently.
3. Add User Story 3 (errors and partial data) and validate independently.
4. Apply Phase 6 polish tasks as a final hardening pass.

---

## Summary

| Phase | Total | Completed | Remaining |
|-------|-------|-----------|-----------|
| Phase 1: Setup | 3 | 3 | 0 |
| Phase 2: Foundational | 13 | 13 | 0 |
| Phase 3: User Story 1 | 10 | 10 | 0 |
| Phase 4: User Story 2 | 10 | 10 | 0 |
| Phase 5: User Story 3 | 11 | 11 | 0 |
| Phase 6: Polish | 9 | 8 | 1 |
| **Total** | **56** | **55** | **1** |

**Status**: Feature implementation complete. Only T056 (PR template compliance checklist) remains as optional process documentation.
