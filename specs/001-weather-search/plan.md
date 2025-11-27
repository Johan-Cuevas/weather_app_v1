# Plan: Weather Search — Minimal Weather Lookup

**Branch**: `001-weather-search` | **Date**: 2025-11-25 | **Spec**: `specs/001-weather-search/spec.md`
**Input**: Feature specification from `/specs/001-weather-search/spec.md`

## Summary

Deliver a small, testable web feature: a `Weather Search` page where users enter a city and receive a concise current-conditions summary. The frontend (Next.js + React + TypeScript) will call a small Go backend proxy that holds the third-party API key and normalizes the provider response into the `WeatherResult` shape defined in the spec.

## Technical Context

**Language/Version**: Frontend — Next.js + React + TypeScript (latest stable); Backend — Go (stable LTS as of 2025-11-25).
**Primary Dependencies**: Frontend — Next.js, React, TypeScript, React Testing Library; Backend — net/http, `go-chi/chi`, optional cache library, prometheus client (`promhttp`).
**Storage**: N/A for MVP (in-memory cache only).
**Testing**: Frontend — Jest + React Testing Library; Backend — `go test` for unit tests, small integration tests using a local mock server.
**Target Platform**: Web browsers (frontend) and Linux-hosted Go service for the proxy (local dev via `go run`).
**Project Type**: Web application (frontend + backend).
**Performance Goals**: Return 95% of valid city searches within 5s under normal network conditions; backend proxy p95 added latency target <500ms.
**Constraints**: Must not expose API keys client-side; enforce input validation, observability (structured logs + `/metrics`), short in-memory caching (TTL 60s), and per-IP rate limiting (default 60 req/min).
**Scale/Scope**: MVP scoped for small user base; no persistent storage.

## Constitution Check

GATE: The feature must comply with the repository constitution (`.specify/memory/constitution.md`) rules for secrets handling, observability, API contracts, and input validation. The following checks are satisfied or recorded:

- Secrets: PASS — `WEATHERAPI_KEY` env var for local/CI; staging/prod recommended to use secrets manager (documented in `quickstart.md`).
- API contract: PASS — OpenAPI contract present at `specs/001-weather-search/contracts/weather-proxy.yaml`.
- Observability: PASS — plan documents `/healthz`, Prometheus `/metrics`, and structured JSON logs.
- Security: PASS — input validation, rate-limiting, and no client-side secrets are recorded in the spec and plan.

No constitution gate violations block Phase 1 design.

## Deliverables

- Frontend `Weather Search` page/component + unit tests
- Backend `weather-proxy` endpoint (Go) + unit/integration tests
- OpenAPI contract: `specs/001-weather-search/contracts/weather-proxy.yaml`
- Updated docs: `specs/001-weather-search/data-model.md`, `quickstart.md`

## Milestones

- Milestone 1 — Phase 0 research & clarify (complete) — 2025-11-25
- Milestone 2 — Phase 1 design (data model, API contract, quickstart) — 2025-11-28
- Milestone 3 — Phase 2 implementation (frontend + backend + tests) — 2025-12-05

## Tasks

| ID | Task | Owner | Estimate |
|----|------|-------|----------|
| 1  | Implement backend proxy `cmd/weather-proxy` with secure API-key handling, caching, and rate-limiting | @dev | 1d |
| 2  | Add structured logging + `/healthz` + `/metrics` endpoints | @dev | 0.5d |
| 3  | Implement frontend page `frontend/src/pages/weather-search` and components | @dev | 2d |
| 4  | Add unit tests for frontend and backend; add integration test mocking provider | @dev | 1d |
| 5  | Update quickstart and README with run instructions and CI secret notes | @dev | 0.5d |
| 6  | Implement frontend temperature unit toggle (C/F) and persist preference to `localStorage` | @dev | 0.5d |

## Timeline

See Milestones above. Implementation tasks are ordered: backend proxy, observability, frontend, tests, docs.

## Risks & Mitigations

- Risk: Upstream provider rate limits may block tests or CI.  
  - Mitigation: use short in-memory cache in dev, mock provider in tests, and use CI test keys stored in secrets manager.
- Risk: Ambiguous city names return incorrect location for some users.  
  - Mitigation: backend returns primary match and frontend shows `country`/`region` with guidance to refine.

## Dependencies

- WeatherAPI account and API key for development/testing.
- CI secret store for `WEATHERAPI_KEY` (GitHub Actions Secrets, Azure Key Vault, or similar).

## Spec-Driven Development Checklist

- [x] Spec exists: `specs/001-weather-search/spec.md`
- [x] Data model present: `specs/001-weather-search/data-model.md`
- [x] OpenAPI contract present: `specs/001-weather-search/contracts/weather-proxy.yaml`
- [x] Quickstart present: `specs/001-weather-search/quickstart.md`

## Notes

- Provider → ApiError mapping, timestamp format, caching, rate-limiting, and secrets handling were clarified and recorded in the spec and data-model. Implementation should follow these defaults unless a later review changes them.

*** Begin Patch
*** Update File: C:/Users/johan/Documents/github_copilot_testing/weather_project/specs/001-weather-search/plan.md
@@
 # Plan: Weather Search — Minimal Weather Lookup

 **Branch**: `001-weather-search` | **Date**: 2025-11-25 | **Spec**: `specs/001-weather-search/spec.md`
 **Input**: Feature specification from `/specs/001-weather-search/spec.md`

 ## Summary

 Deliver a small, testable web feature: a `Weather Search` page where users enter a city and receive a concise current-conditions summary. The frontend (Next.js + React + TypeScript) will call a small Go backend proxy that holds the third-party API key and normalizes the provider response into the `WeatherResult` shape defined in the spec.

 ## Technical Context

 **Language/Version**: Frontend — Next.js + React + TypeScript (latest stable); Backend — Go (stable LTS as of 2025-11-25).
 **Primary Dependencies**: Frontend — Next.js, React, TypeScript, React Testing Library; Backend — net/http, `go-chi/chi`, optional cache library, prometheus client (`promhttp`).
 **Storage**: N/A for MVP (in-memory cache only).
 **Testing**: Frontend — Jest + React Testing Library; Backend — `go test` for unit tests, small integration tests using a local mock server.
 **Target Platform**: Web browsers (frontend) and Linux-hosted Go service for the proxy (local dev via `go run`).
 **Project Type**: Web application (frontend + backend).
 **Performance Goals**: Return 95% of valid city searches within 5s under normal network conditions; backend proxy p95 added latency target <500ms.
 **Constraints**: Must not expose API keys client-side; enforce input validation, observability (structured logs + `/metrics`), short in-memory caching (TTL 60s), and per-IP rate limiting (default 60 req/min).
 **Scale/Scope**: MVP scoped for small user base; no persistent storage.

 ## Constitution Check

 GATE: The feature must comply with the repository constitution (`.specify/memory/constitution.md`) rules for secrets handling, observability, API contracts, and input validation. The following checks are satisfied or recorded:

 - Secrets: PASS — `WEATHERAPI_KEY` env var for local/CI; staging/prod recommended to use secrets manager (documented in `quickstart.md`).
 - API contract: PASS — OpenAPI contract present at `specs/001-weather-search/contracts/weather-proxy.yaml`.
 - Observability: PASS — plan documents `/healthz`, Prometheus `/metrics`, and structured JSON logs.
 - Security: PASS — input validation, rate-limiting, and no client-side secrets are recorded in the spec and plan.

 No constitution gate violations block Phase 1 design.

 ## Deliverables

 - Frontend `Weather Search` page/component + unit tests
 - Backend `weather-proxy` endpoint (Go) + unit/integration tests
 - OpenAPI contract: `specs/001-weather-search/contracts/weather-proxy.yaml`
 - Updated docs: `specs/001-weather-search/data-model.md`, `quickstart.md`

 ## Milestones

 - Milestone 1 — Phase 0 research & clarify (complete) — 2025-11-25
 - Milestone 2 — Phase 1 design (data model, API contract, quickstart) — 2025-11-28
 - Milestone 3 — Phase 2 implementation (frontend + backend + tests) — 2025-12-05

 ## Tasks

 | ID | Task | Owner | Estimate |
 |----|------|-------|----------|
 | 1  | Implement backend proxy `cmd/weather-proxy` with secure API-key handling, caching, and rate-limiting | @dev | 1d |
 | 2  | Add structured logging + `/healthz` + `/metrics` endpoints | @dev | 0.5d |
 | 3  | Implement frontend page `frontend/src/pages/weather-search` and components | @dev | 2d |
 | 4  | Add unit tests for frontend and backend; add integration test mocking provider | @dev | 1d |
 | 5  | Update quickstart and README with run instructions and CI secret notes | @dev | 0.5d |

 ## Timeline

 See Milestones above. Implementation tasks are ordered: backend proxy, observability, frontend, tests, docs.

 ## Risks & Mitigations

 - Risk: Upstream provider rate limits may block tests or CI.  
   - Mitigation: use short in-memory cache in dev, mock provider in tests, and use CI test keys stored in secrets manager.
 - Risk: Ambiguous city names return incorrect location for some users.  
   - Mitigation: backend returns primary match and frontend shows `country`/`region` with guidance to refine.

 ## Dependencies

 - WeatherAPI account and API key for development/testing.
 - CI secret store for `WEATHERAPI_KEY` (GitHub Actions Secrets, Azure Key Vault, or similar).

 ## Spec-Driven Development Checklist

 - [x] Spec exists: `specs/001-weather-search/spec.md`
 - [x] Data model present: `specs/001-weather-search/data-model.md`
 - [x] OpenAPI contract present: `specs/001-weather-search/contracts/weather-proxy.yaml`
 - [x] Quickstart present: `specs/001-weather-search/quickstart.md`

 ## Notes

 - Provider → ApiError mapping, timestamp format, caching, rate-limiting, and secrets handling were clarified and recorded in the spec and data-model. Implementation should follow these defaults unless a later review changes them.

*** End Patch
src/
