// usage: node diff-pair.mjs ref impl diffOut
import { alignedDiff } from './aligned-diff.mjs';
const [ref, impl, out] = process.argv.slice(2);
console.log(JSON.stringify(await alignedDiff(ref, impl, out)));
