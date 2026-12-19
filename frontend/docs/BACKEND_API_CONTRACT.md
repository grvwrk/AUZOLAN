# BACKEND_API_CONTRACT

Status: **derived from source, read-only.** Nothing here was run against a live backend (the audit environment has no FastAPI install and no network). Every row cites the file and function it came from. Anything not listed here does not exist in the backend as of this snapshot. Verify against `GET /openapi.json` (FastAPI serves it by default; `main.py` does not disable it) in Phase 02B before relying on a field.

Source root: `backend/app/`. Line numbers refer to the supplied snapshot.

Legend for auth: **PIN** = `require_organizer_pin` (`main.py:51`). **none** = unauthenticated.

## 1. Authentication (Organizer PIN)

| Item | Behaviour | Source |
|---|---|---|
| Header | `X-Auzolan-Pin: <pin>` | `main.py:require_organizer_pin` |
| Query alternative | `?pin=<pin>` (also the only method for `/ws/ingest`) | `main.py:require_organizer_pin`, `ws_ingest` |
| Comparison | `secrets.compare_digest` (constant time) | `main.py:59` |
| Disabled when | PIN is empty string (`--pin none` sets `AUZOLAN_PIN=""`) | `run.py:main`, `coordinator.py:Coordinator.__init__` |
| Default | 6-digit random PIN printed by `run.py`; `Coordinator()` itself generates one if no env var | `run.py:94-95`, `coordinator.py:89` |
| Failure | HTTP 401 `{"detail":"Invalid or missing organizer PIN"}`; WS close code 1008 | `main.py:60`, `ws_ingest` |
| Discovery | `GET /api/health` returns `auth_required` (bool) without needing the PIN | `main.py:health` |
| Check a PIN | `GET /api/auth/verify` → `{"ok":true}` or 401 | `main.py:verify_auth` |
| Not present | No rate limiting, lockout, sessions, tokens, logout or per-user identity. A 6-digit PIN is brute-forceable on a LAN. | (absence) |

Mutating endpoints are PIN-gated. **Read endpoints are not** (see §10 observations).

## 2. REST endpoints

### 2.1 Health, cluster, QR

| Method | Path | Auth | Request | Response | Source |
|---|---|---|---|---|---|
| GET | `/api/health` | none | - | `{ok, cluster_id, lan_ip, auth_required}` | `main.py:health` |
| GET | `/api/auth/verify` | PIN | - | `{ok:true}` | `main.py:verify_auth` |
| GET | `/api/cluster` | none | - | **Snapshot** (§4) | `main.py:get_cluster` → `coordinator.get_snapshot` |
| POST | `/api/cluster` | PIN | `CreateClusterRequest` (§3) | Snapshot | `main.py:create_cluster` → `coordinator.create_cluster` |
| GET | `/api/cluster/qr` | none | - | `image/png` of `cluster.join_url` | `main.py:get_cluster_qr` |

**`POST /api/cluster` is destructive.** `Coordinator.create_cluster` clears workers, jobs, items, chunks, attempts, results, the event log, and calls `store.clear_jobs()` (deletes persisted jobs/items/results). It closes every worker socket (code 1000, "Cluster reset"). It does **not** clear `self.benchmarks` or the `benchmarks` table. The UI must require explicit confirmation. (`coordinator.py:237-264`)

Both GET `/api/cluster` and POST call `_sync_origin`, which rewrites `cluster.join_url` from the request's scheme and `Host` header (localhost/127.0.0.1 → LAN IP). The join URL therefore depends on how the *first* caller reached the backend. (`main.py:87`, `coordinator.py:update_network_origin`)

### 2.2 Models and LAN model host

| Method | Path | Auth | Request | Response | Source |
|---|---|---|---|---|---|
| GET | `/api/models` | none | - | `{local_models: LocalModel[]}` | `main.py:get_models` → `lan_models.list_local_models` |
| POST | `/api/cluster/model` | PIN | `ModelSpec` | Snapshot | `main.py:set_cluster_model` → `coordinator.set_model` |
| POST | `/api/models/mirror` | PIN | `MirrorModelRequest` | `{ok:true, slug, lan_path, model_id, file_count, total_bytes}` | `main.py:mirror_model` → `lan_models.mirror_hf_model` |
| POST | `/api/models/upload` | PIN | multipart: `slug` (form), `files` (list of files) | `{ok, slug, lan_path, files: string[]}` | `main.py:upload_model_files` → `lan_models.save_uploaded_model_file` |
| GET | `/models/{slug}/{file_path:path}` | none | - | file bytes; `Access-Control-Allow-Origin: *`, `Cache-Control: public, max-age=86400` | `main.py:serve_lan_model_file` |

`LocalModel` = `{slug, lan_path, file_count, total_bytes, has_config, has_onnx, files: string[≤40]}` (`lan_models.py:list_local_models`). `lan_path` here has **no trailing slash**; `ModelSpec.lan_path` set by `set_cluster_model` **does** (`/models/{slug}/`).

`POST /api/cluster/model` behaviour (`main.py:142-157`):
- `source:"lan"`: `model_id` is slug-sanitized; if the directory is missing and the id contains `/`, retries with `/`→`--`; 404 `Local model '<slug>' not found in backend/models/` if still missing. On success `model_id` is overwritten with the slug and `lan_path` set.
- `source:"hf"`: stored unchanged; **workers download from Hugging Face themselves** (`inference.worker.js:loadModel` sets `allowRemoteModels=true`). The backend does not check the id exists.
- Then `set_model` marks every non-disconnected worker whose `model_loaded_id` differs as `loading_model` and sends `load_model` to it.

`mirror` runs **inside the HTTP request** and can take minutes; progress is pushed on `/ws/dashboard` as `model_mirror_progress` (see WEBSOCKET_EVENT_CONTRACT). Errors are returned as HTTP 400 with `detail = str(exc)` (includes upstream HTTP errors). The coordinator host needs outbound access to `huggingface.co` (`lan_models.py:102,130`). File selection is by `dtype` heuristic on filenames (`_matches_dtype`, `_select_repo_files`); if no file matches the dtype it silently falls back to **all** ONNX files.

`upload`: the saved relative path comes from each part's `filename`. A browser only sends a bare filename unless the client sets the third `FormData.append(name, blob, relativePath)` argument, so the frontend must set it explicitly to preserve subfolders (`onnx/model_quantized.onnx`). `saved` returns `dest.name` (basename only).

There is **no** endpoint to delete or rename a local model, to read model metadata beyond the listing, or to validate that a model works with a task.

### 2.3 Datasets

| Method | Path | Auth | Response | Source |
|---|---|---|---|---|
| GET | `/api/datasets` | none | `{datasets: [{id, name, description, labels, count}]}` (`datasets.py:list_datasets`) | `main.py:api_list_datasets` |
| GET | `/api/datasets/{dataset_id}` | none | `{dataset_id, items: WorkItemInput[]}`; 404 `detail=str(KeyError)` | `main.py:api_get_dataset` |

Built-in ids: `sentiment-120` (labels POSITIVE/NEGATIVE, ids `sent_001…`), `support-tickets-120` (labels billing/bug/feature/account, ids `tkt_001…`). Items are generated deterministically from templates; they carry ground-truth `label`. No dataset create/delete/persist API exists: "dataset management" in the backend means built-ins plus per-job uploads.

### 2.4 Jobs (batch and stream)

| Method | Path | Auth | Request | Response | Source |
|---|---|---|---|---|---|
| POST | `/api/jobs` | PIN | `CreateJobRequest` | Serialized job | `main.py:create_job` → `coordinator.create_job` |
| POST | `/api/jobs/upload` | PIN | multipart: `file`, `name`="Uploaded Batch Job", `mode`="batch", `min_chunk_size`=2, `max_chunk_size`=32 | Serialized job | `main.py:create_job_from_upload` |
| POST | `/api/jobs/{job_id}/items` | PIN | `{items: WorkItemInput[≥1]}` | Serialized job | `main.py:append_job_items` |
| POST | `/api/jobs/{job_id}/close` | PIN | - | Serialized job | `main.py:close_job_stream` |
| GET | `/api/jobs` | none | `{jobs: SerializedJob[]}` newest first | `main.py:list_jobs` |
| GET | `/api/jobs/{job_id}` | none | Serialized job; 404 `Job not found` | `main.py:get_job` |
| GET | `/api/jobs/{job_id}/results` | none | `{job, results: Result[]}` | `main.py:get_job_results` |
| GET | `/api/jobs/{job_id}/export?format=csv\|json` | none | file download | `main.py:export_job_results` |

Upload parsing (`main.py:_parse_uploaded_items`): UTF-8 (BOM tolerated). `.json` = array of `{text,label?,id?,metadata?}`; `.jsonl`/`.ndjson` = one object per line; `.csv` = header row; text from column `text`, `input` or `prompt`; label from `label` or `target`; optional `id`; rows with empty text skipped; any other extension = one item per non-empty line. Parse failure → 400 `Failed parsing upload: …`. Note the upload endpoint does **not** accept `cloud_cost_per_1k_items_usd` (it defaults to 0.25).

Semantics worth encoding in the UI:
- A **batch** job is created with `stream_closed=true`; an empty batch job completes immediately (`coordinator.py:527-530`). Appending to a batch job returns 400 `stream is already closed`.
- A **stream** job starts `streaming` (even with zero items); it only completes after `close` and after all pending, retry and in-flight chunks drain (`_check_job_completed_locked`).
- Appending to a completed/pending job reopens it to running/streaming (`coordinator.py:572-575`).
- Item ids are optional; duplicates are re-id'd silently (`_to_work_items`), so client-supplied ids are **not guaranteed** to survive. The Prediction Inspector must join by the ids returned in results, not by position.
- There is **no cancel/delete/pause job endpoint.** `JobStatus.CANCELLED` exists in `models.py:132` but nothing in `coordinator.py` or `main.py` sets it. "Job cancellation" in the brief cannot be implemented against this backend; see OPEN_QUESTIONS Q-B1.
- "Recovery" is automatic and observable only through counters (`failed_attempts`, `timed_out_attempts`, `requeued_chunks`) and events (`chunk_requeued`). No client-initiated retry exists.
- `GET …/results` returns every result in one response (no pagination, filter or sort) and includes the source `text`. Results exist only for completed chunks.

Result object (`models.py:ItemPrediction` + `text` added in `main.py:349`): `{item_id, predicted_label, raw_output, confidence|null, latency_ms|null, ground_truth|null, is_correct|null, worker_id, chunk_id, attempt_id, text}`. `raw_output` is arbitrary JSON (classification output array, zero-shot output object, or a generated string).

Export rows (`main.py:356-411`): `item_id, text, predicted_label, ground_truth, is_correct, confidence, latency_ms, worker_id, chunk_id, attempt_id`; JSON export wraps `{job, results}`; missing values become empty strings; `raw_output` is **not** exported. Filename `"{job_id}_results.{csv|json}"` via `Content-Disposition: attachment`.

### 2.5 Benchmarks

| Method | Path | Auth | Request | Response | Source |
|---|---|---|---|---|---|
| POST | `/api/benchmarks/run` | PIN | `BenchmarkRunRequest`; `?wait=false` (default) | `{ok:true, started:true, note}`; 400 if no ready/inferring worker | `main.py:run_benchmark` |
| POST | `/api/benchmarks/run?wait=true` | PIN | same | `BenchmarkReport` after completion (blocks up to 2×300 s); 400 on error | same |
| GET | `/api/benchmarks` | none | `{benchmarks: BenchmarkReport[]}` oldest first | `main.py:list_benchmarks` |

Mechanics (`coordinator.py:run_benchmark`): sets `cluster.max_active_workers=1`, runs a batch job `"<name> [1-worker]"`, waits for completion (300 s timeout each), then clears the limit and runs `"<name> [N-worker swarm]"` with identical items. `speedup_factor = multi.throughput / single.throughput`, rounded to 3 dp. Both jobs appear in `/api/jobs` as ordinary jobs. With `wait=false` the response does not contain the benchmark id; the client must find it via `/api/benchmarks` or the dashboard socket (`benchmark_started`).

Interpretation caveats the UI must show (derived from the code, not speculation): the second run reuses an already loaded model and warm runtime, so ordering favours the swarm run; speculative backup attempts are disabled while `max_active_workers` is set; throughput is `completed_items / elapsed` per job and includes scheduling and queue effects. These are properties of the measurement, to be labelled next to any speed-up number.

## 3. Request schemas (`models.py`)

| Schema | Fields (default; constraints) |
|---|---|
| `ModelSpec` | `model_id` (required, min 1), `source` ("hf" \| "lan", default "hf"), `task` ("text-classification" default \| "zero-shot-classification" \| "text-generation"), `dtype` ("q8"), `labels` ([]), `prompt_template` (null), `max_new_tokens` (16; 1–256), `lan_path` (null), `configured_at` (now) |
| `WorkItemInput` | `id?`, `text` (required, min 1), `label?`, `metadata` ({}) |
| `CreateClusterRequest` | `name` ("Auzolan Swarm"), `heartbeat_interval_ms` (2500; 500–15000), `heartbeat_timeout_s` (20; 3–120), `target_chunk_duration_s` (5; 1–30), `speculative_after_s` (3; 0–60) |
| `CreateJobRequest` | `name` ("Batch Classification"), `mode` ("batch"\|"stream"), `items` ([]), `min_chunk_size` (2; 1–64), `max_chunk_size` (32; 1–256), `cloud_cost_per_1k_items_usd` (0.25; ≥0) |
| `AppendItemsRequest` | `items` (≥1) |
| `MirrorModelRequest` | `model_id` (required), `slug?`, `revision` ("main"), `dtype` ("q8"; may be null) |
| `BenchmarkRunRequest` | `name` ("1-vs-N Swarm Benchmark"), `items` (**≥2**), `min_chunk_size` (2; 1–32), `max_chunk_size` (16; 1–128) |

Not validated by the backend: `min_chunk_size ≤ max_chunk_size`; `labels` non-empty for zero-shot; `prompt_template` placeholders (`{text}`, `{labels}` are the only substitutions, `inference.worker.js:buildGenerativePrompt`). The UI should validate these client-side.

`ModelSpec.task` behaviour on the worker (`inference.worker.js:inferItem`): classification returns `{label, score}` of the top result; zero-shot uses `labels` (default positive/negative/neutral); text-generation builds a prompt, decodes greedily and extracts a label by exact or substring match against `labels`, else the first line of output. Zero-shot and generation accuracy therefore depends on `labels` matching ground truth strings (comparison is case-insensitive trim, `coordinator.py:_normalize_label`).

## 4. Response shapes

### Snapshot (`coordinator.py:get_snapshot`)
```
{
  cluster:   ClusterInfo,
  auth_required: boolean,
  stats:     {online_workers, ready_workers, inferring_workers, standby_workers, total_workers_seen},
  workers:   Worker[],
  jobs:      SerializedJob[]   // newest first
  benchmarks: BenchmarkReport[] // newest first (note: GET /api/benchmarks is oldest first)
  events:    Event[]           // newest first, max 40 (server keeps 200)
}
```
`ClusterInfo`: `{cluster_id, name, created_at, join_url, heartbeat_interval_ms, heartbeat_timeout_s, target_chunk_duration_s, speculative_after_s, max_active_workers|null, model: ModelSpec|null}`.

`Worker` (`models.py:WorkerInfo`): `worker_id, session_id, display_name, device_label, backend ("webgpu"|"wasm"|"unknown"), cores|null, memory_gb|null, status ("connected"|"loading_model"|"ready"|"inferring"|"standby"|"disconnected"|"error"), model_loaded_id, model_progress (0–100), model_message, active_chunk_id, active_attempt_id, items_completed, chunks_completed, chunks_failed, avg_items_per_sec, recommended_chunk_size, reconnect_count, connected_at, last_seen_at`.

`SerializedJob` = `Job` + computed fields (`coordinator.py:_serialize_job`): `job_id, name, mode, status ("pending"|"running"|"streaming"|"completed"|"cancelled"), stream_closed, created_at, started_at|null, completed_at|null, total_items, completed_items, failed_attempts, timed_out_attempts, requeued_chunks, labelled_items, correct_items, min_chunk_size, max_chunk_size, cost_assumptions:{cloud_cost_per_1k_items_usd, note}, accuracy|null, elapsed_seconds, throughput_items_per_sec, estimated_cloud_cost_usd, pending_items, retry_chunks, in_flight_chunks`.

`Event`: `{ts (ISO), kind, message, meta: {job_id?, chunk_id?, worker_id?}}`. Kinds are enumerated in WEBSOCKET_EVENT_CONTRACT §5.

`BenchmarkReport`: `{benchmark_id, name, created_at, model_id|null, single: Entry|null, multi: Entry|null, speedup_factor|null, status ("running"|"completed"|"failed"), error|null}`; `Entry`: `{mode ("single_worker"|"multi_worker"), worker_limit|null, workers_used, job_id, items_completed, elapsed_seconds, throughput_items_per_sec, accuracy|null, estimated_cloud_cost_usd}`.

`estimated_cloud_cost_usd = completed_items/1000 × cloud_cost_per_1k_items_usd`, **a placeholder, not a quote**; the backend ships its own caveat string in `cost_assumptions.note` and the UI must display it verbatim next to any cost.

### What the snapshot does NOT expose
Chunks, attempts, per-chunk assignment history, speculative flags, per-worker current item progress (heartbeat `completedInChunk` is stored on the attempt but never serialized), time series of any kind, per-worker latency percentiles, CPU/GPU/battery/network metrics. See DESIGN_SYSTEM_MAPPING §5 and OPEN_QUESTIONS Q-B2.

## 5. Static assets served by the backend

| Path | What | Source |
|---|---|---|
| `GET /` | `backend/static/organizer.html` (existing organizer console, untouched) | `main.py:organizer_console` |
| `/worker/*` | `worker/dist` static mount (`html=True`) if built; otherwise a 503 placeholder at `/worker` | `main.py:551-559` |
| `/models/{slug}/…` | LAN model files | §2.2 |
| `/docs`, `/redoc`, `/openapi.json` | FastAPI defaults (not disabled in code) | `main.py:76` |

The backend has **no mount for a second frontend**. The new frontend must be hosted elsewhere (see FRONTEND_ARCHITECTURE §8).

## 6. Worker lifecycle (REST-visible)
Registration happens only over `/ws/worker` (WEBSOCKET_EVENT_CONTRACT §2). Through REST the lifecycle is observable as `Worker.status` and the events log. The worker page is `GET {origin}/worker/`; its identity is `sessionStorage.auzolan_worker_id` (per tab) and `localStorage.auzolan_device_id` (per device) (`worker/src/main.js:24-34`). Disconnected workers stay in `workers` with `status:"disconnected"` until a cluster reset.

## 7. Persistence and restoration (`storage.py`, `coordinator.py:_hydrate_from_store`)
- SQLite (WAL) at `AUZOLAN_DB_PATH` or `backend/auzolan_state.db`. Tables: `jobs`, `job_items`, `job_results`, `benchmarks` (JSON payload columns).
- Saved on: job create/append/close, each accepted chunk (results + job), requeue, benchmark start/finish.
- Restored at startup: jobs, items, results, benchmarks. Pending queue is rebuilt as items without a result. Completed jobs get their completion event set.
- **Not** persisted: cluster id/name/settings, model spec, workers, chunks, attempts, event log. After a restart the cluster has a **new id and no model**; jobs that were `running` stay `running` but nothing runs until a model is set and workers register. The Command Center must surface "restored jobs, no model configured" explicitly.
- `reset cluster` wipes persisted jobs (not benchmarks).

## 8. Error handling summary
| Condition | Status | Body |
|---|---|---|
| Missing/invalid PIN | 401 | `{"detail":"Invalid or missing organizer PIN"}` |
| Unknown job | 404 | `{"detail":"Job not found"}` or `Job '<id>' not found` (append/close pass `str(KeyError)`, which includes quotes) |
| Unknown dataset | 404 | `detail = str(KeyError)`, e.g. `"Dataset 'x' not found"` wrapped in quotes by `str(KeyError)` |
| Local model missing | 404 | `Local model '<slug>' not found in backend/models/` |
| Stream already closed | 400 | `Job '<id>' stream is already closed` |
| Benchmark with no ready worker | 400 | `At least 1 ready worker with a loaded model is required` (with `wait=true`: `…to run a benchmark`) |
| Upload parse/model mirror failures | 400 | `detail` string |
| Schema/constraint violation | 422 | FastAPI `{"detail":[{loc,msg,type,…}]}` |
| Unhandled | 500 | server default; not shaped by app code |

The adapter layer must accept `detail` as either string or array and normalize to one `ApiError {status, message, fieldErrors?}`.

## 9. HTTPS, CORS and origins
- **CORS** (`main.py:78-84`): `allow_origins=["*"]`, `allow_credentials=True`, all methods, all headers. A browser app on another origin (for example the Vite dev server) can therefore call the REST API with `fetch` **without credentials mode "include"**. The PIN travels in a custom header, which triggers a preflight; Starlette answers preflight for `*`+credentials by echoing the origin. Treat as "expected to work, verify in 02B" rather than proven.
- **WebSocket** has no CORS; the server does **not** check the `Origin` header on any socket (`accept()` is unconditional). Any web page the organizer visits can open `/ws/dashboard` (read-only snapshot data) and, if it knows the PIN, `/ws/ingest/{job}`.
- **HTTPS**: `run.py --auto-https` writes a self-signed RSA-2048 cert (SAN: localhost, 127.0.0.1, LAN IP; 30 days) to `backend/.certs/`, or `--ssl-certfile/--ssl-keyfile` for a real one. Scheme is exported via `AUZOLAN_SCHEME`. Purpose: mobile browsers only expose `navigator.gpu` in a secure context. The cert is regenerated every start, so each run produces a new certificate that phones and browsers must trust again.
- Worker URLs are derived from `location` (`main.js:201`), so the worker only works when loaded from the coordinator origin itself.

## 10. Observations for the backend owner (not changed here)
Reported, not fixed, per PROTECTED_FILES_POLICY.
1. Read endpoints (`/api/cluster`, `/api/jobs*`, results, export, `/ws/dashboard`) are unauthenticated, yet they expose item text and predictions. Anyone on the LAN can read a job's data without the PIN.
2. `/ws/worker` is unauthenticated: any LAN client can register as a worker, receive item text, and submit results.
3. `serve_lan_model_file`, `resolve_model_dir` and `save_uploaded_model_file` guard path traversal with `str(path).startswith(str(base))`, which also matches sibling directories sharing a prefix (`models/foo` vs `models/foobar`). Impact is limited to inside `backend/models/`, but `Path.is_relative_to` is the safer check.
4. `run_benchmark` with `wait=false` starts `asyncio.create_task(...)` without keeping a reference (Python may garbage-collect unreferenced tasks).
5. `create_cluster` does not clear `self.benchmarks`; benchmark entries can reference jobs that no longer exist after a reset.
6. `GET /api/benchmarks` is oldest-first while the snapshot's `benchmarks` is newest-first.
7. `/ws/worker` registers any `workerId` string from the client; a reconnect with an existing id takes over that worker record.
8. `README.md` at repo root is empty; `backend/README.md` documents the PowerShell workflow.
