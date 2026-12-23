import type { ReactElement } from 'react';
import type { SeriesPoint, SwarmView } from '../../types/swarm';
import { formatClock } from '../../features/command/events';
import { EmptyState } from '../feedback/feedback';

interface Line { name: string; color: string; pick: (p: SeriesPoint) => number | null; dash?: string }
const W = 400, H = 120, PL = 30, PR = 8, PT = 8, PB = 18;

/** Custom SVG line chart. Null samples break the line (no interpolation across missing data). */
export function LineChart({ title, points, lines, unit, mode }: { title: string; points: SeriesPoint[]; lines: Line[]; unit: string; mode: SwarmView['mode'] }): ReactElement {
  const xs = points.map((p) => p.at);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const all = lines.flatMap((l) => points.map(l.pick)).filter((v): v is number => v !== null);
  const ymax = Math.max(1, ...all);
  const X = (x: number) => PL + (x1 === x0 ? 0 : ((x - x0) / (x1 - x0)) * (W - PL - PR));
  const Y = (y: number) => PT + (1 - y / ymax) * (H - PT - PB);
  const paths = lines.map((l) => {
    const segs: string[] = []; let cur = '';
    points.forEach((p) => { const v = l.pick(p); if (v === null) { if (cur) segs.push(cur); cur = ''; } else cur += `${cur ? 'L' : 'M'}${X(p.at).toFixed(1)} ${Y(v).toFixed(1)}`; });
    if (cur) segs.push(cur);
    return segs.join(' ');
  });
  const last = points[points.length - 1];
  const summary = `${title}. ${lines.map((l) => `${l.name} latest ${last && l.pick(last) !== null ? l.pick(last) : 'unavailable'}`).join(', ')}. ${points.length} samples.`;
  const tl = (x: number) => (mode === 'simulation' ? `t=${x}` : formatClock(x));
  return (
    <figure className="frame cc-chart">
      <header><h4>{title}</h4><span className="lbl">{unit}</span></header>
      <div className="plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
          <line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="var(--rule-2)" />
          <line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="var(--rule-2)" />
          <text x={PL - 4} y={PT + 4} textAnchor="end" className="ax">{Math.round(ymax * 100) / 100}</text>
          <text x={PL - 4} y={H - PB} textAnchor="end" className="ax">0</text>
          <text x={PL} y={H - 4} className="ax">{tl(x0)}</text>
          <text x={W - PR} y={H - 4} textAnchor="end" className="ax">{tl(x1)}</text>
          {paths.map((d, i) => d && <path key={lines[i]!.name} d={d} fill="none" strokeWidth={1.6} style={{ stroke: lines[i]!.color }} strokeDasharray={lines[i]!.dash} />)}
          {points.length <= 60 && lines.map((l) => points.map((p) => { const v = l.pick(p); return v === null ? null : <circle key={l.name + p.at} cx={X(p.at)} cy={Y(v)} r={1.8} style={{ fill: l.color }} />; }))}
        </svg>
      </div>
      <footer>{lines.map((l) => <span key={l.name} className="lg"><i style={{ background: l.color }} aria-hidden="true" />{l.name}</span>)}</footer>
    </figure>
  );
}

const C = { blue: 'var(--st-processing)', lime: 'var(--st-completed)', amber: 'var(--st-warning)', grey: 'var(--st-queued)', red: 'var(--st-failure)' };

/** Scope H. Only measurements the coordinator (or the labelled demo) provides; session samples are taken when a snapshot arrives, never back-filled. */
export function SessionCharts({ series, mode }: { series: SeriesPoint[]; mode: SwarmView['mode'] }): ReactElement {
  const sim = mode === 'simulation';
  if (series.length < 2) {
    return <EmptyState title="Collecting session samples">{series.length === 0 ? 'No samples yet.' : 'One sample so far.'} Charts need at least two samples. They are built only from snapshots received while this page is open; no history is back-filled.</EmptyState>;
  }
  return (
    <div className="cc-charts">
      <div className="charts-grid">
        <LineChart title="Worker availability" mode={mode} unit="workers" points={series} lines={[
          { name: 'Connected', color: C.blue, pick: (p) => p.connected }, { name: 'Ready', color: C.lime, pick: (p) => p.ready, dash: '4 3' }, { name: 'Busy', color: C.amber, pick: (p) => p.busy },
        ]} />
        <LineChart title="Throughput (sum of worker averages)" mode={mode} unit="items/s" points={series} lines={[{ name: 'Throughput', color: C.blue, pick: (p) => p.throughput }]} />
        <LineChart title="Workload progress" mode={mode} unit="items" points={series} lines={[
          { name: 'Completed', color: C.lime, pick: (p) => p.completedItems }, { name: 'Queued', color: C.grey, pick: (p) => p.queueItems, dash: '4 3' },
        ]} />
        <LineChart title="Retry activity (cumulative)" mode={mode} unit="count" points={series} lines={[
          { name: 'Requeued chunks', color: C.amber, pick: (p) => p.requeued }, { name: 'Timed-out attempts', color: C.red, pick: (p) => p.timedOut, dash: '4 3' },
        ]} />
      </div>
      <p className="note">{sim ? 'Simulated: computed from the deterministic demonstration model, one sample per tick.' : `Session-derived: ${series.length} samples taken each time a coordinator snapshot arrived since this page connected. Samples are event-driven, not evenly spaced, and nothing earlier is reconstructed.`}</p>
    </div>
  );
}
