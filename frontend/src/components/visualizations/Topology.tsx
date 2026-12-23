import { useRef, type KeyboardEvent as KbEvent } from 'react';
import type { GlyphState, WorkerView } from '../../types/swarm';

// Port of the Phase 01 dashboard topology (dashboard.js): viewBox 0 0 400 270, coordinator at the
// centre, first four workers on the inner ring, the rest on the outer ring. Colours/ring/slash/
// filled-vs-hollow core follow the lab exactly. Nothing here is animated: no chunk movement,
// hardware telemetry or network activity is drawn, because the live backend does not expose them (so reduced motion needs no special case).
// Phase 02C: keyboard roving (arrows/Home/End), selection highlight, stale dimming and a compact mode for larger clusters.
const COL: Record<GlyphState, string> = {
  queued: '#92969C', processing: '#5C9EFF', completed: '#C7FA75', recovery: '#6FE3D2', warning: '#F2B84B',
  failure: '#FF6B5E', disconnected: '#7D828A', ready: '#C7FA75', standby: '#92969C',
};
const CX = 200, CY = 128;

export function nodePositions(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const inner = Math.min(n, 4), outer = Math.max(0, n - 4);
  for (let i = 0; i < n; i++) {
    const ring = i < 4 ? 0 : 1;
    const k = ring ? i - 4 : i;
    const cnt = ring ? Math.max(outer, 1) : Math.max(inner, 1);
    // Lab uses fixed 4/6 per ring for 10 workers; for other counts the ring is divided evenly.
    const m = n === 10 ? (ring ? 6 : 4) : cnt;
    const ang = (ring ? -1.5708 + 0.3 : -0.78) + (k * 6.2832) / m;
    const r = ring ? 112 : 66;
    out.push([CX + Math.cos(ang) * r * 1.35, CY + Math.sin(ang) * r * 0.98]);
  }
  return out;
}

export interface TopologyProps {
  workers: WorkerView[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  label?: string;
  coordinatorLabel?: string;
  /** Data is older than the live feed (connection lost): nodes are dimmed and described as last known. */
  stale?: boolean;
}

/** Above this many workers, labels are dropped and nodes shrink; the worker table carries the detail. */
export const COMPACT_ABOVE = 14;

export function Topology({ workers, selected, onSelect, label, coordinatorLabel = 'COORDINATOR', stale = false }: TopologyProps) {
  const P = nodePositions(workers.length);
  const compact = workers.length > COMPACT_ABOVE;
  const root = useRef<SVGSVGElement>(null);
  const roving = (e: KbEvent<SVGSVGElement>) => {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const nodes = Array.from(root.current?.querySelectorAll<SVGGElement>('g.nd') ?? []);
    const i = nodes.findIndex((n) => n === document.activeElement);
    if (i < 0 || nodes.length === 0) return;
    e.preventDefault();
    const t = e.key === 'Home' ? 0 : e.key === 'End' ? nodes.length - 1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % nodes.length : (i + nodes.length - 1) % nodes.length;
    nodes[t]?.focus();
  };
  const desc = label ?? `Topology: coordinator with ${workers.length} worker${workers.length === 1 ? '' : 's'}`;
  return (
    <div className="topo-wrap">
      <svg ref={root} className="topo" viewBox="0 0 400 270" role="group" aria-label={desc + (stale ? ' (last known state, connection lost)' : '')} onKeyDown={roving} style={stale ? { opacity: 0.55 } : undefined}>
        {workers.map((w, i) => {
          const p = P[i]!; const dead = w.state === 'disconnected';
          return <line key={'l' + w.id} x1={CX} y1={CY} x2={p[0]} y2={p[1]} stroke={dead ? '#3A3F47' : '#6B7077'} strokeWidth={1} strokeDasharray={dead ? '3 4' : undefined} />;
        })}
        <circle cx={CX} cy={CY} r={16} fill="#08090B" stroke="#F4F4F0" strokeWidth={1.5} />
        <rect x={CX - 5} y={CY - 5} width={10} height={10} fill="#F4F4F0" />
        <text x={CX - 30} y={CY + 32}>{coordinatorLabel}</text>
        {workers.map((w, i) => {
          const p = P[i]!; const col = COL[w.state]; const sel = selected === w.id; const dead = w.state === 'disconnected';
          const act = () => onSelect?.(w.id);
          return (
            <g key={w.id} className="nd" tabIndex={onSelect ? 0 : undefined} role={onSelect ? 'button' : 'img'} aria-pressed={onSelect ? sel : undefined}
              aria-label={`${w.label}, ${w.rawStatus}${w.chunk ? ', chunk ' + w.chunk : ''}, ${w.backend === 'webgpu' ? 'WebGPU' : w.backend === 'wasm' ? 'WASM or CPU' : 'backend unknown'}`}
              onClick={act} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }}>
              <circle className="ring" cx={p[0]} cy={p[1]} r={compact ? (sel ? 8 : 6) : sel ? 12 : 10} fill="#08090B" stroke={col} strokeWidth={1.6} strokeDasharray={dead ? '3 3' : undefined} />
              {sel && <circle cx={p[0]} cy={p[1]} r={compact ? 11 : 16} fill="none" stroke="#F4F4F0" strokeWidth={1} />}
              {dead
                ? <path d={`M${p[0] - 5} ${p[1] + 5}L${p[0] + 5} ${p[1] - 5}`} stroke={col} strokeWidth={1.6} />
                : <rect x={p[0] - 3} y={p[1] - 3} width={6} height={6} fill={w.backend === 'webgpu' ? col : 'none'} stroke={col} strokeWidth={1.2} />}
              {!compact && <text x={p[0] + 15} y={p[1] + 3}>{w.label}</text>}
              <title>{`${w.label} · ${w.rawStatus}`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
