import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(root, 'node_modules/@huggingface/transformers/dist');
const dstDir = resolve(root, 'public/ort');

const files = [
  'ort-wasm-simd-threaded.jsep.mjs',
  'ort-wasm-simd-threaded.jsep.wasm',
];

mkdirSync(dstDir, { recursive: true });
for (const name of files) {
  const src = resolve(srcDir, name);
  if (existsSync(src)) {
    copyFileSync(src, resolve(dstDir, name));
  }
}
