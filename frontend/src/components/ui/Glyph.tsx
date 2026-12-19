import type { ReactElement } from 'react';
import type { GlyphState } from '../../types/swarm';

// Seven Phase 01 state glyphs, ported verbatim from core.js AUZ.STATES. `ready` and `standby` are
// the two additions approved in Phase 02A (OPEN_QUESTIONS Q-D4); they follow the same construction
// rules: 16x16 box, 1.5 stroke, shape carries meaning (colour is never the only signal).
const SHAPES: Record<GlyphState, ReactElement> = {
  queued: <rect x="3" y="3" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" />,
  processing: <><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M8 2.5A5.5 5.5 0 0 1 13.5 8H8Z" fill="currentColor" /></>,
  completed: <><rect x="2.5" y="2.5" width="11" height="11" fill="currentColor" /><path d="M5 8.2L7.2 10.4L11 5.8" fill="none" stroke="var(--glyph-ink,#08090B)" strokeWidth="1.6" /></>,
  recovery: <><path d="M13 8A5 5 0 1 1 10.6 3.7" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M13.4 2.4V6H9.8Z" fill="currentColor" /></>,
  warning: <><path d="M8 2L14.5 13.5H1.5Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="miter" /><path d="M8 6.5V9.6M8 11V12" stroke="currentColor" strokeWidth="1.5" /></>,
  failure: <><path d="M8 1.8L14.2 8L8 14.2L1.8 8Z" fill="currentColor" /><path d="M5.8 5.8L10.2 10.2M10.2 5.8L5.8 10.2" stroke="var(--glyph-ink,#08090B)" strokeWidth="1.5" /></>,
  disconnected: <><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 1.6" /><path d="M3.5 12.5L12.5 3.5" stroke="currentColor" strokeWidth="1.5" /></>,
  // New in 02B (not in Phase 01): ready = outlined square with solid core; standby = two bars (paused).
  ready: <><rect x="2.5" y="2.5" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.5" /><rect x="6" y="6" width="4" height="4" fill="currentColor" /></>,
  standby: <><rect x="2.5" y="2.5" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 1.6" /><path d="M6.2 5.5V10.5M9.8 5.5V10.5" stroke="currentColor" strokeWidth="1.5" /></>,
};

export const GLYPH_CLASS: Record<GlyphState, string> = {
  queued: 'st-queued', processing: 'st-processing', completed: 'st-completed', recovery: 'st-recovery',
  warning: 'st-warning', failure: 'st-failure', disconnected: 'st-disconnected', ready: 'st-completed', standby: 'st-queued',
};

export function Glyph({ state, size = 16 }: { state: GlyphState; size?: number }) {
  return (
    <svg className={`gl ${GLYPH_CLASS[state]}`} viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" focusable="false">
      {SHAPES[state]}
    </svg>
  );
}
