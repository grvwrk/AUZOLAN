import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Development-only proxy to the existing coordinator (read-only dependency).
// Rules (see docs/FRONTEND_SETUP_GUIDE.md):
//  - TLS verification is never disabled (no `secure: false`). For an HTTPS coordinator with a
//    self-signed certificate, start Vite with NODE_EXTRA_CA_CERTS pointing at that certificate.
//  - `changeOrigin` is false so the browser's Host header is forwarded unchanged. NOTE: the
//    coordinator derives the worker join URL / QR from that Host, i.e. from the *Vite* address
//    (e.g. 127.0.0.1:5173). That is unreachable for phones; see docs/INTEGRATION_VALIDATION_REPORT.md R-1.
//  - The dev server binds to localhost only; it does not expose the coordinator to the network.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
  const common = { target: backend, changeOrigin: false } as const;
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: false,
      proxy: {
        '/api': { ...common },
        '/models': { ...common },
        '/worker': { ...common },
        '/ws': { ...common, ws: true },
      },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    },
  };
});
