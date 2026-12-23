import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Overview } from '../components/command/Overview';
import { Inspector } from '../components/command/Inspector';
import { WorkerTable } from '../components/command/WorkerTable';
import { Workload } from '../components/command/Workload';
import { Onboarding } from '../components/command/Onboarding';
import { EventStream } from '../components/command/EventStream';
import { SessionCharts } from '../components/command/Charts';
import { Topology } from '../components/visualizations/Topology';
import { deriveMetrics } from '../features/command/metrics';
import { DEFAULT_QUERY } from '../features/command/workerTable';
import { viewFromSnapshot } from '../features/connection/LiveSwarmGateway';
import { parseSnapshot } from '../services/adapters/validate';
import { emptyView, type SwarmView } from '../types/swarm';
import { fullSnapshot, job, worker } from './fixtures';

const live = (o: Parameters<typeof fullSnapshot>[0] = {}, now = 1000): SwarmView => {
  const r = parseSnapshot(fullSnapshot(o)); if (!r.ok) throw new Error('bad'); return { ...viewFromSnapshot(r.value, emptyView('live', 1), now), connection: 'live' };
};

describe('Command Center components (server render)', () => {
  it('overview shows unavailable metrics as an em dash with a reason, never as 0', () => {
    const h = renderToStaticMarkup(<Overview metrics={deriveMetrics(emptyView('live', 1))} />);
    expect(h).toContain('unavailable'); expect(h).toContain('—'); expect(h).not.toMatch(/<b>0<\/b>/);
  });
  it('overview shows registered vs connected separately', () => {
    const h = renderToStaticMarkup(<Overview metrics={deriveMetrics(live({ workers: [worker('a', 'ready'), worker('b', 'disconnected')], total: 4 }))} />);
    expect(h).toContain('Registered workers: 4'); expect(h).toContain('Connected now: 1'); expect(h).toContain('Disconnected: 1');
  });
  it('inspector is empty without a selection and shows only provided fields otherwise', () => {
    expect(renderToStaticMarkup(<Inspector worker={null} mode="live" now={0} heartbeatTimeoutS={20} onClose={() => undefined} />)).toContain('No worker selected');
    const v = live({ workers: [worker('a', 'ready', { cores: null, avg_items_per_sec: 0 })] });
    const h = renderToStaticMarkup(<Inspector worker={v.workers[0]!} mode="live" now={2000} heartbeatTimeoutS={20} onClose={() => undefined} />);
    expect(h).toContain('Inference backend'); expect(h).toContain('WebGPU'); expect(h).toContain('CPU cores</dt><dd>—'); expect(h).toContain('Speed</dt><dd>—'); expect(h).toContain('does not tick live');
  });
  it('table exposes search, filters, sortable headers and a selected row', () => {
    const v = live({ workers: [worker('a', 'ready'), worker('b', 'inferring')] });
    const h = renderToStaticMarkup(<WorkerTable workers={v.workers} mode="live" query={DEFAULT_QUERY} onQuery={() => undefined} selectedId="a" onSelect={() => undefined} now={1000} />);
    expect(h).toContain('type="search"'); expect(h).toContain('aria-sort="ascending"'); expect(h).toContain('aria-pressed="true"'); expect(h).toContain('2 of 2 workers shown');
    const none = renderToStaticMarkup(<WorkerTable workers={v.workers} mode="live" query={{ ...DEFAULT_QUERY, query: 'zzz' }} onQuery={() => undefined} selectedId={null} onSelect={() => undefined} now={0} />);
    expect(none).toContain('No workers match');
  });
  it('topology marks the selected node, supports keyboard focus and has no animation', () => {
    const v = live({ workers: [worker('a', 'ready'), worker('b', 'inferring')] });
    const h = renderToStaticMarkup(<Topology workers={v.workers} selected="b" onSelect={() => undefined} />);
    expect(h).toContain('tabindex="0"'); expect(h).toMatch(/aria-pressed="true"/); expect(h).not.toContain('<animate'); expect(h).not.toContain('animation');
    expect(renderToStaticMarkup(<Topology workers={v.workers} stale />)).toContain('connection lost');
  });
  it('workload table is read-only (no buttons or forms) and reports progress', () => {
    const v = live({ jobs: [job('j', { completed_items: 25, total_items: 100 })] });
    const h = renderToStaticMarkup(<Workload jobs={v.jobs} mode="live" />);
    expect(h).toContain('role="progressbar"'); expect(h).toContain('25%'); expect(h).not.toContain('<button'); expect(h).not.toContain('<form'); expect(h).not.toMatch(/cancel|submit/i);
    expect(renderToStaticMarkup(<Workload jobs={[]} mode="live" />)).toContain('No jobs listed');
  });
  it('onboarding shows the coordinator QR/URL as given and flags loopback', () => {
    const base = live();
    const ok = renderToStaticMarkup(<Onboarding view={{ ...base, joinUrl: 'http://192.168.1.20:8000/worker', lanIp: '192.168.1.20' }} qrSrc="/api/cluster/qr" pagePort="5173" viaProxy />);
    expect(ok).toContain('src="/api/cluster/qr"'); expect(ok).toContain('http://192.168.1.20:8000/worker');
    const bad = renderToStaticMarkup(<Onboarding view={{ ...base, joinUrl: 'http://127.0.0.1:8000/worker' }} qrSrc="/api/cluster/qr" pagePort="5173" viaProxy />);
    expect(bad).toContain('loopback address'); expect(bad).toContain('not reachable from other devices');
    expect(renderToStaticMarkup(<Onboarding view={{ ...base, mode: 'simulation' }} qrSrc="/q" pagePort="" viaProxy={false} />)).toContain('not simulated');
    expect(renderToStaticMarkup(<Onboarding view={{ ...base, joinUrl: null }} qrSrc="/q" pagePort="" viaProxy />)).not.toContain('<img');
  });
  it('event stream labels session-only history and handles empty state', () => {
    const v = live({ events: [{ ts: '2026-01-01T00:00:01Z', kind: 'worker_joined', message: 'A joined', meta: {} }] });
    const h = renderToStaticMarkup(<EventStream events={v.events} mode="live" hasData />);
    expect(h).toContain('Session-only history'); expect(h).toContain('A joined'); expect(h).toContain('buffer');
    expect(renderToStaticMarkup(<EventStream events={[]} mode="live" hasData={false} />)).toContain('No event data yet');
  });
  it('charts need two samples, label session-derived data, and do not invent history', () => {
    expect(renderToStaticMarkup(<SessionCharts series={[]} mode="live" />)).toContain('Collecting session samples');
    let v = live(); v = viewFromSnapshot(parseSnapshot(fullSnapshot()).ok ? (parseSnapshot(fullSnapshot()) as { ok: true; value: Parameters<typeof viewFromSnapshot>[0] }).value : (null as never), v, 2000);
    const h = renderToStaticMarkup(<SessionCharts series={v.series} mode="live" />);
    expect(h).toContain('Session-derived'); expect(h).toContain('nothing earlier is reconstructed'); expect(h).toContain('<svg');
  });
});
