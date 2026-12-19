import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Glyph } from '../components/ui/Glyph';
import { Button, Dialog, Provenance, Tabs, Switch } from '../components/ui/primitives';
import { Topology, nodePositions } from '../components/visualizations/Topology';
import { buildConstellation } from '../components/visualizations/Constellation';
import { Router, Routes } from '../app/router';
import App from '../app/App';
import type { WorkerView } from '../types/swarm';
import { controller } from '../features/connection/runtime';

const W = (i: number, state: WorkerView['state']): WorkerView => ({ id: `w${i}`, label: `W0${i}`, state, rawStatus: state, backend: i % 2 ? 'webgpu' : 'wasm', chunk: null });

describe('core components (server render)', () => {
  it('Glyph renders every state as an aria-hidden svg with a shape', () => {
    for (const s of ['queued', 'processing', 'completed', 'recovery', 'warning', 'failure', 'disconnected', 'ready', 'standby'] as const) {
      const h = renderToStaticMarkup(<Glyph state={s} />); expect(h).toContain('aria-hidden="true"'); expect(h).toMatch(/<(rect|circle|path)/);
    }
  });
  it('Button exposes loading as aria-busy and honours disabled', () => {
    const h = renderToStaticMarkup(<Button loading disabled>Go</Button>); expect(h).toContain('aria-busy="true"'); expect(h).toContain('disabled');
  });
  it('Tabs render a roving tabindex and hide inactive panels', () => {
    const h = renderToStaticMarkup(<Tabs label="t" tabs={[{ id: 'a', label: 'A', panel: 'pa' }, { id: 'b', label: 'B', panel: 'pb' }]} />);
    expect(h).toContain('role="tablist"'); expect(h).toContain('tabindex="0"'); expect(h).toContain('tabindex="-1"'); expect(h).toMatch(/role="tabpanel"[^>]*hidden/);
  });
  it('Switch exposes role=switch and aria-checked', () => { expect(renderToStaticMarkup(<Switch checked onChange={() => undefined} />)).toContain('aria-checked="true"'); });
  it('Dialog renders nothing when closed and is modal when open', () => {
    expect(renderToStaticMarkup(<Dialog open={false} title="x" onClose={() => undefined}>c</Dialog>)).toBe('');
    expect(renderToStaticMarkup(<Dialog open title="x" onClose={() => undefined}>c</Dialog>)).toContain('aria-modal="true"');
  });
  it('Provenance renders its kind class', () => { expect(renderToStaticMarkup(<Provenance kind="sim">Simulated</Provenance>)).toContain('pv-sim'); });
});

describe('Topology', () => {
  it('draws a coordinator, one line and one labelled node per worker', () => {
    const ws = [W(1, 'processing'), W(2, 'disconnected'), W(3, 'queued')];
    const h = renderToStaticMarkup(<Topology workers={ws} />);
    expect((h.match(/<line/g) ?? []).length).toBe(3); expect(h).toContain('COORDINATOR');
    expect(h).toContain('aria-label="W02, disconnected'); expect(h).toContain('stroke-dasharray="3 3"');
  });
  it('is interactive only when a selection handler is provided', () => {
    expect(renderToStaticMarkup(<Topology workers={[W(1, 'queued')]} />)).not.toContain('role="button"');
    expect(renderToStaticMarkup(<Topology workers={[W(1, 'queued')]} onSelect={() => undefined} selected="w1" />)).toContain('aria-pressed="true"');
  });
  it('matches the lab geometry for ten workers (first inner node)', () => {
    const p = nodePositions(10)[0]!; expect(Math.round(p[0])).toBe(Math.round(200 + Math.cos(-0.78) * 66 * 1.35)); expect(nodePositions(0)).toEqual([]);
  });
  it('constellation layout is seeded and reproducible', () => {
    const a = buildConstellation(), b = buildConstellation(); expect(JSON.stringify(a)).toBe(JSON.stringify(b)); expect(a.nodes.length).toBe(46);
  });
});

describe('routing and app initialisation', () => {
  const at = (path: string) => renderToStaticMarkup(<Router initialPath={path}><Routes routes={[{ path: '/a', element: 'AAA' }, { path: '/b', element: 'BBB' }]} fallback="NF" /></Router>);
  it('selects routes and falls back', () => { expect(at('/a')).toBe('AAA'); expect(at('/b/')).toBe('BBB'); expect(at('/zzz')).toBe('NF'); });
  const page = (p: string) => renderToStaticMarkup(<App initialPath={p} />);
  it('renders every product route', () => {
    const expected: Record<string, string> = {
      '/': 'Collective', '/command': 'Command Center', '/swarm': 'Swarm Explorer', '/models': 'Model Studio', '/workloads': 'Workload Manager',
      '/inspect': 'Prediction Inspector', '/benchmarks': 'Benchmark Lab', '/settings': 'Organizer PIN', '/design-system': 'Buttons',
    };
    for (const [p, text] of Object.entries(expected)) { const h = page(p); expect(h).toContain(text); }
  });
  it('does not render unsupported controls (no cancel/reset/deploy buttons)', () => {
    for (const p of ['/command', '/workloads', '/models', '/swarm', '/inspect', '/benchmarks']) {
      const controls = (page(p).match(/<(button|a)[^>]*>.*?<\/\1>/g) ?? []).join(' ').toLowerCase();
      expect(controls).not.toMatch(/cancel job|reset cluster|deploy|delete|run benchmark/);
    }
  });
  it('later modules are labelled as development states', () => { expect(page('/benchmarks')).toContain('Development state'); });
  it('shows the persistent DEMO indicator only in simulation mode', () => {
    controller.setMode('simulation'); expect(page('/command')).toContain('DEMO · SIMULATED'); controller.dispose(); controller.store.setState({ mode: 'live', view: null }); expect(page('/command')).not.toContain('DEMO · SIMULATED');
  });
  it('shows an unreachable-coordinator state instead of fabricated data in live mode', () => {
    controller.store.setState({ mode: 'live', view: null }); const h = page('/command'); expect(h).not.toContain('W05'); expect(h).toContain('No workers connected');
  });
});
