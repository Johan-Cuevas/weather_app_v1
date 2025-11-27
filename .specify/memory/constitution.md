<!--
Sync Impact Report
Version change: 1.0.0 -> 1.1.0
Modified principles / sections:
	- Development Workflow & Quality Gates: added GitHub usage and spec-driven development requirements
	- Constraints & Technology Stack: minor clarification about Git/CI tracking
Added items: GitHub as canonical VCS; Spec-driven development requirement (branch-level spec docs)
Removed sections: none
Templates requiring updates:
	- ✓ updated: .specify/templates/plan-template.md
	- ✓ updated: .specify/templates/spec-template.md
	- ✓ updated: .specify/templates/tasks-template.md
Follow-up TODOs:
	- Templates updated to include a "Constitution Compliance" and "Spec-Driven" checklist as of 2025-11-25.
	- Consider adding an automated spec-template lint/check in CI to ensure specs include the required checklists.
-->

# Weather App Constitution

## Core Principles

### User-Centric Simplicity
All user-facing interactions and UI design MUST be simple, predictable, and easy to follow.
 - Rules: prioritize clarity over feature density; flows MUST require minimal steps for primary tasks.
 - Rationale: weather information is time-sensitive; simple interactions reduce cognitive load and support quick decision-making.

### Web Stack & Tooling
The frontend MUST use Next.js, React, and TypeScript (the latest mutually compatible stable releases as of ratification).
The backend MUST be implemented in Go and expose RESTful APIs.
 - Rules: package versions used in `package.json` / `go.mod` MUST be recorded and justified in the repository README.
 - Rationale: this stack balances developer productivity with runtime performance and deployability to AWS.

### Security & Resilience
Security is non-negotiable. Services MUST validate and sanitize all inputs, use parameterized database queries, and protect secrets.
 - Rules: protect against SQL injection (use prepared statements/ORM safeguards), enforce HTTPS/TLS, implement rate-limiting and throttling, secure API keys via a secrets manager (or environment variables not checked into VCS).
 - Rationale: the app interacts with third-party weather APIs and stores data; security and resilience protect users and infrastructure.

### API Design & Data Integrity
APIs MUST follow RESTful conventions, be well-documented, and maintain backwards compatibility unless a MAJOR version bump is approved.
 - Rules: use clear resource naming, return consistent status codes and structured JSON errors, document contracts (OpenAPI recommended), and create migration plans for breaking changes.
 - Rationale: predictable APIs simplify frontend-backend integration and future extension.

### Observability & Performance
Systems MUST be observable and performant for the expected small-to-moderate scale of this app.
 - Rules: structured logging, basic metrics (request counts, error rates, latencies), and simple health endpoints; use connection pooling for Postgres and cache external API responses when appropriate.
 - Rationale: observability enables quick diagnosis; caching and pooling improve responsiveness and reduce cost.

## Constraints & Technology Stack

- Frontend: Next.js + React + TypeScript (latest compatible versions as of 2025-11-24). Frontend MUST be accessible and responsive.
- Backend: Go (use current LTS/stable release as of ratification) exposing RESTful APIs. Follow idiomatic Go project layout.
- Database: PostgreSQL for persistent storage. Developers MAY use DBeaver for interactive database exploration but migrations MUST be scripted (e.g., `golang-migrate`, `migrate`, or similar).
- Hosting: Static/frontend assets and site hosting targeted for AWS S3 (with CloudFront CDN). Backend services expected to run on suitable compute (e.g., AWS ECS, EKS, or EC2) — deployment specifics documented in `docs/deploy.md`.
- Third-party services: WeatherAPI (https://www.weatherapi.com/my/) for weather data entitlement. Cache responses and respect third-party rate limits.
- Secrets & configuration: Use a secrets manager (AWS Secrets Manager or environment variables managed in CI/CD). Never store secrets in the repo.

Security and performance cross-cutting constraints:
 - Input validation and output encoding MUST be applied at service boundaries.
 - Use parameterized queries or ORM safeguards to prevent SQL injection.
 - Implement rate-limiting and IP-based throttling on public APIs to mitigate abuse.

## Development Workflow & Quality Gates

- Git & Code History: The project MUST use GitHub as the canonical source of truth for code history and tracking. All commits, branches, and PRs MUST be hosted in the project's GitHub repository.
	- Rules: PRs MUST reference the associated spec and related issue; force-pushes to shared branches are discouraged; repository protection rules (branch protection, required reviews) SHOULD be enabled.
	- Rationale: centralizing history and reviews in GitHub enables clear audit trails and collaboration.

- Spec-Driven Development (SDD): The project MUST follow spec-driven development. Every feature branch MUST include (and link to) a specification document describing the feature implemented. Specs MUST live in the repository under a `specs/` directory (for example `specs/[feature-name]/spec.md`) and MUST be committed and referenced by the branch and PR that implements the feature.
	- Rules: PRs that implement a feature without an accompanying spec in `specs/` will be returned for revision. Each spec MUST include user stories, acceptance criteria, and independent test descriptions.
	- Rationale: SDD ensures features are well-scoped, testable, and documented for reviewers and future maintainers.

- Development branches and PRs: All work MUST happen in feature branches; PRs require at least one approving review and automated CI checks.
- Testing: Unit tests for core logic and integration tests for API contracts are REQUIRED for production-facing changes. Tests SHOULD be included in PRs and pass in CI before merge.
- CI/CD: CI pipeline MUST run linting, type checks, unit tests, and build steps. CD pipeline MUST deploy to a staging environment and run smoke tests before production rollout.
- Database changes: migrations MUST be included in PRs and validated against a staging database. Developers MAY use DBeaver for exploratory work but not for schema migrations in production.
- Documentation: each public API endpoint MUST have contract documentation (OpenAPI or equivalent) and a short quickstart in `docs/quickstart.md`.

## Governance

This constitution is the authoritative guide for architecture, tooling, and workflow decisions for the Weather App project. Amendments follow the rules below.

- Amendment procedure: Proposals for changes MUST be submitted as a PR updating this file and MUST include a migration/rollout plan for material changes. Amendments require approval from at least two project maintainers.
- Versioning policy:
	- MAJOR: breaking governance changes or removal/renaming of core principles.
	- MINOR: addition of new principle(s) or material expansion of existing principles.
	- PATCH: clarifications, wording fixes, and non-semantic refinements.
- Compliance review: All PRs touching infra, security, or API contracts MUST add a short checklist referencing the affected principles and how the change complies.

**Version**: 1.1.0 | **Ratified**: 2025-11-24 | **Last Amended**: 2025-11-24
