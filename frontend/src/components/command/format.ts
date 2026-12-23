import type { Metric } from '../../features/command/metrics';

export const NA = '—';
export function fmtMetric(m: Metric, digits = 0): string {
  return m.value === null ? NA : digits > 0 ? m.value.toFixed(digits) : String(Math.round(m.value));
}
export const fmtNum = (v: number | null, digits = 0): string => (v === null ? NA : digits > 0 ? v.toFixed(digits) : String(Math.round(v)));
export const srcLabel = (s: Metric['source']): string => (s === 'coordinator' ? 'coordinator' : s === 'derived' ? 'derived' : s === 'simulated' ? 'simulated' : 'unavailable');
export const pct = (f: number | null): string => (f === null ? NA : `${Math.round(f * 100)}%`);
export const backendLabel = (b: 'webgpu' | 'wasm' | 'unknown'): string => (b === 'webgpu' ? 'WebGPU' : b === 'wasm' ? 'WASM / CPU' : 'Unknown');
