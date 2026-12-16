/* review.js — section 11: anti-generic audit, decisions, exportable review. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // verdict: ok = passes, watch = passes with a caveat, risk = could read generic
  var V = { ok: ['■', 'Passes'], watch: ['▲', 'Watch'], risk: ['✕', 'Risk'] };
  var rows = [
    ['Generic AI-startup gradients / glow', ['ok', 'No gradients; flat carbon/graphite fields.'], ['ok', 'Flat porcelain and carbon.'], ['ok', 'Flat fields, hard edges.']],
    ['Purple-blue neon, glassmorphism', ['ok', 'None. Blue is a secondary signal only.'], ['ok', 'None.'], ['ok', 'None.']],
    ['Decorative particle fields / floating blobs', ['ok', 'Network is a bus topology that encodes routing.'], ['watch', 'Constellation is the most "decorative" of the three; it stays honest only because the BFS route and labels are real.'], ['ok', 'Dot matrix encodes chunk state.']],
    ['Bento-grid card layout', ['ok', 'Ruled table-like grid.'], ['ok', 'Column and rule layout.'], ['ok', 'Slab layout.']],
    ['Lime as a wall of colour', ['ok', 'Lime only on the reroute path.'], ['ok', 'Lime only on the route.'], ['watch', 'Dot wave is the heaviest lime use; policy below keeps it signal-only.']],
    ['Icon-in-circle feature rows', ['ok', 'None used.'], ['ok', 'None used.'], ['ok', 'None used.']],
    ['Fake logos, testimonials, benchmarks', ['ok', 'None. Every number labelled simulated.'], ['ok', 'None.'], ['ok', 'None.']],
    ['Hero that could belong to any SaaS', ['watch', 'Wordmark and bus art are specific, but the art side has a large quiet void at desktop width.'], ['ok', 'Most distinctive composition and voice.'], ['watch', 'Strong but least readable in the mobile composition.']],
    ['Typography as default stack', ['watch', 'Only Inter is bundled; the intended fonts are unverified fallbacks (disclosed in the lab).'], ['watch', 'Serif identity depends on Instrument Serif; fallback serif is wider and weaker.'], ['watch', 'Same dependency on Space Grotesk / Space Mono.']],
    ['Motion that decorates rather than explains', ['ok', 'Cycle shows stall, timeout, reroute.'], ['ok', 'Route draws once and holds.'], ['ok', 'Wave shows chunk progress.']]
  ];

  var changes = [
    'Hero wordmark class collided with the gallery class and inflated headers; renamed.',
    'Hero B headline overflowed with the wide fallback serif; scale reduced and clipped safely.',
    'Removed a decorative folio glyph from hero B (it was on my own rejection list).',
    'Living Swarm canvas went blank after resize; now repaints on resize.',
    'Dashboard story was broken (job finished before the fault); job enlarged so timeout and retry show at the default view.',
    'Lime was overused (accepted-chunk wall, headline words); accepted chunks are now neutral and headline emphasis is titanium.',
    'Throughput chart was noisy; now a 4-tick rolling average.',
    'Phone ticking stole keyboard focus; now updates in place.'
  ];

  var tbl = $('#auditMatrix');
  if (tbl) {
    var h = '<thead><tr><th scope="col">Rejection-list item</th><th scope="col">A · Precision Engineering</th><th scope="col">B · Editorial Intelligence</th><th scope="col">C · Computational Brutalism</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr><th scope="row" style="font-weight:600">' + esc(r[0]) + '</th>';
      for (var i = 1; i <= 3; i++) {
        var v = r[i];
        h += '<td><span class="verdict">' + V[v[0]][0] + ' ' + V[v[0]][1] + '</span><br><span class="dim">' + esc(v[1]) + '</span></td>';
      }
      h += '</tr>';
    });
    h += '<tr><th scope="row" style="font-weight:600">Changed after my own critique</th><td colspan="3"><ul style="padding-left:1.1em;list-style:disc">' +
      changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></td></tr>';
    h += '<tr><th scope="row" style="font-weight:600">Lab-only chrome (must not ship)</th><td colspan="3"><span class="dim">"Study A / 3" labels, specimen grids, provenance legend chrome and the review panel are laboratory scaffolding.</span></td></tr></tbody>';
    tbl.innerHTML = h;
  }

  var decisions = [
    ['Direction', 'Pick A, B, C or a hybrid. My leaning, not a decision: B’s editorial frame for the narrative chapters, A’s instrument language for the coordinator and worker views.'],
    ['Fonts', 'Only Inter is bundled. Supply the candidate font files, or approve downloading official releases and confirm their licences. I could not verify any candidate licence here.'],
    ['Wordmark', 'W3 (chunk cells) is the strongest concept; W1 (mono line) is the most practical. Neither is official branding.'],
    ['Lime policy', 'Proposed: lime is an operational signal only, roughly 2% of any view at most, and ink-lime (#3F6B00) on porcelain surfaces because raw lime fails contrast there (1.10:1).'],
    ['Semantic colours', 'Approve the extensions: recovery, warning, failure, disconnected. Disconnected (#7D828A) passes AA text on carbon and graphite but not on graphite-2.'],
    ['Dark vs porcelain balance', 'Which chapters sit on dark and which on porcelain.'],
    ['Basque etymology', 'The Auzolan name story in the brief is unverified and is not used as fact anywhere.'],
    ['Priorities', 'Accept P0–P3 as written in the roadmap (full scope retained, nothing removed).'],
    ['Tooling for later phases', 'This lab suggests custom SVG/Canvas is sufficient for the topology and charts, so React Flow and Recharts can be deferred. Confirm.']
  ];
  var dl = $('#decisions');
  if (dl) dl.innerHTML = decisions.map(function (d) { return '<li><div><b>' + esc(d[0]) + '.</b> ' + esc(d[1]) + '</div></li>'; }).join('');

  var items = ['Direction A', 'Direction B', 'Direction C', 'Wordmarks', 'Typography', 'Colour and tokens', 'Components', 'Living Swarm', 'Coordinator dashboard', 'Worker interface', 'Motion lab'];
  var rv = $('#rvTable');
  if (rv) {
    rv.innerHTML = '<thead><tr><th scope="col">Item</th><th scope="col">Verdict</th></tr></thead><tbody>' +
      items.map(function (n, i) {
        return '<tr><th scope="row" style="font-weight:500">' + esc(n) + '</th><td><select id="rv' + i + '" aria-label="Verdict for ' + esc(n) + '"><option>Undecided</option><option>Keep</option><option>Push</option><option>Kill</option></select></td></tr>';
      }).join('') + '</tbody>';
  }

  var btn = $('#rvCopy'), msg = $('#rvMsg');
  if (btn) btn.addEventListener('click', function () {
    var md = '# Auzolan Phase 01 review\n\n| Item | Verdict |\n|---|---|\n' +
      items.map(function (n, i) { return '| ' + n + ' | ' + $('#rv' + i).value + ' |'; }).join('\n') +
      '\n\n## Notes\n\n' + ($('#rvNotes').value || '(none)') + '\n';
    function done(ok) { msg.textContent = ok ? 'Copied.' : 'Clipboard blocked; text selected below.'; }
    function fallback() {
      var t = document.createElement('textarea'); t.value = md; t.setAttribute('aria-label', 'Review markdown');
      t.style.cssText = 'width:100%;min-height:180px;margin-top:8px'; t.className = 'input';
      var old = $('#rvFallback'); if (old) old.remove(); t.id = 'rvFallback';
      btn.parentNode.parentNode.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(md).then(function () { done(true); }, fallback);
    else fallback();
  });
})();
