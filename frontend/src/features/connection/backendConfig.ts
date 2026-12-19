import { createStore } from '../../utils/store';

// Backend origin. Default '' = same origin, i.e. the Vite dev proxy (/api, /ws, /worker, /models).
// "Direct" mode (absolute origin) relies on the backend's CORS policy (backend/app/main.py:78-84).
const KEY = 'auzolan_backend_origin';
export const configStore = createStore<{ origin: string }>({ origin: '' });

export function loadConfig(): void {
  try { const v = localStorage.getItem(KEY); if (v !== null) configStore.setState({ origin: v }); } catch { /* ignore */ }
}
export function setOrigin(origin: string): void {
  const clean = origin.trim().replace(/\/$/, '');
  configStore.setState({ origin: clean });
  try { if (clean) localStorage.setItem(KEY, clean); else localStorage.removeItem(KEY); } catch { /* ignore */ }
}
export function isValidOrigin(v: string): boolean {
  if (v === '') return true;
  try { const u = new URL(v); return (u.protocol === 'http:' || u.protocol === 'https:') && !u.username && !u.password; } catch { return false; }
}
/** WebSocket URL for a path, matching the page scheme (https page => wss). */
export function wsUrl(path: string, origin: string, loc: { protocol: string; host: string }): string {
  if (origin) { const u = new URL(origin); return (u.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + u.host + path; }
  return (loc.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + loc.host + path;
}
