# Plan Template

<!-- High-level plan for executing a feature or project milestone. Focus on sequence, owners, and measurable milestones. -->

# Title

Auto-select Current Day Weather

# Overview

Plan to implement auto-selection of the current-day forecast in the existing weather search experience, ensuring that when users search for a city they immediately see both current conditions and a clearly highlighted forecast day for the searched location's current calendar date.

# Milestones

- Milestone 1 — Finalize research & design for auto-select behavior (mapping current day to forecast entries, edge cases) — 2025-12-02
- Milestone 2 — Implement frontend selection logic and UI state management for auto-select and manual override — 2025-12-06
- Milestone 3 — Add/update backend and API contract documentation if needed, plus tests for forecast shape assumptions — 2025-12-08
- Milestone 4 — Complete end-to-end tests, update docs/quickstart, and prepare PR referencing spec `specs/003-auto-select-day-weather/spec.md` — 2025-12-10

# Deliverables

- Updated `specs/003-auto-select-day-weather/research.md` capturing decisions for determining "current day" and mapping to forecast entries.
- Updated `specs/003-auto-select-day-weather/data-model.md` describing Forecast Day and Selected Day State for this feature.
- Confirmation that existing OpenAPI contracts under `specs/002-future-weather-days/contracts/` remain valid for this feature; no new contracts are expected for auto-selection behavior.
- Updated frontend components and tests to support auto-selection and manual override of forecast days.
- Quickstart documentation in `specs/003-auto-select-day-weather/quickstart.md` explaining how to test and demo the feature.

# Tasks

| ID | Task | Owner | Estimate |
|----|------|-------|----------|
| 1  | Complete Phase 0 research and finalize `research.md` | @dev | 1d |
| 2  | Define data model and update `data-model.md` | @dev | 1d |
| 3  | Update or confirm API contracts for forecast data usage | @dev | 1d |
| 4  | Implement frontend auto-select logic and state handling | @dev | 2d |
| 5  | Add/update unit and integration tests for selection behavior | @dev | 2d |
| 6  | Update quickstart docs and run through acceptance scenarios | @dev | 1d |

# Timeline

Phase 0 (Research) precedes design and implementation and should complete before coding begins. Phase 1 (Design & Contracts) runs next to lock down data models and API usage. Implementation and testing follow once contracts and models are stable, with docs and PR preparation as the final steps.

# Risks & Mitigations

- Risk: Incorrect mapping between location local time and forecast entries could lead to wrong day being auto-selected.
  - Mitigation: Clearly define mapping rules in `research.md`, add unit tests for date/time mapping and overlapping intervals.
- Risk: Auto-select behavior could override user manual selection unexpectedly.
  - Mitigation: Ensure state management explicitly respects manual selection after initial auto-select, with tests for repeat searches.
- Risk: Inconsistent forecast data shapes from WeatherAPI could break assumptions.
  - Mitigation: Document assumptions in contracts/data-model, add defensive guards and tests for partial/missing data.

# Dependencies

- Existing weather search and forecast features defined in `specs/001-weather-search` and `specs/002-future-weather-days`.
- WeatherAPI data structures as currently consumed by the backend.
- Existing frontend Next.js/React/TypeScript setup and test tooling (Jest/React Testing Library).

# Constitution Compliance

- [x] User-Centric Simplicity: reduces steps to see today's forecast and clarifies which day is shown by default.
- [x] Web Stack & Tooling: stays within mandated Go backend and Next.js/React/TypeScript frontend using existing WeatherAPI integration.
- [x] Security & Resilience: introduces no new inputs or secrets; continues to rely on existing validated search and rate limiting.
- [x] API Design & Data Integrity: reuses existing forecast APIs; any shape assumptions or changes will be documented via existing OpenAPI contracts if needed.
- [x] Observability & Performance: leverages existing logging/metrics patterns; work will validate that auto-selection behavior meets SC-002 performance expectations.

# Spec-Driven Development Checklist

- [x] Associated spec exists in `specs/003-auto-select-day-weather/spec.md`.
- [x] Plan references acceptance criteria and functional requirements from the spec for auto-selection, manual override, and edge cases.

# Notes

Implementation must reuse existing technologies (Go backend, Next.js/React/TypeScript frontend, WeatherAPI) and respect the existing project layout under `backend/` and `frontend/`. This plan covers Phases 0 and 1 of `/speckit.plan`; detailed task breakdown for coding will be captured separately in `tasks.md` via `/speckit.tasks`.
# Implementation Plan: Auto-select Current Day Weather

**Branch**: `003-auto-select-day-weather` | **Date**: 2025-11-29 | **Spec**: `specs/003-auto-select-day-weather/spec.md`
**Input**: Feature specification from `/specs/003-auto-select-day-weather/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Enable the weather search experience to automatically select and highlight the forecast entry corresponding to the searched location's current calendar day whenever a successful city search returns forecast data. The system should default to a sensible day when an exact current-day entry is unavailable and must respect a user's manual day selection until a new search is performed. The technical approach will rely on existing WeatherAPI-based forecast data, frontend state management in the Next.js/React app, and test-driven refinements guided by `research.md`.

## Technical Context

**Language/Version**: Frontend: TypeScript (Next.js/React); Backend: Go (per `backend/go.mod`).  
**Primary Dependencies**: Frontend: Next.js, React, Jest/React Testing Library; Backend: Go standard library, WeatherAPI client in `backend/internal/provider`.  
**Storage**: PostgreSQL exists for broader app; this feature primarily reads forecast data from WeatherAPI via backend, no new storage.  
**Testing**: Frontend Jest tests in `frontend/src/__tests__`; Go unit tests under `backend/internal/...` (e.g., models/handler/provider).  
**Target Platform**: Web application (Next.js frontend + Go backend) deployed per existing project standards.  
**Project Type**: Web (frontend + backend).  
**Performance Goals**: Maintain responsive UX so that auto-selected day appears within ~1 second of current conditions for typical searches (aligned with SC-002).  
**Constraints**: Respect WeatherAPI rate limits, avoid expensive recomputation on every render; keep selection logic lightweight on the client.  
**Scale/Scope**: Feature is scoped to the weather search and multi-day forecast components for a single-user-per-session web app.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- User-Centric Simplicity: This feature reduces clicks by auto-selecting the relevant forecast day and clarifies which day is being shown.
- Web Stack & Tooling: Plan stays within mandated stack (Next.js/React/TypeScript frontend, Go backend, WeatherAPI) with no new core technologies.
- Security & Resilience: No new external services; continue to validate and sanitize search inputs on the backend and respect WeatherAPI limits.
- API Design & Data Integrity: Any changes involving forecast shape will be documented via existing OpenAPI contracts; no breaking API changes expected.
- Observability & Performance: If new behavior requires additional logging or metrics (e.g., selection edge cases), they will be added using existing observability patterns, and auto-selection performance will be validated against SC-002 in the spec.

Gate Status (pre-Phase 0): PASSED — no constitution violations anticipated for research and design.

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
├── internal/
│   ├── cache/
│   ├── errors/
│   ├── handler/
│   ├── middleware/
│   ├── models/
│   ├── provider/
│   └── server/

frontend/
├── src/
│   ├── components/
│   │   ├── WeatherCard.tsx
│   │   ├── WeatherDayForecast.tsx
│   │   ├── UnitToggle.tsx
│   │   └── ErrorBanner.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   └── userPreferences.ts
│   └── pages/
│       ├── index.tsx
│       └── weather-search/
│           └── index.tsx
├── src/__tests__/
│   ├── unit-toggle.test.tsx
│   └── weather-search.test.tsx
```

**Structure Decision**: Use the existing backend/ and frontend/ split. Implement auto-select behavior primarily in the frontend `weather-search` page and related components (`WeatherCard`, `WeatherDayForecast`), with backend changes only if new data fields or contracts are required.

## Complexity Tracking

No constitution violations or additional structural complexity have been identified for this feature; this section is not required at this time.
