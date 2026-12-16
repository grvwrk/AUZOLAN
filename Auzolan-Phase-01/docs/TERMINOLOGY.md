# TERMINOLOGY

Use these terms consistently in code, UI, and copy. "PDF" = `docs/source/Auzolan.pdf`.

## Terms from the PDF (Confirmed)

| Term | Meaning |
|---|---|
| Auzolan | The project: a self-healing, browser-based AI compute swarm |
| Coordinator | Runs on organizer's laptop; owns job queue, assigns chunks, tracks heartbeats, handles retries, aggregates results, serves dashboard. Does not run the main inference workload |
| Browser worker | A participant's browser that loads a quantized model and runs inference on assigned chunks |
| LAN model host | Serves quantized model files over the local network |
| Dashboard | Displays workers, queue depth, throughput, completed jobs, failures, accuracy, cost comparison |
| Benchmark runner | Runs controlled one-worker vs multi-worker experiments |
| Job / batch job | A labelled dataset to be classified |
| Chunk | A small subset of a job assigned to a worker |
| Attempt | One assignment of a chunk to a worker; has its own attempt ID |
| Heartbeat | Periodic signal from worker to coordinator |
| Timeout | Coordinator decides a worker stopped responding |
| Requeue / reassign | Return an unfinished chunk to the queue and give it to another worker |
| Data parallelism | Same model on every worker, different data subsets |
| Quantized model | Small compressed model suitable for browser execution |
| WebGPU, WASM/CPU fallback | Execution backends named in the PDF |

## Terms introduced by this project (Proposed)

| Term | Meaning |
|---|---|
| Provenance class | Confirmed / Proposed / Optional / Simulated / Future integration |
| SwarmGateway | Proposed frontend interface between UI and a data source (simulation now, WebSocket later) |
| Simulation | The deterministic in-browser model driving all prototype views. Not real inference |
| Scenario | A scripted, seeded simulation setup |
| Proposed contract sketch | Illustrative message/event shape; not an existing API |
| Prototype views | The six simulated product interface concepts |
| Narrative site | The 16-section proposal page at `/` |

## Wording rules

- Say "simulated", not "live", for prototype data. Say "estimated cost", never "savings" without assumptions beside it.
- Do not say a participant's device "is computing" in any simulated view; say "simulated worker".
- Do not use "secure" or "private" as unqualified claims about the system.
- Use "chunk" and "attempt" exactly as defined; do not substitute "task" and "job" interchangeably in data labels (UI copy may say "task queue" if mapped clearly to chunks).
