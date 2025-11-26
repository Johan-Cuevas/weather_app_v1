# Tasks — Weather Search (001-weather-search)

**Feature**: Weather Search — Minimal Weather Lookup

Phase 1: Setup

- [ ] T001 Initialize backend skeleton at `backend/cmd/weather-proxy` (create main and module files)
- [ ] T002 [P] Initialize frontend page skeleton at `frontend/src/pages/weather-search` (create route and placeholder component)
- [ ] T003 Update `specs/001-weather-search/quickstart.md` with exact run commands and env var notes

Phase 2: Foundational

- [ ] T004 Create HTTP handler scaffolding from OpenAPI in `backend/internal/handler/weather.go`
- [ ] T005 Implement structured logging plus `/healthz` and `/metrics` in `backend/internal/server/observability.go`
- [ ] T006 [P] Implement in-memory cache and TTL (60s) in `backend/internal/cache/cache.go` and rate-limiting middleware in `backend/internal/middleware/rate_limit.go`

Phase 3: User Stories (priority order)

**User Story 1 — Search city weather (Priority: P1)**

- [ ] T007 [P] [US1] Add `WeatherResult` and `CityQuery` models in `backend/internal/models/weather.go`
- [ ] T008 [US1] Implement `GET /api/weather` handler in `backend/internal/handler/weather.go` wired to the router at `backend/cmd/weather-proxy/main.go`
- [ ] T009 [P] [US1] Implement provider client for WeatherAPI in `backend/internal/provider/weatherapi_client.go` (key from `WEATHERAPI_KEY` env)
- [ ] T010 [P] [US1] Implement frontend page `frontend/src/pages/weather-search/index.tsx` with search input, submit, loading state, and API integration (mockable)
- [ ] T011 [P] [US1] Create frontend result card component `frontend/src/components/WeatherCard.tsx` to render `WeatherResult`
- [ ] T012 [P] [US1] Add backend unit tests for handler and provider mapping in `backend/internal/handler/weather_test.go` and `backend/internal/provider/weatherapi_client_test.go`
- [ ] T013 [P] [US1] Add frontend unit tests for search flow in `frontend/src/pages/weather-search/__tests__/weather-search.test.tsx`
 - [ ] T007 [P] [US1] Add `WeatherResult` and `CityQuery` models in `backend/internal/models/weather.go`
 - [ ] T008 [US1] Implement `GET /api/weather` handler in `backend/internal/handler/weather.go` wired to the router at `backend/cmd/weather-proxy/main.go`
 - [ ] T009 [P] [US1] Implement provider client for WeatherAPI in `backend/internal/provider/weatherapi_client.go` (key from `WEATHERAPI_KEY` env)
 - [ ] T010 [P] [US1] Implement frontend page `frontend/src/pages/weather-search/index.tsx` with search input, submit, loading state, and API integration (mockable)
 - [ ] T011 [P] [US1] Create frontend result card component `frontend/src/components/WeatherCard.tsx` to render `WeatherResult`
 - [ ] T011a [US1] Implement temperature unit toggle component `frontend/src/components/UnitToggle.tsx` (C/F) and style it for the `Weather Search` page
 - [ ] T011b [US1] Persist user's temperature unit preference to `localStorage` and load preference on page init (`frontend/src/lib/userPreferences.ts`)
 - [ ] T011c [US1] Wire `WeatherCard` and search page to read the stored temperature unit and convert display values as needed
 - [ ] T012 [P] [US1] Add backend unit tests for handler and provider mapping in `backend/internal/handler/weather_test.go` and `backend/internal/provider/weatherapi_client_test.go`
 - [ ] T013 [P] [US1] Add frontend unit tests for search flow in `frontend/src/pages/weather-search/__tests__/weather-search.test.tsx`
 - [ ] T013a [US1] Add frontend unit tests for `UnitToggle` and `localStorage` persistence in `frontend/src/pages/weather-search/__tests__/unit-toggle.test.tsx`

**User Story 2 — Handle invalid or unknown city (Priority: P2)**

- [ ] T014 [P] [US2] Implement `ApiError` mapping and types in `backend/internal/errors/apierror.go`
- [ ] T015 [P] [US2] Frontend: show user-facing error states and messages in `frontend/src/pages/weather-search/index.tsx` and `frontend/src/components/ErrorBanner.tsx`
- [ ] T016 [P] [US2] Add tests for backend error mapping in `backend/internal/errors/apierror_test.go`

**User Story 3 — Empty input validation (Priority: P3)**

- [ ] T017 [US3] Implement client-side validation (non-empty, max length 200) in `frontend/src/pages/weather-search/index.tsx` and prevent API call when invalid

Final Phase: Polish & Cross-Cutting Concerns

- [ ] T018 Update `specs/001-weather-search/implementation-notes.md` with provider endpoint details and error mapping examples
- [ ] T019 [P] Add a CI workflow example `/.github/workflows/weather-feature.yml` to run backend tests and frontend unit tests for the feature branch
- [ ] T020 Add README note about observability and suggested production settings in `specs/001-weather-search/quickstart.md`

Dependencies

- Story completion order: [US1] → [US2] → [US3]
- Blockers: `T008` (handler) depends on `T009` (provider client) and `T007` (models) for full integration; frontend (T010/T011) can be developed against mocked responses in parallel.

Parallel execution examples

- Backend provider client (`T009`) and frontend UI components (`T010`, `T011`) — can run in parallel using mocks.
- Cache & rate-limiter implementation (`T006`) can be implemented while handler scaffolding (`T004`) is written.
- Unit tests (`T012`, `T013`, `T016`) can be implemented alongside feature code and run independently.

Independent Test Criteria (per User Story)

- [US1] Independent Test: an HTTP GET to `/api/weather?q=London` (or frontend form submit) returns 200 with `WeatherResult` containing `locationName`, `temperature`, `temperatureUnit`, and `conditionText`. Files: `backend/internal/handler/weather_test.go`, `frontend/src/pages/weather-search/__tests__/weather-search.test.tsx`.
- [US2] Independent Test: provider returns a 404 — backend maps to `ApiError` with `type=city_not_found` and frontend shows a clear error message. Files: `backend/internal/errors/apierror_test.go`, `frontend/src/pages/weather-search/__tests__/weather-search.test.tsx`.
- [US3] Independent Test: submitting empty input shows validation message and no network request is made. Files: `frontend/src/pages/weather-search/__tests__/weather-search.test.tsx`.

Implementation Strategy

- MVP first: focus on completing [US1] (T007–T013) to deliver a working search page and backend proxy. Deliverables for MVP: backend proxy binary, frontend page, short quickstart and basic tests.
- Incremental: after MVP, implement robust error mapping and client UX (US2), then client-side validation (US3).
- Tests: prefer unit tests for models and mappings; add a small integration test that runs the backend against a local mock provider for CI.

Notes

- File paths above are suggestions and are intentionally specific so each task can be implemented by an LLM or engineer without ambiguity.
- If you want, I can now create stub files for the highest-priority tasks (T007–T013) and add example unit tests and a tiny README to make them runnable locally.
