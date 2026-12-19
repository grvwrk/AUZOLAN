// Minimal framework-free store with the same shape as Zustand's vanilla API
// (getState / setState / subscribe). Zustand could not be installed in the Phase 02B build
// environment (no registry access), so this ~30-line equivalent is used and can be swapped later.
export interface Store<T> {
  getState(): T;
  setState(patch: Partial<T> | ((s: T) => Partial<T>)): void;
  subscribe(listener: () => void): () => void;
  reset(): void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    setState(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...next };
      listeners.forEach((l) => l());
    },
    subscribe(l) { listeners.add(l); return () => { listeners.delete(l); }; },
    reset() { state = initial; listeners.forEach((l) => l()); },
  };
}
