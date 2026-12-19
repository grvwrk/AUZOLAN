import { useSyncExternalStore } from 'react';

/** Motion state: OS prefers-reduced-motion OR the in-app pause (html[data-motion="paused"]), as in Phase 01. */
const listeners = new Set<() => void>();
let paused = false;
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const still = (): boolean => paused || !!mq?.matches;
function apply(): void {
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-motion', still() ? 'paused' : 'on');
  listeners.forEach((l) => l());
}
mq?.addEventListener?.('change', apply);
export function setMotionPaused(p: boolean): void { paused = p; apply(); }
export function isMotionPaused(): boolean { return paused; }
export function motionStill(): boolean { return still(); }
export function initMotion(): void { apply(); }
function subscribe(l: () => void): () => void { listeners.add(l); return () => { listeners.delete(l); }; }
export function useMotionStill(): boolean { return useSyncExternalStore(subscribe, still, () => false); }
