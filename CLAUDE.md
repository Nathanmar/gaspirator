# gaspirator

This file provides context about the project for AI assistants.

## Project Overview

- **Ecosystem**: TypeScript (web, mobile) and Python (API)
- **API contract**: `openapi.yaml` at the root, shared by the web app, the mobile app and the API; the API tests run through the Prism validation proxy and fail on any contract violation

## Tech Stack

- **Runtime**: Node.js 24 (web), Python 3.11+ (API)
- **Package Manager**: pnpm (JavaScript), uv (Python)

### Frontend

- Framework: tanstack-router
- CSS: tailwind
- UI Library: daisyui
- State: zustand
- Forms: tanstack-form + zod

### Backend

- Framework: FastAPI, Pydantic
- Migrations: Alembic (`apps/server/migrations`)
- Lint: Ruff

### Database

- Database: postgres

### Additional Features

- Testing: vitest (web), pytest (API)

## Project Structure

```
gaspirator/
├── apps/
│   ├── web/         # Web front end (suppliers, back-office)
│   ├── mobile/      # Expo app (associations)
│   └── server/      # FastAPI API
├── packages/        # Shared config and env
├── openapi.yaml     # API contract
└── docs/            # CI, tests, decisions
```

## Common Commands

- `pnpm install` - Install dependencies
- `pnpm setup:server` - Install the API dependencies (uv)
- `pnpm dev` - Start the web app and the API
- `pnpm build` - Build for production
- `pnpm test` - Run the web tests (Vitest)
- `pnpm test:server` - Run the API tests (pytest, through Prism)
- `pnpm lint` - Biome check on `apps/web` and `apps/mobile` (also runs on staged files via the husky pre-commit hook + lint-staged)
- `pnpm check:server` - Lint the API (Ruff)
- `pnpm mock` - Serve a mock API generated from `openapi.yaml` (Prism)
- `pnpm changelog` - Preview the unreleased changelog (git-cliff, `cliff.toml`); commit messages must follow Conventional Commits (commitlint `commit-msg` hook), they drive the release version
- `uv run alembic revision --autogenerate -m "..."` (in `apps/server`) - Create a migration after changing `app/models.py`

## Better Fullstack project context

`bts.jsonc` is the authority for the current Stack Graph. Its `stackParts` array owns role selection and `ownerPartId` bindings. Top-level option fields are a compatibility projection and must not become a second mutation path.

### Stack Parts, ownership, and evidence

- `backend.auth:python:jwt`. It belongs to `backend:python:fastapi`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.codeQuality:python:ruff`. It belongs to `backend:python:fastapi`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.packageManager:python:uv`. It belongs to `backend:python:fastapi`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.validation:python:pydantic`. It belongs to `backend:python:fastapi`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend:python:fastapi`. Its generated target is `apps/server`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `containerOrchestration:universal:docker-compose`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `continuousIntegration:universal:github-actions`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `database:universal:postgres`. Its generated target is `packages/db`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `developerEnvironment:universal:devcontainer`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.animation:typescript:gsap`. It belongs to `frontend:typescript:tanstack-router`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.css:typescript:tailwind`. It belongs to `frontend:typescript:tanstack-router`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.forms:typescript:tanstack-form`. It belongs to `frontend:typescript:tanstack-router`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.stateManagement:typescript:zustand`. It belongs to `frontend:typescript:tanstack-router`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.ui:typescript:daisyui`. It belongs to `frontend:typescript:tanstack-router`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend:typescript:tanstack-router`. Its generated target is `apps/web`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `workspaceRunner:universal:turborepo`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.

### Installed-version authority

Use `bts.jsonc` for the generator and schema version. Use local package manifests and lockfiles for installed dependency versions. Do not assume that documentation for a newer Better Fullstack release matches this project.

### Compatibility and lifecycle safety

Run `create-better-fullstack context --json` for bounded roles, capabilities, evidence, compatibility issues, and safe next actions. Run `create-better-fullstack doctor --json` before repairing graph drift. Existing-project writes must start with a plan and use the exact review token. Use `create-better-fullstack recipes check --json` before editing recipe-owned paths or managed regions, and use recipe history plus project recovery commands to undo a reviewed operation.

User code outside an explicit Better Fullstack managed region is not generator-owned. Missing or changed managed-region hashes stop recipe planning for manual review.

<!-- <better-fullstack:recipes sha256=e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855> -->

<!-- </better-fullstack:recipes> -->

## Maintenance

Keep CLAUDE.md updated when:

- Adding/removing dependencies
- Changing project structure
- Adding new features or services
- Modifying build/dev workflows

AI assistants should suggest updates to this file when they notice relevant changes.
