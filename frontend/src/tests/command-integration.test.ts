import { beforeEach, describe, expect, it } from 'vitest';
import { SwarmController } from '../features/connection/swarmController';
import { LiveSwarmGateway } from '../features/connection/LiveSwarmGateway';
import { SimulationSwarmGateway } from '../features/simulation/SimulationSwarmGateway';
import { deriveMetrics, isStale } from '../features/command/metrics';
import { readApi } from '../services/api/endpoints';
import { createHttpClient } from '../services/api/http';
import { FakeSocket, event, fullSnapshot, job, resetSockets, worker } from './fixtures';

let fetched: string[] = [];
const fakeFetch = (async (u: string) => { fetched.push(String(u)); throw new TypeError('down'); }) as unknown as typeof fetch;
const mk = () => new SwarmController((mode, epoch) => mode === 'live'
  ? new LiveSwarmGateway({ epoch, api: readApi(createHttpClient({ origin: () => 'http://coord', pin: () => '', fetchImpl: fakeFetch })), wsUrl: () => 'ws://coord/ws/dashboard', socketFactory: (u) => new FakeSocket(u), backoff: { baseMs: 50, maxMs: 100, jitter: 0 }, keepaliveMs: 0, now: () => 5000 })
  : new SimulationSwarmGateway({ epoch }));
const frame = (type: string, o: Parameters<typeof fullSnapshot>[0], payload: unknown = {}) => JSON.stringify({ type, payload, snapshot: fullSnapshot(o) });

describe('Command Center data path (live)', () => {
  beforeEach(() => { resetSockets(); fetched = []; });
  it('builds jobs, events, series and metrics from coordinator frames', () => {
    const c = mk(); c.setMode('live'); const ws = FakeSocket.all[0]!; ws.open();
    ws.message(frame('snapshot', { jobs: [job('j1')], events: [event('job_created', 'Created job', '2026-01-01T00:00:01Z')] }));
    ws.message(frame('job_updated', { jobs: [job('j1', { completed_items: 60, pending_items: 30 })], events: [event('chunk_requeued', 'Requeued', '2026-01-01T00:00:02Z'), event('job_created', 'Created job', '2026-01-01T00:00:01Z')] }));
    const v = c.store.getState().view!;
    expect(v.jobs[0]!.completed_items).toBe(60); expect(v.events.map((e) => e.message)).toEqual(['Requeued', 'Created job']);
    expect(v.series.length).toBe(2); expect(deriveMetrics(v).queueDepth.value).toBe(30); c.dispose();
  });
  it('interruption keeps the last data, marks it stale, and recovers on reconnect with history preserved', async () => {
    const c = mk(); c.setMode('live'); const ws = FakeSocket.all[0]!; ws.open();
    ws.message(frame('snapshot', { workers: [worker('a', 'ready')], events: [event('worker_joined', 'A joined', '2026-01-01T00:00:01Z')] }));
    ws.drop();
    let v = c.store.getState().view!;
    expect(v.connection).toBe('reconnecting'); expect(v.workers.length).toBe(1); expect(isStale(v)).toBe(true);
    await new Promise((r) => setTimeout(r, 120));
    const ws2 = FakeSocket.all[1]!; ws2.open();
    ws2.message(frame('snapshot', { workers: [worker('a', 'ready'), worker('b', 'ready')], events: [event('worker_joined', 'B joined', '2026-01-01T00:00:09Z'), event('worker_joined', 'A joined', '2026-01-01T00:00:01Z')] }));
    v = c.store.getState().view!;
    expect(v.connection).toBe('live'); expect(isStale(v)).toBe(false); expect(v.events.length).toBe(2); expect(v.workers.length).toBe(2); c.dispose();
  });
  it('malformed frames are ignored and do not erase data', () => {
    const c = mk(); c.setMode('live'); const ws = FakeSocket.all[0]!; ws.open();
    ws.message(frame('snapshot', { workers: [worker('a', 'ready')] })); ws.message('{{{');
    const v = c.store.getState().view!; expect(v.workers.length).toBe(1); expect(v.note).toContain('malformed'); c.dispose();
  });
  it('never serves simulated values in live mode, even when the backend is down', () => {
    const c = mk(); c.setMode('live'); const v = c.store.getState().view!;
    expect(v.hasData).toBe(false); expect(v.jobs).toEqual([]); expect(v.events).toEqual([]); expect(v.series).toEqual([]);
    expect(deriveMetrics(v).connected.value).toBe(null); c.dispose();
  });
});

describe('Command Center demo isolation and cleanup', () => {
  beforeEach(() => { resetSockets(); fetched = []; });
  it('demo is deterministic, labelled simulated, mutation-free and offers workload + events', () => {
    const a = new SimulationSwarmGateway({ epoch: 1 }), b = new SimulationSwarmGateway({ epoch: 2 }); a.start(); b.start();
    a.setTick(30); b.setTick(30);
    expect(JSON.stringify({ ...a.getView(), epoch: 0 })).toBe(JSON.stringify({ ...b.getView(), epoch: 0 }));
    const v = a.getView();
    expect(v.provenance).toBe('simulated'); expect(v.jobs.length).toBe(1); expect(v.events.length).toBeGreaterThan(0); expect(v.events.every((e) => e.origin === 'simulated')).toBe(true);
    expect(v.series.length).toBe(31); expect(v.registeredWorkers).toBe(10); expect(fetched.length).toBe(0); expect(FakeSocket.all.length).toBe(0);
    a.stop(); b.stop();
  });
  it('demo shows worker and workload transitions across the timeline', () => {
    const g = new SimulationSwarmGateway({ epoch: 1 }); g.start();
    g.setTick(0); expect(g.getView().jobs[0]!.status).toBe('pending');
    g.setTick(13); const early = deriveMetrics(g.getView());
    g.setTick(19); const mid = deriveMetrics(g.getView());
    expect(mid.disconnected.value).toBe(1); expect(early.disconnected.value).toBe(0);
    expect(mid.completedItems.value!).toBeGreaterThan(early.completedItems.value!); expect(mid.requeuedChunks.value!).toBeGreaterThan(0);
    g.setTick(60); const end = g.getView(); expect(end.jobs[0]!.status).toBe('completed'); expect(end.jobs[0]!.pending_items).toBe(0); g.stop();
  });
  it('switching modes discards live data and simulation data in both directions', () => {
    const c = mk(); c.setMode('live'); const ws = FakeSocket.all[0]!; ws.open(); ws.message(frame('snapshot', { workers: [worker('a', 'ready')], jobs: [job('j')] }));
    c.setMode('simulation'); let v = c.store.getState().view!;
    expect(v.jobs[0]!.job_id).toBe('sim-job'); expect(ws.closed).toBe(true);
    c.setMode('live'); v = c.store.getState().view!;
    expect(v.mode).toBe('live'); expect(v.jobs).toEqual([]); expect(v.hasData).toBe(false); expect(v.events).toEqual([]); c.dispose();
  });
});
