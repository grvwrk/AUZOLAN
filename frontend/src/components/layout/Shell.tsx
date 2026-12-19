import type { ReactNode } from 'react';
import { Link } from '../../app/router';
import { Mark } from '../ui/Brand';
import { Glyph } from '../ui/Glyph';
import { useStore } from '../../hooks/useStore';
import { controller } from '../../features/connection/runtime';
import type { ConnectionState, GlyphState } from '../../types/swarm';

// Ported from the Phase 01 dashboard study shell (dashboard.js "build static shell"):
// .dash > .dash-nav (logo, links with numeric spans, foot) + .dash-main (.dash-top, .simbar, content).
export const NAV: Array<{ to: string; label: string }> = [
  { to: '/command', label: 'Command Center' },
  { to: '/swarm', label: 'Swarm Explorer' },
  { to: '/models', label: 'Model Studio' },
  { to: '/workloads', label: 'Workload Manager' },
  { to: '/inspect', label: 'Prediction Inspector' },
  { to: '/benchmarks', label: 'Benchmark Lab' },
  { to: '/settings', label: 'Settings' },
];

const CONN: Record<ConnectionState, { s: GlyphState; t: string }> = {
  idle: { s: 'queued', t: 'Not connected' },
  connecting: { s: 'processing', t: 'Connecting' },
  live: { s: 'completed', t: 'Connected' },
  reconnecting: { s: 'warning', t: 'Reconnecting' },
  offline: { s: 'disconnected', t: 'Backend unreachable' },
  closed: { s: 'queued', t: 'Closed' },
};

export function ConnectionIndicator() {
  const view = useStore(controller.store, (s) => s.view);
  const mode = useStore(controller.store, (s) => s.mode);
  if (mode === 'simulation') return <span className="conn st-warning" role="status"><Glyph state="warning" size={14} /> Demonstration · no backend</span>;
  const c = CONN[view?.connection ?? 'idle'];
  return <span className={`conn st-${c.s === 'ready' ? 'completed' : c.s}`} role="status"><Glyph state={c.s} size={14} /> {c.t}</span>;
}

export function Shell({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  const mode = useStore(controller.store, (s) => s.mode);
  return (
    <div className="app-shell">
      <a className="skip" href="#main">Skip to content</a>
      <div className="vp"><div className="dash dirA">
        <nav className="dash-nav" aria-label="Primary">
          <Link className="logo" to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
            <span style={{ display: 'inline-flex', width: 20, height: 20 }}><Mark /></span><span>auzolan</span>
          </Link>
          <ul>
            {NAV.map((n, i) => <li key={n.to}><Link to={n.to}>{n.label}<span>{i + 1}</span></Link></li>)}
          </ul>
          <div className="foot">Provisional identity<br />{mode === 'simulation' ? 'Demonstration mode' : 'Live mode'}<br /><Link to="/design-system" className="foot-link">Design system</Link></div>
        </nav>
        <div className="dash-main" id="main" tabIndex={-1}>
          <div className="dash-top">
            <div className="job"><b>{title}</b>{sub && <span className="lbl">{sub}</span>}</div>
            <span className="sp" />
            <ConnectionIndicator />
            <ModeSwitch />
          </div>
          {mode === 'simulation' && (
            <div className="simbar demo-bar" role="status"><span aria-hidden="true">■</span> DEMO · SIMULATED · deterministic illustrative data · not measured · no backend connection</div>
          )}
          {children}
        </div>
      </div>
      </div>
    </div>
  );
}

export function ModeSwitch() {
  const mode = useStore(controller.store, (s) => s.mode);
  return (
    <span className="row-btn" role="group" aria-label="Data source">
      <button type="button" className="btn btn-s" style={{ minHeight: 36, padding: '0 14px' }} aria-pressed={mode === 'live'} onClick={() => mode !== 'live' && controller.setMode('live')}>Live</button>
      <button type="button" className="btn btn-s" style={{ minHeight: 36, padding: '0 14px' }} aria-pressed={mode === 'simulation'} onClick={() => mode !== 'simulation' && controller.setMode('simulation')}>Demo</button>
    </span>
  );
}
