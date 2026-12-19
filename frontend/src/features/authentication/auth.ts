import { createStore } from '../../utils/store';

// Organizer PIN handling (backend/app/main.py:require_organizer_pin).
// The PIN lives in memory and, optionally, in sessionStorage (cleared when the tab closes),
// (opt-in only, mirroring the existing organizer console). It is never put in localStorage, logged, or sent
// anywhere except the coordinator the user configured. It is not displayed after entry.

const KEY = 'auzolan_pin';
export type AuthStatus = 'unknown' | 'not-required' | 'required' | 'verified' | 'invalid';

export interface AuthState { status: AuthStatus; pinPresent: boolean }
export const authStore = createStore<AuthState>({ status: 'unknown', pinPresent: false });

let pin = '';

function storage(): Storage | null {
  try { return typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch { return null; }
}

export function loadStoredPin(): void {
  const s = storage();
  const v = s?.getItem(KEY) ?? '';
  if (v) { pin = v; authStore.setState({ pinPresent: true }); }
}
export function getPin(): string { return pin; }
/** `remember` is opt-in: by default the PIN lives in memory only and is lost on reload. */
export function setPin(value: string, remember = false): void {
  pin = value.trim();
  const s = storage();
  try { if (remember && pin) s?.setItem(KEY, pin); else s?.removeItem(KEY); } catch { /* storage unavailable: memory only */ }
  authStore.setState({ pinPresent: pin.length > 0, status: pin ? 'unknown' : authStore.getState().status });
}
export function clearPin(): void {
  pin = '';
  try { storage()?.removeItem(KEY); } catch { /* ignore */ }
  authStore.setState({ pinPresent: false, status: 'required' });
}
export function markAuth(status: AuthStatus): void { authStore.setState({ status }); }
