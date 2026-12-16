# CLAUDE.md — Auzolan Frontend Proposal Project

Persistent instructions for every development session. Read this file first, every session.

## What this project is

An interactive frontend **contribution proposal** website (plus simulated product prototypes) for Auzolan, a browser-based AI compute swarm. It is NOT the Auzolan system. No real distributed inference occurs here. `Auzolan.pdf` (copy at `docs/source/Auzolan.pdf`) is the authoritative source for project scope.

## Mandatory workflow

1. **Consult docs before changing anything.** Read the docs relevant to your task:

| If you are touching… | Read first |
|---|---|
| Scope, facts about Auzolan, provenance | `PROJECT_CONTEXT.md`, `REQUIREMENTS.md` |
| Visual design, copy tone, tokens, components | `DESIGN_DIRECTION.md` (+ `docs/design/` when present) |
| Pages, sections, routes, navigation | `INFORMATION_ARCHITECTURE.md` |
| Code structure, stack, dependencies, state | `FRONTEND_ARCHITECTURE.md`, `docs/decisions/` |
| Simulation, metrics, events, labels | `SIMULATION_SPEC.md` |
| Animation, scroll, canvas loops | `MOTION_GUIDELINES.md` |
| Phase scope, sequencing | `DEVELOPMENT_ROADMAP.md` |
| Done-ness, a11y, performance | `QUALITY_CHECKLIST.md` |
| Anything uncertain or backend-related | `docs/OPEN_QUESTIONS.md`, `docs/TERMINOLOGY.md` |

2. **Phase discipline.** Work only on the phase the user requested (see `DEVELOPMENT_ROADMAP.md`). Never start the next phase automatically. End each phase with a report containing: what was completed; files created or modified; important design decisions; known limitations; how to review; acceptance criteria; recommended next steps. Then wait for approval.

3. **Update docs when decisions change.** If implementation diverges from a doc, update the doc in the same change, or ask the user. Record dependency and architecture decisions in `docs/decisions/`.

4. **Current phase status:** Phase 00 approved (conditionally). Phase 01 (visual laboratory, `preview/index.html`) delivered, awaiting review. Do not start Phase 02 before approval. Update this line at each phase boundary.

## Non-negotiable rules

### Honesty
- Classify all content as Confirmed / Proposed / Optional / Simulated / Future integration.
- Do not invent API endpoints, WebSocket message formats presented as real, benchmark results, team decisions, customers, logos, testimonials, or completed functionality.
- Contract sketches must be labelled "proposed contract sketch — not an existing API".
- Every simulated metric/event is visibly labelled. Never imply real distributed inference is running or that user devices are computing.
- Never claim LAN inference automatically guarantees privacy.
- State that WebGPU availability, secure contexts, device compatibility, local-network config, and model-loading overhead need validation at integration.
- Palette and typography are provisional, not official Auzolan branding.
- Cost figures are estimates with visible assumptions. Do not state real vendor prices from memory.

### Design
- Follow the anti-generic list in `REQUIREMENTS.md` §7 and `DESIGN_DIRECTION.md`.
- No dead buttons. Every control does something real or does not exist.
- Do not copy layouts, assets, or branding from Linear, Vercel, Resend, Stripe, Active Theory.

### Engineering
- Strict TypeScript. No `any` or `@ts-ignore` without a comment explaining why.
- `src/sim/` is pure: no React, DOM, `Math.random`, `Date.now`, or `performance.now`.
- UI talks to the simulation through the `SwarmGateway` interface; views never mutate sim state directly.
- Install a dependency only when the current phase needs it; record it in `docs/decisions/`. One library per responsibility (GSAP = narrative scroll choreography; Motion = React component/layout/route transitions; no overlap on the same element or property).
- Do not add Lenis, Three.js/R3F, or other deferred items without an approved decision record.
- Semantic HTML, keyboard operability, visible focus, `prefers-reduced-motion` support are required in every change, not later cleanup.
- No scroll hijacking.
- No secrets, no analytics, no third-party runtime requests.

### Verification
- Before reporting work done: run typecheck, lint, tests, and build (once they exist) and report real results. Do not claim checks passed that were not run.
- Performance and accessibility numbers in docs are targets until measured; log measurements in `docs/quality-log.md`.

## Environment notes

- Phase 00 environment had no network access for package installs. Verify network availability before Phase 02; do not pin dependency versions from memory.
- Workspace at Phase 00 contained only `Auzolan.pdf`.

## Communication style with the user

Concise, technical, direct. Surface uncertainties and trade-offs rather than hiding them. Ask before making decisions that are the user's (branding, scope, public claims).
