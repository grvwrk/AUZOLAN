import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Shell } from '../components/layout/Shell';
import { Glyph } from '../components/ui/Glyph';
import { Button, ErrorMessage, Provenance, Switch, Tabs, Tooltip } from '../components/ui/primitives';
import type { GlyphState } from '../types/swarm';

// Internal design-system showcase. Markup/classes mirror the Phase 01 "Component laboratory"
// (index.html 338-418) so each specimen can be compared one-to-one against the reference captures.
// Lab-only review chrome (concept switcher, section nav) is intentionally absent. Chart frame and
// command palette specimens are deferred (documented in COMPONENT_MIGRATION_MAP.md).
const STATES: Array<[GlyphState, string, string]> = [
  ['queued', 'Queued', 'Waiting for a free worker'], ['processing', 'Processing', 'Chunk in flight on a worker'],
  ['completed', 'Completed', 'Result accepted exactly once'], ['recovery', 'Recovery', 'Requeued, new attempt assigned'],
  ['warning', 'Warning', 'Heartbeat late, not yet timed out'], ['failure', 'Failure', 'Attempts exhausted or rejected'],
  ['disconnected', 'Disconnected', 'Silent; presumed gone'],
];
const COL: Record<string, string> = { queued: '#92969C', processing: '#5C9EFF', completed: '#C7FA75', warning: '#F2B84B', disconnected: '#7D828A', failure: '#FF6B5E' };

function NodeGlyph({ state, be }: { state: string; be: 'g' | 'c' | 'u' }) {
  const col = COL[state]!;
  const name = be === 'g' ? 'WebGPU' : be === 'c' ? 'WASM or CPU' : 'unsupported';
  return (
    <svg viewBox="0 0 36 36" width="36" height="36" role="img" aria-label={`${state}, ${name}`}>
      <circle cx="18" cy="18" r="14" fill="none" stroke={col} strokeWidth="1.6" strokeDasharray={state === 'disconnected' ? '3 3' : undefined} />
      {state === 'processing' && <path d="M18 4A14 14 0 0 1 32 18H18Z" fill={col} />}
      {be === 'g' ? <rect x="14" y="14" width="8" height="8" fill={col} /> : be === 'c' ? <rect x="14" y="14" width="8" height="8" fill="none" stroke={col} strokeWidth="1.6" /> : <path d="M13 23L23 13" stroke={col} strokeWidth="1.8" />}
      {state === 'failure' && <path d="M10 10L26 26M26 10L10 26" stroke={col} strokeWidth="1.6" />}
    </svg>
  );
}

function metricState(t: number) {
  const online = t >= 6 ? 11 : 12, acc = Math.min(24, Math.round(t * 1.7)), infl = acc >= 24 ? 0 : online, q = Math.max(0, 24 - acc - infl), wrong = Math.floor(acc / 9);
  return { online, acc, q, pct: acc ? Math.round((100 * (acc - wrong)) / acc) : 0, thr: acc - Math.min(24, Math.round((t - 1) * 1.7)) };
}
const d = (a: number, b: number, u = '') => `${a - b > 0 ? '+' : ''}${a - b}${u}`;

const ROWS: Array<[string, string, string, number, number, number]> = [['W01', 'processing', 'WebGPU', 1, 3, 4.2], ['W02', 'processing', 'WebGPU', 0, 3, 3.9], ['W03', 'completed', 'WASM/CPU', 2, 2, 1.8], ['W04', 'warning', 'WASM/CPU', 4, 1, 1.1], ['W05', 'disconnected', 'WebGPU', 9, 1, 0], ['W06', 'processing', 'WebGPU', 1, 4, 4.4], ['W07', 'queued', 'WASM/CPU', 0, 0, 0]];
const COLS = ['Worker', 'State', 'Backend', 'Heartbeat age (ticks)', 'Chunks', 'Items/tick'];
const EV: Array<[string, GlyphState, string]> = [['assign', 'processing', 'c012 a1 → W03'], ['assign', 'processing', 'c013 a1 → W07'], ['heartbeat', 'completed', 'W07 ok · age 0'], ['warn', 'warning', 'W07 heartbeat late · age 3'], ['timeout', 'failure', 'c013 a1 timed out (W07)'], ['requeue', 'recovery', 'c013 → queue · next a2'], ['assign', 'processing', 'c013 a2 → W03'], ['discard', 'disconnected', 'c013 a1 result discarded (superseded)'], ['result', 'completed', 'c013 a2 accepted · 8 items'], ['result', 'completed', 'c012 a1 accepted · 8 items']];

function ButtonStates() {
  const defs: Array<[string, string]> = [['default', ''], ['hover', 'is-hover'], ['focus-visible', 'is-focus'], ['active', 'is-active'], ['disabled', 'is-disabled'], ['loading', 'is-loading'], ['error', 'is-error']];
  const [phase, setPhase] = useState<'idle' | 'loading' | 'error'>('idle');
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const run = () => {
    setPhase('loading'); setOk(false);
    window.setTimeout(() => { const n = tries + 1; setTries(n); if (n % 2 === 1) setPhase('error'); else { setPhase('idle'); setOk(true); } }, 1300);
  };
  return (
    <div className="spec s8"><h3>Buttons · states <Provenance kind="prop">Proposed</Provenance></h3>
      <div className="stategrid">
        {(['btn-p', 'btn-s'] as const).map((k) => defs.map(([n, c]) => (
          <figure key={k + n}>
            <button type="button" className={`btn ${k} ${c}`} disabled={n === 'disabled'} aria-busy={n === 'loading' || undefined} style={n === 'error' ? ({ '--glyph-ink': '#08090B' } as CSSProperties) : undefined}>
              {n === 'loading' ? <><span className="blocks" aria-hidden="true"><i /><i /><i /></span> Joining</> : n === 'error' ? <><Glyph state="failure" size={14} /> Retry</> : <>Join swarm <span className="ar" aria-hidden="true">→</span></>}
            </button>
            <figcaption>{(k === 'btn-p' ? 'primary · ' : 'secondary · ') + n}</figcaption>
          </figure>
        )))}
      </div>
      <div className="btn-row" style={{ marginTop: 'var(--s-5)' }}>
        <Button loading={phase === 'loading'} error={phase === 'error'} onClick={run}>{phase === 'loading' ? 'Contacting coordinator' : phase === 'error' ? 'Retry' : 'Request coordinator link'}</Button>
        <span className="dim" style={{ fontSize: 'var(--t-small)' }}>Live: click for loading → error → retry (illustrative, no network).</span>
      </div>
      <div aria-live="polite">
        {phase === 'error' && <ErrorMessage>Could not reach the coordinator (illustrative). Check that you are on the same network, then retry.</ErrorMessage>}
        {ok && <p className="st-completed" style={{ marginTop: 8, fontSize: 'var(--t-small)' }} role="status"><Glyph state="completed" size={14} /> Link ready (illustrative)</p>}
      </div>
    </div>
  );
}

function Metrics() {
  const [tick, setTick] = useState(0);
  const s = metricState(tick), p = metricState(Math.max(0, tick - 1));
  const items: Array<[string, string, string]> = [['Workers online', `${s.online}`, `/12`], ['Queue depth', `${s.q}`, 'chunks'], ['Throughput', `${Math.max(0, s.thr)}`, '/tick'], ['Accepted', `${s.acc}`, '/24'], ['Accuracy', `${s.pct}`, '%']];
  const dl = [d(s.online, p.online), d(s.q, p.q), d(Math.max(0, s.thr), Math.max(0, p.thr)), d(s.acc, p.acc), d(s.pct, p.pct, ' pts')];
  return (
    <div className="spec s7"><h3>Metric readouts <Provenance kind="sim">Illustrative</Provenance></h3>
      <div className="metrics">
        {items.map((m, i) => <div className="metric" key={m[0]}><span className="lbl">{m[0]}</span><span className="v">{m[1]}<small>{m[2]}</small></span><span className="d">Δ {dl[i]} vs last tick</span><span className="src">illustrative · tick {tick}</span></div>)}
      </div>
      <div className="btn-row" style={{ marginTop: 12 }}><Button variant="s" onClick={() => setTick((t) => (t + 1) % 17)}>Advance illustrative tick</Button><span className="dim" style={{ fontSize: 'var(--t-small)' }}>Values derive from one small state, not random jitter.</span></div>
    </div>
  );
}

function DataTable() {
  const [sort, setSort] = useState({ c: 0, d: 1 });
  const data = ROWS.slice().sort((a, b) => { const x = a[sort.c as 0], y = b[sort.c as 0]; return (x > y ? 1 : x < y ? -1 : 0) * sort.d; });
  return (
    <div className="spec s7"><h3>Data table · sortable <Provenance kind="sim">Illustrative</Provenance></h3>
      <div className="tablewrap"><table className="tbl">
        <caption className="sr">Illustrative worker table, sortable</caption>
        <thead><tr>{COLS.map((c, i) => (
          <th key={c} scope="col" aria-sort={sort.c === i ? (sort.d > 0 ? 'ascending' : 'descending') : 'none'}>
            <button type="button" onClick={() => setSort((s) => ({ c: i, d: s.c === i ? -s.d : 1 }))}>{c}<span aria-hidden="true">{sort.c === i ? (sort.d > 0 ? '↑' : '↓') : ''}</span></button>
          </th>))}</tr></thead>
        <tbody>{data.map((r) => <tr key={r[0]}><td className="m">{r[0]}</td><td><span className={`stc st-${r[1]}`}><Glyph state={r[1] as GlyphState} size={14} /><span style={{ color: 'var(--fg)' }}>{r[1]}</span></span></td><td>{r[2]}</td><td className="m">{r[3]}</td><td className="m">{r[4]}</td><td className="m">{r[5].toFixed(1)}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

function EventLog() {
  const [shown, setShown] = useState(4);
  const [filter, setFilter] = useState('all');
  const rows = EV.slice(0, shown).map((e, i) => ({ e, i })).filter(({ e }) => filter === 'all' || e[0] === filter);
  return (
    <div className="spec s7"><h3>Event log rows <Provenance kind="sim">Illustrative</Provenance></h3>
      <div className="filters" role="group" aria-label="Log filters">
        {['all', 'assign', 'timeout', 'requeue', 'discard', 'result'].map((f) => <button key={f} type="button" className="fchip" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      <div className="log" tabIndex={0} aria-label="Illustrative event log" role="log">
        {rows.length ? rows.map(({ e, i }) => (
          <div key={i} className={`row${i === shown - 1 && shown > 4 ? ' fresh' : ''}`}>
            <span className="q">{('000' + (41 + i)).slice(-4)}</span><span className="t">00:{('0' + (10 + i * 3)).slice(-2)}</span>
            <span className={`st-${e[1]}`}><Glyph state={e[1]} size={14} /></span><span className={`ty st-${e[1]}`}>{e[0]}</span><span className="pl">{e[2]}</span>
          </div>)) : <div className="row"><span className="pl dim" style={{ gridColumn: '1/-1' }}>No events of this type yet.</span></div>}
      </div>
      <div className="btn-row" style={{ marginTop: 12 }}><Button variant="s" onClick={() => setShown((n) => Math.min(EV.length, n + 1))}>Append next event</Button><Button variant="s" onClick={() => setShown(4)}>Reset</Button></div>
    </div>
  );
}

function ChunkGrid() {
  const cells = Array.from({ length: 48 }, (_, i) => (i === 21 ? 'failure' : i === 9 || i === 17 ? 'recovery' : i < 26 ? 'completed' : i < 34 ? 'processing' : 'queued'));
  const [sel, setSel] = useState<number | null>(null);
  const id = (i: number) => 'c' + ('00' + i).slice(-3);
  const key = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const t = (e.target as HTMLElement).closest('.cell') as HTMLElement | null; if (!t) return;
    const i = Number(t.dataset.i); const dd = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 12, ArrowUp: -12 } as Record<string, number>)[e.key];
    if (dd) { e.preventDefault(); (e.currentTarget.querySelectorAll('.cell')[Math.max(0, Math.min(47, i + dd))] as HTMLElement).focus(); }
  };
  const s = sel === null ? null : cells[sel]!;
  return (
    <div className="spec s5"><h3>Chunk grid <Provenance kind="sim">Illustrative</Provenance></h3>
      <div className="cg" style={{ '--cols': 12 } as CSSProperties} onKeyDown={key}>
        {cells.map((c, i) => <button key={i} type="button" className="cell" data-s={c} data-i={i} aria-pressed={sel === i} aria-label={`${id(i)}, ${c}`} onClick={() => setSel(i)} />)}
      </div>
      <div className="legend"><span><i />queued</span><span><i data-s="processing" />in flight</span><span><i data-s="completed" />accepted</span><span><i data-s="recovery" />retry</span><span><i data-s="failure" />failed</span></div>
      <p className="readout" aria-live="polite">{sel === null || s === null ? 'Select a cell to inspect.' : <><b>{id(sel)}</b> · {s}{s === 'queued' ? '' : ` · W0${1 + (sel % 7)}`} · illustrative</>}</p>
    </div>
  );
}

function Progress() {
  const [v, setV] = useState(0);
  const [err, setErr] = useState(false);
  const timer = useRef<number | null>(null);
  const stop = () => { if (timer.current !== null) window.clearInterval(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  const start = () => {
    stop(); setErr(false);
    setV((c) => (c >= 100 ? 0 : c));
    timer.current = window.setInterval(() => setV((c) => { if (c >= 100) { stop(); return 100; } return Math.min(100, c + 2.5); }), 80);
  };
  const cur = Math.round(v);
  return (
    <div className="spec s5"><h3>Progress indicators <Provenance kind="sim">Illustrative</Provenance></h3>
      <div className="prog-row"><span>Model download</span><span className="tnum">{err ? <span className="st-failure"><Glyph state="failure" size={12} /> stalled at {cur}%</span> : `${cur}%`}</span></div>
      <div className={`bar${err ? ' err' : ''}${v >= 100 ? ' done' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={cur} aria-label="Model download" style={{ '--w': `${v}%` } as CSSProperties}><i style={{ width: `${v}%` }} /></div>
      <div className="btn-row" style={{ margin: '12px 0 var(--s-5)' }}>
        <Button variant="s" onClick={start}>Start</Button>
        <Button variant="s" onClick={() => { stop(); if (!v) setV(37); setErr(true); }}>Simulate failure</Button>
        <Button variant="s" onClick={() => { stop(); setErr(false); setV(0); }}>Reset</Button>
      </div>
      <div className="prog-row"><span>Batch (segmented)</span><span className="tnum">13 / 20 chunks</span></div>
      <div className="seg-prog" style={{ '--n': 20 } as CSSProperties}>{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < 13 ? 'on' : i === 13 ? 'cur' : ''} />)}</div>
    </div>
  );
}

function NavDemo() {
  const [sel, setSel] = useState(0);
  const refs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [ind, setInd] = useState({ w: 0, x: 0 });
  useLayoutEffect(() => {
    const place = () => { const a = refs.current[sel]; if (a) setInd({ w: a.offsetWidth, x: a.offsetLeft }); };
    place(); window.addEventListener('resize', place); void document.fonts?.ready.then(place);
    return () => window.removeEventListener('resize', place);
  }, [sel]);
  return (
    <nav aria-label="Navigation specimen"><div className="navdemo">
      {['Overview', 'Workers', 'Jobs', 'Benchmarks', 'Log'].map((l, i) => <a key={l} ref={(el) => { refs.current[i] = el; }} href="#nav" aria-current={sel === i ? 'page' : undefined} style={sel === i ? { fontWeight: 600 } : undefined} onClick={(e) => { e.preventDefault(); setSel(i); }}>{l}</a>)}
      <span className="ind" aria-hidden="true" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }} />
    </div></nav>
  );
}

function InputSpec() {
  const [v, setV] = useState('5');
  const okv = /^\d+$/.test(v.trim()) && +v >= 1 && +v <= 60;
  return (
    <div className="spec s4"><h3>Input · error <Provenance kind="prop">Proposed</Provenance></h3>
      <div className="field"><label htmlFor="inpDemo">Timeout (ticks)</label><input className="input" id="inpDemo" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!okv} aria-describedby="inpErr" /></div>
      <div id="inpErr" className="err-msg" role="alert">{!okv && <><Glyph state="failure" size={14} /><span>Enter a whole number from 1 to 60.</span></>}</div>
      <p className="dim" style={{ fontSize: 'var(--t-small)', marginTop: 12 }}>Type a non-number or a value outside 1–60 to see the error state: border, edge bar, glyph and message.</p>
    </div>
  );
}

function SelectSpec() {
  const [n, setN] = useState(8);
  const [auto, setAuto] = useState(true);
  return (
    <div className="spec s4"><h3>Select · slider · toggle <Provenance kind="prop">Proposed</Provenance></h3>
      <div style={{ display: 'grid', gap: 'var(--s-4)' }}>
        <div className="field"><label htmlFor="selDemo">Dataset (illustrative)</label><span className="sel"><select id="selDemo"><option>Support-ticket intents</option><option>Sentiment</option><option>Content safety</option><option>Answer verification</option></select></span></div>
        <div className="field"><label htmlFor="slDemo">Chunk size <output className="tnum">{n}</output> items</label><input type="range" id="slDemo" min={1} max={32} value={n} onChange={(e) => setN(+e.target.value)} style={{ '--p': `${((n - 1) / 31) * 100}%` } as CSSProperties} /></div>
        <div className="sw-row"><Switch checked={auto} onChange={setAuto} labelledBy="swl1" /><span id="swl1">Auto-requeue on timeout</span></div>
        <div className="sw-row"><button className="switch" role="switch" aria-checked="false" aria-labelledby="swl2" type="button" disabled /><span id="swl2" className="dim">Disabled specimen</span></div>
      </div>
    </div>
  );
}

const PRESS: CSSProperties = { font: '500 .6875rem var(--f-mono)', letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--c-ink-2)', minHeight: '1.2em' };
function LightButtons() {
  // The lab appended an aria-live "Specimen pressed xN" line after the button row for each light-surface
  // button so that no specimen is inert (components.js). Reproduced here, including its position.
  const [p, setP] = useState(0);
  const [q, setQ] = useState(0);
  return (
    <div className="spec s4 light"><h3>Buttons · light surface <Provenance kind="prop">Proposed</Provenance></h3>
      <div className="btn-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
        <Button onClick={() => setP((n) => n + 1)}>Primary action <span className="ar" aria-hidden="true">→</span></Button>
        <Button variant="s" onClick={() => setQ((n) => n + 1)}>Secondary action</Button>
        <p>Text link: <a className="tlink" href="#contrast">contrast audit</a> · <a className="tlink" href="https://github.com/" rel="noopener noreferrer" target="_blank">external <span aria-hidden="true">↗</span><span className="sr"> (opens new tab)</span></a></p>
      </div>
      <p style={PRESS} aria-live="polite">{q ? `Specimen pressed ×${q}` : ''}</p>
      <p style={PRESS} aria-live="polite">{p ? `Specimen pressed ×${p}` : ''}</p>
      <p style={{ fontSize: 'var(--t-small)', color: 'var(--c-ink-2)', marginTop: 12 }}>On Porcelain the primary switches to ink-lime <code>#3F6B00</code>. Lime itself fails here.</p>
    </div>
  );
}

export default function DesignSystem() {
  return (
    <Shell title="Design system" sub="Internal showcase · migrated Phase 01 components">
      <div className="page" style={{ background: 'var(--c-carbon)' }}>
        <div>
          <div className="spec-grid">
            <ButtonStates />
            <LightButtons />
            <div className="spec s6"><h3>Navigation · sliding indicator <Provenance kind="prop">Proposed</Provenance></h3>
              <NavDemo />
              <p className="dim" style={{ fontSize: 'var(--t-small)', marginTop: 12 }}>Feedback shows location with a 2px bar; colour is never the only cue (text weight also changes).</p>
            </div>
            <div className="spec s6"><h3>Tabs · roving tabindex <Provenance kind="prop">Proposed</Provenance></h3>
              <Tabs label="Tabs specimen" tabs={[
                { id: 'chunk', label: 'Chunk', panel: <div className="tabpanel">A chunk is a small subset of a job. Its ID is stable for the life of the job.</div> },
                { id: 'attempt', label: 'Attempt', panel: <div className="tabpanel">An attempt is one assignment of a chunk to a worker. Reassignment creates a new attempt ID.</div> },
                { id: 'result', label: 'Result', panel: <div className="tabpanel">A result is accepted at most once per chunk; late results from superseded attempts are discarded.</div> },
              ]} />
              <p className="dim" style={{ fontSize: 'var(--t-small)' }}>← / → / Home / End move between tabs.</p>
            </div>
            <div className="spec s4"><h3>Tooltips <Provenance kind="prop">Proposed</Provenance></h3>
              <div className="tt-targets">
                <Tooltip text="A periodic signal from a worker. Silence past the timeout triggers requeue."><button className="btn btn-s" type="button">Heartbeat</button></Tooltip>
                <Tooltip text="Distinguishes reassignments of the same chunk so duplicates can be discarded."><button className="btn btn-s" type="button">Attempt ID</button></Tooltip>
              </div>
              <p className="dim" style={{ fontSize: 'var(--t-small)', marginTop: 12 }}>Appears on hover (300 ms) and on focus. Esc dismisses.</p>
            </div>
            <SelectSpec />
            <InputSpec />
            <div className="spec s5"><h3>Status markers <Provenance kind="prop">Proposed</Provenance></h3>
              <div className="states">{STATES.map(([s, l, n]) => <figure key={s}><span className={`st-${s}`} style={{ display: 'inline-flex', gap: 8, alignItems: 'center', font: '500 .8125rem var(--f-mono)' }}><Glyph state={s} size={18} />{l}</span><figcaption>{n}</figcaption></figure>)}</div>
            </div>
            <div className="spec s7"><h3>Worker node glyphs · state × backend <Provenance kind="prop">Proposed</Provenance></h3>
              <div className="glyph-matrix">
                <div className="hd" />{['WebGPU', 'WASM/CPU', 'Unsupported'].map((c) => <div className="hd" key={c}>{c}</div>)}
                {['queued', 'processing', 'completed', 'warning', 'disconnected', 'failure'].map((s) => (
                  <Row key={s} s={s} />
                ))}
              </div>
              <p className="dim" style={{ fontSize: 'var(--t-small)', marginTop: 10 }}>Ring = state. Core = backend capability (solid WebGPU, ringed WASM/CPU, slashed unsupported).</p>
            </div>
            <Metrics />
            <Progress />
            <DataTable />
            <ChunkGrid />
            <EventLog />
            <div className="spec s6"><h3>Provenance labels · shape + text <Provenance kind="prop">Proposed</Provenance></h3>
              <div className="btn-row" style={{ gap: 18 }}>
                <Provenance kind="conf">Confirmed</Provenance><Provenance kind="prop">Proposed</Provenance><Provenance kind="opt">Optional</Provenance><Provenance kind="sim">Simulated</Provenance><Provenance kind="fut">Needs integration</Provenance>
              </div>
              <div className="surface-light" style={{ marginTop: 16, padding: 14, display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                <span className="pv pv-conf">Confirmed</span><span className="pv pv-prop">Proposed</span><span className="pv pv-opt">Optional</span><span className="pv pv-sim" style={{ color: '#7A4F00' }}>Simulated</span><span className="pv pv-fut">Needs integration</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function Row({ s }: { s: string }) {
  return <><div className="hd" style={{ textAlign: 'left', justifyItems: 'start' }}>{s}</div>{(['g', 'c', 'u'] as const).map((b) => <div key={b}><NodeGlyph state={s} be={b} /></div>)}</>;
}
