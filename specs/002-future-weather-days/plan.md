## Milestones

- Milestone 1 — Backend hourly forecast API (1–3 days) — 3–4d
- Milestone 2 — Frontend day-range selector and hourly/day UI — 3–4d
- Milestone 3 — Error/edge handling, tests, and UX polish — 2–3d

### Milestone-to-Tasks Mapping

- **Milestone 1 — Backend hourly forecast API (1–3 days)**
  - Covers: Phase 1–2 tasks `T001–T016` in `specs/002-future-weather-days/tasks.md`.

- **Milestone 2 — Frontend day-range selector and hourly/day UI**
  - Covers: Phase 3–4 tasks `T017–T036`.

- **Milestone 3 — Error/edge handling, tests, and UX polish**
  - Covers: Phase 5–6 tasks `T037–T050` (and any follow-up tasks added for validation/telemetry).

## Deliverables

- Updated backend WeatherAPI client and new hourly forecast endpoint(s).
- Updated OpenAPI-style contract at `specs/002-future-weather-days/contracts/forecast-hourly.yaml`, integrated into the project’s primary API documentation (for example, aggregated OpenAPI spec or published API docs).
- Frontend components and pages to select a 1–3 day range and render hourly data.
- Unit/integration tests across backend and frontend for primary flows and errors.
# Implementation Plan: Multi-Day Hourly Weather View

**Branch**: `002-future-weather-days` | **Date**: 2025-11-28 | **Spec**: `specs/002-future-weather-days/spec.md`
**Input**: Feature specification from `/specs/002-future-weather-days/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Extend the existing weather search experience so that, after viewing current conditions for a city, users can request a 1-, 2-, or 3-day total forecast (today plus up to 2 future days) and see hourly data per day (conditions, temperature/feels-like, UV index, wind mph, and chance of rain 0–100) with sunrise/sunset times for each day. The backend will use WeatherAPI's `forecast.json` (e.g. `http://api.weatherapi.com/v1/forecast.json?key={api_key}&q=dallas&days=3&aqi=no&alerts=no`), map the provider response into stable REST contracts, and the Next.js frontend will add UI controls and views to browse this hourly multi-day data.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: Backend: Go (per `backend/go.mod`); Frontend: TypeScript + React + Next.js (per `frontend/package.json`).  
**Primary Dependencies**: WeatherAPI `forecast.json` endpoint; existing Go HTTP client and caching; Next.js/React component stack and `frontend/src/lib/api.ts` for API calls.  
**Storage**: No new persistent storage; relies on existing cache layer in `backend/internal/cache` and in-memory processing.  
**Testing**: Go unit tests for provider/client, models, and handlers; Jest/React Testing Library for frontend components and integration of the new multi-day view.  
**Target Platform**: Web app (Next.js frontend targeting modern browsers; Go backend service on Linux server/AWS).  
**Project Type**: Web (frontend + backend) feature extending existing weather search.  
**Performance Goals**: Per spec SC-003, end-to-end city search to initial hourly forecast ≤ 3s for 95% of requests under typical conditions.  
**Constraints**: Respect WeatherAPI rate limits, avoid unnecessary duplicate calls (cache by city+days), keep backend p95 latency low (<< 1s) for forecast requests, and keep UI rendering smooth on mobile.  
**Scale/Scope**: Short-range (up to 3 days) forecasts, single feature within existing app; no changes to long-range forecasting or historical data.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Web Stack & Tooling**: Plan stays within mandated stack (Go backend with REST APIs; Next.js + React + TypeScript frontend). No new languages/frameworks introduced.
- **Security & Resilience**: All WeatherAPI calls remain server-side; API keys are injected via environment variables (no secrets in repo). Inputs (city name, day count) are validated and sanitized at the backend boundary, and existing rate-limiting middleware continues to protect public endpoints.
- **API Design & Data Integrity**: New hourly forecast endpoint will be RESTful, documented via OpenAPI under `specs/002-future-weather-days/contracts/`, and designed to be backwards compatible with existing clients (additive feature). JSON error shapes will reuse existing `internal/errors` patterns.
- **Observability & Performance**: Backend will log structured request/response metadata (excluding secrets), include basic timing metrics (for example, `forecast_request_latency_ms`, `forecast_error_rate`, `forecast_cache_hit_ratio`), and reuse caching for WeatherAPI responses. The feature will respect SC-003 (≤3s perceived load) using caching and avoiding over-fetching.
- **Spec-Driven Development**: This plan is derived from `specs/002-future-weather-days/spec.md`, which includes user stories, acceptance criteria, and success metrics. All implementation tasks trace back to FR-001–FR-011 and SC-001–SC-005.

At this stage, there are no known constitution violations; no entries are required in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
backend/
├── cmd/
│   └── weather-proxy/
│       └── main.go               # HTTP server entrypoint
├── internal/
│   ├── cache/                    # Caching of provider responses
│   ├── errors/                   # API error models and helpers
│   ├── handler/
│   │   └── weather.go            # Weather HTTP handlers (to extend)
│   ├── middleware/
│   │   ├── cors.go
│   │   └── rate_limit.go
│   ├── models/
│   │   └── weather.go            # Domain models for weather data
│   ├── provider/
│   │   └── weatherapi_client.go  # WeatherAPI integration (to extend for multi-day)
│   └── server/
│       └── observability.go      # Logging/metrics helpers

frontend/
├── src/
│   ├── components/
│   │   ├── WeatherCard.tsx       # Current weather display
│   │   ├── UnitToggle.tsx
│   │   └── ErrorBanner.tsx
│   ├── lib/
│   │   ├── api.ts                # Client for backend weather API (to extend)
│   │   └── userPreferences.ts
│   └── pages/
│       ├── index.tsx
│       └── weather-search/
│           └── index.tsx         # Main weather search page (to extend)
└── __tests__/
    ├── unit-toggle.test.tsx
    └── weather-search.test.tsx   # UI flow tests (to extend for multi-day)
```

**Structure Decision**: Use the existing `backend/internal/{models,provider,handler}` and `frontend/src/{lib,components,pages}` structure. The feature adds new types and methods in `backend/internal/models/weather.go` and `backend/internal/provider/weatherapi_client.go`, augments handlers in `backend/internal/handler/weather.go`, and extends the frontend search page, components, and `frontend/src/lib/api.ts` to request and render the multi-day hourly forecasts.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
