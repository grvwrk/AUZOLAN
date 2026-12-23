import { describe, expect, it } from 'vitest';
import { classifyWorker, deriveMetrics, isStale, jobProgress, jobThroughput, appendSample, seriesPoint, SERIES_CAP } from '../features/command/metrics';
import { DEFAULT_QUERY, filterWorkers, sortWorkers, visibleWorkers } from '../features/command/workerTable';
import { addFrameEvent, categorize, EVENT_CAP, filterEvents, formatAge, formatClock, frameEvent, mergeEvents } from '../features/command/events';
import { assessJoinUrl } from '../features/command/onboarding';
import { nextSelection, resolveSelection } from '../features/command/selection';
import { parseSnapshot } from '../services/adapters/validate';
import { viewFromSnapshot } from '../features/connection/LiveSwarmGateway';
import { emptyView, type WorkerView } from '../types/swarm';
import type { Snapshot } from '../types/contracts';
import { event, fullSnapshot, job, worker } from './fixtures';

const snap = (o: Parameters<typeof fullSnapshot>[0] = {}): Snapshot => {
  const r = parseSnapshot(fullSnapshot(o)); if (!r.ok) throw new Error('fixture invalid'); return r.value;
};
const liveView = (o: Parameters<typeof fullSnapshot>[0] = {}, now = 1_000) => ({ ...viewFromSnapshot(snap(o), emptyView('live', 1), now), connection: 'live' as const });
const W = (id: string, status: string, extra: Record<string, unknown> = {}) => worker(id, status, extra);

describe('worker status classification', () => {
  it('maps every backend status in live mode', () => {
    const exp: Record<string, string> = { ready: 'ready', inferring: 'busy', standby: 'standby', loading_model: 'loading', connected: 'connected', error: 'error', disconnected: 'disconnected' };
    for (const [raw, cls] of Object.entries(exp)) expect(classifyWorker({ state: 'queued', rawStatus: raw }, 'live')).toBe(cls);
  });
  it('maps demo glyph states in simulation mode', () => {
    expect(classifyWorker({ state: 'processing', rawStatus: 'processing' }, 'simulation')).toBe('busy');
    expect(classifyWorker({ state: 'disconnected', rawStatus: 'disconnected' }, 'simulation')).toBe('disconnected');
    expect(classifyWorker({ state: 'queued', rawStatus: 'queued' }, 'simulation')).toBe('ready');
  });
});

describe('metric derivation', () => {
  it('reports every metric as unavailable (null, not 0) before any data arrives', () => {
    const m = deriveMetrics(emptyView('live', 1));
    for (const v of Object.values(m)) { expect(v.value).toBe(null); expect(v.source).toBe('unavailable'); }
  });
  it('distinguishes registered workers from currently connected workers', () => {
    const v = liveView({ workers: [W('a', 'ready'), W('b', 'disconnected'), W('c', 'inferring')], total: 5 });
    const m = deriveMetrics(v);
    expect(m.registered.value).toBe(5); expect(m.connected.value).toBe(2); expect(m.disconnected.value).toBe(1);
    expect(m.ready.value).toBe(1); expect(m.busy.value).toBe(1); expect(m.standby.value).toBe(0);
    expect(m.registered.source).toBe('coordinator'); expect(m.connected.source).toBe('derived');
  });
  it('an empty but connected cluster has real zeros, not unavailable', () => {
    const m = deriveMetrics(liveView({ workers: [], jobs: [], total: 0 }));
    expect(m.connected.value).toBe(0); expect(m.activeJobs.value).toBe(0); expect(m.queueDepth.value).toBe(0);
  });
  it('throughput is unavailable until a worker reports a speed, then sums connected workers only', () => {
    expect(deriveMetrics(liveView({ workers: [W('a', 'ready')] })).throughput.value).toBe(null);
    const m = deriveMetrics(liveView({ workers: [W('a', 'inferring', { avg_items_per_sec: 1.5 }), W('b', 'inferring', { avg_items_per_sec: 2 }), W('c', 'disconnected', { avg_items_per_sec: 9 })] }));
    expect(m.throughput.value).toBe(3.5);
  });
  it('sums job counters and excludes completed jobs from queue depth', () => {
    const m = deriveMetrics(liveView({ jobs: [job('a', { pending_items: 30, completed_items: 10, requeued_chunks: 2, timed_out_attempts: 1 }), job('b', { status: 'completed', pending_items: 0, completed_items: 100 }), job('c', { status: 'streaming', pending_items: 5, failed_attempts: 3 })] }));
    expect(m.queueDepth.value).toBe(35); expect(m.completedItems.value).toBe(150); expect(m.activeJobs.value).toBe(2);
    expect(m.requeuedChunks.value).toBe(2); expect(m.timedOutAttempts.value).toBe(1); expect(m.failedAttempts.value).toBe(3);
  });
  it('model readiness is unavailable without a configured model and counts matching loaded workers otherwise', () => {
    expect(deriveMetrics(liveView()).modelReady.value).toBe(null);
    const model = { model_id: 'm1', source: 'hf', task: 'text-classification', dtype: 'q8', labels: [], prompt_template: null, max_new_tokens: 16, lan_path: null };
    const m = deriveMetrics(liveView({ model, workers: [W('a', 'ready', { model_loaded_id: 'm1' }), W('b', 'loading_model'), W('c', 'ready', { model_loaded_id: 'other' })] }));
    expect(m.modelReady.value).toBe(1); expect(m.modelOf.value).toBe(3);
  });
  it('simulated data is tagged simulated and has no model concept', () => {
    const v = { ...liveView(), mode: 'simulation' as const };
    expect(deriveMetrics(v).connected.source).toBe('simulated'); expect(deriveMetrics(v).modelReady.value).toBe(null);
  });
  it('staleness means "have data but the live socket is down", never silence on an idle cluster', () => {
    const v = liveView();
    expect(isStale(v)).toBe(false);
    expect(isStale({ ...v, connection: 'reconnecting' })).toBe(true);
    expect(isStale({ ...emptyView('live', 1), connection: 'offline' })).toBe(false);
    expect(isStale({ ...v, mode: 'simulation', connection: 'idle' })).toBe(false);
  });
});

describe('workload progress', () => {
  it('computes progress and flags open streams', () => {
    const p = jobProgress(snap({ jobs: [job('a', { mode: 'stream', total_items: 8, completed_items: 2 })] }).jobs[0]!);
    expect(p.fraction).toBe(0.25); expect(p.open).toBe(true);
  });
  it('has no fraction for an empty job and no throughput before it starts', () => {
    const j = snap({ jobs: [job('a', { total_items: 0, completed_items: 0, elapsed_seconds: 0, throughput_items_per_sec: 0 })] }).jobs[0]!;
    expect(jobProgress(j).fraction).toBe(null); expect(jobThroughput(j)).toBe(null);
    expect(jobThroughput(snap({ jobs: [job('b')] }).jobs[0]!)).toBe(4);
  });
});

describe('session series', () => {
  it('is bounded and records unavailable values as null', () => {
    let s = [] as ReturnType<typeof seriesPoint>[];
    for (let i = 0; i < SERIES_CAP + 20; i++) s = appendSample(s, seriesPoint(emptyView('live', 1), i));
    expect(s.length).toBe(SERIES_CAP); expect(s[0]!.at).toBe(20); expect(s[0]!.throughput).toBe(null);
  });
  it('viewFromSnapshot appends one sample per snapshot and never back-fills', () => {
    let v = viewFromSnapshot(snap(), emptyView('live', 1), 100); expect(v.series.length).toBe(1);
    v = viewFromSnapshot(snap(), v, 200); expect(v.series.map((p) => p.at)).toEqual([100, 200]);
  });
});

const rows: WorkerView[] = [
  { id: 'b', label: 'Beta', state: 'ready', rawStatus: 'ready', backend: 'wasm', chunk: null, detail: { itemsPerSec: 2, itemsCompleted: 10, lastSeenAt: 50 } as WorkerView['detail'] },
  { id: 'a', label: 'Alpha', state: 'processing', rawStatus: 'inferring', backend: 'webgpu', chunk: 'c007', detail: { itemsPerSec: 5, itemsCompleted: 3, lastSeenAt: null } as WorkerView['detail'] },
  { id: 'c', label: 'Gamma', state: 'disconnected', rawStatus: 'disconnected', backend: 'webgpu', chunk: null },
];
describe('worker table filtering and sorting', () => {
  it('searches across name, backend, chunk and ignores case', () => {
    expect(filterWorkers(rows, 'live', { query: 'ALPH', status: 'all' }).map((w) => w.id)).toEqual(['a']);
    expect(filterWorkers(rows, 'live', { query: 'c007', status: 'all' }).map((w) => w.id)).toEqual(['a']);
    expect(filterWorkers(rows, 'live', { query: 'webgpu', status: 'all' }).map((w) => w.id)).toEqual(['a', 'c']);
    expect(filterWorkers(rows, 'live', { query: 'webgpu disconnected', status: 'all' }).map((w) => w.id)).toEqual(['c']);
  });
  it('filters by status class', () => {
    expect(filterWorkers(rows, 'live', { query: '', status: 'busy' }).map((w) => w.id)).toEqual(['a']);
    expect(filterWorkers(rows, 'live', { query: '', status: 'disconnected' }).map((w) => w.id)).toEqual(['c']);
    expect(filterWorkers(rows, 'live', { query: '', status: 'error' })).toEqual([]);
  });
  it('sorts both directions and always puts missing values last', () => {
    expect(sortWorkers(rows, 'live', 'speed', 'desc').map((w) => w.id)).toEqual(['a', 'b', 'c']);
    expect(sortWorkers(rows, 'live', 'speed', 'asc').map((w) => w.id)).toEqual(['b', 'a', 'c']);
    expect(sortWorkers(rows, 'live', 'lastSeen', 'asc').map((w) => w.id)).toEqual(['b', 'a', 'c']);
    expect(sortWorkers(rows, 'live', 'name', 'desc').map((w) => w.id)).toEqual(['c', 'b', 'a']);
    expect(sortWorkers(rows, 'live', 'status', 'asc').map((w) => w.id)).toEqual(['a', 'b', 'c']);
  });
  it('does not mutate its input and combines filter with sort', () => {
    const copy = rows.map((r) => r.id);
    expect(visibleWorkers(rows, 'live', { ...DEFAULT_QUERY, query: 'a', sort: 'items', dir: 'desc' }).map((w) => w.id)).toEqual(['b', 'a', 'c']);
    expect(rows.map((r) => r.id)).toEqual(copy);
  });
});

describe('selection state shared by topology and table', () => {
  it('toggles, resolves, and drops selections that vanished or belong to another epoch', () => {
    expect(nextSelection(null, 'a')).toBe('a'); expect(nextSelection('a', 'a')).toBe(null); expect(nextSelection('a', 'b')).toBe('b');
    expect(resolveSelection({ epoch: 1, workerId: 'a' }, 1, rows)?.id).toBe('a');
    expect(resolveSelection({ epoch: 1, workerId: 'zzz' }, 1, rows)).toBe(null);
    expect(resolveSelection({ epoch: 1, workerId: 'a' }, 2, rows)).toBe(null);
    expect(resolveSelection({ epoch: 1, workerId: null }, 1, rows)).toBe(null);
  });
});

describe('event handling', () => {
  const e = (n: number, kind = 'worker_joined') => event(kind, `msg ${n}`, `2026-01-01T00:00:${String(n).padStart(2, '0')}Z`);
  it('categorises coordinator event kinds and falls back to cluster', () => {
    expect(categorize('worker_disconnected')).toBe('worker'); expect(categorize('worker_ready')).toBe('model'); expect(categorize('job_completed')).toBe('job');
    expect(categorize('chunk_requeued')).toBe('recovery'); expect(categorize('benchmark_completed')).toBe('cluster'); expect(categorize('never_seen')).toBe('cluster');
  });
  it('tags the first window as the coordinator buffer and later arrivals as session, without duplicates', () => {
    const first = mergeEvents([], snap({ events: [e(2), e(1)] }).events);
    expect(first.map((x) => x.origin)).toEqual(['coordinator-buffer', 'coordinator-buffer']);
    const next = mergeEvents(first, snap({ events: [e(3), e(2), e(1)] }).events);
    expect(next.map((x) => x.message)).toEqual(['msg 3', 'msg 2', 'msg 1']); expect(next[0]!.origin).toBe('session');
    expect(mergeEvents(next, snap({ events: [e(3)] }).events)).toBe(next);
  });
  it('keeps history after events leave the coordinator window and bounds it', () => {
    const first = mergeEvents([], snap({ events: [e(1)] }).events);
    expect(mergeEvents(first, snap({ events: [e(2)] }).events).length).toBe(2);
    let h = [] as typeof first;
    for (let i = 0; i < EVENT_CAP + 30; i++) h = mergeEvents(h, [{ ts: `t${i}`, kind: 'job_created', message: `m${i}`, meta: {} }]);
    expect(h.length).toBe(EVENT_CAP); expect(h[0]!.message).toBe(`m${EVENT_CAP + 29}`);
  });
  it('records model mirror progress frames only, and de-duplicates them', () => {
    const f = frameEvent('model_mirror_progress', { model_id: 'x/y', file_index: 1, total_files: 3, file: 'a.onnx', downloaded_bytes: 10 }, 5);
    expect(f?.category).toBe('model'); expect(f?.message).toContain('file 1/3');
    expect(frameEvent('job_updated', {}, 5)).toBe(null);
    expect(addFrameEvent(addFrameEvent([], f), f).length).toBe(1);
  });
  it('filters by category and text', () => {
    const h = mergeEvents([], snap({ events: [e(1, 'worker_joined'), e(2, 'job_created'), e(3, 'chunk_requeued')] }).events);
    expect(filterEvents(h, new Set(['job'])).length).toBe(1);
    expect(filterEvents(h, new Set(['job', 'recovery'])).length).toBe(2);
    expect(filterEvents(h, new Set(), 'msg 3').length).toBe(1);
    expect(filterEvents(h, new Set()).length).toBe(3);
  });
  it('formats timestamps readably and tolerates missing ones', () => {
    expect(formatClock(null)).toBe('—'); expect(formatClock(Date.UTC(2026, 0, 1, 12, 0, 0))).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(formatAge(1000, 4000)).toBe('3s ago'); expect(formatAge(0, 120_000)).toBe('2m ago'); expect(formatAge(null, 5)).toBe('—');
    expect(mergeEvents([], [{ ts: 'not a date', kind: 'x', message: 'm', meta: {} }])[0]!.at).toBe(null);
  });
});

describe('QR / join URL handling', () => {
  const ctx = { pagePort: '5173', viaProxy: true, lanIp: '192.168.1.20' };
  it('accepts a LAN address', () => { const a = assessJoinUrl('http://192.168.1.20:8000/worker', ctx); expect(a.status).toBe('usable'); expect(a.host).toBe('192.168.1.20'); expect(a.port).toBe('8000'); });
  it('rejects loopback addresses', () => {
    for (const u of ['http://127.0.0.1:8000/worker', 'http://localhost:8000/worker', 'http://[::1]:8000/worker', 'http://0.0.0.0:8000/worker']) expect(assessJoinUrl(u, ctx).status).toBe('unusable');
  });
  it('warns when the join URL carries the dashboard dev-server port (Host-header issue)', () => {
    const a = assessJoinUrl('http://192.168.1.20:5173/worker', ctx); expect(a.status).toBe('attention'); expect(a.issues[0]!.id).toBe('dev-server');
    expect(assessJoinUrl('http://192.168.1.20:5173/worker', { ...ctx, viaProxy: false }).status).toBe('usable');
  });
  it('notes a host that differs from the coordinator-reported LAN IP, and handles missing / invalid URLs', () => {
    expect(assessJoinUrl('http://10.0.0.9:8000/worker', ctx).issues[0]!.id).toBe('differs-from-lan-ip');
    expect(assessJoinUrl(null, ctx).status).toBe('none'); expect(assessJoinUrl('', ctx).status).toBe('none'); expect(assessJoinUrl('not a url', ctx).status).toBe('unusable');
  });
});

describe('live view from a snapshot', () => {
  it('carries only fields the backend provides and keeps missing ones null', () => {
    const v = liveView({ workers: [W('a', 'ready', { cores: null, memory_gb: null, avg_items_per_sec: 0, recommended_chunk_size: 8 })] });
    const d = v.workers[0]!.detail!;
    expect(d.cores).toBe(null); expect(d.itemsPerSec).toBe(null); expect(d.recommendedChunk).toBe(8); expect(d.heartbeatAgeTicks).toBe(null);
    expect(v.registeredWorkers).toBe(1); expect(v.hasData).toBe(true);
  });
  it('tolerates malformed jobs and unknown worker statuses without throwing', () => {
    const r = parseSnapshot({ ...fullSnapshot(), workers: [W('ok', 'ready'), W('x', 'weird')], jobs: [{ nope: 1 }, job('good')] });
    expect(r.ok && r.value.workers.length).toBe(1); expect(r.ok && r.value.jobs.length).toBe(1);
  });
});
