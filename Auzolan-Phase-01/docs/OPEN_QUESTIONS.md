# OPEN_QUESTIONS

Technical uncertainties and dependencies. **None of these are answered here**; answers must come from the Auzolan team, real validation, or the project owner. Status: ☐ open.

## A. Backend and contracts (blockers for real integration only)

| ☐ | ID | Question | Why it matters | Who can answer |
|---|---|---|---|---|
| ☐ | Q-A1 | Is there a backend repository, and where? | Needed to align types and events | Auzolan team |
| ☐ | Q-A2 | What are the WebSocket message types, schemas, and versioning? | Defines `wsGateway` | Auzolan team |
| ☐ | Q-A3 | Does the coordinator expose any HTTP endpoints (dashboard data, job submission, model manifest)? | Defines data-fetching layer | Auzolan team |
| ☐ | Q-A4 | Is the dashboard served by the coordinator (as the PDF says) or is the frontend a separate app? Who owns hosting/build integration? | Build output, base paths, CORS | Auzolan team |
| ☐ | Q-A5 | How are workers identified across reconnects? What are heartbeat interval, timeout, and retry defaults? | Simulation defaults are placeholders until known | Auzolan team |
| ☐ | Q-A6 | How are the QR code and join URL generated, and does the frontend own that? | Scope of worker/host UI | Auzolan team |
| ☐ | Q-A7 | What does the benchmark runner output (format, location)? | Benchmark analytics inputs | Auzolan team |
| ☐ | Q-A8 | Which inference library is chosen (Transformers.js vs WebLLM) and what progress/capability signals does it expose? | Worker UI states | Auzolan team |
| ☐ | Q-A9 | What dataset and labels will the real demo use? | Job UI, accuracy display | Auzolan team |

## B. Browser and platform validation (require real-device testing)

| ☐ | ID | Question |
|---|---|---|
| ☐ | Q-B1 | WebGPU availability across target devices/browsers (including mobile) |
| ☐ | Q-B2 | Secure-context requirements: WebGPU and some APIs need a secure context; how will a LAN-served origin (IP/hostname over plain HTTP vs HTTPS) behave? Needs verification, not assumption |
| ☐ | Q-B3 | WASM/CPU fallback performance on low-end devices |
| ☐ | Q-B4 | Model download size and load time over venue Wi-Fi/LAN; caching and storage quotas |
| ☐ | Q-B5 | Mobile browser behaviour when tab is backgrounded, screen locks, or battery saver is on (workers may stall or disconnect) |
| ☐ | Q-B6 | Local network configuration: client isolation on venue Wi-Fi, firewalls, mDNS/hostname resolution |
| ☐ | Q-B7 | WebSocket behaviour with many concurrent clients and bursty events |

## C. Privacy and trust (to be treated as considerations, not claims)

Local-network inference does **not** automatically guarantee privacy. Open considerations:
- Who can join the network and see traffic (shared Wi-Fi, unencrypted transport)?
- What data does each worker receive, and can the participant see it? 
- Does the coordinator or the model host retain data?
- What does participant consent need to cover, legally and practically?
- Browser extension and device security posture of volunteer devices.

☐ Q-C1: Who defines the consent wording? The worker prototype wording is a design placeholder only.

## D. Project and delivery

| ☐ | ID | Question |
|---|---|---|
| ☐ | Q-D1 | Is the palette/typography acceptable, or is official Auzolan branding forthcoming? |
| ☐ | Q-D2 | Hosting/deployment target for this proposal site |
| ☐ | Q-D3 | Timeline and review audience (organizers, maintainers, judges) |
| ☐ | Q-D4 | Does the author want credits/links (GitHub, portfolio) on the site? Content must not be invented |
| ☐ | Q-D5 | Language/localization needs |
| ☐ | Q-D6 | Exact browser support matrix |

## E. Tooling and licensing

| ☐ | ID | Question |
|---|---|---|
| ☐ | Q-E1 | Network access in the build environment for `npm install` and Playwright browser downloads (Phase 00 environment had package-install network disabled) |
| ☐ | Q-E2 | GSAP/ScrollTrigger licence terms for this use |
| ☐ | Q-E3 | Font choices and licences (Phase 01). Only Inter (OFL-1.1) is bundled; Space Grotesk, JetBrains Mono, Instrument Serif, Geist, IBM Plex, Space Mono were not available offline and their licences were not verified. Supply files or approve official downloads |
| ☐ | Q-E5 | Basque etymology of the name "Auzolan" is unverified; not used as fact |
| ☐ | Q-E4 | Cloud-cost assumptions: which price sources, if any, are acceptable to cite? Defaults stay placeholders until sourced |

## F. Design decisions deferred to Phase 01+

Hero technique (Canvas 2D vs SVG), React Flow vs custom SVG for topology, Recharts vs custom SVG, status colours beyond palette, light/dark section balance, section ordering of roadmap/testing vs architecture.

## Dependency map

- Phases 01–06 can proceed with **no** backend answers (section A only affects Phase 07 content and real integration).
- Section E gates Phase 02 installs.
- Sections B and C should be stated as caveats on the site until validated.
