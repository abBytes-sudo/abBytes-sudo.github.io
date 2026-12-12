/* The home page's journey (round 5): the "What I build" card pins and the scroll steps through its service panels (chips and
   progress line follow; a chip scrolls to its panel), each panel's preview playing its own loop; then, scrolling on, the light card falls into f.js's black hole while the projects keep rolling round it; the deep field; the chapter rail.
   One WebGL canvas stays f.js's. This file moves DOM cards (transform/opacity only), runs one rAF loop only while the ring is on screen,
   and loads a Lab iframe only on tap. Reduced motion: no pinning; the panels stack as a plain list of stills and the card doesn't fall. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, mob = matchMedia('(max-width: 760px)');
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, sm = function (t) { return t * t * (3 - 2 * t); }, now = function () { return performance.now(); };
  body.classList.add(reduce ? 'gl-still' : 'gl-orb');

  /* ---------- 01 · What I build: the card pins and the scroll steps through the panels; each panel deals in and its preview plays ---------- */
  var tabs = $$('.l3h [role="tab"]'), need = $('.gl-need'), svc = $('#services'), curTab = 0, svcOn = false, pills = $('.l3h .pills');
  var panels = tabs.map(function (t) { return d.getElementById(t.getAttribute('aria-controls')); });
  var pb = d.createElement('span'); pb.className = 'gl-pb'; pb.setAttribute('aria-hidden', 'true'); if (tabs[0]) tabs[0].appendChild(pb);
  function countIn(panel) {
    if (reduce) return;
    $$('#' + panel.id + ' .facts span').forEach(function (s) {
      var o = s.getAttribute('data-o') || s.textContent; s.setAttribute('data-o', o);
      var parts = o.split(/(\d[\d,]*)/); if (parts.length < 2) return;
      var t0 = now(), step = function () {
        var k = sm(clamp((now() - t0) / 450));
        s.textContent = parts.map(function (p, i) { if (i % 2 === 0) return p; var v = Math.round(+p.replace(/,/g, '') * k); return p.indexOf(',') >= 0 ? v.toLocaleString('en-IN') : String(v); }).join('');
        if (k < 1) requestAnimationFrame(step); else s.textContent = o;
      }; step();
    });
  }
  function tab(i, focus) {
    if (i === curTab && !focus) return;
    tabs.forEach(function (t, j) { var on = i === j; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; d.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    curTab = i; tabs[i].appendChild(pb); var p = d.getElementById(tabs[i].getAttribute('aria-controls'));
    if (!reduce) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); if (!FI.S) countIn(p); }   // on the scroll the figures just show: no per-frame text changes
    if (focus) tabs[i].focus();
    if (pills && pills.scrollWidth > pills.clientWidth + 2) {          // phone: keep the current chip in view in its row (never scrolls the page)
      var b = tabs[i], x = b.offsetLeft - (pills.clientWidth - b.offsetWidth) / 2;
      if (pills.scrollTo) pills.scrollTo({ left: x, behavior: reduce ? 'auto' : 'smooth' }); else pills.scrollLeft = x;
    }
    play();
  }
  /* the scroll drives the panels: band(u) gets the pinned distance u (px), steps the chips and sets the progress line (--bp) */
  var jump = null;                                                     // a chip's smooth scroll: the panels in between don't flash past
  function band(u) {
    if (!FI.S || !tabs.length) return;
    var n = tabs.length, f = Math.max(0, Math.min(u / FI.step, n - .0001)), i = Math.floor(f);
    if (jump) { if (Math.abs(scrollY - jump.y) < 6 || now() > jump.t) jump = null; else return; }
    if (i !== curTab) tab(i);
    var bp = u < 0 ? '0' : (f - i).toFixed(3);
    if (bp !== band.bp) { band.bp = bp; pb.style.transform = 'scaleX(' + bp + ')'; }
  }
  function goTab(i, focus) {                                           // a chip: scroll to that panel's stretch of the pinned band
    tab(i, focus);
    if (!FI.S) return;
    var y = Math.round(FI.w.getBoundingClientRect().top + scrollY - FI.top + (i + .3) * FI.step);
    jump = { y: y, t: now() + 1500 }; band.bp = '0.300'; pb.style.transform = 'scaleX(.3)';
    scrollTo({ top: y, behavior: 'smooth' });
  }
  function stopTab() {}
  /* the showing panel's own loop (panels.css) runs only while the band is on screen and the card is not falling */
  var playing = null;
  function play() {
    var p = svcOn && !(FI.k > 0) ? d.getElementById(tabs[curTab].getAttribute('aria-controls')) : null;
    if (reduce) { if (p) turnIn(p); return; }          // reduced motion: no loops, but the 3D room still turns when dragged
    if (p === playing) return;
    if (playing) playing.classList.remove('on');
    playing = p; if (p) { p.classList.add('on'); turnIn(p); }
  }
  /* 3D for brands: a real turntable (12 frames of the room library's restaurant), dragged to turn; it sways on its own when left */
  function turnIn(p) {
    var pv = p.querySelector('.gx-3d');
    if (!pv) return;
    if (pv._t) { pv._t.kick(); return; }
    var n = +pv.getAttribute('data-n'), src = pv.getAttribute('data-sprite'), L = pv.querySelectorAll('.gx-t'), a = L[0], b = L[1];
    var pos = 0, dir = 1, drag = null, rest = 0, raf = 0, t0 = 0, ready = false, fh = 0;
    function draw() {
      var f = Math.floor(pos), g = Math.min(f + 1, n - 1);
      a.style.transform = 'translate3d(0,' + (-f * fh) + 'px,0)'; b.style.transform = 'translate3d(0,' + (-g * fh) + 'px,0)'; b.style.opacity = (pos - f).toFixed(3);
    }
    function loop(ts) {
      raf = 0;
      if (!ready || drag || reduce || !pv.closest('.stage.on') || Date.now() < rest) return;
      var dt = t0 ? Math.min(.05, (ts - t0) / 1000) : 0; t0 = ts;
      pos += dir * dt * 1.4; if (pos >= n - 1) { pos = n - 1; dir = -1; } else if (pos <= 0) { pos = 0; dir = 1; }
      draw(); raf = requestAnimationFrame(loop);
    }
    function fit() {        // cover the panel like the poster does (object-fit: cover), frames are 16:10
      var r = { width: pv.offsetWidth, height: pv.offsetHeight }, w = Math.max(r.width, r.height * 1.6), h = w / 1.6;   // layout size: the panel may be mid deal-in (scaled)
      fh = h; [a, b].forEach(function (e) { e.style.width = w + 'px'; e.style.height = h * n + 'px'; e.style.left = (r.width - w) / 2 + 'px'; e.style.top = (r.height - h) / 2 + 'px'; });
      if (ready) draw();
    }
    addEventListener('resize', function () { if (ready) fit(); });
    function kick() { if (ready) fit(); if (!raf) { t0 = 0; raf = requestAnimationFrame(loop); } }
    pv._t = { kick: kick };
    var im = new Image();
    im.onload = function () {
      [a, b].forEach(function (e) { e.style.backgroundImage = 'url("' + src + '")'; });
      ready = true; fit(); draw(); pv.classList.add('ready'); kick();
    };
    im.src = src;
    pv.addEventListener('pointerdown', function (e) {
      if (!ready) return;
      drag = { x: e.clientX, p: pos, w: pv.getBoundingClientRect().width }; pv.classList.add('drag', 'moved');
      try { pv.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
    });
    pv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      pos = Math.max(0, Math.min(n - 1, drag.p - (e.clientX - drag.x) / drag.w * (n - 1) * 1.3)); draw();
    });
    function up() { if (!drag) return; drag = null; pv.classList.remove('drag'); rest = Date.now() + 2500; setTimeout(kick, 2600); }
    pv.addEventListener('pointerup', up); pv.addEventListener('pointercancel', up);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { goTab(i); });
    t.addEventListener('keydown', function (e) {
      var n = tabs.length, j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (j >= 0) { e.preventDefault(); goTab(j, true); }
    });
  });
  if (svc && need) {
    if (reduce) {                                                      // reduced motion: every panel shows, one after another, as stills
      panels.forEach(function (p) { p.hidden = false; p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); turnIn(p); });
      svc.classList.add('gl-list');
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { svcOn = es[0].isIntersecting; play(); }, { threshold: .2 }).observe(svc);
      // before the band arrives: fetch and decode every panel's pictures (and the turntable), so a panel change never waits on them
      var warm = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        warm.disconnect();
        $$('.l3h .stage img').forEach(function (im) { im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); });
        $$('.l3h .gx-3d[data-sprite]').forEach(function (pv) { var im = new Image(); im.src = pv.getAttribute('data-sprite'); if (im.decode) im.decode().catch(function () {}); });
      }, { rootMargin: '150% 0px' });
      warm.observe(svc);
    }
    // a little depth on the preview: the cards drift with the pointer (transform only)
    if (!reduce) $$('.l3h .stage .pv').forEach(function (pv) {
      pv.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = pv.getBoundingClientRect(); pv.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); pv.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); });
      pv.addEventListener('pointerleave', function () { pv.style.setProperty('--mx', 0); pv.style.setProperty('--my', 0); });
    });
  }

  /* ---------- 02 · the fall-in, then the work: the light card pins, shrinks and falls into the black hole while the ring rolls in ---------- */
  var st = $('#gl-orbit'), track = $('#fall'), cards = $$('.gl-p'), chips = $$('.gl-f button'), list = [], cur = -1, F = '';
  var C = { k: $('#gl-ck'), n: $('#gl-cn'), r: $('#gl-cr'), o: $('#gl-co'), i: $('#gl-ci'), b: $('#gl-cb') };
  var T0 = .12, END = .84, pos = 0, off = 0, sf = 0, hover = false, hold = 0, raf = 0, last = 0, ringOn = false, AUTO = 1 / 4.5;
  function pick(k) {
    F = k;
    list = cards.filter(function (c) { return k === 'all' ? c.hasAttribute('data-front') : (' ' + c.getAttribute('data-t') + ' ').indexOf(' ' + k + ' ') >= 0; });
    cards.forEach(function (c) { c.classList.toggle('out', list.indexOf(c) < 0); });
    chips.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === k ? 'true' : 'false'); });
    cur = -1;
  }
  function show(i) {
    cur = i; var c = list[i]; if (!c) return;
    cards.forEach(function (x) { x.classList.toggle('on', x === c); });
    C.k.textContent = c.querySelector('.gl-k').textContent; C.n.textContent = c.querySelector('b').textContent; C.r.textContent = c.querySelector('.gl-r p').textContent;
    C.o.href = c.querySelector('a').getAttribute('href'); C.i.textContent = (i + 1) + ' of ' + list.length; C.b.style.width = ((i + 1) / list.length * 100) + '%';
  }
  function prog() { var r = track.getBoundingClientRect(), h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h) : 0; }
  var geo = {};
  function measure() {
    var W = st.clientWidth || innerWidth, H = innerHeight, m = mob.matches;
    geo = { W: W, H: H, cx: W * (m ? .5 : .62), cy: H * (m ? .39 : .41), rx: m ? W * .31 : Math.min(W * .26, 400), ry: m ? H * .08 : H * .18, cw: m ? W * .6 : Math.min(370, W * .25),
            hx: W * (m ? .507 : .625), hy: H * (m ? .293 : .31), hr: m ? W * .3 : H * .19 };
    st.style.setProperty('--cw', geo.cw + 'px');
    if (FI.w) fit(W, H, m);
  }
  function layout() {
    if (!geo.W) measure();
    var g = geo, n = list.length, t = reduce ? .5 : prog();
    if (t === 0 && layout.z && !reduce) return;                   // still above the ring: it was laid out at its start already
    layout.z = t === 0;
    if (reduce) { var i0 = Math.max(cur, 0); if (i0 !== cur) show(i0); return; }
    var out = sm(clamp((t - END) / (1 - END)));
    sf = clamp(t / END) * Math.max(n - 1, 0);
    list.forEach(function (el, k) {
      var a = n > 1 ? (k - pos) / n * Math.PI * 2 : 0, dd = (Math.cos(a) + 1) / 2, x = g.cx + Math.sin(a) * g.rx, y = g.cy + Math.cos(a) * g.ry, s = .36 + .64 * Math.pow(dd, 1.6);
      x += (g.hx - x) * out; y += (g.hy - y) * out; s *= 1 - out * .92;
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + s.toFixed(3) + ')';
      el.style.opacity = ((.16 + .84 * Math.pow(dd, 1.3)) * (1 - out)).toFixed(3); el.style.zIndex = Math.round(dd * 100) + 10;
    });
    cards.forEach(function (el) { if (el.classList.contains('out')) { el.style.transform = 'translate(' + g.hx + 'px,' + g.hy + 'px) translate(-50%,-50%) scale(.04)'; el.style.opacity = 0; } });
    st.style.setProperty('--hdo', (1 - sm(clamp((t - .085) / .04))).toFixed(3));
    st.style.setProperty('--capo', (sm(clamp((t - T0 + .02) / .03)) * (1 - sm(clamp((t - END) / .06)))).toFixed(3));
    st.style.setProperty('--outo', sm(clamp((t - END - .05) / .07)).toFixed(3));
    st.style.setProperty('--topo', (1 - sm(clamp((t - END) / .06))).toFixed(3));
    var i = n ? ((Math.round(pos) % n) + n) % n : -1; if (i !== cur) show(i);
  }

  /* the fall-in: k runs 0 → 1 over the pinned stretch below the card. Scale, turn, a slight stretch along the orbit, then gone into the core. */
  /* the pinned card fits the screen: one stage height for every panel (--sth; on phones the preview takes what the text leaves),
     compacted (.gl-t1, then .gl-t2) when the screen is short. Too short even then (a phone on its side): no band, the chips switch panels. */
  function fit(W, H, m) {
    if (FI.fw === W && Math.abs(FI.fh - H) < 140) { FI.top = FI.hs < H ? Math.max(64, (H - FI.hs) / 2) : H - FI.hs; svc.style.top = FI.top + 'px'; return; }   // a phone's address bar coming and going: the band stays as it is
    FI.fw = W; FI.fh = H;
    var cs = svc.classList, vis = panels[curTab], ok = false, sth = 0, pad = 0, lvl;
    for (lvl = 0; lvl < 3 && !ok; lvl++) {
      cs.toggle('gl-t1', lvl > 0); cs.toggle('gl-t2', lvl > 1); svc.style.removeProperty('--sth'); svc.style.removeProperty('--pvh'); cs.toggle('gl-fit', false);
      var stk = getComputedStyle(vis).gridTemplateColumns.split(' ').length < 2, txt = 0, nat = 0;
      cs.toggle('gl-stk', stk);
      panels.forEach(function (p) { var h = p.hidden; p.hidden = false; nat = Math.max(nat, p.offsetHeight); txt = Math.max(txt, p.querySelector('.txt').offsetHeight); p.hidden = h; });
      var pv = vis.querySelector('.pv').offsetHeight, tx = vis.querySelector('.txt').offsetHeight;
      pad = vis.offsetHeight - (stk ? pv + tx : Math.max(pv, tx));
      sth = Math.min(nat, H - 76 - (svc.offsetHeight - vis.offsetHeight));
      ok = stk ? sth - pad - txt >= (H < 700 ? 110 : 150) : sth - pad >= txt;
    }
    if (!ok) { cs.toggle('gl-t1', false); cs.toggle('gl-t2', false); cs.toggle('gl-stk', false); FI.S = 0; }
    else { cs.toggle('gl-fit', true); svc.style.setProperty('--sth', sth + 'px'); if (!cs.contains('gl-stk')) svc.style.setProperty('--pvh', (sth - pad) + 'px'); FI.step = Math.round(H * (m ? .8 : .85)); FI.S = tabs.length * FI.step; }
    FI.L = Math.round(H * (m ? .75 : 1)); FI.sp.style.height = (FI.L + FI.S) + 'px'; window.__glS = FI.S;   // f.js: the hero's approach ends where the band starts
    FI.hs = svc.offsetHeight; FI.top = FI.hs < H ? Math.max(64, (H - FI.hs) / 2) : H - FI.hs; svc.style.top = FI.top + 'px';   /* centred below the menu; a tall card (no band) settles once its last row is in view */
  }
  var FI = { w: $('#gl-in'), S: 0, step: 1, fw: 0, fh: 0, sp: $('.gl-sp'), cream: $('.gl-cream'), disk: $('.gl-disk'), rim: $('.gl-rim'), gl: $('#gl'), rad: -1, live: null, k: -1 }, spin = 0;
  function fall(dt) {
    if (!FI.w || reduce) return;
    if (!geo.W) measure();
    var g = geo, H = innerHeight, r = FI.w.getBoundingClientRect(), u = FI.top - r.top, k = clamp((u - FI.S) / FI.L), t = prog();
    band(u);
    if (k <= 0 && FI.k <= 0 && FI.k !== -1) return;                   // still reading the card: nothing to move
    FI.k = k;
    play();
    if (k <= 0) { svc.style.transform = ''; svc.style.opacity = ''; svc.style.borderRadius = ''; FI.rad = -1; FI.rim.style.opacity = 0; FI.cream.style.opacity = 0; FI.gl.style.opacity = ''; FI.disk.style.opacity = 0; st.style.opacity = 0; liveStage(false); return; }
    var P = window.__bhp, ok = P && P.k > 0 && P.x > 0, hx = ok ? P.x : g.hx, hy = ok ? P.y - (mob.matches ? 0 : 1.1 * P.k) : g.hy, hr = ok ? 2.5 * P.k : g.hr;   // the hole's live projected centre and size (f.js)
    var e = sm(clamp(k / .85)), s = .015 + .985 * Math.pow(1 - k, 1.55), rot = -10 * sm(k) - 46 * Math.pow(k, 3.2), sk = 9 * Math.pow(k, 2.6);
    var dx = (hx - g.W / 2) * e, dy = (hy - (FI.top + FI.hs / 2)) * e;
    svc.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) skewX(' + sk.toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')';
    svc.style.opacity = (1 - sm(clamp((k - .8) / .17))).toFixed(3);
    var rad = Math.round((9 + Math.min(FI.hs, g.W) * .5 * Math.pow(k, 1.2)) / 24) * 24 || 9;  // the corners round further as it shrinks (24 px steps: about a dozen repaints over the whole fall)
    if (rad !== FI.rad) { FI.rad = rad; svc.style.borderRadius = rad + 'px'; }
    FI.rim.style.opacity = (sm(clamp(k / .22)) * (1 - sm(clamp((k - .86) / .12)))).toFixed(3);
    FI.cream.style.opacity = (1 - sm(clamp((k - .04) / .42))).toFixed(3);
    FI.gl.style.opacity = k >= 1 ? '' : sm(clamp((k - .22) / .66)).toFixed(3);
    spin += (dt || 0) * 90;
    var dk = k < 1 ? sm(clamp((k - .5) / .38)) : 1 - sm(clamp(t / .09));
    FI.disk.style.opacity = (.95 * dk).toFixed(3);
    var ds = (1.8 - .8 * sm(clamp((k - .5) / .5))) * hr * 3.1 / 520;
    FI.disk.style.transform = 'translate(' + hx.toFixed(1) + 'px,' + hy.toFixed(1) + 'px) scale(' + ds.toFixed(3) + ',' + (ds * .3).toFixed(3) + ') rotate(' + (k * 300 + spin).toFixed(1) + 'deg)';
    var inK = sm(clamp((k - .6) / .28)); st.style.opacity = inK.toFixed(3); liveStage(inK > .5);
  }
  function liveStage(on) { if (on !== FI.live) { FI.live = on; st.classList.toggle('gl-live', on); } }

  function tick(ts) {
    raf = 0; if (!ringOn) return;
    var dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts;
    if (!hover && now() > hold) off += dt * AUTO;                  // idle: the ring keeps rolling slowly
    var target = sf + off; pos += (target - pos) * (1 - Math.exp(-dt * 5));
    layout(); fall(dt); raf = requestAnimationFrame(tick);
  }
  function wake() { if (!reduce && ringOn && !raf) { last = now(); raf = requestAnimationFrame(tick); } }
  function pause(ms) { hold = now() + (ms || 7000); }
  function step(k) {                                                  // Previous / Next / a card: turn the ring, no scrolling
    var n = list.length; if (!n) return;
    if (reduce) { show(((cur + k) % n + n) % n); return; }
    pause(); off = Math.round(sf + off) + k - sf; wake();
  }
  function toStart() { var r = track.getBoundingClientRect(), h = r.height - innerHeight; scrollTo({ top: r.top + scrollY + (reduce ? 0 : (T0 + .01) * h), behavior: reduce ? 'auto' : 'smooth' }); }
  function filter(k) {
    st.classList.add('gl-anim'); pick(k); off = -sf; pos = Math.round(pos); setTimeout(function () { st.classList.remove('gl-anim'); }, 850);
    if (reduce) show(0); else { pause(4000); layout.z = false; layout(); wake(); }
  }
  if (st && track) {
    pick('all');                                                      // measured on first use, so the page load does no layout work for it
    if (reduce) st.classList.add('gl-live');
    chips.forEach(function (b) { b.addEventListener('click', function () { filter(b.getAttribute('data-f')); }); });
    $$('.gl-see').forEach(function (a) { a.addEventListener('click', function (e) { var k = a.getAttribute('data-f'); if (k === 'lib') return; e.preventDefault(); stopTab(); filter(k); toStart(); }); });
    $$('a[href="#gl-orbit"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); toStart(); }); });
    cards.forEach(function (c) { c.querySelector('a').addEventListener('click', function (e) {
      var i = list.indexOf(c), n = list.length; if (i < 0 || i === cur) return; e.preventDefault(); var dlt = ((i - cur) % n + n) % n; step(dlt > n / 2 ? dlt - n : dlt);
    }); });
    $('#gl-prev').addEventListener('click', function () { step(-1); }); $('#gl-next').addEventListener('click', function () { step(1); });
    // hovering a card, the caption or the chips holds the ring; the stage fills the screen, so the rest of it does not
    st.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') hover = !!e.target.closest('.gl-p:not(.out), .gl-cap, .gl-top'); });
    st.addEventListener('pointerleave', function () { hover = false; });
    var inStage = function () { var r = st.getBoundingClientRect(); return FI.live !== false && r.top < innerHeight * .5 && r.bottom > innerHeight * .5; };
    addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey || !inStage() || /INPUT|TEXTAREA/.test(e.target.tagName) || e.target.getAttribute('role') === 'tab') return;
      if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } });
    st.addEventListener('focusin', function () { pause(); });
    var tx = 0, ty = 0;   // phone: swipe the ring sideways, the page still scrolls up and down
    st.addEventListener('touchstart', function (e) { pause(); tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    st.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && !e.target.closest('.gl-f')) step(dx < 0 ? 1 : -1); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (x) { ringOn = x.isIntersecting; }); wake(); }, { rootMargin: '0px 0px 40% 0px' }).observe(track); else { ringOn = true; wake(); }
  }

  /* ---------- 03 · deep field: one live piece at a time, stopped when it scrolls away ---------- */
  var tiles = $$('.gl-lt'), vf = $('.gl-vf'), vi = $('#gl-vi'), run = $('#gl-run'), full = $('#gl-full'), fr = null, sel = tiles[0];
  function stop() { if (fr) { fr.remove(); fr = null; run.textContent = 'Run it live'; } }
  function choose(t) {
    stop(); sel = t; tiles.forEach(function (x) { if (x === t) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    vi.src = t.getAttribute('data-img'); $('#gl-vh').textContent = t.getAttribute('data-h'); $('#gl-vd').textContent = t.getAttribute('data-d'); full.href = 'lab.html#' + t.getAttribute('data-k');
  }
  if (vf && run) {
    tiles.forEach(function (t) { t.addEventListener('click', function (e) { e.preventDefault(); choose(t); if (mob.matches) vf.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }); });
    run.addEventListener('click', function () {
      if (fr) { stop(); return; }
      fr = d.createElement('iframe'); fr.src = sel.getAttribute('data-run'); fr.title = sel.getAttribute('data-h'); fr.setAttribute('allow', 'fullscreen; xr-spatial-tracking'); fr.loading = 'eager';
      vf.appendChild(fr); run.textContent = 'Stop';
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (!es[0].isIntersecting) stop(); }).observe($('#deep'));
  }

  /* ---------- the chapter rail; the menu turns light over the light chapters ---------- */
  var rail = $('.gl-rail'), links = rail ? $$('.gl-rail a') : [], res = $('#results'), chs = $$('[data-ch]');
  function frame() {
    if (st && track && !raf) { layout(); fall(0); }
    var y = innerHeight * .5, c = 0; chs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) c = +s.getAttribute('data-ch'); });
    if (rail) { rail.classList.toggle('on', c > 0); rail.classList.toggle('lt', c === 1 || c === 4); links.forEach(function (a) { a.classList.toggle('cur', +a.getAttribute('data-c') === c); }); }
    fixInv();
  }
  function fixInv() {
    var want = false;
    if (svc) { var r = svc.getBoundingClientRect(); want = r.top < 36 && r.bottom > 36; }
    if (res && res.getBoundingClientRect().top < 60) want = true;
    if (root.classList.contains('inv') !== want) root.classList.toggle('inv', want);
  }
  var busy = false;
  addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(function () { busy = false; frame(); }); } }, { passive: true });
  addEventListener('resize', function () { if (st) { measure(); FI.rad = -1; FI.k = -1; layout.z = false; } frame(); });
  if (st && FI.w && !reduce) measure();                                // size the band now: the page below it is laid out once, before anyone scrolls there if (mob.addEventListener) mob.addEventListener('change', function () { if (st) { measure(); FI.k = -1; } frame(); });
  new MutationObserver(fixInv).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (scrollY > 0) requestAnimationFrame(frame);                      // at the top nothing of this is on screen yet: the first scroll does it
})();
