import { useEffect } from 'react';
import { Router, Routes } from './router';
import { ToastProvider } from '../components/feedback/feedback';
import Landing from '../pages/Landing';
import Command from '../pages/Command';
import Settings from '../pages/Settings';
import DevState from '../pages/DevState';
import DesignSystem from '../pages/DesignSystem';
import { Link } from './router';
import { loadStoredPin } from '../features/authentication/auth';
import { loadConfig } from '../features/connection/backendConfig';
import { controller } from '../features/connection/runtime';
import { initMotion } from '../utils/motion';

let booted = false;
/** Idempotent: React StrictMode double-invokes effects, but only one gateway/socket may ever exist. */
export function boot(): void {
  if (booted) return;
  booted = true;
  initMotion(); loadConfig(); loadStoredPin();
  controller.setMode('live');
}

const dev = (p: Parameters<typeof DevState>[0]) => <DevState {...p} />;
const ROUTES = [
  { path: '/', element: <Landing /> },
  { path: '/command', element: <Command /> },
  { path: '/swarm', element: dev({ title: 'Swarm Explorer', sub: 'Interactive swarm view', phase: 'a later phase', planned: ['Full interactive topology with worker selection, filters and history (Phase 01 dashboard topology + worker panel).', 'Chunk grid and recovery overlays where the backend exposes them.'], backend: ['GET /api/cluster snapshot (workers, jobs, events)', 'WebSocket /ws/dashboard event stream'], notSupported: ['Per-chunk movement, hardware telemetry and network activity are not exposed by the backend.'] }) },
  { path: '/models', element: dev({ title: 'Model Studio', sub: 'Model catalogue and deployment', phase: 'a later phase', planned: ['Model selection and deployment status using the Phase 01 component set.'], backend: ['Model catalogue and deploy endpoints (see docs/BACKEND_API_CONTRACT.md)'], notSupported: ['Deployment is a mutating action and is not wired in Phase 02B.'] }) },
  { path: '/workloads', element: dev({ title: 'Workload Manager', sub: 'Jobs and datasets', phase: 'a later phase', planned: ['Job list, status and results in the Phase 01 table and log styles.'], backend: ['Job and dataset endpoints (see docs/BACKEND_API_CONTRACT.md)'], notSupported: ['Job cancellation: the backend has no cancel endpoint.'] }) },
  { path: '/inspect', element: dev({ title: 'Prediction Inspector', sub: 'Inspect individual predictions', phase: 'a later phase', planned: ['Per-item prediction view with provenance tags.'], backend: ['Job result payloads'] }) },
  { path: '/benchmarks', element: dev({ title: 'Benchmark Lab', sub: 'Benchmarks and comparisons', phase: 'a later phase', planned: ['Benchmark results in the Phase 01 bench panel style, backed by measured data only.'], backend: ['Benchmark endpoints (see docs/BACKEND_API_CONTRACT.md)'], notSupported: ['The lab’s modelled "7.5×" speedup is illustrative and is never shown as a product result.'] }) },
  { path: '/settings', element: <Settings /> },
  { path: '/design-system', element: <DesignSystem /> },
];

export default function App({ initialPath }: { initialPath?: string } = {}) {
  useEffect(() => { boot(); }, []);
  return (
    <ToastProvider>
      <Router initialPath={initialPath}>
        <Routes routes={ROUTES} fallback={<main className="page"><h1>Page not found</h1><Link to="/">Return to the landing page</Link></main>} />
      </Router>
    </ToastProvider>
  );
}
