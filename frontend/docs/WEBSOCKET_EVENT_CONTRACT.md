# WEBSOCKET_EVENT_CONTRACT

Derived from source, read-only, not exercised against a running server. Message shapes are exactly the keys the code reads or writes. Sources: `backend/app/main.py` (socket handlers), `backend/app/coordinator.py` (senders/handlers), `worker/src/main.js` and `worker/src/inference.worker.js` (the only existing worker client).

## 0. Which sockets the new frontend may use

| Socket | New frontend | Why |
|---|---|---|
| `/ws/dashboard` | **Consume** (read-only) | Live cluster snapshot and event stream |
| `/ws/ingest/{job_id}` | **Use** (PIN) | Stream items into a stream job |
| `/ws/worker` | **Never connect** | It registers a *worker*, receives item text and can submit results. A UI connecting here would fake a node and corrupt metrics. The worker experience is the existing `/worker/` page, linked not reimplemented. |

All three use JSON text frames. Scheme follows the page: `wss:` on https, `ws:` on http. No subprotocol, no origin check (`websocket.accept()` unconditional), no server-initiated ping/pong beyond what uvicorn does by default.

## 1. `/ws/dashboard`  (`main.py:ws_dashboard`, `coordinator.py:broadcast_dashboard`)

- **Auth: none.** (Observation, see BACKEND_API_CONTRACT §10.)
- On connect the server immediately sends `{"type":"snapshot","snapshot":Snapshot}`.
- After that, every state-changing event is broadcast as `{"type":<event>,"payload":<object>,"snapshot":Snapshot}`: the **full snapshot is repeated in every message**. The client can therefore treat each message as "replace store with `snapshot`" and use `type`/`payload` only for UI cues (toasts, animation triggers).
- The server loops on `receive_text()` and ignores content. A client may send a periodic text frame as an application keepalive; nothing is replied.
- If a send to a socket throws, the server silently drops that socket. There is no resume token, no sequence number and no "missed events" replay. On reconnect the first `snapshot` message is the only recovery path.
- `Snapshot.events` is capped at 40 (newest first); the server log holds 200 but is exposed nowhere else.

### 1.1 Event types broadcast (exhaustive search of `broadcast_dashboard(`)

| `type` | Emitted from | `payload` | Meaning |
|---|---|---|---|
| `snapshot` | `ws_dashboard` (on connect only) | none (no payload key) | initial state |
| `cluster_created` | `create_cluster` | `{}` | cluster reset; all jobs/workers gone |
| `model_configured` | `set_model` | `{}` | organizer set the cluster model |
| `model_mirror_progress` | `main.py:mirror_model` callback | `{model_id, file_index, total_files, file, downloaded_bytes}` | LAN mirror download progress (per file completed) |
| `worker_registered` | `register_worker` | `{}` | worker joined or reconnected |
| `worker_visibility` | `handle_visibility` | `{}` | tab hidden/visible |
| `worker_model_progress` | `handle_model_progress` | `{}` | worker reported model load progress |
| `worker_disconnected` | `handle_disconnect` | `{}` | socket closed |
| `job_created` | `create_job` | `{}` | |
| `job_updated` | `append_job_items`, `close_job_stream` | `{}` | |
| `chunk_assigned` | `assign_next_chunk` | `{}` | |
| `chunk_completed` | `handle_chunk_result` (accepted) | `{}` | |
| `stale_attempt_rejected` | `handle_chunk_result` (not accepted) | `{}` | late/duplicate/unknown result |
| `chunk_failed` | `handle_chunk_error` | `{}` | worker reported an error |
| `attempts_timed_out` | `reap_stale_attempts_once` | `{}` | heartbeat reaper requeued chunks |
| `benchmark_started` | `run_benchmark` | `{}` | |
| `benchmark_finished` | `run_benchmark` | `{}` | emitted after completed **or** failed |

Note: payloads are empty for everything except mirror progress. Identifiers of the affected worker/job/chunk are **not** in `payload`; the frontend must diff consecutive snapshots (or read `snapshot.events[0].meta`) to know what changed. Heartbeats do not broadcast, so `worker.last_seen_at` and in-chunk progress are not live.

Frequency: one broadcast per event, each carrying the whole snapshot. With N workers a chunk-heavy job produces roughly 2 messages per completed chunk plus assignment messages. The store must coalesce (for example one render per animation frame).

### 1.2 `Snapshot.events[].kind` values (`_record_event` call sites)

`cluster_created`, `model_configured`, `worker_joined`, `worker_reconnected`, `worker_standby`, `worker_active`, `worker_ready`, `worker_model_error`, `worker_disconnected`, `job_created`, `stream_items_appended`, `stream_closed`, `speculative_assigned`, `chunk_requeued`, `job_completed`, `benchmark_completed`, `benchmark_failed`.
(Distinct from the socket `type` values above; note a heartbeat timeout is reported as `chunk_requeued` with the reason `Heartbeat timeout > Ns`, and a worker-reported error also yields `chunk_requeued`.) `meta` may hold `worker_id`, `job_id`, `chunk_id`.

## 2. `/ws/worker`  (`main.py:ws_worker`) — reference only

### 2.1 Client → server

| `type` | Fields read | Handler | Notes |
|---|---|---|---|
| `register` | `workerId`, `sessionId`, `displayName`, `capabilities:{backend, deviceLabel, cores, memoryGB}`, `modelLoadedId`, `activeAttemptId`, `visibility` | `coordinator.register_worker` | Must be first; any other message before it → `{type:"error",error:"Must register first"}` |
| `model_progress` | `modelId`, `status` ("loading"/"downloading"/"ready"/"error"), `pct`, `message` | `handle_model_progress` | `ready` → worker READY and may get a chunk; `error` → worker ERROR |
| `worker_visibility` | `state` ("hidden"/"visible") | `handle_visibility` | READY+idle ↔ STANDBY |
| `request_work` | - | `assign_next_chunk` | |
| `heartbeat` | `attemptId`, `completedInChunk` | `handle_heartbeat` | refreshes attempt `last_heartbeat_at` |
| `chunk_result` | `jobId`, `chunkId`, `attemptId`, `predictions:[{itemId,label,confidence,raw,latencyMs}]`, `durationMs` | `handle_chunk_result` | |
| `chunk_error` | `attemptId`, `error` (plus `jobId`, `chunkId`) | `handle_chunk_error` | |

### 2.2 Server → client

| `type` | Fields | Sent when |
|---|---|---|
| `registered` | `workerId, displayName, clusterId, heartbeatIntervalMs, model, resumeAttemptId` | after register |
| `load_model` | `model: ModelSpec` | model set, or worker registered while LOADING_MODEL |
| `assign_chunk` | `jobId, chunkId, attemptId, retryCount, isSpeculative, items:[{id,text}]` | work available |
| `no_work` | `retryAfterMs` (1500; 1000 with `reason:"worker_limit"`) | nothing to assign |
| `ack_result` | `jobId, chunkId, attemptId, accepted, reason` | after chunk_result. `reason` ∈ `unknown_ids`, `worker_mismatch`, `already_completed`, `stale_attempt`, null |
| `cancel_attempt` | `attemptId, reason:"completed_by_peer"` | a speculative sibling won |
| `error` | `error` | unregistered message |

### 2.3 State machines (as implemented)

**Worker status** (`WorkerStatus`): `connected` → (`load_model`) `loading_model` → `ready` ⇄ `inferring`; `ready` ⇄ `standby` (tab hidden/visible); any → `disconnected` (socket close, or heartbeat reaper while inferring); `error` (model load error). Reconnect with the same `workerId` reuses the record and increments `reconnect_count`; if the worker reports the cluster model as loaded it skips loading.

**Attempt** (`AttemptStatus`): `in_flight` → `completed` | `timed_out` (reaper: no heartbeat for `heartbeat_timeout_s`, checked every 1 s) | `failed` (worker error or disconnect) | `cancelled` (sibling finished, or late result).

**Chunk** (`ChunkStatus`): `pending` → `in_flight` → `completed`; a failed/timed-out chunk with no surviving sibling returns to `pending`, `retry_count++`, goes on the retry queue, `job.requeued_chunks++`.

**Speculative backup**: when no pending or retry work remains, an idle ready worker may receive a duplicate of an in-flight chunk older than `speculative_after_s` (max 2 attempts per chunk; disabled when `max_active_workers` is set). First accepted result wins.

**Job**: `pending` → `running`/`streaming` → `completed` (batch: when drained; stream: only after close and drained). `cancelled` is declared and never assigned.

Adaptive chunking: `recommended_chunk_size = clamp(round(avg_items_per_sec × target_chunk_duration_s), job.min, job.max)` using an EMA (0.45 new / 0.55 old) (`coordinator.py:866-875`). Initial recommendation is 8 for WebGPU, 3 otherwise (`coordinator.py:325`).

## 3. `/ws/ingest/{job_id}?pin=…`  (`main.py:ws_ingest`)

| Aspect | Detail |
|---|---|
| Auth | `?pin=` query if a PIN is configured; otherwise open. Invalid → close **1008** "Invalid or missing organizer PIN" **before accept** |
| Unknown job | close 1008 "Job not found" before accept |
| Client → server | `{"items":[WorkItemInput…]}` or a single `{"text":…,"label"?,…}`; or `{"type":"close"}` |
| Server → client | `{"type":"ack","added":N,"job":SerializedJob}` per non-empty batch; `{"type":"closed","job":SerializedJob}` after close, then the server breaks (socket ends) |
| Errors | An invalid item (for example empty `text`) raises inside the handler; only `WebSocketDisconnect` is caught, so the connection is torn down. Items missing `text` are not reported to the client. The adapter must validate before sending. |
| Closed stream | `append_job_items` raises `ValueError`; **not caught here** → socket drops with no message. Check `job.stream_closed` client-side first. |
| PIN in URL | query strings appear in server access logs and browser history; accepted limitation, mention in risk register |

## 4. Frontend consumption rules (adapter requirements)

1. Validate every inbound frame with a runtime schema; unknown `type` values must be ignored, not thrown.
2. Treat `snapshot` as the single source of truth; derive deltas locally.
3. Reconnect with exponential backoff (1 s → 10 s cap, jitter), reset after a successful snapshot; surface `connecting | live | stale | offline` to the user. Mark all derived rates `stale` when the socket is down.
4. On every reconnect, re-fetch `GET /api/cluster` only if the first WS message does not arrive within a timeout (REST fallback / polling at 2 s while the socket is down).
5. Never display a metric as live unless it came from a snapshot received in the last N seconds (N configurable, default 10 s).
6. Never send anything other than optional keepalive text on `/ws/dashboard`.
7. For `/ws/ingest`: send only validated non-empty `text` items, one socket per job, and stop sending when `job.stream_closed` is true.
8. Treat `mirror` progress as **approximate** (`downloaded_bytes` is cumulative; total size is unknown to the client until the final response).

## 5. Test fixtures required for 02B

Record sample frames for each type above from the existing tests' mock worker (`backend/tests/test_coordinator.py`, `run_mock_worker`) into `frontend/tests/fixtures/` **as hand-written JSON derived from this contract**, then contract-test against a running backend in a developer-only script. Fixtures are labelled "contract fixture, not captured telemetry".
