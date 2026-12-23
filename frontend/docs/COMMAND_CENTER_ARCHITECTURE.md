# COMMAND_CENTER_ARCHITECTURE (Phase 02C)

Extends the 02B foundation; nothing was rebuilt. Router, store, gateway/controller, validators, design tokens and CSS are unchanged in shape. **No dependency was added** (package.json dependencies are unchanged).

## Layers

```
types/swarm.ts            SwarmView (+ registeredWorkers, jobs, events, series, config, lanIp, hasData), WorkerDetail, EventEntry, SeriesPoint, emptyView()
features/command/         pure logic, no React, no I/O
  metrics.ts              classifyWorker, deriveMetrics (null = unavailable), isStale, jobProgress, jobThroughput, series sampling
  workerTable.ts          filterWorkers / sortWorkers / visibleWorkers (nulls last, stable)
  selection.ts            shared selection store keyed by gateway epoch
  events.ts               categorize, mergeEvents (dedup, bounded, origin tagging), frameEvent, filters, time formatting
  onboarding.ts           assessJoinUrl + guidance text
features/connection/LiveSwarmGateway.ts   viewFromSnapshot now carries jobs/events/series/detail; health adds lan_ip
features/simulation/SimulationSwarmGateway.ts   demo adds worker detail, one simulated job, events, per-tick series (pure function of tick)
components/command/       Overview, Inspector, WorkerTable, Workload, EventStream, Onboarding, Charts (custom SVG), format
components/visualizations/Topology.tsx    + arrow/Home/End roving focus, stale dimming, compact mode above 14 workers
pages/Command.tsx         composes the page in the Phase 01 .dgrid / .dc panel layout
styles/command.css        layout glue only; tokens and lab classes reused
```

## Decisions
- **Router/store retained** (no demonstrated limitation). **Charts are hand-written SVG** (lab `.frame/.plot` styling); no charting library.
- **Selection** lives in `selectionStore` with the gateway epoch. Topology, table and inspector read the same resolved selection; a worker that vanishes, or a mode switch, resolves to none.
- **Unavailable vs zero**: `deriveMetrics` returns `{value:null}` before any data and for metrics the source does not provide; real zeros only once data exists. UI renders `—` plus an accessible reason.
- **Live/demo isolation**: unchanged controller (one gateway, epoch guard). Demo is a pure function of the tick, with no network; live starts from `emptyView('live')` and never receives demo data. Events, series and selection are per gateway, so a mode switch or retry starts clean.
- **Session history** (events, series) lives in the gateway view, bounded (200 / 240), labelled session-only. No fabricated or back-filled history.
- **Read-only**: no component in `components/command` issues a request or renders a mutating control.
- **Scale**: topology drops labels above 14 workers (table carries detail). Layout beyond roughly 60 workers was not tested.
