import { defineConfig } from 'vite';

export default defineConfig({
  base: '/worker/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
  },
  worker: {
    format: 'es',
  },
});
