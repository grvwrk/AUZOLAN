# KNOWN_ISSUES

Severity: **B** blocks real use until resolved/confirmed, **H** high, **M** medium, **L** low.

| ID | Sev | Issue | Detail / workaround |
|---|---|---|---|
| K-0 | B | **Toolchain never run** | `npm install`, Vite build/dev, Vitest, real-React `tsc` were not run (no registry access). First real install may surface type errors that the weak React shim cannot (JSX props, event types), Vite config errors, or Vitest/jsdom differences (e.g. `Response`/`sessionStorage` globals in tests). Run `npm.cmd run typecheck` and `npm.cmd test` first and send output |
| K-1 | H | **Hero B serif is a fallback** | Lab renders Hero B's display with the system serif fallback (Instrument Serif was never bundled). Migrated as rendered. Brief says "Inter + system monospace": confirm whether the landing should use Inter Display (Direction A) instead, or bundle a licensed serif. Landing glyph shapes will differ per OS |
| K-2 | H | **Join URL via Vite proxy (R-1)** | Coordinator builds join URL/QR from request `Host`; via the dev proxy this is the Vite address. Use the coordinator's own address for worker joins, direct-origin mode, or decide on an approved workaround. No backend change was made |
| K-3 | M | React Router and Zustand not used | Replaced by a ~50-line History-API router (`app/router.tsx`) and a Zustand-vanilla-shaped store (`utils/store.ts`). Interfaces kept small to swap in the real libraries. Deviates from §6 |
| K-4 | M | Tailwind, GSAP, Motion, Lucide, zod not used | Phase 01 uses vanilla CSS, rAF, own SVG glyphs; hand-written tolerant validators instead of zod. Not needed for fidelity |
| K-5 | M | Vite dev proxy unverified | Config written, never run; WebSocket upgrade and `/worker` mount untested |
| K-6 | M | Live path never run against a real coordinator | Only fakes; the 02A contract is the sole evidence |
| K-7 | M | Shell not pixel-compared | Nav content/header differ by design (D-7) |
| K-8 | M | Dialog focus trap, toasts, empty/error/skeleton states | New components, unit-rendered only; not browser-exercised; no reference design |
| K-9 | L | Topology omits lab's in-flight marker and recovery route | By design (D-8) |
| K-10 | L | Chart frame and command palette specimens not migrated | Deferred / lab-only |
| K-11 | L | Hero A/C, phone studies, swarm/motion studies not migrated | Not the approved product shell |
| K-12 | L | `ready`/`standby` glyphs are new | Need design sign-off |
| K-13 | L | Worker page link not in nav | Planned URL `/worker/` verified in 02A only; add in 02C |
| K-14 | L | No automated a11y audit or screen-reader pass | Keyboard and ARIA structure checked only |
| K-16 | L | Settings keeps `auzolan_backend_origin` in localStorage | Non-secret (an origin); remove if undesired |
| K-17 | L | `tools/offline-verify/*` are verification aids, not product code | Delete after a real `npm install` works |
| K-18 | L | Pre-existing `Auzolan-Phase-01/tools/__pycache__` file exists in the supplied repo | It is part of the 02A baseline and unchanged |
