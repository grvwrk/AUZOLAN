import { createStore } from '../../utils/store';
import type { WorkerView } from '../../types/swarm';

// One selection shared by the topology, the worker table and the inspector.
// It is keyed by gateway epoch, so switching modes (or a replaced gateway) can never leave a stale selection behind.
export interface SelectionState { epoch: number; workerId: string | null }
export const selectionStore = createStore<SelectionState>({ epoch: 0, workerId: null });

export function selectWorker(epoch: number, workerId: string | null): void { selectionStore.setState({ epoch, workerId }); }
export function clearSelection(): void { selectionStore.setState({ workerId: null }); }

/** Resolves the selection against the current workers: an id that no longer exists (or belongs to another epoch) resolves to null. */
export function resolveSelection(sel: SelectionState, epoch: number, workers: WorkerView[]): WorkerView | null {
  if (sel.workerId === null || sel.epoch !== epoch) return null;
  return workers.find((w) => w.id === sel.workerId) ?? null;
}
/** Toggle: selecting the selected worker again clears it. */
export function nextSelection(current: string | null, clicked: string): string | null { return current === clicked ? null : clicked; }
