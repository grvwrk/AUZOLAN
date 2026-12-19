// Aligned pixel diff. The Phase 01 captures carry a 1px top offset relative to the migrated app
// (lab grid/section borders), so the reference is tried at vertical offsets 0 and 1px and the
// lower-difference alignment is reported together with the offset used. Raw counts only.
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)(process.env.SHARP_PATH || 'sharp');
export async function alignedDiff(refFile, implFile, outFile) {
  const r = await sharp(refFile).metadata(), a = await sharp(implFile).metadata();
  let best = null;
  for (const dy of [0, 1]) {
    const W = Math.min(r.width, a.width), H = Math.min(r.height - dy, a.height);
    const A = await sharp(implFile).extract({ left: 0, top: 0, width: W, height: H }).removeAlpha().raw().toBuffer();
    const B = await sharp(refFile).extract({ left: 0, top: dy, width: W, height: H }).removeAlpha().raw().toBuffer();
    const D = Buffer.alloc(A.length); let diff = 0;
    for (let k = 0; k < A.length; k += 3) { const d = Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2])); if (d > 16) { diff++; D[k] = 255; D[k + 1] = 0; D[k + 2] = 80; } else { D[k] = A[k] >> 2; D[k + 1] = A[k + 1] >> 2; D[k + 2] = A[k + 2] >> 2; } }
    if (!best || diff < best.diff) best = { diff, dy, W, H, D };
  }
  await sharp(best.D, { raw: { width: best.W, height: best.H, channels: 3 } }).png().toFile(outFile);
  return { ref: `${r.width}x${r.height}`, impl: `${a.width}x${a.height}`, comparedRegion: `${best.W}x${best.H}`, referenceTopOffsetPx: best.dy, differingPixels: best.diff, comparedPixels: best.W * best.H };
}
