import type { JobStatus, WorkerStatus } from '../types/contracts';
import type { GlyphState } from '../types/swarm';

// Backend enum -> Phase 01 glyph state (docs/DESIGN_SYSTEM_MAPPING.md §2).
export function workerGlyph(s: WorkerStatus): GlyphState {
  switch (s) {
    case 'connected': return 'queued';
    case 'loading_model': return 'processing';
    case 'ready': return 'ready';
    case 'inferring': return 'processing';
    case 'standby': return 'standby';
    case 'disconnected': return 'disconnected';
    case 'error': return 'failure';
  }
}
export function jobGlyph(s: JobStatus): GlyphState {
  switch (s) {
    case 'pending': return 'queued';
    case 'running': return 'processing';
    case 'streaming': return 'processing';
    case 'completed': return 'completed';
    case 'cancelled': return 'warning';
  }
}
export const WORKER_STATUS_LABEL: Record<WorkerStatus, string> = {
  connected: 'Connected, no model', loading_model: 'Loading model', ready: 'Ready', inferring: 'Inferring',
  standby: 'Standby (tab hidden)', disconnected: 'Disconnected', error: 'Model error',
};
