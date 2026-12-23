// Phase 02C browser checks against the static offline build (NOT vite preview). Live scenarios use a MOCK coordinator
// (Playwright route/routeWebSocket) with fabricated test data; this is not a real FastAPI coordinator.
// usage: PLAYWRIGHT_PATH=... node command-checks.mjs <base> <outDir>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [base, out] = [process.argv[2], process.argv[3]];
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const report = { console: [], overflow: [], checks: [] };
const check = (name, ok, detail = '') => { report.checks.push({ name, ok: !!ok, detail }); if (!ok) console.log('FAIL', name, detail); };

const W = (id, status, x = {}) => ({ worker_id: id, display_name: id.toUpperCase(), device_label: 'Mock device', backend: id.endsWith('2') ? 'wasm' : 'webgpu', cores: 8, memory_gb: 8, status, model_loaded_id: status === 'ready' || status === 'inferring' ? 'mock/model' : null, model_progress: 0, model_message: '', active_chunk_id: status === 'inferring' ? 'c001' : null, items_completed: 12, chunks_completed: 3, chunks_failed: 0, avg_items_per_sec: status === 'inferring' ? 2.5 : 0, recommended_chunk_size: 8, reconnect_count: 0, last_seen_at: new Date().toISOString(), ...x });
const snap = (workers, over = {}) => ({
  cluster: { cluster_id: 'mock', name: 'Mock cluster', join_url: 'http://192.168.1.20:8000/worker', heartbeat_interval_ms: 2500, heartbeat_timeout_s: 20, target_chunk_duration_s: 5, speculative_after_s: 3, max_active_workers: null, model: { model_id: 'mock/model', source: 'hf', task: 'text-classification', dtype: 'q8', labels: [], prompt_template: null, max_new_tokens: 16, lan_path: null } },
  auth_required: false, stats: { online_workers: workers.filter((w) => w.status !== 'disconnected').length, ready_workers: 1, inferring_workers: 1, standby_workers: 0, total_workers_seen: workers.length },
  workers, benchmarks: [],
  jobs: [{ job_id: 'j1', name: 'Mock job', mode: 'batch', status: 'running', stream_closed: false, total_items: 200, completed_items: 80, failed_attempts: 0, timed_out_attempts: 1, requeued_chunks: 1, accuracy: null, elapsed_seconds: 30, throughput_items_per_sec: 2.6, estimated_cloud_cost_usd: 0, pending_items: 96, retry_chunks: 0, in_flight_chunks: 3 }],
  events: [{ ts: new Date().toISOString(), kind: 'worker_joined', message: 'Worker W1 joined', meta: {} }, { ts: new Date().toISOString(), kind: 'chunk_requeued', message: 'c004 requeued (heartbeat timeout)', meta: {} }], ...over,
});
const WS = [W('w1', 'ready'), W('w2', 'inferring'), W('w3', 'standby'), W('w4', 'disconnected'), W('w5', 'loading_model', { model_progress: 0.4 })];

async function mockLive(p, state = { ws: null }) {
  await p.route('**/api/health', (r) => r.fulfill({ json: { ok: true, cluster_id: 'mock', lan_ip: '192.168.1.20', auth_required: false } }));
  await p.route('**/api/cluster/qr', (r) => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64') }));
  await p.routeWebSocket('**/ws/dashboard', (ws) => { state.ws = ws; ws.send(JSON.stringify({ type: 'snapshot', payload: {}, snapshot: snap(WS) })); });
  return state;
}
async function open(w, h, path, { live = false, demo = false } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) report.console.push({ path, w, live, demo, type: m.type(), text: m.text().slice(0, 200) }); });
  p.on('pageerror', (e) => report.console.push({ path, w, type: 'pageerror', text: String(e).slice(0, 200) }));
  const st = live ? await mockLive(p) : null;
  await p.goto(base + path, { waitUntil: 'networkidle' });
  if (demo) { await p.getByRole('button', { name: 'Demo' }).click(); }
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350);
  return { ctx, p, st };
}
const overflow = async (p, tag, w) => { const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })); if (o.sw > o.cw) report.overflow.push({ tag, w, ...o }); };

// 1. Screenshots + overflow at four widths for: live offline, live (mock coordinator), demo.
for (const w of [360, 768, 1024, 1440]) {
  for (const [tag, o] of [['live-offline', {}], ['live-mock', { live: true }], ['demo', { demo: true }]]) {
    const { ctx, p } = await open(w, 900, '/command', o);
    await overflow(p, tag, w);
    await p.screenshot({ path: `${out}/command-${tag}-${w}.png`, fullPage: true });
    await ctx.close();
  }
}

// 2. Behaviour (mock live, 1440).
{
  const { ctx, p, st } = await open(1440, 900, '/command', { live: true });
  check('overview shows registered and connected separately', /Registered workers: 5/.test(await p.locator('.cc-ovr').innerHTML()) && /Connected now: 4/.test(await p.locator('.cc-ovr').innerHTML()));
  check('five topology nodes', (await p.locator('g.nd').count()) === 5);
  check('inspector empty initially', (await p.locator('section[aria-label="Worker inspector"]').innerText()).includes('No worker selected'));
  await p.locator('g.nd').nth(1).click();
  check('topology click fills inspector', (await p.locator('section[aria-label="Worker inspector"]').innerText()).includes('W2'));
  check('table row reflects topology selection', (await p.locator('.rowbtn[aria-pressed="true"]').innerText()) === 'W2');
  await p.locator('.rowbtn', { hasText: 'W3' }).click();
  check('table click moves topology selection', (await p.locator('g.nd[aria-pressed="true"]').getAttribute('aria-label')).startsWith('W3'));
  await p.locator('g.nd').nth(0).focus(); await p.keyboard.press('ArrowRight');
  check('arrow key moves focus between nodes', (await p.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')).startsWith('W2'));
  await p.keyboard.press('Enter');
  check('Enter selects focused node', (await p.locator('g.nd[aria-pressed="true"]').getAttribute('aria-label')).startsWith('W2'));
  await p.fill('#worker-search', 'w4');
  check('search filters table', (await p.locator('.cc-table tbody tr').count()) === 1);
  await p.fill('#worker-search', '');
  await p.getByRole('button', { name: 'Standby', exact: true }).first().click();
  check('status filter', (await p.locator('.cc-table tbody tr').count()) === 1);
  await p.getByRole('button', { name: 'All', exact: true }).first().click();
  await p.getByRole('button', { name: /^Items\/s/ }).click();
  check('sort sets aria-sort', (await p.locator('th[aria-sort="ascending"]').count()) === 1);
  check('workload progress shown', (await p.locator('[role=progressbar]').first().getAttribute('aria-valuenow')) === '40');
  check('join URL and QR from coordinator', (await p.locator('.cc-join').innerText()).includes('192.168.1.20:8000') && (await p.locator('.cc-join img').count()) === 1);
  check('event stream has coordinator events', (await p.locator('.cc-events .log li').count()) === 2);
  await p.getByRole('button', { name: 'Recovery' }).click();
  check('event filter', (await p.locator('.cc-events .log li').count()) === 1);
  // A pushed frame updates in place and adds a session event; samples accumulate.
  st.ws.send(JSON.stringify({ type: 'worker_disconnected', payload: {}, snapshot: snap(WS.map((w) => (w.worker_id === 'w1' ? { ...w, status: 'disconnected' } : w)), { events: [{ ts: new Date(Date.now() + 1000).toISOString(), kind: 'worker_disconnected', message: 'W1 disconnected', meta: {} }] }) }));
  await p.waitForTimeout(200);
  check('live push updates connected count', /Connected now: 3/.test(await p.locator('.cc-ovr').innerHTML()));
  check('charts appear after 2 samples', (await p.locator('.cc-chart').count()) === 4);
  // Connection interruption: server closes the socket -> stale banner, data retained.
  st.ws.close();
  await p.waitForTimeout(400);
  check('interruption keeps data and shows stale banner', (await p.locator('.cc-banner').innerText()).includes('may be out of date') && (await p.locator('g.nd').count()) === 5);
  // Mode switch cleanup.
  await p.getByRole('button', { name: 'Demo' }).click(); await p.waitForTimeout(200);
  check('demo has 10 workers and no live data', (await p.locator('g.nd').count()) === 10 && (await p.locator('.demo-bar').count()) === 1);
  check('selection cleared on mode switch', (await p.locator('section[aria-label="Worker inspector"]').innerText()).includes('No worker selected'));
  check('demo onboarding not simulated', (await p.locator('section[aria-label="Device onboarding"]').innerText()).includes('not simulated'));
  await p.getByRole('button', { name: 'Live', exact: true }).click(); await p.waitForTimeout(400);
  check('back to live: fresh state, no demo bar', (await p.locator('.demo-bar').count()) === 0);
  await ctx.close();
}
// 3. Offline live: unreachable state, nothing fabricated.
{
  const { ctx, p } = await open(1024, 900, '/command');
  const t = await p.locator('main, .dash-main').first().innerText();
  check('offline shows unreachable error', t.includes('Coordinator unreachable'));
  check('offline shows em dashes not zeros', (await p.locator('.cc-ovr').innerText()).includes('—'));
  check('offline has no demo bar', (await p.locator('.demo-bar').count()) === 0);
  await ctx.close();
}
// 4. Loopback join URL warning.
{
  const ctx = await b.newContext({ viewport: { width: 1024, height: 900 } }); const p = await ctx.newPage();
  await p.route('**/api/health', (r) => r.fulfill({ json: { ok: true, cluster_id: 'm', lan_ip: '192.168.1.20', auth_required: false } }));
  await p.route('**/api/cluster/qr', (r) => r.abort());
  await p.routeWebSocket('**/ws/dashboard', (ws) => ws.send(JSON.stringify({ type: 'snapshot', payload: {}, snapshot: snap([W('w1', 'ready')], { cluster: { ...snap([]).cluster, join_url: 'http://127.0.0.1:8000/worker' } }) })));
  await p.goto(base + '/command', { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  const t = await p.locator('section[aria-label="Device onboarding"]').innerText();
  check('loopback join URL is flagged', t.includes('loopback address'));
  check('failed QR load degrades to message', t.includes('could not be loaded'));
  await ctx.close();
}
writeFileSync(`${out}/command-checks.json`, JSON.stringify(report, null, 1));
await b.close();
console.log(JSON.stringify({ failed: report.checks.filter((c) => !c.ok), passed: report.checks.filter((c) => c.ok).length, console: report.console, overflow: report.overflow }, null, 1));
