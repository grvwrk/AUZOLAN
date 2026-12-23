import type { JobSummary } from '../../types/contracts';
import type { SeriesPoint, SwarmView, WorkerView } from '../../types/swarm';

// Pure metric derivation for the Command Center. Rules:
//  * `value: null` means UNAVAILABLE and must be shown as "—", never as 0.
//  * `source` says where the number comes from (see docs/METRIC_CAPABILITY_MATRIX.md).
//  * Nothing here is invented: every number is a count/sum/ratio of fields the coordinator (or the demo model) supplies.

export type WorkerClass = 'ready' | 'busy' | 'standby' | 'loading' | 'connected' | 'error' | 'disconnected';
export const WORKER_CLASSES: readonly WorkerClass[] = ['busy', 'ready', 'loading', 'connected', 'standby', 'error', 'disconnected'];
export const CLASS_LABEL: Record<WorkerClass, string> = {
  ready: 'Ready', busy: 'Busy', standby: 'Standby', loading: 'Loading model', connected: 'Connected, no model', error: 'Model error', disconnected: 'Disconnected',
};

/** Live: backend status enum. Demo: the lab's simulated worker states. */
export function classifyWorker(w: Pick<WorkerView, 'state' | 'rawStatus'>, mode: SwarmView['mode']): WorkerClass {
  if (mode === 'live') {
    switch (w.rawStatus) {
      case 'ready': return 'ready';
      case 'inferring': return 'busy';
      case 'standby': return 'standby';
      case 'loading_model': return 'loading';
      case 'connected': return 'connected';
      case 'error': return 'error';
      case 'disconnected': return 'disconnected';
      default: return 'connected';
    }
  }
  switch (w.state) {
    case 'processing': case 'warning': return 'busy';
    case 'disconnected': return 'disconnected';
    case 'failure': return 'error';
    default: return 'ready';
  }
}

export type MetricSource = 'coordinator' | 'derived' | 'simulated' | 'unavailable';
export interface Metric { value: number | null; source: MetricSource; note?: string }

export interface ClusterMetrics {
  registered: Metric;
  connected: Metric;
  disconnected: Metric;
  ready: Metric;
  busy: Metric;
  standby: Metric;
  loading: Metric;
  activeJobs: Metric;
  completedItems: Metric;
  queueDepth: Metric;
  throughput: Metric;
  modelReady: Metric;
  modelOf: Metric;
  requeuedChunks: Metric;
  timedOutAttempts: Metric;
  failedAttempts: Metric;
  retryQueued: Metric;
}

const NONE: Metric = { value: null, source: 'unavailable' };
const sum = (jobs: JobSummary[], f: (j: JobSummary) => number) => jobs.reduce((a, j) => a + f(j), 0);

export function deriveMetrics(view: SwarmView): ClusterMetrics {
  const sim = view.mode === 'simulation';
  const dsrc: MetricSource = sim ? 'simulated' : 'derived';
  const csrc: MetricSource = sim ? 'simulated' : 'coordinator';
  if (!view.hasData) {
    const n = (note: string): Metric => ({ ...NONE, note });
    const m = n('No data received from the coordinator yet');
    return { registered: m, connected: m, disconnected: m, ready: m, busy: m, standby: m, loading: m, activeJobs: m, completedItems: m, queueDepth: m, throughput: m, modelReady: m, modelOf: m, requeuedChunks: m, timedOutAttempts: m, failedAttempts: m, retryQueued: m };
  }
  const cls = view.workers.map((w) => classifyWorker(w, view.mode));
  const count = (c: WorkerClass) => cls.filter((x) => x === c).length;
  const connectedN = cls.filter((c) => c !== 'disconnected').length;
  const jobs = view.jobs;
  const speeds = view.workers.map((w, i) => (cls[i] !== 'disconnected' ? w.detail?.itemsPerSec ?? null : null)).filter((v): v is number => v !== null && v > 0);
  let modelReady: Metric, modelOf: Metric;
  if (sim || view.modelId === null) {
    const note = sim ? 'The demonstration has no model concept' : 'No model is configured on the coordinator';
    modelReady = { ...NONE, note }; modelOf = { ...NONE, note };
  } else {
    const id = view.modelId;
    const n = view.workers.filter((w, i) => cls[i] !== 'disconnected' && cls[i] !== 'loading' && cls[i] !== 'error' && cls[i] !== 'connected' && w.detail?.modelLoadedId === id).length;
    modelReady = { value: n, source: dsrc }; modelOf = { value: connectedN, source: dsrc };
  }
  return {
    registered: view.registeredWorkers === null ? { ...NONE, note: 'Coordinator did not report total_workers_seen' } : { value: view.registeredWorkers, source: csrc, note: 'Every worker registered since the coordinator started or the cluster was reset' },
    connected: { value: connectedN, source: dsrc, note: 'Registered workers whose status is not disconnected' },
    disconnected: { value: count('disconnected'), source: dsrc },
    ready: { value: count('ready'), source: dsrc },
    busy: { value: count('busy'), source: dsrc },
    standby: { value: count('standby'), source: dsrc },
    loading: { value: count('loading'), source: dsrc },
    activeJobs: { value: jobs.filter((j) => j.status === 'running' || j.status === 'streaming').length, source: dsrc },
    completedItems: { value: sum(jobs, (j) => j.completed_items), source: dsrc, note: 'Sum over every job the coordinator lists, including persisted jobs from earlier runs' },
    queueDepth: { value: sum(jobs.filter((j) => j.status !== 'completed'), (j) => j.pending_items), source: dsrc, note: 'Items waiting for assignment; excludes items already in flight' },
    throughput: speeds.length === 0
      ? { ...NONE, note: 'No connected worker has reported a processing speed yet' }
      : { value: Math.round(speeds.reduce((a, b) => a + b, 0) * 100) / 100, source: dsrc, note: 'Sum of per-worker moving averages (items/s); an estimate, not a wall-clock measurement' },
    modelReady, modelOf,
    requeuedChunks: { value: sum(jobs, (j) => j.requeued_chunks), source: dsrc },
    timedOutAttempts: { value: sum(jobs, (j) => j.timed_out_attempts), source: dsrc },
    failedAttempts: { value: sum(jobs, (j) => j.failed_attempts), source: dsrc },
    retryQueued: { value: sum(jobs, (j) => j.retry_chunks), source: dsrc },
  };
}

/** Data older than the live feed: true when we hold data but the socket is not currently live. Silence on an idle cluster is NOT staleness. */
export function isStale(view: SwarmView): boolean {
  return view.mode === 'live' && view.hasData && view.connection !== 'live';
}

export function seriesPoint(view: SwarmView, at: number): SeriesPoint {
  const m = deriveMetrics(view);
  return {
    at, registered: m.registered.value, connected: m.connected.value, ready: m.ready.value, busy: m.busy.value,
    queueItems: m.queueDepth.value, completedItems: m.completedItems.value, throughput: m.throughput.value,
    requeued: m.requeuedChunks.value, timedOut: m.timedOutAttempts.value,
  };
}

export const SERIES_CAP = 240;
export function appendSample(series: SeriesPoint[], p: SeriesPoint, cap = SERIES_CAP): SeriesPoint[] {
  const next = [...series, p];
  return next.length > cap ? next.slice(next.length - cap) : next;
}

export interface JobProgress { fraction: number | null; completed: number; total: number; pending: number; inFlightChunks: number; retryChunks: number; open: boolean }
/** Progress of one job. Stream jobs can still grow (`open`), so their fraction is of items received so far. */
export function jobProgress(j: JobSummary): JobProgress {
  const fraction = j.total_items > 0 ? Math.min(1, j.completed_items / j.total_items) : null;
  return { fraction, completed: j.completed_items, total: j.total_items, pending: j.pending_items, inFlightChunks: j.in_flight_chunks, retryChunks: j.retry_chunks, open: j.mode === 'stream' && !j.stream_closed };
}
/** Job throughput is only meaningful once the job has started and completed something (backend returns 0.0 otherwise). */
export function jobThroughput(j: JobSummary): number | null {
  return j.elapsed_seconds > 0 && j.completed_items > 0 ? j.throughput_items_per_sec : null;
}
