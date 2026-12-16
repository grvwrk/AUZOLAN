/* AUZOLAN VISUAL LAB — motion laboratory. Each study says what it explains. */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$, $$ = A.$$, h = A.h, host = $('#mlab'); if (!host) return;
  var C = { carbon: '#08090B', lime: '#C7FA75', blue: '#5C9EFF', ti: '#92969C', por: '#F4F4F0', warn: '#F2B84B', fail: '#FF6B5E', rec: '#6FE3D2', dis: '#7D828A' };

  function mo(n, title, why, tag) {
    var s = h('section', { class: 'mo', 'aria-label': title });
    s.innerHTML = '<header><h3>' + n + ' · ' + title + '</h3><span class="pv ' + (tag || 'pv-prop') + '">' + (tag === 'pv-opt' ? 'Optional' : 'Proposed') + '</span></header><p class="why"><b>Explains:</b> ' + why + '</p><div class="stage-m"></div><div class="ctl"></div>';
    host.appendChild(s); return { stage: $('.stage-m', s), ctl: $('.ctl', s), root: s };
  }
  function btn(ctl, label, fn, cls) { var b = h('button', { class: 'btn ' + (cls || 'btn-s'), type: 'button' }, label); b.addEventListener('click', fn); ctl.appendChild(b); return b; }
  function line(stage, ctx, p, q, col, w, dash) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }

  /* 1 · typography reveal */
  (function () {
    var m = mo('01', 'Typography reveal', 'hierarchy: the headline lands first, then support, line by line. Transform and clip only; nothing waits on it.');
    m.stage.innerHTML = '<div style="width:100%"><span class="rv rvh"><span>Work moves.</span></span><span class="rv rvh"><span style="transition-delay:90ms">Heartbeats pulse.</span></span><span class="rv rvh" style="color:var(--st-recovery)"><span style="transition-delay:180ms">Failure heals.</span></span></div>';
    function play() { var r = $$('.rv', m.stage); r.forEach(function (e) { e.classList.remove('go'); }); void m.stage.offsetWidth; requestAnimationFrame(function () { r.forEach(function (e) { e.classList.add('go'); }); }); }
    btn(m.ctl, 'Replay', play); play();
    if ('IntersectionObserver' in window) { var seen; new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !seen) { seen = 1; play(); } }); }, { threshold: .4 }).observe(m.stage); }
  })();

  /* 2 · section transition */
  (function () {
    var m = mo('02', 'Section transition', 'a chapter change as a clip wipe, so the reader keeps spatial context. No page scroll is taken over.');
    m.stage.innerHTML = '<div class="wipe" style="position:absolute;inset:0"><div class="pa a">01 · The Vision<small>Understanding Auzolan</small></div><div class="pa b">02 · The Contribution<small>My frontend responsibilities</small></div></div>';
    var w = $('.wipe', m.stage); btn(m.ctl, 'Next chapter →', function () { w.classList.add('on'); }); btn(m.ctl, '← Previous', function () { w.classList.remove('on'); });
  })();

  /* 3 · network assembly */
  (function () {
    var m = mo('03', 'Network assembly', 'how scattered devices become a coordinated structure; the same grammar the Living Swarm uses.');
    var cv = h('canvas', { class: 'mini-cv', role: 'img', 'aria-label': 'Nodes drift toward a coordinator and connect' }); m.stage.style.padding = 0; m.stage.appendChild(cv);
    var ctx = A.fitCanvas(cv), r = A.rng(8), N = 9, sc = [], born = performance.now() / 1000;
    for (var i = 0; i < N; i++) sc.push([0.1 + r() * 0.8, 0.12 + r() * 0.76]);
    function draw(t) {
      var w = cv._w, hh = cv._h, k = A.motion.still ? 1 : A.clamp((t - born) / 2.4, 0, 1), e = A.ease(k); ctx.clearRect(0, 0, w, hh);
      var cx = w / 2, cy = hh / 2, pos = sc.map(function (p, i) { var a = i / N * 6.2832 - 1.57, tx = cx + Math.cos(a) * Math.min(w, hh) * 0.36 * 1.3, ty = cy + Math.sin(a) * Math.min(w, hh) * 0.36; return [A.lerp(p[0] * w, tx, e), A.lerp(p[1] * hh, ty, e)]; });
      pos.forEach(function (p) { line(null, ctx, [cx, cy], p, 'rgba(146,150,156,' + (0.7 * e).toFixed(2) + ')', 1); });
      pos.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 6.283); ctx.fillStyle = C.carbon; ctx.fill(); ctx.strokeStyle = C.ti; ctx.lineWidth = 1.5; ctx.stroke(); });
      ctx.beginPath(); ctx.arc(cx, cy, 10 * (0.5 + 0.5 * e), 0, 6.283); ctx.fillStyle = C.carbon; ctx.fill(); ctx.strokeStyle = C.por; ctx.stroke(); ctx.fillStyle = C.por; ctx.fillRect(cx - 3, cy - 3, 6, 6);
    }
    A.animate(cv, draw); btn(m.ctl, 'Replay', function () { born = performance.now() / 1000; A.kick(); if (A.motion.still) draw(0); });
  })();

  /* 4 · data pulse */
  (function () {
    var m = mo('04', 'Data pulse movement', 'a chunk travelling coordinator → worker → back. Speed is data (work duration), never decoration.');
    var cv = h('canvas', { class: 'mini-cv', role: 'img', 'aria-label': 'Squares travel along links between a coordinator and three workers' }); m.stage.style.padding = 0; m.stage.appendChild(cv);
    var ctx = A.fitCanvas(cv), spd = 1;
    function draw(t) {
      var w = cv._w, hh = cv._h, tt = A.motion.still ? 1.4 : t * spd; ctx.clearRect(0, 0, w, hh); var cx = w * 0.18, cy = hh / 2, ws = [[w * 0.8, hh * 0.2], [w * 0.88, hh * 0.5], [w * 0.8, hh * 0.8]];
      ws.forEach(function (p, i) { line(null, ctx, [cx, cy], p, '#3A3F47', 1); var ph = ((tt * 0.45 + i * 0.33) % 1), out = ph < 0.5, f = A.ease(out ? ph * 2 : 2 - ph * 2); var x = A.lerp(cx, p[0], f), y = A.lerp(cy, p[1], f); ctx.fillStyle = out ? C.por : C.lime; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 6.283); ctx.strokeStyle = C.ti; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = C.ti; ctx.font = '500 9px ui-monospace,Consolas,monospace'; ctx.fillText(out ? 'chunk' : 'result', (x + 6), y - 8); });
      ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 6.283); ctx.strokeStyle = C.por; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = C.por; ctx.fillRect(cx - 3, cy - 3, 6, 6);
    }
    A.animate(cv, draw); var sl = h('input', { type: 'range', min: '0.4', max: '2.4', step: '0.1', value: '1', 'aria-label': 'Pulse speed' }); sl.style.maxWidth = '160px'; sl.addEventListener('input', function () { spd = +sl.value; if (A.motion.still) draw(0); }); m.ctl.appendChild(sl);
  })();

  /* 5 · worker status transition */
  (function () {
    var m = mo('05', 'Worker status transition', 'state change is shape + colour + label, interpolated so the eye follows what changed.');
    m.stage.innerHTML = '<div class="state-lab"><svg class="gl-morph" id="gm" viewBox="0 0 36 36" role="img" aria-label="Worker node"><circle class="ring" cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-width="1.8"/><path class="arc" d="M18 4A14 14 0 0 1 32 18H18Z" fill="currentColor" opacity="0"/><rect class="core" x="14" y="14" width="8" height="8" fill="currentColor"/><path class="x" d="M11 11L25 25M25 11L11 25" stroke="currentColor" stroke-width="1.8" opacity="0"/></svg><div class="nm" id="gmName" style="color:var(--c-titanium)">queued</div></div>';
    var sv = $('#gm', m.stage), ring = $('.ring', sv), arc = $('.arc', sv), core = $('.core', sv), x = $('.x', sv), nm = $('#gmName', m.stage);
    var D = { queued: [C.ti, '0', 0, 1, 0], processing: [C.blue, '0', 1, 1, 0], completed: [C.lime, '0', 0, 1, 0], warning: [C.warn, '5 3', 0, 1, 0], failure: [C.fail, '0', 0, 0, 1], disconnected: [C.dis, '3 3', 0, 0, 0] };
    function set(s) { var d = D[s]; sv.style.color = d[0]; ring.setAttribute('stroke-dasharray', d[1] === '0' ? '' : d[1]); arc.setAttribute('opacity', d[2]); core.style.opacity = d[3]; x.setAttribute('opacity', d[4]); nm.textContent = s; nm.style.color = d[0]; A.announce('Worker ' + s); }
    Object.keys(D).forEach(function (s) { btn(m.ctl, s, function () { set(s); }); });
  })();

  /* 6 · failure and recovery */
  (function () {
    var m = mo('06', 'Failure and recovery', 'the product’s core promise: silence is detected, work is requeued, a new attempt finishes it. Steps are narrated, not just animated.');
    m.stage.style.cssText += ';padding:var(--s-3);align-content:stretch';
    m.stage.innerHTML = '<div style="width:100%;display:grid;gap:10px"><svg viewBox="0 0 300 110" class="mo-svg" role="img" aria-label="Recovery sequence" id="rcSvg"></svg><p id="rcTxt" class="lbl" style="min-height:2.4em;color:var(--c-porcelain)" aria-live="polite">Press play to run the sequence.</p></div>';
    var svg = $('#rcSvg', m.stage), txt = $('#rcTxt', m.stage), timers = [];
    var W = [[230, 20], [250, 55], [230, 90]], CO = [40, 55];
    function scene(st) {
      var dead = st >= 1, chunk, s = '';
      W.forEach(function (p, i) { var d = i === 1 && dead, a = i === 2 && st >= 3; s += '<line x1="' + CO[0] + '" y1="' + CO[1] + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="' + (d ? '#3A3F47' : '#6B7077') + '" ' + (d ? 'stroke-dasharray="3 4"' : '') + '/>'; });
      if (st >= 3) s += '<line x1="' + CO[0] + '" y1="' + CO[1] + '" x2="' + W[2][0] + '" y2="' + W[2][1] + '" stroke="#C7FA75" stroke-width="1.8" stroke-dasharray="5 3"/>';
      W.forEach(function (p, i) { var d = i === 1 && dead, col = d ? (st === 1 ? C.warn : C.dis) : (i === 2 && st >= 3 ? C.lime : C.ti); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="#16181C" stroke="' + col + '" stroke-width="1.6" ' + (d && st >= 2 ? 'stroke-dasharray="3 3"' : '') + '/>' + (d && st >= 2 ? '<path d="M' + (p[0] - 5) + ' ' + (p[1] + 5) + 'L' + (p[0] + 5) + ' ' + (p[1] - 5) + '" stroke="' + col + '" stroke-width="1.6"/>' : '<rect x="' + (p[0] - 3) + '" y="' + (p[1] - 3) + '" width="6" height="6" fill="' + col + '"/>') + '<text x="' + (p[0] + 14) + '" y="' + (p[1] + 3) + '">W0' + (i + 1) + '</text>'; });
      s += '<circle cx="' + CO[0] + '" cy="' + CO[1] + '" r="12" fill="#16181C" stroke="#F4F4F0" stroke-width="1.5"/><rect x="' + (CO[0] - 4) + '" y="' + (CO[1] - 4) + '" width="8" height="8" fill="#F4F4F0"/>';
      if (st === 0) chunk = [A.lerp(CO[0], W[1][0], 0.55), A.lerp(CO[1], W[1][1], 0.55), C.por]; else if (st === 1) chunk = [A.lerp(CO[0], W[1][0], 0.7), A.lerp(CO[1], W[1][1], 0.7), C.warn]; else if (st === 2) chunk = [CO[0] + 18, CO[1], C.por]; else if (st === 3) chunk = [A.lerp(CO[0], W[2][0], 0.7), A.lerp(CO[1], W[2][1], 0.7), C.lime]; else chunk = [W[2][0], W[2][1] - 16, C.lime];
      s += '<rect x="' + (chunk[0] - 4) + '" y="' + (chunk[1] - 4) + '" width="8" height="8" fill="' + (st === 1 ? 'none' : chunk[2]) + '" stroke="' + chunk[2] + '" stroke-width="1.5" style="transition:all var(--dur-narr) var(--ease-std)"/>';
      svg.innerHTML = s;
      txt.textContent = ['t=13 · W02 is working on chunk c014, attempt a1.', 't=14 · W02 goes silent. Heartbeat is late; the chunk stalls.', 't=18 · Timeout. Attempt a1 is declared dead and c014 returns to the queue.', 't=18 · Coordinator assigns c014 to W03 as a new attempt, a2.', 't=21 · c014 accepted from a2. If W02 answers later, its a1 result is discarded.'][st];
    }
    function stop() { timers.forEach(clearTimeout); timers = []; }
    function play() { stop(); scene(0); if (A.motion.still) { scene(4); return; } [1, 2, 3, 4].forEach(function (k) { timers.push(setTimeout(function () { scene(k); }, k * 1500)); }); }
    scene(0); btn(m.ctl, 'Play sequence', play, 'btn-p'); var stp = 0; btn(m.ctl, 'Step', function () { stop(); stp = (stp + 1) % 5; scene(stp); });
  })();

  /* 7 · shared-layout transition (FLIP) */
  (function () {
    var m = mo('07', 'Shared-layout transition', 'a chunk cell expands into its detail panel, so the panel is visibly “the same object”. FLIP via Web Animations; instant when motion is off.');
    m.stage.style.cssText += ';align-content:start;padding:var(--s-3)';
    m.stage.innerHTML = '<div style="width:100%;position:relative"><div class="fl" id="fl"></div><div class="fl-detail" id="flD" hidden role="dialog" aria-label="Chunk detail"></div></div>';
    var fl = $('#fl', m.stage), det = $('#flD', m.stage), last = null;
    var info = ['accepted · a1 · W03', 'accepted · a1 · W01', 'retry · a2 · W06', 'in flight · a1 · W02', 'queued', 'accepted · a1 · W04'];
    info.forEach(function (t, i) { var b = h('button', { class: 'fc', type: 'button', 'aria-label': 'chunk c0' + (10 + i) + ', ' + t }, 'c' + (10 + i)); b.style.borderColor = i === 2 ? C.rec : i === 3 ? C.blue : i === 4 ? C.ti : C.lime; b.style.borderStyle = i === 2 ? 'dashed' : 'solid'; b.addEventListener('click', function () { open(b, i); }); fl.appendChild(b); });
    function open(b, i) {
      last = b; var from = b.getBoundingClientRect(); det.hidden = false; det.style.cssText = 'left:0;right:0;top:0;'; det.innerHTML = '<b>Chunk c0' + (10 + i) + '</b><span>' + info[i] + ' · 8 items · illustrative</span><button class="btn close" type="button">Close</button>';
      var to = det.getBoundingClientRect(), dx = from.left - to.left, dy = from.top - to.top, sx = from.width / to.width, sy = from.height / to.height;
      if (!A.motion.still && det.animate) det.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: .6 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
      $('.close', det).addEventListener('click', close); $('.close', det).focus();
    }
    function close() { det.hidden = true; if (last) last.focus(); }
    det.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  })();

  /* 8 · metric update */
  (function () {
    var m = mo('08', 'Metric update', 'a number changed and by how much. A 2px underline marks the change; tabular figures stop layout jitter. No count-up for its own sake.');
    var n = 12; m.stage.innerHTML = '<div><div class="mnum tnum" id="mn">12</div><div class="mdelta" id="md">Accepted chunks · illustrative</div></div>';
    var el = $('#mn', m.stage), d = $('#md', m.stage), tmo;
    function bump(by) { n = Math.max(0, n + by); el.textContent = n; d.textContent = 'Δ ' + (by > 0 ? '+' : '') + by + ' · accepted chunks · illustrative'; el.classList.remove('chg'); void el.offsetWidth; el.classList.add('chg'); clearTimeout(tmo); tmo = setTimeout(function () { el.classList.remove('chg'); }, A.motion.still ? 0 : 1400); A.announce('Accepted chunks ' + n); }
    btn(m.ctl, '+1 chunk', function () { bump(1); }); btn(m.ctl, '+3 chunks', function () { bump(3); }); btn(m.ctl, 'Retract 1', function () { bump(-1); });
  })();

  /* 9 · tooltip appearance */
  (function () {
    var m = mo('09', 'Tooltip appearance', 'hover waits ~300 ms to avoid flicker; keyboard focus shows immediately. The readout measures it.');
    m.stage.innerHTML = '<div style="display:grid;gap:14px;justify-items:center"><span class="tip-host"><button class="btn btn-s" id="ttb" type="button" aria-describedby="ttt">Timeout</button><span class="tip" role="tooltip" id="ttt">Silence beyond this window marks the attempt dead.</span></span><p class="lbl" id="ttr" aria-live="off">hover or focus the button</p></div>';
    var b = $('#ttb', m.stage), t = $('#ttt', m.stage), r = $('#ttr', m.stage), tmo, t0;
    function show(d, how) { t0 = performance.now(); clearTimeout(tmo); tmo = setTimeout(function () { t.classList.add('on'); r.textContent = how + ' → shown after ' + Math.round(performance.now() - t0) + ' ms'; }, d); }
    function hide() { clearTimeout(tmo); t.classList.remove('on'); }
    b.parentNode.addEventListener('mouseenter', function () { show(A.motion.still ? 0 : 300, 'hover'); }); b.parentNode.addEventListener('mouseleave', hide); b.addEventListener('focus', function () { show(0, 'focus'); }); b.addEventListener('blur', hide); b.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  })();

  /* 10 · navigation feedback */
  (function () {
    var m = mo('10', 'Navigation feedback', 'where you are, and that the click registered: indicator slide + brief content cross-fade. Colour is never the only cue.');
    m.stage.style.cssText += ';align-content:start';
    m.stage.innerHTML = '<div style="width:100%"><nav aria-label="Motion nav specimen"><div class="navdemo" id="mn2"><a href="#motion" aria-current="page">Vision</a><a href="#motion">Contribution</a><a href="#motion">Experience</a><a href="#motion">Engineering</a><span class="ind" aria-hidden="true"></span></div></nav><p id="mnTxt" style="padding:16px 0;font-size:var(--t-small);color:var(--c-titanium);transition:opacity var(--dur-std)">Chapter 01 · Vision: what Auzolan is and why.</p></div>';
    var nav = $('#mn2', m.stage), ind = $('.ind', nav), ls = $$('a', nav), tx = $('#mnTxt', m.stage), words = ['what Auzolan is and why.', 'what I would build.', 'how it looks and behaves.', 'how it is made and tested.'];
    function go(a) { ls.forEach(function (l) { l === a ? (l.setAttribute('aria-current', 'page'), l.style.fontWeight = 600) : (l.removeAttribute('aria-current'), l.style.fontWeight = ''); }); ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)'; var i = ls.indexOf(a); tx.style.opacity = 0; setTimeout(function () { tx.textContent = 'Chapter 0' + (i + 1) + ' · ' + a.textContent + ': ' + words[i]; tx.style.opacity = 1; }, A.motion.still ? 0 : 140); }
    ls.forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); go(a); }); });
    setTimeout(function () { go($('[aria-current]', nav)); }, 80); if (document.fonts) document.fonts.ready.then(function () { var c = $('[aria-current]', nav); ind.style.width = c.offsetWidth + 'px'; ind.style.transform = 'translateX(' + c.offsetLeft + 'px)'; });
  })();
})();
