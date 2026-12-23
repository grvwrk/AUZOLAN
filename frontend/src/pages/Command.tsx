import { useEffect, useState, type ReactElement } from 'react';
import { Shell } from '../components/layout/Shell';
import { Topology } from '../components/visualizations/Topology';
import { Glyph } from '../components/ui/Glyph';
import { Provenance, Button } from '../components/ui/primitives';
import { ErrorState, Loading, EmptyState } from '../components/feedback/feedback';
import { Overview } from '../components/command/Overview';
import { Inspector } from '../components/command/Inspector';
import { WorkerTable } from '../components/command/WorkerTable';
import { Workload } from '../components/command/Workload';
import { EventStream } from '../components/command/EventStream';
import { Onboarding } from '../components/command/Onboarding';
import { SessionCharts } from '../components/command/Charts';
import { useStore } from '../hooks/useStore';
import { controller, api } from '../features/connection/runtime';
import { configStore } from '../features/connection/backendConfig';
import { SimulationSwarmGateway } from '../features/simulation/SimulationSwarmGateway';
import { deriveMetrics, isStale } from '../features/command/metrics';
import { DEFAULT_QUERY, type TableQuery } from '../features/command/workerTable';
import { nextSelection, resolveSelection, selectWorker, selectionStore } from '../features/command/selection';
import { emptyView } from '../types/swarm';
import { formatAge, formatClock } from '../features/command/events';

function SimControls(): ReactElement | null {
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

/** A clock that re-renders every `ms` so relative ages stay honest. Live mode only. */
function useNow(ms: number, enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return undefined;
    setNow(Date.now());
    const h = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(h);
  }, [ms, enabled]);
  return now;
}

export default function Command(): ReactElement {
  const viewRaw = useStore(controller.store, (s) => s.view);
  const mode = useStore(controller.store, (s) => s.mode);
  const epoch = useStore(controller.store, (s) => s.epoch);
  const sel = useStore(selectionStore, (s) => s);
  const origin = useStore(configStore, (s) => s.origin);
  const [query, setQuery] = useState<TableQuery>(DEFAULT_QUERY);
  const live = mode === 'live';
  const view = viewRaw ?? emptyView(mode, epoch);
  const now = useNow(5000, live);

  // A new gateway (mode switch or retry) starts with a clean selection.
  useEffect(() => { selectWorker(epoch, null); }, [epoch]);

  const metrics = deriveMetrics(view);
  const stale = isStale(view);
  const picked = resolveSelection(sel, epoch, view.workers);
  const pick = (id: string) => selectWorker(epoch, nextSelection(picked?.id ?? null, id));
  const pagePort = typeof window === 'undefined' ? '' : window.location.port;

  return (
    <Shell title="Command Center" sub={!live ? 'Demonstration · deterministic model' : 'Live cluster intelligence'}>
      <div className="cc-status">
        <Provenance kind={live ? 'conf' : 'sim'}>{live ? 'Live coordinator data' : 'Simulated'}</Provenance>
        {live && view.lastUpdateAt !== null && <span className="lbl">Updated {formatClock(view.lastUpdateAt)} ({formatAge(view.lastUpdateAt, now)})</span>}
        {view.note && live && <span className="lbl st-warning">{view.note}</span>}
      </div>
      {live && !view.hasData && (view.connection === 'connecting' || view.connection === 'idle') && <div className="cc-banner"><Loading label="Contacting coordinator" /></div>}
      {live && !view.hasData && (view.connection === 'offline' || view.connection === 'closed') && (
        <div className="cc-banner"><ErrorState title="Coordinator unreachable" detail={view.note ?? 'No response from the configured coordinator. Start it, or check the coordinator address in Settings. Nothing is simulated while in Live mode.'} onRetry={() => controller.setMode('live')} /></div>
      )}
      {stale && (
        <p className="cc-banner fb-row st-warning" role="status"><Glyph state="warning" size={14} /> {view.connection === 'reconnecting' ? 'Reconnecting to the live feed.' : 'Live feed lost.'} Showing the last data received at {formatClock(view.lastUpdateAt)}; values may be out of date.</p>
      )}
      <div className="dgrid cc-grid">
        {!live && <section className="dc w12" aria-label="Demonstration controls"><h4><span>Demonstration timeline</span><Provenance kind="sim">simulated</Provenance></h4><SimControls /></section>}
        <section className="dc w12" aria-label="Cluster overview">
          <h4><span>Cluster overview{view.clusterName ? ` · ${view.clusterName}` : ''}</span><span>{live ? (view.modelId ? `model ${view.modelId}` : 'no model configured') : 'simulated'}</span></h4>
          <Overview metrics={metrics} />
        </section>
        <section className="dc w8" aria-label="Swarm topology">
          <h4><span>Swarm topology</span><span>{view.workers.length} worker{view.workers.length === 1 ? '' : 's'}</span></h4>
          {view.workers.length === 0
            ? <EmptyState title={live ? (view.hasData ? 'No workers registered' : 'No workers connected') : 'No simulated workers'}>{live ? (view.hasData ? 'Workers appear here when browsers join the coordinator.' : 'No data from the coordinator yet. The topology fills in as soon as it responds.') : undefined}</EmptyState>
            : <Topology workers={view.workers} selected={picked?.id ?? null} onSelect={pick} stale={stale} />}
          <p className="note">Node colour and shape show worker state. Lines show registration with the coordinator only; they do not indicate task transfer or network traffic.</p>
        </section>
        <section className="dc w4" aria-label="Worker inspector">
          <h4><span>Worker inspector</span><span>{picked ? picked.label : 'none'}</span></h4>
          <Inspector worker={picked} mode={mode} now={now} heartbeatTimeoutS={view.config?.heartbeatTimeoutS ?? null} onClose={() => selectWorker(epoch, null)} />
        </section>
        <section className="dc w12" aria-label="Workers">
          <h4><span>Worker monitor</span><span>{view.registeredWorkers ?? '—'} registered</span></h4>
          <WorkerTable workers={view.workers} mode={mode} query={query} onQuery={setQuery} selectedId={picked?.id ?? null} onSelect={pick} now={now} />
        </section>
        <section className="dc w12" aria-label="Workload overview">
          <h4><span>Workload overview</span><span>read-only</span></h4>
          {view.hasData ? <Workload jobs={view.jobs} mode={mode} /> : <EmptyState title="No workload data yet" />}
        </section>
        <section className="dc w12" aria-label="Session charts">
          <h4><span>Performance</span><Provenance kind={live ? 'prop' : 'sim'}>{live ? 'session-derived' : 'simulated'}</Provenance></h4>
          <SessionCharts series={view.series} mode={mode} />
        </section>
        <section className="dc w7" aria-label="Live event stream">
          <h4><span>Event stream</span><Provenance kind={live ? 'prop' : 'sim'}>{live ? 'session history' : 'simulated'}</Provenance></h4>
          <EventStream events={view.events} mode={mode} hasData={view.hasData} />
        </section>
        <section className="dc w5" aria-label="Device onboarding">
          <h4><span>Device onboarding</span><span>worker join</span></h4>
          <Onboarding view={view} qrSrc={api.qrUrl()} pagePort={pagePort} viaProxy={origin === ''} />
        </section>
      </div>
    </Shell>
  );
}
