/* AUZOLAN VISUAL LAB — shell, nav, palette, fonts, chapters, wordmarks, type, colour/audit */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$, $$ = A.$$, h = A.h;

  /* ---------- section registry ---------- */
  var SECTIONS = [
    ['brief', '00', 'Brief', 'Orientation'], ['chapters', '01', 'Chapters', 'Narrative'], ['directions', '02', 'Three directions', 'Art direction'],
    ['wordmarks', '03', 'Wordmarks', 'Art direction'], ['swarm', '04', 'Living Swarm', 'Signature'], ['type', '05', 'Typography', 'System'],
    ['colour', '06', 'Colour & contrast', 'System'], ['components', '07', 'Components', 'System'], ['dashboard', '08', 'Dashboard study', 'Product'],
    ['worker', '09', 'Worker study', 'Product'], ['motion', '10', 'Motion lab', 'Motion'], ['review', '11', 'Audit & decisions', 'Review']
  ];
  window.AUZ.SECTIONS = SECTIONS;

  /* rail */
  (function () {
    var rail = $('#rail'), last = '';
    SECTIONS.forEach(function (s) {
      if (s[3] !== last) { rail.appendChild(h('span', { class: 'grp' }, s[3])); last = s[3]; }
      rail.appendChild(h('a', { href: '#' + s[0], 'data-id': s[0] }, '<b>' + s[1] + '</b>' + s[2]));
    });
    var links = $$('a', rail);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { links.forEach(function (l) { l.setAttribute('aria-current', l.dataset.id === e.target.id ? 'true' : 'false'); }); } });
      }, { rootMargin: '-35% 0px -60% 0px' });
      SECTIONS.forEach(function (s) { var el = document.getElementById(s[0]); if (el) io.observe(el); });
    }
  })();

  /* brand mark in top bar */
  $('#barMark').innerHTML = A.mark({ fg: '#F4F4F0', accent: '#C7FA75' });

  /* ---------- motion toggle ---------- */
  var mb = $('#motionBtn');
  function syncMotionBtn() {
    var os = A.motion.reduced;
    mb.setAttribute('aria-pressed', A.motion.paused || os ? 'true' : 'false');
    mb.textContent = os ? 'Motion off (OS setting)' : (A.motion.paused ? 'Motion paused' : 'Pause motion');
    mb.disabled = os;
  }
  mb.addEventListener('click', function () { A.motion.set(!A.motion.paused); syncMotionBtn(); A.announce(A.motion.paused ? 'Motion paused' : 'Motion resumed'); });
  syncMotionBtn();
  A.motion.on(syncMotionBtn);

  /* ---------- command palette (real) ---------- */
  var back = $('#palBack'), pin = $('#palIn'), plist = $('#palList'), prevFocus = null, sel = 0, items = [];
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $('#palKbd').textContent = isMac ? '⌘ K' : 'Ctrl K';
  function commands() {
    var c = SECTIONS.map(function (s) { return { t: 'Go to ' + s[1] + ' · ' + s[2], k: 'section', run: function () { location.hash = s[0]; } }; });
    c.push({ t: A.motion.paused ? 'Resume motion' : 'Pause motion', k: 'command', run: function () { A.motion.set(!A.motion.paused); syncMotionBtn(); } });
    c.push({ t: 'Reload the Living Swarm from the start', k: 'command', run: function () { location.hash = 'swarm'; if (window.AUZ.swarmReset) window.AUZ.swarmReset(); } });
    c.push({ t: 'Show Direction A hero', k: 'jump', run: function () { location.hash = 'boardA'; } });
    c.push({ t: 'Show Direction B hero', k: 'jump', run: function () { location.hash = 'boardB'; } });
    c.push({ t: 'Show Direction C hero', k: 'jump', run: function () { location.hash = 'boardC'; } });
    return c;
  }
  function renderPal(q) {
    q = (q || '').toLowerCase().trim();
    items = commands().filter(function (c) { return !q || c.t.toLowerCase().indexOf(q) > -1; });
    sel = 0; plist.innerHTML = '';
    if (!items.length) { plist.innerHTML = '<li class="empty" role="option" aria-selected="false">No match. Try “swarm” or “contrast”.</li>'; return; }
    items.forEach(function (it, i) {
      var li = h('li', { role: 'option', id: 'po' + i, 'aria-selected': i === 0 ? 'true' : 'false' }, '<span>' + it.t + '</span><span class="k">' + it.k + '</span>');
      li.addEventListener('click', function () { run(i); });
      li.addEventListener('mousemove', function () { choose(i); });
      plist.appendChild(li);
    });
    pin.setAttribute('aria-activedescendant', 'po0');
  }
  function choose(i) { sel = i; $$('li', plist).forEach(function (l, k) { l.setAttribute('aria-selected', k === i ? 'true' : 'false'); }); pin.setAttribute('aria-activedescendant', 'po' + i); var el = $('#po' + i); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  function run(i) { var it = items[i]; closePal(); if (it) it.run(); }
  function openPal() { prevFocus = document.activeElement; back.classList.add('on'); pin.value = ''; renderPal(''); pin.focus(); }
  function closePal() { back.classList.remove('on'); if (prevFocus && prevFocus.focus) prevFocus.focus(); }
  $('#palBtn').addEventListener('click', openPal);
  $('#palDemo').addEventListener('click', openPal);
  back.addEventListener('mousedown', function (e) { if (e.target === back) closePal(); });
  pin.addEventListener('input', function () { renderPal(pin.value); });
  pin.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); choose(Math.min(items.length - 1, sel + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); choose(Math.max(0, sel - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); closePal(); }
    else if (e.key === 'Tab') { e.preventDefault(); }   /* trap focus inside the dialog */
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); back.classList.contains('on') ? closePal() : openPal(); }
  });

  /* ---------- fonts: measured status ---------- */
  var FONTS = [
    { f: 'Inter', role: 'Body (A) · sans (all)', lic: 'OFL-1.1 · file shipped', fb: 'system-ui', bundled: true },
    { f: 'Space Grotesk', role: 'Display (A, C)', lic: 'Not verified here', fb: 'Inter Display (bundled)' },
    { f: 'JetBrains Mono', role: 'Mono (A)', lic: 'Not verified here', fb: 'system monospace (Cascadia/Consolas/SF Mono/DejaVu)' },
    { f: 'Instrument Serif', role: 'Display (B)', lic: 'Not verified here', fb: 'system serif (Iowan/Palatino/Georgia/DejaVu Serif)' },
    { f: 'Geist', role: 'Body (B)', lic: 'Not verified here', fb: 'Inter (bundled)' },
    { f: 'IBM Plex Mono', role: 'Mono (B)', lic: 'Not verified here', fb: 'system monospace' },
    { f: 'IBM Plex Sans', role: 'Body (C)', lic: 'Not verified here', fb: 'Inter (bundled)' },
    { f: 'Space Mono', role: 'Mono (C)', lic: 'Not verified here', fb: 'system monospace' }
  ];
  var fontOk = {};
  function measureFonts() {
    var loads = FONTS.map(function (x) { return document.fonts && document.fonts.load ? document.fonts.load('16px "' + x.f + '"').catch(function () { }) : Promise.resolve(); });
    return Promise.all(loads).then(function () { return document.fonts.ready; }).then(function () {
      FONTS.forEach(function (x) { fontOk[x.f] = A.fontLoaded(x.f); });
      window.AUZ.fontOk = fontOk;
      var tb = $('#fontstat tbody'); tb.innerHTML = '';
      FONTS.forEach(function (x) {
        var ok = fontOk[x.f];
        tb.appendChild(h('tr', null, '<td>' + x.f + '</td><td>' + x.role + '</td><td class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '● loaded' : '○ not available') + '</td><td>' + (ok ? (x.bundled ? 'Bundled file' : 'Your system / added file') : '<span class="fb">fallback</span> ' + x.fb) + '</td>'));
      });
      ['A', 'B', 'C'].forEach(function (k) {
        var need = { A: ['Space Grotesk', 'Inter', 'JetBrains Mono'], B: ['Instrument Serif', 'Geist', 'IBM Plex Mono'], C: ['Space Grotesk', 'IBM Plex Sans', 'Space Mono'] }[k];
        var miss = need.filter(function (n) { return !fontOk[n]; });
        $$('[data-fonts="' + k + '"]').forEach(function (el) { el.innerHTML = miss.length ? '<span class="fb">fallbacks in use</span> ' + miss.join(', ') : 'All intended fonts loaded'; });
      });
      renderTypeTable(); updateTypeStat();
    });
  }

  /* ---------- chapters ---------- */
  var CH = [
    { n: '01', t: 'The Vision', items: [[1, 'Cinematic hero', 'prop'], [2, 'Understanding Auzolan', 'conf'], [3, 'Problem & proposed solution', 'conf']] },
    { n: '02', t: 'The Contribution', items: [[4, 'My frontend contribution', 'prop'], [5, 'Responsibility & ownership boundaries', 'prop']] },
    { n: '03', t: 'The Experience', items: [[6, 'Interactive system architecture', 'conf'], [7, 'Visual identity & design system', 'prop'], [8, 'Product interface concepts', 'sim'], [9, 'Interactive swarm playground', 'sim']] },
    { n: '04', t: 'The Engineering', items: [[10, 'Frontend technical architecture', 'prop'], [11, 'API & WebSocket integration strategy', 'fut'], [12, 'Development roadmap', 'prop'], [13, 'Testing & reliability strategy', 'prop']] },
    { n: '05', t: 'The Collaboration', items: [[14, 'Future possibilities', 'opt'], [15, 'Collaboration & next steps', 'prop'], [16, 'Source references', 'conf']] }
  ];
  var PVN = { conf: 'Confirmed', prop: 'Proposed', opt: 'Optional', sim: 'Simulated', fut: 'Needs integration' };
  var plan = $('#plan');
  CH.forEach(function (c, ci) {
    var col = h('div', { class: 'ch', 'data-ch': ci });
    col.appendChild(h('h3', null, '<b>' + c.n + '</b><span>' + c.t + '</span>'));
    var ul = h('ul');
    c.items.forEach(function (it) { ul.appendChild(h('li', null, '<span class="n">' + (it[0] < 10 ? '0' : '') + it[0] + '</span><span>' + it[1] + '</span><span class="pv pv-' + it[2] + '">' + PVN[it[2]] + '</span>')); });
    col.appendChild(ul); plan.appendChild(col);
  });
  $$('[data-ch]').forEach(function (a) {
    if (!a.matches('a')) return;
    var i = +a.dataset.ch;
    function on() { var c = $('.ch[data-ch="' + i + '"]'); if (c) c.classList.add('hl'); }
    function off() { $$('.ch.hl').forEach(function (c) { c.classList.remove('hl'); }); }
    a.addEventListener('mouseenter', on); a.addEventListener('focus', on); a.addEventListener('mouseleave', off); a.addEventListener('blur', off);
    a.addEventListener('click', function () { setTimeout(function () { $$('.ch.hl').forEach(function (c) { c.classList.remove('hl'); }); on(); setTimeout(off, 1800); }, 50); });
  });
  var SCOPE = [
    ['P0', 'Proposal narrative', 'Sections 1–16 as one exhibition, five chapters'], ['P0', 'Coordinator dashboard', 'Prototype view 2'], ['P0', 'Browser worker interface', 'Prototype view 3'], ['P0', 'Swarm simulation', 'Deterministic engine + playground (section 9)'],
    ['P1', 'Swarm explorer', 'Prototype view 4'], ['P1', 'Benchmark analytics', 'Prototype view 6'], ['P1', 'Interactive architecture', 'Section 6'],
    ['P2', 'Job management', 'Prototype view 5'], ['P2', 'Product landing', 'Prototype view 1'], ['P2', 'Command palette', 'Section 17 of FR-W (FR-W17)'],
    ['P3', 'Advanced motion polish', 'Pinned storytelling, shared-layout refinement'], ['P3', 'Optional visual enhancements', 'Anything beyond the core visual language']
  ];
  var sl = $('#scopeList');
  SCOPE.forEach(function (s) { sl.appendChild(h('li', { 'data-p': s[0] }, '<span class="p">' + s[0] + '</span><span>' + s[1] + '</span><span class="d">' + s[2] + '</span>')); });
  $$('#prioSeg button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#prioSeg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var p = b.dataset.p; $$('li', sl).forEach(function (li) { li.hidden = !(p === 'all' || li.dataset.p === p); });
      A.announce(p === 'all' ? 'Showing all scope' : 'Showing ' + p + ' scope');
    });
  });
  /* the Command palette line referenced FR-W17; fix label so it is not misleading */
  $$('li', sl).forEach(function (li) { var d = $('.d', li); if (d && /Section 17/.test(d.textContent)) d.textContent = 'Requirement FR-W17'; });

  /* ---------- viewport toggles (A/B/C heroes + dashboard) ---------- */
  $$('.seg[aria-label$="viewport"]').forEach(function (seg) {
    var scope = seg.closest('.board') || document;
    $$('button', seg).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button', seg).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var vp = seg.dataset.for === 'dash' ? $('#dashVp') : $('.vp', scope);
        vp.dataset.vp = b.dataset.vp;
        (vp.closest('.stage')).classList.toggle('mob', b.dataset.vp === 'mobile');
        setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 320);
      });
    });
  });

  /* ---------- wordmarks ---------- */
  var WM = [
    ['mono', 'Mono-line', 'Single-stroke capitals, one lime node in the O. The calm default; scales to a small header.'],
    ['node', 'Node ligature', 'Anchor nodes at stroke vertices with dotted bridges: letters read as one connected graph.'],
    ['chunk', 'Chunk cells', 'Built from 5×7 cells. One cell is displaced above the A with a dashed ghost: a reassigned chunk.'],
    ['pulse', 'Heartbeat A', 'The first A carries a pulse in its crossbar. Most literal; risks a medical connotation.'],
    ['orbit', 'Orbit O', 'The O holds a coordinator dot with a dashed worker orbit. Strongest concept, busiest at small sizes.'],
    ['heavy', 'Heavy stencil', 'Thick butt-ended strokes with a square core. Pairs with Direction C; weakest at small sizes.']
  ];
  var wmGrid = $('#wmGrid');
  WM.forEach(function (w, i) {
    var light = i % 2 === 1;
    var cell = h('div', { class: 'wm', 'data-k': w[0] });
    cell.innerHTML = '<div class="art" data-k="' + w[0] + '"></div><div class="tiny"></div><div class="cap"><span><b>W' + (i + 1) + ' · ' + w[1] + '</b><span class="dim">' + w[2] + '</span></span><span class="pv pv-prop">Proposed</span></div>';
    wmGrid.appendChild(cell);
  });
  function drawWm() {
    var g = $('#wmGrid'), mode = (g.dataset.g || 'both'), size = +$('#wmSize').value;
    $$('.wm', g).forEach(function (c, i) {
      var k = c.dataset.k, isLight = mode === 'light' ? true : mode === 'dark' ? false : (i % 2 === 1);
      c.classList.toggle('light', isLight);
      var fg = isLight ? '#0E1013' : '#F4F4F0', ac = isLight ? '#3F6B00' : '#C7FA75';
      var art = $('.art', c); art.style.setProperty('--wmw', '380px'); art.innerHTML = A.wordmark(k, { fg: fg, accent: ac });
      var tiny = $('.tiny', c);
      tiny.innerHTML = '<span style="display:block;width:' + size + 'px">' + A.wordmark(k, { fg: fg, accent: ac }) + '</span><span class="mk" style="width:32px;height:32px;display:block">' + A.mark({ fg: fg, accent: ac }) + '</span><span class="dim tnum" style="font:500 .6875rem var(--f-mono)">' + size + 'px</span>';
    });
    $('#wmOut').textContent = size + 'px';
  }
  $$('[data-g]', $('#wordmarks')).forEach(function (b) { b.addEventListener('click', function () { $$('[data-g]', $('#wordmarks')).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); wmGrid.dataset.g = b.dataset.g; drawWm(); }); });
  $('#wmSize').addEventListener('input', drawWm);
  drawWm();
  /* hero wordmarks */
  $$('[data-wm]').forEach(function (el) {
    var k = el.dataset.wm, light = !!el.closest('.surface-light');
    el.innerHTML = A.wordmark(k, { fg: light ? '#0E1013' : '#F4F4F0', accent: light ? '#3F6B00' : '#C7FA75' });
    if (el.dataset.wmw === 'full') el.querySelector('svg').style.width = '100%';
  });

  /* ---------- typography ---------- */
  var TYPE = {
    A: { cls: 'dirA', n: ['Space Grotesk', 'Inter', 'JetBrains Mono'], r: ['Display', 'Body', 'Mono'] },
    B: { cls: 'dirB', n: ['Instrument Serif', 'Geist', 'IBM Plex Mono'], r: ['Display', 'Body', 'Mono'] },
    C: { cls: 'dirC', n: ['Space Grotesk', 'IBM Plex Sans', 'Space Mono'], r: ['Display', 'Body', 'Mono'] }
  };
  var curType = 'A';
  function updateTypeStat() {
    var t = TYPE[curType], fo = window.AUZ.fontOk || {};
    var miss = t.n.filter(function (n) { return !fo[n]; });
    $('#typeStat').innerHTML = miss.length
      ? '<b>Fallbacks in use for ' + miss.join(', ') + '.</b> What you see for those roles is a stand-in, not the candidate font. Judge proportions, weight and character only after adding the real files.'
      : '<b>All three fonts in this combination loaded.</b>';
  }
  function renderTypeTable() {
    var tb = $('#typeTable tbody'); tb.innerHTML = '';
    var fo = window.AUZ.fontOk || {}, t = TYPE[curType];
    t.n.forEach(function (n, i) {
      var f = FONTS.filter(function (x) { return x.f === n; })[0];
      tb.appendChild(h('tr', null, '<td>' + n + '</td><td>' + t.r[i] + '</td><td class="' + (fo[n] ? 'ok' : 'no') + '">' + (fo[n] ? '● yes' : '○ no') + '</td><td>' + f.lic + '</td><td>' + (fo[n] ? '—' : 'Fallback: ' + f.fb) + '</td>'));
    });
  }
  function renderMScale() {
    var rows = [['Display', 'clamp(2rem…)', '40px', 'var(--f-display)', '600'], ['H1', '2rem → 4.5rem', '32px', 'var(--f-display)', '600'], ['H2', '1.5rem → 2.75rem', '24px', 'var(--f-display)', '600'], ['Body', '1rem', '16px', 'var(--f-body)', '400'], ['Label', '.75rem mono', '12px', 'var(--f-mono)', '500']];
    var ms = $('#mscale'); ms.innerHTML = '';
    rows.forEach(function (r) {
      var fs = r[2], extra = r[0] === 'Label' ? 'letter-spacing:.1em;text-transform:uppercase;' : '';
      ms.appendChild(h('div', null, '<span style="font:' + r[4] + ' ' + fs + '/1.1 ' + r[3] + ';' + extra + (r[0] === 'Display' ? 'letter-spacing:-.04em;' : '') + '">' + (r[0] === 'Label' ? 'Chunk 014 · W03' : r[0] === 'Body' ? 'Readable body at 16px' : 'Room to cluster') + '</span><small>' + r[0] + ' ' + r[2] + '</small>'));
    });
  }
  $$('#typeTabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      curType = b.dataset.k;
      $$('#typeTabs button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      var board = $('#typoBoard'); board.className = 'typo-board ' + TYPE[curType].cls;
      updateTypeStat(); renderTypeTable(); renderMScale();
    });
  });
  $('#tnumSw').addEventListener('click', function () {
    var on = this.getAttribute('aria-checked') !== 'true'; this.setAttribute('aria-checked', on);
    $$('.numgrid div').forEach(function (d) { d.style.fontVariantNumeric = on ? 'tabular-nums' : 'proportional-nums'; });
  });
  $$('.numgrid div').forEach(function (d) { d.style.fontVariantNumeric = 'tabular-nums'; });
  renderMScale();

  /* ---------- colour ---------- */
  var SW = [
    ['Carbon', '#08090B', '#F4F4F0', 'Base canvas', true], ['Graphite', '#16181C', '#F4F4F0', 'Raised surface', true], ['Signal lime', '#C7FA75', '#08090B', 'Operational signal only', true],
    ['Electric blue', '#5C9EFF', '#08090B', 'Data · in-flight · links', true], ['Titanium', '#92969C', '#08090B', 'Secondary text on dark', true], ['Porcelain', '#F4F4F0', '#0E1013', 'Editorial ground / text on dark', true],
    ['Graphite 2', '#1E2126', '#F4F4F0', 'Hover / raised-2 (ext)', false], ['Ink', '#0E1013', '#F4F4F0', 'Text on Porcelain (ext)', false], ['Ink 2', '#4A4E55', '#F4F4F0', 'Secondary on Porcelain (ext)', false],
    ['Ink lime', '#3F6B00', '#F4F4F0', 'Lime role on Porcelain (ext)', false], ['Recovery', '#6FE3D2', '#08090B', 'Requeue / reassign (ext)', false], ['Warning', '#F2B84B', '#08090B', 'Late heartbeat · simulated (ext)', false],
    ['Failure', '#FF6B5E', '#08090B', 'Exhausted / rejected (ext)', false], ['Disconnected', '#7D828A', '#08090B', 'Silent / gone (ext)', false]
  ];
  var swEl = $('#swatches');
  SW.forEach(function (s) { swEl.appendChild(h('div', { class: 'sw', style: 'background:' + s[1] + ';color:' + s[2] }, '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div><div class="use">' + s[3] + '<br>' + (s[4] ? 'Documented' : 'Proposed extension') + '</div>')); });

  var SM = [['queued', '#92969C', '#5B5F66'], ['processing', '#5C9EFF', '#2458C4'], ['completed', '#C7FA75', '#3F6B00'], ['recovery', '#6FE3D2', '#00695F'], ['warning', '#F2B84B', '#7A4F00'], ['failure', '#FF6B5E', '#B3261E'], ['disconnected', '#7D828A', '#5B5F66']];
  var sm = $('#stateMatrix');
  sm.appendChild(h('div', { class: 'r' }, '<span class="h">State</span><span class="h">On dark</span><span class="h">On porcelain</span><span class="h">Meaning · cue</span>'));
  A.STATES.forEach(function (st, i) {
    var d = SM[i];
    sm.appendChild(h('div', { class: 'r' }, '<span style="font-weight:600">' + st.label + '</span><span class="on-d" style="color:' + d[1] + '">' + A.glyph(st.id, 18) + ' ' + st.label + '</span><span class="on-l surface-light" style="color:' + d[2] + ';--glyph-ink:#F4F4F0">' + A.glyph(st.id, 18) + ' ' + st.label + '</span><span class="dim">' + st.note + '. Shape: ' + ['hollow square', 'ring + quarter', 'solid square + tick', 'circular arrow', 'triangle', 'solid diamond + cross', 'dashed ring + slash'][i] + '.</span>'));
  });
  $$('#stateMatrix .st-queued,#stateMatrix .st-processing').length; /* noop */
  $$('#cbSeg button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#cbSeg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var w = $('.cb-wrap'); w.style.filter = b.dataset.f === 'none' ? '' : 'url(#f-' + b.dataset.f + ')';
    });
  });

  /* audit: foreground list against selectable background */
  var FG = [
    ['Porcelain', '#F4F4F0'], ['Titanium', '#92969C'], ['Signal lime', '#C7FA75'], ['Electric blue', '#5C9EFF'], ['Recovery', '#6FE3D2'], ['Warning', '#F2B84B'], ['Failure', '#FF6B5E'], ['Disconnected', '#7D828A'], ['Edge (control boundary)', '#6B7077'], ['Rule (decorative)', '#2A2E35'],
    ['Ink', '#0E1013'], ['Ink 2', '#4A4E55'], ['Ink 3', '#5B5F66'], ['Ink lime', '#3F6B00'], ['Ink blue', '#2458C4'], ['Ink recovery', '#00695F'], ['Ink warning', '#7A4F00'], ['Ink failure', '#B3261E']
  ];
  function drawAudit(bg) {
    var tb = $('#auditBody'); tb.innerHTML = '';
    FG.forEach(function (f) {
      var r = A.contrast(f[1], bg), dec = /decorative/.test(f[0]);
      var t = r >= 4.5, u = r >= 3;
      tb.appendChild(h('tr', null, '<td>' + f[0] + '</td><td class="mono">' + f[1] + '</td><td><span class="sample" style="background:' + bg + ';color:' + f[1] + ';outline:1px solid #3A3F47">Aa 12</span></td><td class="mono">' + r.toFixed(2) + ':1</td><td class="' + (dec ? 'na' : t ? 'pass' : 'fail') + '">' + (dec ? 'n/a (decorative)' : t ? '✓ pass' : '✕ fail') + '</td><td class="' + (dec ? 'na' : u ? 'pass' : 'fail') + '">' + (dec ? 'n/a' : u ? '✓ pass' : '✕ fail') + '</td>'));
    });
  }
  $$('#bgSeg button').forEach(function (b) { b.addEventListener('click', function () { $$('#bgSeg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); drawAudit(b.dataset.bg); }); });
  drawAudit('#08090B');

  measureFonts();
})();
