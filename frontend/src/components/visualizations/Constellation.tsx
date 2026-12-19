import { useEffect, useRef } from 'react';
import { rng } from '../../utils/rng';
import { motionStill, useMotionStill } from '../../utils/motion';

// Port of Phase 01 heroes.js "B — editorial constellation" (canvas 2D). Conceptual artwork: the
// layout is seeded (20260), nothing here represents live data. When motion is still (OS
// reduced-motion or in-app pause) one static frame (STILL_T = 9.2) is drawn, exactly as in the lab.
const STILL_T = 9.2;
const C = { carbon: '#08090B', lime: '#C7FA75', ti: '#92969C', por: '#F4F4F0' };
type Pt = [number, number];

export interface ConstellationModel { nodes: Array<{ x: number; y: number; r: number; ph: number }>; edges: Array<{ k: string; a: number; b: number }>; route: number[]; co: number; tg: number }
export function buildConstellation(seed = 20260, N = 46): ConstellationModel {
  const rnd = rng(seed);
  const nodes: ConstellationModel['nodes'] = [];
  const edges: ConstellationModel['edges'] = [];
  let tries = 0;
  while (nodes.length < N && tries++ < 4000) {
    const x = 0.08 + rnd() * 0.84, y = 0.12 + rnd() * 0.72;
    let ok = true;
    for (const n of nodes) if (Math.hypot(n.x - x, n.y - y) < 0.085) { ok = false; break; }
    if (ok) nodes.push({ x, y, r: 1.5 + rnd() * 1.6, ph: rnd() * 6.28 });
  }
  nodes.forEach((a, i) => {
    const d = nodes.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)] as [number, number]).filter((q) => q[0] !== i).sort((p, q) => p[1] - q[1]).slice(0, 2);
    d.forEach((q) => { const k = i < q[0] ? `${i}-${q[0]}` : `${q[0]}-${i}`; if (!edges.some((e) => e.k === k)) edges.push({ k, a: i, b: q[0] }); });
  });
  const near = (px: number, py: number) => { let b = 0, bd = 9; nodes.forEach((n, i) => { const d = Math.hypot(n.x - px, n.y - py); if (d < bd) { bd = d; b = i; } }); return b; };
  const co = near(0.22, 0.5), tg = near(0.84, 0.72);
  const prev: Record<number, number> = { [co]: -1 }; const q = [co];
  while (q.length) {
    const u = q.shift()!; if (u === tg) break;
    for (const e of edges) { const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v > -1 && prev[v] === undefined) { prev[v] = u; q.push(v); } }
  }
  let route: number[] = [];
  if (prev[tg] !== undefined) { let c = tg; while (c !== -1) { route.unshift(c); c = prev[c]!; } } else route = [co, tg];
  return { nodes, edges, route, co, tg };
}

function plen(p: Pt[]): number { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]); return L; }
function at(p: Pt[], d: number): Pt {
  for (let i = 1; i < p.length; i++) {
    const seg = Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
    if (d <= seg) { const k = seg ? d / seg : 0; return [p[i - 1]![0] + (p[i]![0] - p[i - 1]![0]) * k, p[i - 1]![1] + (p[i]![1] - p[i - 1]![1]) * k]; }
    d -= seg;
  }
  return p[p.length - 1]!;
}

export function Constellation() {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useMotionStill();
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const m = buildConstellation();
    let w = 1, h = 1, raf = 0, visible = true;
    const sq = (x: number, y: number, s: number, fill: string | null, line?: string) => { ctx.beginPath(); ctx.rect(x - s / 2, y - s / 2, s, s); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.25; ctx.stroke(); } };
    const draw = (ts: number) => {
      const tt = motionStill() ? STILL_T : ts / 1000;
      ctx.clearRect(0, 0, w, h);
      const P = (i: number): Pt => { const n = m.nodes[i]!; return [n.x * w + Math.sin(tt * 0.35 + n.ph) * 2.2, n.y * h + Math.cos(tt * 0.3 + n.ph) * 2.2]; };
      m.edges.forEach((e) => { const a = P(e.a), b = P(e.b); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = 'rgba(146,150,156,.28)'; ctx.lineWidth = 1; ctx.stroke(); });
      const rp = m.route.map(P);
      ctx.beginPath(); ctx.moveTo(rp[0]![0], rp[0]![1]); for (let i = 1; i < rp.length; i++) ctx.lineTo(rp[i]![0], rp[i]![1]); ctx.strokeStyle = C.por; ctx.lineWidth = 1.6; ctx.stroke();
      m.nodes.forEach((n, i) => { const p = P(i); ctx.beginPath(); ctx.arc(p[0], p[1], n.r, 0, 6.283); ctx.fillStyle = m.route.includes(i) ? C.por : C.ti; ctx.fill(); });
      const cp = P(m.co); ctx.beginPath(); ctx.arc(cp[0], cp[1], 11, 0, 6.283); ctx.strokeStyle = C.por; ctx.lineWidth = 1.25; ctx.stroke(); ctx.beginPath(); ctx.arc(cp[0], cp[1], 4.5, 0, 6.283); ctx.fillStyle = C.por; ctx.fill();
      const tp = P(m.tg); sq(tp[0], tp[1], 9, null, C.por);
      const L = plen(rp), d = ((tt * 0.12) % 1) * L, xy = at(rp, d); sq(xy[0], xy[1], 7, C.lime);
      ctx.font = '500 10px ui-monospace,Consolas,monospace'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = C.carbon;
      ([['coordinator', cp[0] + 16, cp[1] + 4], ['worker', tp[0] - 52, tp[1] - 12]] as Array<[string, number, number]>).forEach((l) => { ctx.strokeText(l[0], l[1], l[2]); ctx.fillStyle = C.ti; ctx.fillText(l[0], l[1], l[2]); });
    };
    const loop = (ts: number) => { if (visible && !document.hidden) draw(ts); if (!motionStill()) raf = requestAnimationFrame(loop); };
    const fit = () => {
      const r = cv.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; ro?.observe(cv);
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => { visible = !!es[0]?.isIntersecting; }, { rootMargin: '80px' }) : null; io?.observe(cv);
    fit();
    if (!still) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); };
  }, [still]);
  return <canvas ref={ref} role="img" aria-label="Conceptual constellation of devices with one highlighted route from coordinator to a worker." />;
}
