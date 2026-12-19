import { useEffect, useState } from 'react';
import { Shell } from '../components/layout/Shell';
import { Topology } from '../components/visualizations/Topology';
import { Glyph } from '../components/ui/Glyph';
import { Provenance, Button } from '../components/ui/primitives';
import { ErrorState, Loading, EmptyState } from '../components/feedback/feedback';
import { useStore } from '../hooks/useStore';
import { controller, api } from '../features/connection/runtime';
import { authStore } from '../features/authentication/auth';
import { SimulationSwarmGateway } from '../features/simulation/SimulationSwarmGateway';
import { Link } from '../app/router';

const isLoopback = (u: string) => /\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(u);

function SimControls() {
  const gw = controller.gateway();
  const [, force] = useState(0);
  const sim = gw instanceof SimulationSwarmGateway ? gw : null;
  useEffect(() => (sim ? sim.subscribe(() => force((n) => n + 1)) : undefined), [sim]);
  if (!sim) return null;
  const tick = sim.getTick();
  return (
    <div className="row-btn">
      <Button variant="s" aria-pressed={sim.isPlaying()} onClick={() => (sim.isPlaying() ? sim.pause() : sim.play())}>{sim.isPlaying() ? 'Pause' : 'Play'}</Button>
      <label className="rng"><span className="sr">Timeline tick</span><input type="range" min={0} max={60} value={tick} onChange={(e) => sim.setTick(+e.target.value)} /></label>
      <span className="tclock">t={tick}</span>
      <Button variant="s" onClick={() => sim.reset()}>Reset</Button>
    </div>
  );
}

export default function Command() {
  const view = useStore(controller.store, (s) => s.view);
  const mode = useStore(controller.store, (s) => s.mode);
  const auth = useStore(authStore, (s) => s.status);
  const [sel, setSel] = useState<string | null>(null);
  const sim = mode === 'simulation';
  const live = mode === 'live';
  const workers = view?.workers ?? [];
  const pick = workers.find((w) => w.id === sel) ?? null;

  return (
    <Shell title="Command Center" sub={sim ? 'Demonstration · deterministic model' : 'Connection and swarm overview'}>
      <div className="page">
        <p className="lbl">Phase 02B foundation view. The full Command Center is scheduled for Phase 02C. <Provenance kind={sim ? 'sim' : 'conf'}>{sim ? 'Simulated' : 'Live'}</Provenance></p>
        {live && (view?.connection === 'connecting' || view?.connection === 'idle') && <Loading label="Contacting coordinator" />}
        {live && view?.connection === 'offline' && <ErrorState title="Coordinator unreachable" detail={view.note ?? 'No response from the configured coordinator.'} onRetry={() => controller.setMode('live')} />}
        {live && view?.connection === 'reconnecting' && <p className="st-warning fb-row"><Glyph state="warning" size={14} /> Reconnecting to the live feed…</p>}
        {live && auth === 'required' && <p className="fb-row"><Glyph state="warning" size={14} /> Organizer PIN required for operator actions. <Link to="/settings">Open settings</Link></p>}
        {sim && <SimControls />}
        <section className="dc" aria-label="Swarm topology">
          <h4><span>Swarm topology</span><span>{workers.length} worker{workers.length === 1 ? '' : 's'}</span></h4>
          {workers.length === 0
            ? <EmptyState title={live ? 'No workers connected' : 'No simulated workers'}>{live ? 'Workers appear here when browsers join the coordinator.' : ''}</EmptyState>
            : <Topology workers={workers} selected={sel} onSelect={setSel} />}
          {pick && <dl className="kv"><dt>Worker</dt><dd>{pick.label}</dd><dt>State</dt><dd><Glyph state={pick.state} size={14} /> {pick.rawStatus}</dd><dt>Backend</dt><dd>{pick.backend}</dd><dt>Chunk</dt><dd>{pick.chunk ?? '—'}</dd></dl>}
        </section>
        {live && view?.joinUrl && (
          <section className="dc" aria-label="Worker join">
            <h4><span>Worker join</span><Provenance kind="conf">from coordinator</Provenance></h4>
            <dl className="kv"><dt>Join URL</dt><dd>{view.joinUrl}</dd></dl>
            {isLoopback(view.joinUrl) && <p className="st-warning fb-row"><Glyph state="warning" size={14} /> This address is a loopback address; phones and other computers cannot reach it. Start the coordinator on a LAN address.</p>}
            <img src={api.qrUrl()} alt="QR code for joining the swarm" width={160} height={160} style={{ background: '#fff' }} />
          </section>
        )}
      </div>
    </Shell>
  );
}
