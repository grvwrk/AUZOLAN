import type { JobSummary, Provenance } from './contracts';

/** Visual states: the seven Phase 01 states plus `ready` and `standby` (approved in Phase 02A, Q-D4). */
export type GlyphState = 'queued' | 'processing' | 'completed' | 'recovery' | 'warning' | 'failure' | 'disconnected' | 'ready' | 'standby';

export type ConnectionState = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'offline' | 'closed';

/**
 * Per-worker detail. Every field is nullable: `null` means "the source does not provide this", which the
 * UI shows as unavailable, never as zero. Live values come only from backend WorkerInfo (docs/LIVE_TELEMETRY_MAPPING.md).
 */
export interface WorkerDetail {
  deviceLabel: string | null;
  cores: number | null;
  memoryGb: number | null;
  modelLoadedId: string | null;
  modelProgress: number | null;
  modelMessage: string | null;
  itemsCompleted: number | null;
  chunksCompleted: number | null;
  chunksFailed: number | null;
  /** Coordinator-side moving average of items/second (EMA); null until the worker has completed a chunk. */
  itemsPerSec: number | null;
  recommendedChunk: number | null;
  reconnectCount: number | null;
  /** Epoch ms of `last_seen_at` as of the latest snapshot. Heartbeats do not broadcast, so this is not a live heartbeat clock. */
  lastSeenAt: number | null;
  /** Simulation only: heartbeat age in simulated ticks. Always null in live mode. */
  heartbeatAgeTicks: number | null;
}

export interface WorkerView {
  id: string;
  label: string;
  state: GlyphState;
  /** Raw backend status (live) or model state name (simulation). */
  rawStatus: string;
  backend: 'webgpu' | 'wasm' | 'unknown';
  chunk: string | null;
  detail?: WorkerDetail;
}

export type EventCategory = 'worker' | 'model' | 'job' | 'recovery' | 'cluster';
/** `coordinator-buffer`: present in the first snapshot (coordinator's own in-memory log). `session`: observed arriving while connected. `simulated`: demo model. */
export type EventOrigin = 'coordinator-buffer' | 'session' | 'simulated';

export interface EventEntry {
  /** Stable de-duplication key. */
  key: string;
  kind: string;
  category: EventCategory;
  glyph: GlyphState;
  message: string;
  /** Epoch ms parsed from the coordinator timestamp; null when absent or unparsable. */
  at: number | null;
  /** Simulated tick, demo only. */
  tick: number | null;
  origin: EventOrigin;
  meta: Record<string, unknown>;
}

/** One session sample, taken each time a coordinator snapshot is applied (live) or per tick (demo). */
export interface SeriesPoint {
  at: number;
  registered: number | null;
  connected: number | null;
  ready: number | null;
  busy: number | null;
  queueItems: number | null;
  completedItems: number | null;
  throughput: number | null;
  requeued: number | null;
  timedOut: number | null;
}

export interface ClusterConfigView {
  heartbeatIntervalMs: number;
  heartbeatTimeoutS: number;
  targetChunkDurationS: number;
  speculativeAfterS: number;
}

export interface SwarmView {
  mode: 'live' | 'simulation';
  provenance: Provenance;
  connection: ConnectionState;
  /** Monotonic id of the gateway session that produced this view; used to discard stale events. */
  epoch: number;
  workers: WorkerView[];
  clusterName: string | null;
  joinUrl: string | null;
  modelId: string | null;
  authRequired: boolean | null;
  lastUpdateAt: number | null;
  note: string | null;
  /** Coordinator `stats.total_workers_seen` (every worker the coordinator has ever registered this run). null before the first snapshot. */
  registeredWorkers: number | null;
  jobs: JobSummary[];
  events: EventEntry[];
  series: SeriesPoint[];
  config: ClusterConfigView | null;
  /** `lan_ip` reported by GET /api/health; shown as reported, never used to build URLs. */
  lanIp: string | null;
  /** True once at least one snapshot (or simulated state) has been applied to this view. */
  hasData: boolean;
}

export interface SwarmGateway {
  readonly kind: 'live' | 'simulation';
  start(): void;
  stop(): void;
  getView(): SwarmView;
  subscribe(l: () => void): () => void;
}

export const emptyView = (mode: SwarmView['mode'], epoch: number): SwarmView => ({
  mode, provenance: mode === 'live' ? 'live' : 'simulated', connection: 'idle', epoch, workers: [], clusterName: null, joinUrl: null,
  modelId: null, authRequired: null, lastUpdateAt: null, note: null, registeredWorkers: null, jobs: [], events: [], series: [],
  config: null, lanIp: null, hasData: false,
});
