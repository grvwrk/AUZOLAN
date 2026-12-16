# DEVELOPMENT_ROADMAP

Phases are **gated**: each ends with a report and waits for explicit approval. Do not begin a phase without it. No time estimates are given because scope depends on review feedback; effort sizing is a Phase 01 deliverable if wanted.

## Phase overview

| Phase | Name | Main outputs | Gate (acceptance) |
|---|---|---|---|
| 00 | Discovery & documentation | This documentation set | Docs reviewed and approved; open questions triaged |
| 01 | Creative direction & design system (**delivered, awaiting review**) | Final fonts, tokens, semantic status colours, contrast audit, component specimen (static), provenance label system, hero art direction study | Tokens pass AA audit; specimen reviewed; direction approved |
| 02 | Application foundation | Vite+React+TS strict, routing, Tailwind tokens, lint/test/e2e scaffolding, CI scripts, shell layouts, font loading, motion-pref utility | `typecheck`, `lint`, `test`, `build` green; empty routes render; a11y baseline |
| 03 | Cinematic proposal website | 16 sections with real content, hero, architecture visual, scroll storytelling (non-hijacking) | Content accuracy review vs PDF; section composition review; reduced-motion pass |
| 04 | Product interface prototypes | Six views with static/mock data first, then wired in Phase 05 | Each view meets FR-P requirements on mock data; responsive |
| 05 | Interactive simulation engine | `sim/` core, scenarios, invariants, gateway, store, wiring all views and playground | Invariant tests green; determinism test; all FR-S met |
| 06 | Motion engineering | GSAP/Motion choreography, canvas hero/topology polish, performance tiers | Perf budgets met; reduced-motion verified; no scroll hijack |
| 07 | Technical proposal content | Final copy for architecture, API strategy (contract sketch), roadmap, testing, future, collaboration, sources | Technical review: no invented facts; provenance tagging complete |
| 08 | Design & UX audit | Critical review against anti-generic list, consistency, a11y manual audit | Audit findings resolved or logged |
| 09 | Testing & production readiness | Full test suites, perf/a11y/cross-browser runs, build, deploy config, README | QUALITY_CHECKLIST all pass or documented exceptions |

## Priorities (P0–P3), Phase 01 update

Full scope is retained. Priority sets build order and where polish goes first; nothing is removed unless you approve a reduction.

| Priority | Scope | Why |
|---|---|---|
| P0 | Narrative (16 sections / 5 chapters), coordinator dashboard, worker interface, swarm simulation | The proposal is judged on these; the Phase 01 lab shows they are feasible with custom Canvas/SVG |
| P1 | Swarm explorer, benchmark analytics, interactive architecture | Depth that makes the engineering credible |
| P2 | Job management, product landing, command palette | Useful, not load-bearing for the argument (a lab command palette already exists as a prototype) |
| P3 | Advanced motion polish, optional enhancements | After P0–P2 are solid; reduced-motion parity is never P3 |

Chapters: 01 The Vision, 02 The Contribution, 03 The Experience, 04 The Engineering, 05 The Collaboration.

Phases 04 and 05 are interdependent: prototypes begin with typed mock view-models matching the future selectors so wiring in 05 is mechanical.

## Dependencies and risks

| Item | Affects | Mitigation |
|---|---|---|
| Backend repo and API/WS contracts unavailable | Phase 07, any real integration | Gateway abstraction; labelled "proposed contract sketch"; request contract early (see OPEN_QUESTIONS) |
| Font and licence decisions | Phase 01 | Choose OFL-licensed or confirm licences |
| Network access for installs and Playwright browsers | Phase 02, 09 | Verify early in Phase 02; pre-plan offline-friendly fallbacks |
| GSAP licence terms | Phase 03/06 | Verify at install; fall back to Motion/CSS if unsuitable |
| Performance on low-end devices | Phase 06 | Tiered visuals, measured budgets |
| Scope creep (3D, extras) | All | 3D/Lenis deferred; add only through decision record |
| Hosting target unknown | Phase 09 | Static build compatible with common hosts; confirm target |
| Reviewer device/network constraints | All | Light default experience, static fallbacks |

## Integration roadmap (post-proposal, if invited)

1. Obtain backend repository, contract docs, sample event traces.
2. Validate assumptions (see OPEN_QUESTIONS).
3. Implement `wsGateway` behind the existing interface with runtime schema validation.
4. Replace sim-backed views incrementally; keep sim for demos/tests.
5. Real-device validation matrix (WebGPU, WASM fallback, secure context, LAN origin).

These are **proposed**, not agreed.

## Definition of done (per phase)

Code and docs updated; tests relevant to the phase pass; QUALITY_CHECKLIST items for that phase checked; report delivered in the standard format (completed, files, decisions, limitations, how to review, acceptance criteria, next steps); no later-phase work started.
