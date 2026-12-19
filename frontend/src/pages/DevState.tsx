import { Shell } from '../components/layout/Shell';
import { Provenance } from '../components/ui/primitives';

export interface DevStateProps { title: string; sub: string; phase: string; planned: string[]; backend: string[]; notSupported?: string[] }
export default function DevState(p: DevStateProps) {
  return (
    <Shell title={p.title} sub="Development state">
      <div className="page">
        <section className="devstate" aria-label={`${p.title} development state`}>
          <p><Provenance kind="fut">Development state</Provenance> <span className="lbl">scheduled for {p.phase}</span></p>
          <h2>{p.sub}</h2>
          <p className="lbl">Planned from the approved Phase 01 design</p>
          <ul>{p.planned.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="lbl">Backend data it will use (verified in Phase 02A)</p>
          <ul>{p.backend.map((x) => <li key={x}>{x}</li>)}</ul>
          {p.notSupported && <><p className="lbl">Intentionally not offered (backend does not support it)</p><ul>{p.notSupported.map((x) => <li key={x}>{x}</li>)}</ul></>}
        </section>
      </div>
    </Shell>
  );
}
