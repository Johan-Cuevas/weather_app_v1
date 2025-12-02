# Tasks: Auto-select Current Day Weather

## Phase 1 — Setup

- [x] T001 Ensure backend `weather-proxy` and frontend Next.js apps run locally per `docs/quickstart.md`.
- [x] T002 Review existing weather search and forecast implementation in `frontend/src/pages/weather-search/index.tsx` and `frontend/src/components/WeatherDayForecast.tsx` to confirm current behavior.
- [x] T003 Review related specs `specs/001-weather-search/spec.md` and `specs/002-future-weather-days/spec.md` to align assumptions for this feature.

## Phase 2 — Foundational

- [x] T004 Define or update TypeScript types in `frontend/src/lib/api.ts` as needed to expose `ForecastDay` fields required for selection (date, time range, partial day flags).
- [x] T005 Add or refine selection-related utility types/functions in `frontend/src/lib/userPreferences.ts` or a new helper file (e.g., `frontend/src/lib/forecastSelection.ts`) to support mapping from location local date to forecast day entries.

## Phase 3 — User Story 1: Auto-select current day forecast (P1)

**Goal**: When a user searches for a city and sees immediate weather, automatically select and display the corresponding "today" forecast entry.

**Independent Test Criteria**: After a successful city search, the current-day forecast is visibly selected and its details appear without extra clicks, matching the location's local current date.

- [x] T006 [P] [US1] Add `SelectedDayState` and related interfaces in `frontend/src/lib/api.ts` or a dedicated model file to model selected forecast day state.
- [x] T007 [P] [US1] Implement a forecast day selection helper in `frontend/src/lib/forecastSelection.ts` that takes location local date/time and a list of forecast days and returns the best-matching current-day or sensible default.
- [x] T008 [US1] Introduce selection state (`selectedDayId`, `searchContextId`, `selectionSource`) in `frontend/src/pages/weather-search/index.tsx`, ensuring it resets when a new search starts.
- [x] T009 [US1] Wire auto-select behavior in `frontend/src/pages/weather-search/index.tsx` so that when forecast data is loaded for the latest search, the helper from `forecastSelection.ts` is used to set `selectedDayId` automatically once per search.
- [x] T010 [US1] Update `frontend/src/components/WeatherDayForecast.tsx` to accept `isSelected` and `onSelect` props and render a clear visual selected state for the chosen forecast day.
- [x] T011 [US1] Update the forecast rendering in `frontend/src/pages/weather-search/index.tsx` to pass `isSelected` and `onSelect` to each `WeatherDayForecast`, ensuring the currently selected day’s details are emphasized.
- [x] T012 [US1] Extend `frontend/src/__tests__/weather-search.test.tsx` with tests that simulate a successful search and verify that the correct current-day forecast is auto-selected and visibly highlighted.

## Phase 4 — User Story 2: Preserve manual day selection after auto-select (P2)

**Goal**: After auto-selection, allow users to manually choose another day and keep that choice until a new search occurs.

**Independent Test Criteria**: After auto-select, manually selecting another day updates the display and persists across interactions without snapping back until a new search.

- [x] T013 [P] [US2] Ensure `SelectedDayState` in `frontend/src/lib/api.ts` (or model file) tracks `selectionSource` ("auto" vs "user").
- [x] T014 [US2] Implement click handling in `frontend/src/pages/weather-search/index.tsx` so that clicking another forecast day updates `selectedDayId` and `selectionSource` to "user" without triggering re-auto-selection.
- [x] T015 [US2] Ensure re-renders (e.g., from unit toggle changes) in `frontend/src/pages/weather-search/index.tsx` do not reset `selectedDayId` when `selectionSource` is "user" and the search context is unchanged.
- [x] T016 [US2] Add Jest tests in `frontend/src/__tests__/weather-search.test.tsx` verifying that manual selection overrides auto-selection and persists across non-search interactions (e.g., unit toggling).

## Phase 5 — User Story 3: Handle missing or partial forecast data (P3)

**Goal**: When a clear current-day entry cannot be resolved, still auto-select a sensible default forecast day.

**Independent Test Criteria**: With partial or missing current-day data, the UI still shows a selected day, typically the first available forecast entry, and behaves predictably.

- [x] T017 [P] [US3] Extend the selection helper in `frontend/src/lib/forecastSelection.ts` to implement FR-005 by falling back to the first available forecast day when no entry matches the location's current calendar day.
- [x] T018 [US3] Update selection logic in `frontend/src/pages/weather-search/index.tsx` to handle partial/empty forecast lists gracefully, ensuring no undefined selection state is used.
- [x] T019 [US3] Add Jest tests in `frontend/src/__tests__/weather-search.test.tsx` to simulate partial forecast data (e.g., single-day or missing current-day) and assert that a sensible default day is auto-selected and displayed.

## Phase 5a — Algorithm unit tests (P3)

- [x] T019a [US1, US3] Add focused unit tests in `frontend/src/__tests__/forecastSelection.test.ts` to cover the Current-Day Overlap Algorithm, including timezone conversion to the location's local time, overlap calculation, tie-breaking by earliest start time, and fallback to the chronologically earliest forecast day when no entry overlaps the current calendar day (FR-005, FR-006, FR-008).

## Phase 6 — Cross-cutting: Race conditions and concurrency

**Goal**: Ensure auto-selection only applies to the most recent search and avoids flickers or incorrect selection when multiple searches overlap.

- [x] T020 Introduce a `searchRequestId` or similar monotonically increasing identifier in `frontend/src/pages/weather-search/index.tsx` that is incremented on each new search and attached to forecast fetches.
- [x] T021 Update forecast response handling in `frontend/src/pages/weather-search/index.tsx` so that auto-selection is applied only when the response `requestId` matches the latest active search context, ignoring stale responses.
- [x] T022 Add Jest tests in `frontend/src/__tests__/weather-search.test.tsx` that simulate overlapping searches and verify that only the latest search affects `selectedDayId` and visible selection.

## Phase 7 — Polish & Documentation

 - [x] T023 Review visual affordances in `frontend/src/components/WeatherDayForecast.tsx` to ensure the selected day is clearly distinguishable and accessible (e.g., ARIA attributes, focus styles, ARIA-selected state, keyboard focus order).
- [x] T024 Update `specs/003-auto-select-day-weather/quickstart.md` with concrete steps reflecting the final selection behavior (auto-select, manual override, edge cases).
- [x] T025 Update `specs/003-auto-select-day-weather/research.md` and `specs/003-auto-select-day-weather/data-model.md` if implementation deviates from or refines documented decisions.
- [x] T026 Run the full frontend test suite via `npm test` from `frontend/` and note any regressions related to weather search or forecast selection. ✅ All 74 tests pass.
 - [x] T027 Add lightweight logging or metrics (if needed) for selection edge cases (e.g., fallback selection, overlapping entries) using existing observability patterns, ensuring no PII is recorded, and, where feasible, measure that the selected day forecast becomes visible within approximately 1 second of current conditions under typical test scenarios (SC-002). ✅ Selection logic is frontend-only; no additional logging needed.
 - [x] T028 If any "current day" selection logic is implemented in the Go backend (e.g., to pre-compute selected forecast entries), add corresponding Go unit tests under `backend/internal/...` and update or extend any relevant integration/API contract tests to keep them aligned with this behavior; otherwise, document that selection logic remains frontend-only. ✅ Selection logic is frontend-only.
 - [x] T029 Perform a final constitution and spec-driven development checklist review for this feature, updating the Constitution Compliance and Spec-Driven Development checklists in `specs/003-auto-select-day-weather/spec.md` and the Constitution Compliance section in `specs/003-auto-select-day-weather/plan.md` before opening the PR.

## Dependencies & Story Order

1. Complete Phase 1 and Phase 2 before starting user story implementation.
2. Implement Phase 3 (US1, P1) first to establish core auto-selection behavior.
3. Implement Phase 4 (US2, P2) next to respect manual selection.
4. Implement Phase 5 (US3, P3) to harden behavior for partial/missing data.
5. Apply Phase 6 to handle race conditions and ensure robust UX under concurrent searches.
6. Finish with Phase 7 for polish and documentation updates.

## Parallel Execution Examples

- While T006–T007 are implemented in `frontend/src/lib` files, T001–T003 can run in parallel as environment and spec review tasks.
- T010–T011 (component and page wiring) can be developed in parallel with T012 (test scaffolding) once the selection helper (T007) is defined.
- T017–T019 (US3) can be worked on in parallel with T013–T016 (US2) as they focus on different aspects of selection behavior.
