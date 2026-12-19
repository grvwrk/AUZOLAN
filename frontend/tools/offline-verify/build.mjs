// Offline surrogate for `vite build` (Vite is not installable in the verification environment).
// Bundles src/main.tsx with esbuild, copies public/ and writes an index.html that references the bundle.
// NOT a replacement for `npm run build`; used only to render the app in Playwright for visual checks.
import { build } from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2];
if (!out) throw new Error('usage: node build.mjs <outDir>');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
await build({
  entryPoints: [resolve(root, 'src/main.tsx')], bundle: true, outdir: resolve(out, 'assets'), format: 'esm', jsx: 'automatic',
  nodePaths: ['/home/claude/.npm-global/lib/node_modules'], minify: false, sourcemap: false, logLevel: 'info',
  define: { 'process.env.NODE_ENV': '"production"' }, entryNames: 'app', loader: { '.css': 'css' }, external: ['/fonts/*'],
});
cpSync(resolve(root, 'public'), out, { recursive: true });
let html = readFileSync(resolve(root, 'index.html'), 'utf8');
html = html.replace(/<script type="module"[^>]*><\/script>/, '<link rel="stylesheet" href="/assets/app.css"><script type="module" src="/assets/app.js"></script>');
writeFileSync(resolve(out, 'index.html'), html);
