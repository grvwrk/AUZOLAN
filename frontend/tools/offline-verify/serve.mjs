// Static server with SPA fallback for offline visual checks. node serve.mjs <dir> <port>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const [dir, port] = [process.argv[2], +process.argv[3] || 5199];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.otf': 'font/otf', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain' };
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  // Simulates "backend unavailable": /api and /ws are refused with 502, like a dead Vite proxy target.
  if (p.startsWith('/api') || p.startsWith('/ws')) { res.writeHead(502, { 'content-type': 'application/json' }); res.end('{"detail":"proxy target unreachable"}'); return; }
  try { const f = join(dir, p); const b = await readFile(extname(f) ? f : join(dir, 'index.html')); res.writeHead(200, { 'content-type': T[extname(f)] ?? 'text/html' }); res.end(b); }
  catch { try { const b = await readFile(join(dir, 'index.html')); res.writeHead(200, { 'content-type': 'text/html' }); res.end(b); } catch { res.writeHead(404); res.end(); } }
}).listen(port, '127.0.0.1');
