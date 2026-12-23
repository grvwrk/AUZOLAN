import type { ClusterEvent, ClusterInfo, Health, JobSummary, ModelSpec, Result, Snapshot, WorkerInfo } from '../../types/contracts';
import { WORKER_STATUSES, JOB_STATUSES, err, ok } from '../../types/contracts';

// Tolerant validators: required keys are checked, unknown keys are ignored, optional/nullable
// fields are normalised. The backend returns untyped dicts for most routes, so nothing is assumed.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const bool = (v: unknown, d = false): boolean => (typeof v === 'boolean' ? v : d);
const bad = (msg: string) => err({ kind: 'malformed' as const, message: msg });

function parseModel(v: unknown): ModelSpec | null {
  if (!isObj(v) || typeof v.model_id !== 'string') return null;
  return {
    model_id: v.model_id,
    source: v.source === 'lan' ? 'lan' : 'hf',
    task: v.task === 'zero-shot-classification' || v.task === 'text-generation' ? v.task : 'text-classification',
    dtype: str(v.dtype, 'q8'),
    labels: Array.isArray(v.labels) ? v.labels.filter((x): x is string => typeof x === 'string') : [],
    prompt_template: strOrNull(v.prompt_template),
    max_new_tokens: num(v.max_new_tokens, 16),
    lan_path: strOrNull(v.lan_path),
  };
}

function parseCluster(v: unknown): ClusterInfo | null {
  if (!isObj(v) || typeof v.cluster_id !== 'string') return null;
  return {
    cluster_id: v.cluster_id,
    name: str(v.name),
    join_url: str(v.join_url),
    heartbeat_interval_ms: num(v.heartbeat_interval_ms, 2500),
    heartbeat_timeout_s: num(v.heartbeat_timeout_s, 20),
    target_chunk_duration_s: num(v.target_chunk_duration_s, 5),
    speculative_after_s: num(v.speculative_after_s, 3),
    max_active_workers: numOrNull(v.max_active_workers),
    model: parseModel(v.model),
  };
}

function parseWorker(v: unknown): WorkerInfo | null {
  if (!isObj(v) || typeof v.worker_id !== 'string') return null;
  const status = WORKER_STATUSES.find((s) => s === v.status);
  if (!status) return null; // unknown status: drop rather than guess a state
  return {
    worker_id: v.worker_id,
    display_name: str(v.display_name, v.worker_id),
    device_label: str(v.device_label, 'Browser'),
    backend: v.backend === 'webgpu' || v.backend === 'wasm' ? v.backend : 'unknown',
    cores: numOrNull(v.cores),
    memory_gb: numOrNull(v.memory_gb),
    status,
    model_loaded_id: strOrNull(v.model_loaded_id),
    model_progress: num(v.model_progress),
    model_message: str(v.model_message),
    active_chunk_id: strOrNull(v.active_chunk_id),
    items_completed: num(v.items_completed),
    chunks_completed: num(v.chunks_completed),
    chunks_failed: num(v.chunks_failed),
    avg_items_per_sec: num(v.avg_items_per_sec),
    recommended_chunk_size: numOrNull(v.recommended_chunk_size),
    reconnect_count: num(v.reconnect_count),
    last_seen_at: str(v.last_seen_at),
  };
}

function parseJob(v: unknown): JobSummary | null {
  if (!isObj(v) || typeof v.job_id !== 'string') return null;
  const status = JOB_STATUSES.find((s) => s === v.status);
  if (!status) return null;
  return {
    job_id: v.job_id,
    name: str(v.name),
    mode: v.mode === 'stream' ? 'stream' : 'batch',
    status,
    stream_closed: bool(v.stream_closed),
    total_items: num(v.total_items),
    completed_items: num(v.completed_items),
    failed_attempts: num(v.failed_attempts),
    timed_out_attempts: num(v.timed_out_attempts),
    requeued_chunks: num(v.requeued_chunks),
    accuracy: numOrNull(v.accuracy),
    elapsed_seconds: num(v.elapsed_seconds),
    throughput_items_per_sec: num(v.throughput_items_per_sec),
    estimated_cloud_cost_usd: num(v.estimated_cloud_cost_usd),
    pending_items: num(v.pending_items),
    retry_chunks: num(v.retry_chunks),
    in_flight_chunks: num(v.in_flight_chunks),
  };
}

function parseEvent(v: unknown): ClusterEvent | null {
  if (!isObj(v) || typeof v.kind !== 'string') return null;
  return { ts: str(v.ts), kind: v.kind, message: str(v.message), meta: isObj(v.meta) ? v.meta : {} };
}

function list<T>(v: unknown, f: (x: unknown) => T | null): T[] {
  return Array.isArray(v) ? v.map(f).filter((x): x is T => x !== null) : [];
}

export function parseSnapshot(v: unknown): Result<Snapshot> {
  if (!isObj(v)) return bad('snapshot is not an object');
  const cluster = parseCluster(v.cluster);
  if (!cluster) return bad('snapshot.cluster missing or invalid');
  const s = isObj(v.stats) ? v.stats : {};
  return ok({
    cluster,
    auth_required: bool(v.auth_required),
    stats: {
      online_workers: num(s.online_workers), ready_workers: num(s.ready_workers), inferring_workers: num(s.inferring_workers),
      standby_workers: num(s.standby_workers), total_workers_seen: num(s.total_workers_seen),
    },
    workers: list(v.workers, parseWorker),
    jobs: list(v.jobs, parseJob),
    events: list(v.events, parseEvent),
    benchmarks: Array.isArray(v.benchmarks) ? v.benchmarks : [],
  });
}

export function parseHealth(v: unknown): Result<Health> {
  if (!isObj(v) || typeof v.ok !== 'boolean') return bad('health response malformed');
  return ok({ ok: v.ok, cluster_id: str(v.cluster_id), lan_ip: str(v.lan_ip), auth_required: bool(v.auth_required) });
}

/** Dashboard socket frame: {type, payload?, snapshot} (see docs/WEBSOCKET_EVENT_CONTRACT.md §1). */
export interface DashboardFrame { type: string; payload: Record<string, unknown>; snapshot: Snapshot }
export function parseDashboardFrame(raw: string): Result<DashboardFrame> {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return bad('frame is not JSON'); }
  if (!isObj(data) || typeof data.type !== 'string') return bad('frame has no type');
  const snap = parseSnapshot(data.snapshot);
  if (!snap.ok) return snap;
  return ok({ type: data.type, payload: isObj(data.payload) ? data.payload : {}, snapshot: snap.value });
}
