# Glint Architecture Contract

Status: Draft v0.3
Date: 2026-05-02
Owner: Architect Agent

This document is the Phase 1 architecture contract for Glint. It is intentionally
not a final product spec. It defines the decisions that Backend, Frontend,
DevOps, and QA agents need before parallel implementation starts.

## Phase 1 Goal

Phase 1 must produce enough shared contract to let multiple agents work without
guessing each other's decisions.

Required outputs:

- Architecture decisions in this file.
- API, page, and data schema contract in `docs/api-contract.md`.
- A reviewed list of MVP pages and deferred pages.
- A reviewed list of stable model boundaries.
- A reviewed list of API paths, request shapes, and response shapes.
- A clear policy for changing the contract after Phase 2 begins.

Before Phase 2 starts, the project also needs operational readiness:

- Git repository is initialized or restored.
- Remote repository and branch naming are agreed.
- Feature branches or worktrees are created.
- `.env.example` is complete enough for local setup.
- Each development machine creates its own local `.env`.
- Backend and frontend dependency installation can be verified locally or in Docker.

`node_modules`, virtual environments, and local `.env` files are not contract
artifacts and should not be committed.

## Product Scope

Glint is a desktop-first content creation community. The MVP focuses on:

- Reading published posts in a masonry feed.
- Viewing post detail pages.
- Viewing user profile pages.
- Browsing MVP categories and tags.
- Registering, logging in, and refreshing JWT tokens.
- Writing drafts directly in the web app.
- Generating writing support content from prompts.
- Uploading image and video media.
- Publishing, liking, following, and commenting.

Deferred after MVP:

- Mobile web polish.
- iOS and Android layouts.
- Native app API specialization.
- Full search experience backed by OpenSearch.
- High-fidelity visual design system beyond Tailwind conventions.
- Production deployment hardening beyond the initial Docker/monitoring baseline.

## Frontend Direction

The MVP is desktop-first.

Decisions:

- Use Next.js App Router.
- Use TypeScript strict mode.
- Use Tailwind as the primary design system.
- shadcn/ui-style primitives are allowed when useful.
- Use the generated OpenAPI TypeScript types as the source of truth.
- Use the shared API client instead of ad hoc `fetch` calls.
- Mobile, iOS, and Android behavior can be designed later, but API responses
  must stay layout-neutral.
- Profile and settings pages may be designed by the Frontend Agent, but must
  follow the homepage and post detail visual direction.
- Frontend Agent must not add API fields to satisfy a design. Missing data must
  be brought back to this contract before implementation.

Phase 1 does not require high-fidelity wireframes. It does require page data
contracts: each page must name the data it needs and the API endpoints it uses.

## Backend Direction

The backend is Django + DRF.

Decisions:

- API version prefix is `/api/v1/`.
- JWT is the MVP authentication mechanism.
- Cursor pagination is the default for feed-like post lists.
- OpenAPI is generated with drf-spectacular.
- PostgreSQL is the source of truth.
- Redis supports cache, throttling, and Celery.
- Celery handles media processing and other slow work.
- Media files are direct-uploaded in production through S3-compatible storage.

## Admin Portal Direction

The MVP admin portal is Django Admin with Unfold, not a custom frontend admin
application.

Decisions:

- Backend Agent owns admin portal implementation.
- Admin portal layout details can be decided by the implementing agent.
- Admin portal primary color and overall tone must stay consistent with the
  homepage design.
- Admin portal should expose useful list, filter, search, and readonly fields
  for MVP models.
- If a custom frontend admin portal is needed later, add it as a new contract
  item before implementation.

## Data Model Boundaries

Stable MVP domains:

- Users: `User`, `Follow`.
- Posts: `Post`, `Category`, `Tag`, `Like`, `Comment`.
- Media: `Media`.
- Content generation: `GeneratedContent` history items plus API support for the
  writing surface.

The content generation domain is persisted in MVP:

- The frontend sends a prompt and optional source content.
- The backend returns generated text and suggestions.
- Generated outputs are saved in one centralized, user-owned history area.
- Users can review generated outputs before using them.
- Users can delete generated outputs from history.
- Generation history is separate from posts. Generated text only becomes post
  content when the user inserts it into the editor and saves the post.

## Content Creation Decision

The writing flow is part of MVP.

Decisions:

- A post can be created as `draft` or `published`.
- Drafts use the same `Post` resource as published posts.
- Editing uses partial updates against the post resource.
- Publishing is an explicit action.
- The canonical creation route is `/posts/new`.
- Post body content is Markdown only for MVP.
- User-facing post deletion is archive-only. Hard delete is not part of MVP.
- The writing page can call an AI generation endpoint for outlines, drafts,
  rewrites, summaries, titles, and excerpts.
- Generated content is support material; users decide what enters the post body.

## Media Upload Decision

Media upload is a two-step plus complete flow.

Decisions:

1. Client requests an upload target.
2. Client uploads the file directly to storage.
3. Client marks upload complete.
4. Backend enqueues processing.
5. Client polls or fetches the media detail until it is ready.

The response must support both local development uploads and production
S3-compatible uploads.

## Auth Decision

MVP authentication uses JWT.

Decisions:

- Access token lifetime: 15 minutes.
- Refresh token lifetime: 7 days.
- Registration returns tokens immediately.
- The frontend must support refresh on `401`.
- Authenticated-only actions include creating posts, editing posts, publishing,
  uploading media, liking, following, commenting, and content generation.

## API Shape Decision

API responses should be stable, explicit, and frontend-friendly.

Decisions:

- Feed responses use `CursorPage<T>`.
- Dates are ISO 8601 strings.
- IDs are UUID strings unless a model already uses integer IDs.
- Errors use a shared `ApiError` envelope where possible.
- Nullable media fields are explicit as `null`.
- User-private fields such as email only appear in self/profile settings
  responses, not public author summaries.

## Current Scaffold Alignment Notes

The current scaffold already contains part of the backend and frontend. Phase 1
should decide whether to keep or adjust these before parallel work starts.

Known alignment items:

- Existing DRF routing may expose posts as `/api/v1/posts/posts/`.
  The accepted contract is the cleaner `/api/v1/posts/` route. Backend should
  align implementation before Frontend depends on it.
- Existing frontend code uses Axios. This is acceptable if the shared API client
  remains the only direct HTTP layer.
- Existing frontend pages are not complete. This is expected at Phase 1.
- Existing docs directory did not exist before this contract.

## Multi-Agent Workflow

Recommended agent boundaries:

- Architect owns contracts, model boundaries, API path decisions, and settings
  decisions.
- Backend owns Django apps, serializers, views, admin, Celery tasks, and tests.
- Frontend owns Next.js pages, components, hooks, client state, and visual UI.
- DevOps owns Docker, monitoring, production compose, and infra config.
- QA owns test plans, integration tests, Playwright tests, and coverage gaps.
- Coordinator owns branch monitoring, conflict handling, PR order, and contract
  enforcement.

Frontend development on another machine is supported.

Requirements:

- Use a shared remote git repository.
- Frontend works on `feat/frontend-*` branches.
- Coordinator reviews remote branches or PRs.
- Frontend does not change API contracts without Architect approval.
- Coordinator does not need direct filesystem access to the frontend machine.

## Contract Change Policy

This contract is Draft v0.1. It can change.

Change classes:

- Additive changes: new optional fields, new endpoints, new pages, new filters.
  These can be proposed by any agent and approved by Coordinator.
- Contract changes: API path changes, field type changes, auth behavior changes,
  model relationship changes, or required field changes. These require Architect
  approval and an update to `docs/api-contract.md`.
- Breaking changes after Phase 2 starts: must include a migration plan and
  explicit notice to all affected agents.

Every accepted contract change should update one of:

- This architecture contract.
- `docs/api-contract.md`.
- A future ADR file under `docs/adr/`.

## Phase 1 Exit Criteria

Phase 1 is complete when:

- The MVP page list is accepted.
- The desktop-first frontend direction is accepted.
- The API contract is accepted.
- The content creation and generation flow is accepted.
- Auth, upload, and pagination contracts are accepted.
- The `/api/v1/posts/` route alignment plan is accepted.
- Git/remote/branch workflow is usable.
- Each agent has a clear ownership boundary.
- The user explicitly approves moving into Phase 2 parallel implementation.
