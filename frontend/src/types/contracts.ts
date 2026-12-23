// Types mirror docs/BACKEND_API_CONTRACT.md (derived from backend/app/models.py and
// backend/app/coordinator.py:get_snapshot/_serialize_job). Fields not exposed by the backend are absent.

export type WorkerStatus = 'connected' | 'loading_model' | 'ready' | 'inferring' | 'standby' | 'disconnected' | 'error';
export type BackendKind = 'webgpu' | 'wasm' | 'unknown';
export type JobStatus = 'pending' | 'running' | 'streaming' | 'completed' | 'cancelled';
export type JobMode = 'batch' | 'stream';
export type ModelTask = 'text-classification' | 'zero-shot-classification' | 'text-generation';

export const WORKER_STATUSES: readonly WorkerStatus[] = ['connected', 'loading_model', 'ready', 'inferring', 'standby', 'disconnected', 'error'];
export const JOB_STATUSES: readonly JobStatus[] = ['pending', 'running', 'streaming', 'completed', 'cancelled'];

export interface ModelSpec {
  model_id: string;
  source: 'lan' | 'hf';
  task: ModelTask;
  dtype: string;
  labels: string[];
  prompt_template: string | null;
  max_new_tokens: number;
  lan_path: string | null;
}

export interface ClusterInfo {
  cluster_id: string;
  name: string;
  join_url: string;
  heartbeat_interval_ms: number;
  heartbeat_timeout_s: number;
  target_chunk_duration_s: number;
  speculative_after_s: number;
  max_active_workers: number | null;
  model: ModelSpec | null;
}

export interface WorkerInfo {
  worker_id: string;
  display_name: string;
  device_label: string;
  backend: BackendKind;
  cores: number | null;
  memory_gb: number | null;
  status: WorkerStatus;
  model_loaded_id: string | null;
  model_progress: number;
  model_message: string;
  active_chunk_id: string | null;
  items_completed: number;
  chunks_completed: number;
  chunks_failed: number;
  avg_items_per_sec: number;
  /** Adaptive chunk size the coordinator would currently assign (models.py WorkerInfo.recommended_chunk_size). */
  recommended_chunk_size: number | null;
  reconnect_count: number;
  last_seen_at: string;
}

export interface JobSummary {
  job_id: string;
  name: string;
  mode: JobMode;
  status: JobStatus;
  stream_closed: boolean;
  total_items: number;
  completed_items: number;
  failed_attempts: number;
  timed_out_attempts: number;
  requeued_chunks: number;
  accuracy: number | null;
  elapsed_seconds: number;
  throughput_items_per_sec: number;
  estimated_cloud_cost_usd: number;
  pending_items: number;
  retry_chunks: number;
  in_flight_chunks: number;
}

export interface ClusterEvent { ts: string; kind: string; message: string; meta: Record<string, unknown> }

export interface SnapshotStats {
  online_workers: number; ready_workers: number; inferring_workers: number; standby_workers: number; total_workers_seen: number;
}

export interface Snapshot {
  cluster: ClusterInfo;
  auth_required: boolean;
  stats: SnapshotStats;
  workers: WorkerInfo[];
  jobs: JobSummary[];
  events: ClusterEvent[];
  /** Benchmarks are carried through unvalidated until the Benchmark Lab phase. */
  benchmarks: unknown[];
}

export interface Health { ok: boolean; cluster_id: string; lan_ip: string; auth_required: boolean }

export interface ApiError {
  kind: 'network' | 'timeout' | 'aborted' | 'auth' | 'http' | 'malformed';
  status?: number;
  message: string;
}

export type Result<T, E = ApiError> = { ok: true; value: T } | { ok: false; error: E };
export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Data provenance (docs/FRONTEND_ARCHITECTURE.md §6). */
export type Provenance = 'live' | 'derived' | 'simulated' | 'unavailable' | 'planned';
