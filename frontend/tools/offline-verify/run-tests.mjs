// Bundles every src/tests/*.test.ts(x) with esbuild (vitest -> local shim) and runs them with node:test.
import { build } from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url)); const root = resolve(here, '../..');
const out = process.argv[2]; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const files = readdirSync(resolve(root, 'src/tests')).filter((f) => /\.test\.tsx?$/.test(f));
await build({ entryPoints: files.map((f) => resolve(root, 'src/tests', f)), bundle: true, outdir: out, format: 'esm', platform: 'node', jsx: 'automatic', outExtension: { '.js': '.mjs' },
  nodePaths: ['/home/claude/.npm-global/lib/node_modules'], alias: { vitest: resolve(here, 'vitest-shim.mjs') }, loader: { '.css': 'empty' }, logLevel: 'warning',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
const r = spawnSync('node', ['--test', '--test-reporter=spec', ...files.map((f) => resolve(out, f.replace(/\.tsx?$/, '.mjs')))], { stdio: 'inherit' });
process.exit(r.status ?? 1);
