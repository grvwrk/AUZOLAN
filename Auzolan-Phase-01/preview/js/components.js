/* AUZOLAN VISUAL LAB — component specimens. All data illustrative. */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$, $$ = A.$$, h = A.h;
  var C = { lime: '#C7FA75', blue: '#5C9EFF', ti: '#92969C', por: '#F4F4F0', warn: '#F2B84B', fail: '#FF6B5E', rec: '#6FE3D2' };

  /* ---- forced-state buttons ---- */
  (function () {
    var host = $('#btnStates'), defs = [['default', ''], ['hover', 'is-hover'], ['focus-visible', 'is-focus'], ['active', 'is-active'], ['disabled', 'is-disabled'], ['loading', 'is-loading'], ['error', 'is-error']];
    ['btn-p', 'btn-s'].forEach(function (k) {
      defs.forEach(function (d) {
        var f = h('figure'), b = h('button', { class: 'btn ' + k + ' ' + d[1], type: 'button' });
        b.innerHTML = d[0] === 'loading' ? '<span class="blocks" aria-hidden="true"><i></i><i></i><i></i></span> Joining' : d[0] === 'error' ? A.glyph('failure', 14) + ' Retry' : 'Join swarm <span class="ar" aria-hidden="true">→</span>';
        if (d[0] === 'disabled') b.disabled = true; if (d[0] === 'loading') b.setAttribute('aria-busy', 'true');
        if (d[0] === 'error') b.style.setProperty('--glyph-ink', '#08090B');
        f.appendChild(b); f.appendChild(h('figcaption', null, (k === 'btn-p' ? 'primary · ' : 'secondary · ') + d[0])); host.appendChild(f);
      });
    });
  })();
  /* live loading → error → success */
  (function () {
    var b = $('#loadBtn'), m = $('#loadMsg'), tries = 0, label = b.innerHTML;
    b.addEventListener('click', function () {
      b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="blocks" aria-hidden="true"><i></i><i></i><i></i></span> Contacting coordinator'; m.innerHTML = '';
      setTimeout(function () {
        b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); tries++;
        if (tries % 2 === 1) { b.classList.add('is-error'); b.innerHTML = A.glyph('failure', 14) + ' Retry'; m.innerHTML = '<div class="err-msg" role="alert">' + A.glyph('failure', 14) + '<span>Could not reach the coordinator (illustrative). Check that you are on the same network, then retry.</span></div>'; b.style.setProperty('--glyph-ink', '#08090B'); }
        else { b.classList.remove('is-error'); b.innerHTML = label; m.innerHTML = '<p class="st-completed" style="margin-top:8px;font-size:var(--t-small)" role="status">' + A.glyph('completed', 14) + ' Link ready (illustrative)</p>'; }
      }, 1300);
    });
    /* light-surface specimen buttons: visible feedback so none is inert */
    $$('.spec.light .btn').forEach(function (b2) { var out = h('p', { style: 'font:500 .6875rem var(--f-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--c-ink-2);min-height:1.2em', 'aria-live': 'polite' }); var n = 0; b2.parentNode.parentNode.insertBefore(out, b2.parentNode.nextSibling); b2.addEventListener('click', function () { n++; out.textContent = 'Specimen pressed ×' + n; }); });
  })();

  /* ---- nav indicator ---- */
  (function () {
    var nav = $('#navDemo'), ind = $('.ind', nav), links = $$('a', nav);
    function go(a) { links.forEach(function (l) { l === a ? (l.setAttribute('aria-current', 'page'), l.style.fontWeight = 600) : (l.removeAttribute('aria-current'), l.style.fontWeight = ''); }); ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)'; }
    links.forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); go(a); }); });
    window.addEventListener('resize', function () { go($('[aria-current]', nav)); });
    setTimeout(function () { go($('[aria-current]', nav)); }, 60); if (document.fonts) document.fonts.ready.then(function () { go($('[aria-current]', nav)); });
  })();
  /* ---- tabs ---- */
  (function () {
    var root = $('#tabsDemo'), tabs = $$('[role=tab]', root), ind = $('.ind', root);
    function sel(t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
      ind.style.width = t.offsetWidth + 'px'; ind.style.transform = 'translateX(' + t.offsetLeft + 'px)'; if (focus) t.focus();
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { sel(t); }); t.addEventListener('keydown', function (e) { var k = e.key, n = -1; if (k === 'ArrowRight') n = (i + 1) % tabs.length; else if (k === 'ArrowLeft') n = (i + tabs.length - 1) % tabs.length; else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1; if (n > -1) { e.preventDefault(); sel(tabs[n], true); } }); });
    setTimeout(function () { sel(tabs[0]); }, 60); if (document.fonts) document.fonts.ready.then(function () { sel($('[aria-selected=true]', root)); });
  })();
  /* ---- tooltips ---- */
  (function () {
    $$('.tip-host').forEach(function (host) {
      var btn = $('button', host), tip = $('.tip', host), tm;
      function show(d) { clearTimeout(tm); tm = setTimeout(function () { tip.classList.add('on'); }, d); }
      function hide() { clearTimeout(tm); tip.classList.remove('on'); }
      host.addEventListener('mouseenter', function () { show(A.motion.still ? 0 : 300); }); host.addEventListener('mouseleave', hide);
      btn.addEventListener('focus', function () { show(0); }); btn.addEventListener('blur', hide);
      btn.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    });
  })();
  /* ---- slider, switches, input ---- */
  (function () {
    var s = $('#slDemo'), o = $('#slOut');
    function upd() { o.textContent = s.value; s.style.setProperty('--p', ((s.value - s.min) / (s.max - s.min) * 100) + '%'); } s.addEventListener('input', upd); upd();
    $$('.switch').forEach(function (sw) { if (sw.id === 'tnumSw') return; sw.addEventListener('click', function () { sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') !== 'true'); }); });
    var inp = $('#inpDemo'), err = $('#inpErr');
    inp.addEventListener('input', function () {
      var v = inp.value.trim(), ok = /^\d+$/.test(v) && +v >= 1 && +v <= 60;
      inp.setAttribute('aria-invalid', ok ? 'false' : 'true'); err.hidden = ok;
      if (!ok) err.innerHTML = A.glyph('failure', 14) + '<span>Enter a whole number from 1 to 60.</span>';
    });
  })();

  /* ---- status markers + node glyphs ---- */
  (function () {
    var host = $('#stMarkers');
    A.STATES.forEach(function (s) { host.appendChild(h('figure', null, '<span class="st-' + s.id + '" style="display:inline-flex;gap:8px;align-items:center;font:500 .8125rem var(--f-mono)">' + A.glyph(s.id, 18) + s.label + '</span><figcaption>' + s.note + '</figcaption>')); });
    var gm = $('#glyphMatrix'), cols = [['WebGPU', 'g'], ['WASM/CPU', 'c'], ['Unsupported', 'u']], st = ['queued', 'processing', 'completed', 'warning', 'disconnected', 'failure'];
    gm.appendChild(h('div', { class: 'hd' }, ''));
    cols.forEach(function (c) { gm.appendChild(h('div', { class: 'hd' }, c[0])); });
    function node(state, be) {
      var col = { queued: C.ti, processing: C.blue, completed: C.lime, warning: C.warn, disconnected: '#7D828A', failure: C.fail }[state];
      var dash = state === 'disconnected' ? ' stroke-dasharray="3 3"' : '', ring = state === 'processing' ? '<path d="M18 4A14 14 0 0 1 32 18H18Z" fill="' + col + '"/>' : '';
      var core = be === 'g' ? '<rect x="14" y="14" width="8" height="8" fill="' + col + '"/>' : be === 'c' ? '<rect x="14" y="14" width="8" height="8" fill="none" stroke="' + col + '" stroke-width="1.6"/>' : '<path d="M13 23L23 13" stroke="' + col + '" stroke-width="1.8"/>';
      var x = state === 'failure' ? '<path d="M10 10L26 26M26 10L10 26" stroke="' + col + '" stroke-width="1.6"/>' : '';
      return '<svg viewBox="0 0 36 36" width="36" height="36" role="img" aria-label="' + state + ', ' + (be === 'g' ? 'WebGPU' : be === 'c' ? 'WASM or CPU' : 'unsupported') + '"><circle cx="18" cy="18" r="14" fill="none" stroke="' + col + '" stroke-width="1.6"' + dash + '/>' + ring + core + x + '</svg>';
    }
    st.forEach(function (s) { gm.appendChild(h('div', { class: 'hd', style: 'text-align:left;justify-items:start' }, s)); cols.forEach(function (c) { gm.appendChild(h('div', null, node(s, c[1]))); }); });
  })();

  /* ---- metrics (derived from one tick state) ---- */
  (function () {
    var tick = 0, host = $('#metricsDemo');
    function st(t) { var online = t >= 6 ? 11 : 12, acc = Math.min(24, Math.round(t * 1.7)), infl = acc >= 24 ? 0 : online, q = Math.max(0, 24 - acc - infl); var wrong = Math.floor(acc / 9); return { online: online, acc: acc, q: q, acc_pct: acc ? Math.round(100 * (acc - wrong) / acc) : 0, thr: acc - Math.min(24, Math.round((t - 1) * 1.7)) }; }
    function draw() {
      var s = st(tick), p = st(Math.max(0, tick - 1));
      function d(a, b, u) { var x = a - b; return (x > 0 ? '+' : '') + x + (u || ''); }
      host.innerHTML = [['Workers online', s.online + '<small>/12</small>', d(s.online, p.online)], ['Queue depth', s.q + '<small>chunks</small>', d(s.q, p.q)], ['Throughput', Math.max(0, s.thr) + '<small>/tick</small>', d(Math.max(0, s.thr), Math.max(0, p.thr))], ['Accepted', s.acc + '<small>/24</small>', d(s.acc, p.acc)], ['Accuracy', s.acc_pct + '<small>%</small>', d(s.acc_pct, p.acc_pct, ' pts')]].map(function (m) { return '<div class="metric"><span class="lbl">' + m[0] + '</span><span class="v">' + m[1] + '</span><span class="d">Δ ' + m[2] + ' vs last tick</span><span class="src">illustrative · tick ' + tick + '</span></div>'; }).join('');
    }
    $('#metricStep').addEventListener('click', function () { tick = (tick + 1) % 17; draw(); A.announce('Illustrative tick ' + tick); }); draw();
  })();
  /* ---- progress ---- */
  (function () {
    var bar = $('#pgBar'), txt = $('#pgTxt'), v = 0, tm = null;
    function set(x, err) { v = x; bar.style.setProperty('--w', x + '%'); $('i', bar).style.width = x + '%'; bar.setAttribute('aria-valuenow', Math.round(x)); bar.classList.toggle('err', !!err); bar.classList.toggle('done', x >= 100); txt.innerHTML = err ? '<span class="st-failure">' + A.glyph('failure', 12) + ' stalled at ' + Math.round(x) + '%</span>' : Math.round(x) + '%'; }
    $('#pgStart').addEventListener('click', function () { clearInterval(tm); if (v >= 100) set(0); bar.classList.remove('err'); tm = setInterval(function () { v += 2.5; if (v >= 100) { v = 100; clearInterval(tm); } set(v); }, 80); });
    $('#pgFail').addEventListener('click', function () { clearInterval(tm); set(v || 37, true); });
    $('#pgReset').addEventListener('click', function () { clearInterval(tm); set(0); });
    set(0);
    var sg = $('#sgProg'), n = 0; for (var i = 0; i < 20; i++) sg.appendChild(h('i'));
    function sgd() { $$('i', sg).forEach(function (c, k) { c.className = k < n ? 'on' : k === n ? 'cur' : ''; }); $('#sgTxt').textContent = n + ' / 20 chunks'; }
    var sgt = setInterval(function () { if (A.motion.still) return; n = (n + 1) % 21; sgd(); }, 700); sgd();
  })();

  /* ---- data table ---- */
  (function () {
    var rows = [['W01', 'processing', 'WebGPU', 1, 3, 4.2], ['W02', 'processing', 'WebGPU', 0, 3, 3.9], ['W03', 'completed', 'WASM/CPU', 2, 2, 1.8], ['W04', 'warning', 'WASM/CPU', 4, 1, 1.1], ['W05', 'disconnected', 'WebGPU', 9, 1, 0], ['W06', 'processing', 'WebGPU', 1, 4, 4.4], ['W07', 'queued', 'WASM/CPU', 0, 0, 0]];
    var cols = [['Worker', 0], ['State', 1], ['Backend', 2], ['Heartbeat age (ticks)', 3], ['Chunks', 4], ['Items/tick', 5]], sort = { c: 0, d: 1 };
    var t = $('#tblDemo');
    function draw() {
      var data = rows.slice().sort(function (a, b) { var x = a[sort.c], y = b[sort.c]; return (x > y ? 1 : x < y ? -1 : 0) * sort.d; });
      t.innerHTML = '<caption class="sr">Illustrative worker table, sortable</caption><thead><tr>' + cols.map(function (c) { return '<th scope="col" aria-sort="' + (sort.c === c[1] ? (sort.d > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-c="' + c[1] + '">' + c[0] + '<span aria-hidden="true">' + (sort.c === c[1] ? (sort.d > 0 ? '↑' : '↓') : '') + '</span></button></th>'; }).join('') + '</tr></thead><tbody>' + data.map(function (r) { return '<tr><td class="m">' + r[0] + '</td><td><span class="stc st-' + r[1] + '">' + A.glyph(r[1], 14) + '<span style="color:var(--fg)">' + r[1] + '</span></span></td><td>' + r[2] + '</td><td class="m">' + r[3] + '</td><td class="m">' + r[4] + '</td><td class="m">' + r[5].toFixed(1) + '</td></tr>'; }).join('') + '</tbody>';
      $$('th button', t).forEach(function (b) { b.addEventListener('click', function () { var c = +b.dataset.c; sort = { c: c, d: sort.c === c ? -sort.d : 1 }; draw(); var nb = $('th button[data-c="' + c + '"]', t); if (nb) nb.focus(); }); });
    }
    draw();
  })();

  /* ---- chunk grid ---- */
  (function () {
    var g = $('#cgDemo'), N = 48, rnd = A.rng(5), cells = [];
    for (var i = 0; i < N; i++) { var s = i < 26 ? 'completed' : i < 34 ? 'processing' : 'queued'; if (i === 9 || i === 17) s = 'recovery'; if (i === 21) s = 'failure'; cells.push(s); }
    cells.forEach(function (s, i) {
      var id = 'c' + ('00' + i).slice(-3), b = h('button', { class: 'cell', type: 'button', 'data-s': s, 'data-i': i, 'aria-pressed': 'false', 'aria-label': id + ', ' + s }); g.appendChild(b);
      b.addEventListener('click', function () { $$('.cell', g).forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); var att = s === 'recovery' ? 'a2 (a1 timed out)' : 'a1', w = s === 'queued' ? '—' : 'W' + ('0' + (1 + (i % 7))).slice(-2); $('#cgRead').innerHTML = '<b style="color:var(--fg)">' + id + '</b> · ' + s + ' · attempt ' + att + ' · worker ' + w + '<br>8 items · illustrative'; });
    });
    g.addEventListener('keydown', function (e) { var b = e.target.closest('.cell'); if (!b) return; var i = +b.dataset.i, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 12, ArrowUp: -12 }[e.key]; if (d) { e.preventDefault(); var n = $$('.cell', g)[A.clamp(i + d, 0, N - 1)]; n.focus(); } });
  })();

  /* ---- event log ---- */
  (function () {
    var E = [['assign', 'processing', 'c012 a1 → W03'], ['assign', 'processing', 'c013 a1 → W07'], ['heartbeat', 'completed', 'W07 ok · age 0'], ['warn', 'warning', 'W07 heartbeat late · age 3'], ['timeout', 'failure', 'c013 a1 timed out (W07)'], ['requeue', 'recovery', 'c013 → queue · next a2'], ['assign', 'processing', 'c013 a2 → W03'], ['discard', 'disconnected', 'c013 a1 result discarded (superseded)'], ['result', 'completed', 'c013 a2 accepted · 8 items'], ['result', 'completed', 'c012 a1 accepted · 8 items']];
    var shown = 4, filter = 'all', host = $('#logDemo'), fh = $('#logFilters');
    ['all', 'assign', 'timeout', 'requeue', 'discard', 'result'].forEach(function (f) { var b = h('button', { class: 'fchip', type: 'button', 'aria-pressed': f === 'all' ? 'true' : 'false', 'data-f': f }, f); b.addEventListener('click', function () { filter = f; $$('.fchip', fh).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); }); fh.appendChild(b); });
    function draw(fresh) {
      host.innerHTML = ''; var any = false;
      E.slice(0, shown).forEach(function (e, i) { if (filter !== 'all' && e[0] !== filter) return; any = true; host.appendChild(h('div', { class: 'row' + (fresh && i === shown - 1 ? ' fresh' : '') }, '<span class="q">' + ('000' + (41 + i)).slice(-4) + '</span><span class="t">00:' + ('0' + (10 + i * 3)).slice(-2) + '</span><span class="st-' + e[1] + '">' + A.glyph(e[1], 14) + '</span><span class="ty st-' + e[1] + '">' + e[0] + '</span><span class="pl">' + e[2] + '</span>')); });
      if (!any) host.innerHTML = '<div class="row"><span class="pl dim" style="grid-column:1/-1">No events of this type yet.</span></div>'; host.scrollTop = host.scrollHeight;
    }
    $('#logAdd').addEventListener('click', function () { shown = Math.min(E.length, shown + 1); draw(true); A.announce('Event ' + E[shown - 1][0] + ': ' + E[shown - 1][2]); });
    $('#logReset').addEventListener('click', function () { shown = 4; draw(); }); draw();
  })();

  /* ---- chart frame ---- */
  (function () {
    var data = [2, 3, 5, 6, 8, 9, 7, 3, 6, 9, 10, 11], svg = $('#chartDemo'), W = 320, H = 150, L = 26, B = 22, T = 8, R = 8, max = 12, idx = data.length - 1;
    function X(i) { return L + i * (W - L - R) / (data.length - 1); } function Y(v) { return T + (H - T - B) * (1 - v / max); }
    function draw() {
      var s = '';
      [0, 4, 8, 12].forEach(function (v) { s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#2A2E35"/><text x="' + (L - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end" font-family="ui-monospace,Consolas,monospace" font-size="8" fill="#92969C">' + v + '</text>'; });
      data.forEach(function (v, i) { if (i % 2 === 0) s += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="8" fill="#92969C">' + (i * 10) + '</text>'; });
      /* disconnection annotation */
      s += '<line x1="' + X(7) + '" x2="' + X(7) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#F2B84B" stroke-dasharray="3 3"/><text x="' + (X(7) + 4) + '" y="' + (T + 8) + '" font-family="ui-monospace,Consolas,monospace" font-size="8" fill="#F2B84B">W05 silent</text>';
      s += '<polyline points="' + data.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="#5C9EFF" stroke-width="1.6"/>';
      data.forEach(function (v, i) { s += '<rect x="' + (X(i) - 2) + '" y="' + (Y(v) - 2) + '" width="4" height="4" fill="' + (i === idx ? '#F4F4F0' : '#5C9EFF') + '"/>'; });
      s += '<text x="' + (W / 2) + '" y="' + (H - 0) + '" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="7" fill="#92969C">simulated ticks (illustrative)</text>';
      svg.innerHTML = s; $('#chartRead').textContent = 'tick ' + idx * 10 + ': ' + data[idx] + ' items';
    }
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { idx = Math.min(data.length - 1, idx + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowLeft') { idx = Math.max(0, idx - 1); draw(); e.preventDefault(); } });
    svg.addEventListener('mousemove', function (e) { var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; idx = A.clamp(Math.round((x - L) / ((W - L - R) / (data.length - 1))), 0, data.length - 1); draw(); });
    draw();
    $('#chartTbl').innerHTML = '<thead><tr><th>Tick</th><th>Items (illustrative)</th></tr></thead><tbody>' + data.map(function (v, i) { return '<tr><td class="m">' + i * 10 + '</td><td class="m">' + v + '</td></tr>'; }).join('') + '</tbody>';
  })();

  /* ---- provenance demo ---- */
  $('#pvDemo').innerHTML = '<span class="pv pv-conf">Confirmed</span><span class="pv pv-prop">Proposed</span><span class="pv pv-opt">Optional</span><span class="pv pv-sim">Simulated</span><span class="pv pv-fut">Needs integration</span>';
})();
