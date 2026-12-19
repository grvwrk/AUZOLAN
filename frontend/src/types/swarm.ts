import type { Provenance } from './contracts';

/** Visual states: the seven Phase 01 states plus `ready` and `standby` (approved in Phase 02A, Q-D4). */
export type GlyphState = 'queued' | 'processing' | 'completed' | 'recovery' | 'warning' | 'failure' | 'disconnected' | 'ready' | 'standby';

export type ConnectionState = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'offline' | 'closed';

export interface WorkerView {
  id: string;
  label: string;
  state: GlyphState;
  /** Raw backend status (live) or model state name (simulation). */
  rawStatus: string;
  backend: 'webgpu' | 'wasm' | 'unknown';
  chunk: string | null;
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
}

export interface SwarmGateway {
  readonly kind: 'live' | 'simulation';
  start(): void;
  stop(): void;
  getView(): SwarmView;
  subscribe(l: () => void): () => void;
}
