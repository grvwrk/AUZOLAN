// Composes reference | implementation | diff into one PNG for review. usage: node sidebyside.mjs ref impl diff out
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)(process.env.SHARP_PATH || 'sharp');
const [a, b, c, out] = process.argv.slice(2);
const ms = await Promise.all([a, b, c].map((f) => sharp(f).metadata()));
const H = Math.max(...ms.map((m) => m.height)), W = ms.reduce((s, m) => s + m.width + 8, 0);
await sharp({ create: { width: W, height: H, channels: 3, background: '#444' } }).composite([a, b, c].map((f, i) => ({ input: f, left: ms.slice(0, i).reduce((s, m) => s + m.width + 8, 0), top: 0 }))).png().toFile(out);
