/* Drawings: a sheet browser beside the 3D room viewers (abBytes · Infinite Systems).
   Each viewer page loads this with <script src="../drawings/drawings.js" data-viewer="<viewer>" defer></script>.
   The button shows only when the open room has a finished set. Sheets are web previews (watermarked webp, about
   1600 px), loaded only when the browser is opened; data.js holds the sheet list. No PDFs are published. */
(function () {
  'use strict';
  var me = document.currentScript, VIEWER = me && me.getAttribute('data-viewer') || '';
  var BASE = me ? me.src.replace(/[^\/]*$/, '') : '../drawings/';
  var VER = (me && (me.src.match(/[?&]v=(\d+)/) || [])[1]) || '1';   // cache key for data.js and the sheet images: follows the drawings.js?v= tag
  /* which set each viewer's room opens; rooms not listed have no set yet */
  var SETS = {
    'room-configurator': { kitchen: 'kitchen', 'kitchen-l': 'kitchen-l', 'kitchen-parallel': 'kitchen-parallel', 'kitchen-island': 'kitchen-island', living: 'living', bedroom: 'bedroom' },
    'model-library': { living: 'living-dining', bedroom: 'bedroom-wardrobe', study: 'study' },
    'room-library': { bathroom: 'bathroom', dining: 'dining', kids: 'kids', office: 'office', pooja: 'pooja', wardrobe: 'wardrobe' },
    'commercial-library': { boardroom: 'boardroom' }
  }[VIEWER] || {};
  /* dwg=1 in the address the frame was opened with (the viewers rewrite their hash on load, so read it from
     the navigation entry too); once seen it holds for this page */
  var NAV = ((window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}).name || '';
  var ADDR = [NAV.replace(/^[^?#]*/, ''), location.hash, location.search];
  function has(re) { return ADDR.some(function (u) { return re.test(u); }); }
  var DWG = has(/(^|[#&?])dwg=(1|open)(&|#|$)/);
  /* dwg=open (the library's "View the model & drawings" button): also open the drawings once the room is ready, once */
  var AUTO = has(/(^|[#&?])dwg=open(&|#|$)/);
  var KINDS = ['All', 'Plans', 'Ceiling & electrical', 'Elevations', 'Sections & details', 'Schedules', 'Lookbook', 'Extras'];   // sheets with g:'x' are extras: shown after the core set, under their own heading
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function roomNow() {
    if (VIEWER === 'model-library') {
      var t = document.querySelector('[role="tablist"] [aria-selected="true"]');
      return t && t.id ? t.id.replace(/^t-/, '') : 'living';
    }
    var v = document.querySelector('[data-room-view]:not([hidden])');
    return v ? v.getAttribute('data-room') : '';
  }

  var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = BASE + 'drawings.css?v=9'; document.head.appendChild(lk);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'dw-btn fx'; btn.hidden = true;
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1"/><path d="M2 6h12M6 6v7.5M9 9h3"/></svg><span>Drawings</span>';
  document.body.appendChild(btn);

  var told = false;
  var box, img, thumbs, cap, kindBar, stage, data = null, set = null, list = [], idx = 0, kind = 'All', lastFocus = null, zoomed = false;

  /* abBytes brand watermark: the name in white text, drawn as DOM over every 3D view and in the sheet browser.
     Not interactive, hidden from screen readers; it slides past any control that sits in the bottom-left corner. */
  /* THE WATERMARK TEXT: one line to change. "Name · rest" shows the name bold and the rest lighter;
     text without " · " (e.g. 'infinitesystems.in') shows as one lowercase word. */
  var WATERMARK = 'infinitesystems.in';
  function brandEl() { var b = document.createElement('span'); b.className = 'abb-mark'; b.setAttribute('aria-hidden', 'true'); var k = WATERMARK.indexOf(' · '); if (k > 0) { b.innerHTML = '<b></b><i></i>'; b.firstChild.textContent = WATERMARK.slice(0, k); b.lastChild.textContent = ' · ' + WATERMARK.slice(k + 3); } else { b.innerHTML = '<b class="one"></b>'; b.firstChild.textContent = WATERMARK; } return b; }
  function place(v) {
    var m = v.querySelector('.abb-mark'); if (!m) { m = brandEl(); v.appendChild(m); }
    var R = v.getBoundingClientRect(); if (!R.width || !R.height) return;
    m.classList.toggle('short', R.width < 360);              /* very narrow views: the name alone */
    var pad = R.width < 500 ? 8 : 12, G = 6, obs = [];
    Array.prototype.forEach.call(v.querySelectorAll('.bv-tag,.bv-plan.on,.bv-bar,.bv-go,button,[role="group"],.dw-btn'), function (e) {
      if (m.contains(e)) return; var b = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (!b.width || !b.height || cs.visibility === 'hidden' || +cs.opacity === 0) return;
      obs.push({ l: b.left - R.left, t: b.top - R.top, r: b.right - R.left, b: b.bottom - R.top });
    });
    function fit(w, h) {                                       /* slide right along the bottom row, else step up past what is in the way */
      function hits(x, y) { return obs.filter(function (o) { return x < o.r + G && x + w > o.l - G && y < o.b + G && y + h > o.t - G; }); }
      var x = pad, y = R.height - pad - h, o, n = 0;
      while ((o = hits(x, y)).length && n++ < 8) x = Math.max.apply(null, o.map(function (k) { return k.r; })) + 8;
      if (!hits(x, y).length && x + w <= R.width * 0.5) return { x: x, y: y, up: 0 };
      x = pad; y = R.height - pad - h; n = 0;
      while ((o = hits(x, y)).length && n++ < 8) y = Math.min.apply(null, o.map(function (k) { return k.t; })) - 8 - h;
      return { x: x, y: Math.max(pad, y), up: R.height - pad - h - y };
    }
    /* full text on the bottom row; else full text just above one bar (<= 60 px up); else the name alone on the bottom row */
    var p = fit(m.offsetWidth, m.offsetHeight);
    if (p.up > 60 && !m.classList.contains('short')) {
      m.classList.add('short'); var q = fit(m.offsetWidth, m.offsetHeight);
      if (q.up < p.up) p = q; else m.classList.remove('short');
    }
    var x = p.x, y = p.y;
    m.style.left = Math.round(x) + 'px'; m.style.top = Math.round(Math.max(pad, y)) + 'px'; m.style.bottom = 'auto';
  }
  function brandAll() { Array.prototype.forEach.call(document.querySelectorAll('.bv'), function (v) { if (v.offsetParent !== null || v.offsetWidth) place(v); }); }

  /* the button sits inside the open room's 3D view (.bv), so it never covers the page's own bars */
  function host() {
    if (VIEWER === 'model-library') {
      var t = document.querySelector('[role="tablist"] [aria-selected="true"]'), p = t && document.getElementById(t.getAttribute('aria-controls'));
      return p && p.querySelector('.bv');
    }
    return document.querySelector('[data-room-view]:not([hidden])');
  }
  function refresh() {
    var r = roomNow(), id = SETS[r], h = id && host();
    if (h && btn.parentNode !== h) { h.appendChild(btn); btn.classList.remove('fx'); }
    else if (!h && btn.parentNode !== document.body) { document.body.appendChild(btn); btn.classList.add('fx'); }
    /* embeds (embed=1) are small and sit on pages that sell drawings their own way: no button there,
       unless the page asks for it with dwg=1 (the library's pop-up viewer) */
    var q = location.hash + location.search;
    if (!DWG && /(^|[#&?])dwg=(1|open)(&|#|$)/.test(q)) DWG = true;
    var emb = (document.documentElement.hasAttribute('data-embed') || /(^|[#&?])embed=1/.test(q)) && !DWG;
    btn.hidden = !id || emb;
    if (AUTO && id && !emb && h && h.classList.contains('is-ready')) { AUTO = false; open(); }
    clearHint(h);
    brandAll();
    if (id) { btn.setAttribute('data-set', id); btn.setAttribute('aria-label', 'Drawings for this room: plans, elevations, sections and details'); }
  }

  /* phones put the button top-left, where some viewers show a 'Drag sideways to turn' hint: sit just under it.
     Uses the hint's layout box (kept while it fades), so the button does not jump when the hint goes. */
  function clearHint(h) {
    var t = '';
    if (h && !btn.classList.contains('fx') && matchMedia('(max-width:640px)').matches) {
      var hint = h.querySelector('.bv-hint');
      if (hint && getComputedStyle(hint).display !== 'none') {
        var hr = hint.getBoundingClientRect(), vr = h.getBoundingClientRect();
        if (hr.height && hr.left < vr.left + 240 && hr.top < vr.top + 60) t = Math.round(hr.bottom - vr.top + 8) + 'px';
      }
    }
    if (btn.style.top !== t) btn.style.top = t;
  }

  function loadData(cb) {
    if (data) return cb();
    var s = document.createElement('script');
    s.src = BASE + 'data.js?v=' + VER;
    s.onload = function () { data = window.ABB_DRAWINGS || {}; cb(); };
    s.onerror = function () { data = {}; cb(); };
    document.head.appendChild(s);
  }

  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function build() {
    box = el('div', 'dw'); box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'dw-h');
    var top = el('div', 'dw-top');
    top.appendChild(el('div', 'dw-title', '<small>Drawings</small><span id="dw-h"></span>'));
    var x = el('button', 'dw-x', '&times;'); x.type = 'button'; x.setAttribute('aria-label', 'Close drawings'); x.onclick = close;
    /* view only: the sheets are previews; the full PDFs come with a build */
    top.appendChild(el('span', 'dw-vo', 'View only'));
    top.appendChild(x);
    kindBar = el('div', 'dw-k'); kindBar.setAttribute('role', 'group'); kindBar.setAttribute('aria-label', 'Show');
    stage = el('div', 'dw-stage');
    img = el('img'); img.alt = ''; img.decoding = 'async'; img.draggable = false;
    var p = el('button', 'dw-nav p', '&#8249;'), n = el('button', 'dw-nav n', '&#8250;');
    p.type = n.type = 'button'; p.setAttribute('aria-label', 'Previous sheet'); n.setAttribute('aria-label', 'Next sheet');
    p.onclick = function (e) { e.stopPropagation(); go(idx - 1); }; n.onclick = function (e) { e.stopPropagation(); go(idx + 1); };
    stage.appendChild(p); stage.appendChild(img); stage.appendChild(n);
    img.addEventListener('click', function (e) { if (pinched) { pinched = false; return; } zoom(!zoomed, e); });
    cap = el('div', 'dw-cap');
    thumbs = el('div', 'dw-th'); thumbs.setAttribute('aria-label', 'Sheets');
    var foot = el('div', 'dw-foot');
    foot.appendChild(el('p', '', 'Previews of the drawing set for this room. With a build, you get the full set as print-ready PDFs, drawn to your site&rsquo;s measurements.'));
    var a = el('a', 'dw-cta', 'Get these drawings &middot; +&#8377;1,000'); a.target = '_top'; foot.appendChild(a);
    var sw = el('div', 'dw-sw'); sw.appendChild(stage); var bm = brandEl(); bm.classList.add('in-dw'); sw.appendChild(bm);
    box.appendChild(top); box.appendChild(kindBar); box.appendChild(sw); box.appendChild(cap); box.appendChild(thumbs); box.appendChild(foot);
    document.body.appendChild(box);
    box.addEventListener('keydown', key);
    /* view only, as a deterrent: no save menu, long-press save or dragging the sheet images out */
    box.addEventListener('contextmenu', function (e) { if (e.target.tagName === 'IMG' || e.target.closest('.dw-stage,.dw-th')) e.preventDefault(); });
    box.addEventListener('dragstart', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });
    pinch(stage);
    /* one-finger swipe changes sheet when not zoomed */
    var sx = null, sy = 0;
    stage.addEventListener('touchstart', function (e) { sx = !zoomed && e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null || zoomed) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { pinched = true; go(idx + (dx < 0 ? 1 : -1)); setTimeout(function () { pinched = false; }, 350); }
    }, { passive: true });
  }

  function key(e) {
    /* Escape is the drawings' own: it does not reach the viewer (full screen, step out) or the page round it */
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (zoomed) zoom(false); else close(); }
    else if (e.key === 'ArrowRight' && !zoomed) { e.preventDefault(); go(idx + 1); }
    else if (e.key === 'ArrowLeft' && !zoomed) { e.preventDefault(); go(idx - 1); }
    else if (e.key === 'Tab') {
      var f = box.querySelectorAll('button:not([hidden]),a[href]'), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function kinds() {
    var have = {}; set.sheets.forEach(function (s) { have[s.k] = 1; if (s.g === 'x') have.Extras = 1; });
    kindBar.innerHTML = '';
    KINDS.forEach(function (k) {
      if (k !== 'All' && !have[k]) return;
      var b = el('button', '', esc(k)); b.type = 'button'; b.setAttribute('aria-pressed', String(k === kind));
      b.onclick = function () { kind = k; filter(0); kinds(); }; kindBar.appendChild(b);
    });
    var walls = set.sheets.filter(function (s) { return s.w; });
    if (walls.length) {
      var w = el('span', 'dw-w', 'Wall');
      walls.forEach(function (s) {
        var b = el('button', '', s.w); b.type = 'button'; b.setAttribute('aria-label', 'Elevation ' + s.w);
        b.onclick = function () { kind = 'Elevations'; filter(0); kinds(); go(list.indexOf(s)); };
        w.appendChild(b);
      });
      kindBar.appendChild(w);
    }
  }

  function filter(i) {
    list = set.sheets.filter(function (s) { return kind === 'All' || (kind === 'Extras' ? s.g === 'x' : s.k === kind); });
    thumbs.innerHTML = '';
    list.forEach(function (s, j) {
      if (s.g === 'x' && (j === 0 || list[j - 1].g !== 'x')) thumbs.appendChild(el('div', 'dw-xh', '<span>Extras</span>'));
      var b = el('button', '', '<img loading="lazy" decoding="async" alt="" src="' + BASE + set.id + '/t-' + s.f + '?v=' + VER + '"><span>' + esc(s.t) + '</span>');
      b.type = 'button'; b.setAttribute('aria-label', s.t); b.onclick = function () { go(j); };
      thumbs.appendChild(b);
    });
    go(i || 0);
  }

  function go(j) {
    if (!list.length) return;
    idx = (j + list.length) % list.length;
    var s = list[idx];
    zoom(false);
    img.src = BASE + set.id + '/' + s.f + '?v=' + VER;
    img.alt = set.name + ': ' + s.t;
    var grp = list.filter(function (q) { return (q.g === 'x') === (s.g === 'x'); });
    cap.innerHTML = '<b>' + esc(s.t) + '</b><span>' + (s.g === 'x' ? 'Extra ' : '') + (grp.indexOf(s) + 1) + ' of ' + grp.length + '</span><span class="dw-hint">Click the sheet to zoom · arrow keys to move</span>';
    Array.prototype.forEach.call(thumbs.querySelectorAll('button'), function (b, k) {
      b.setAttribute('aria-current', String(k === idx));
      if (k === idx && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  var scale = 1;
  function zoom(on, e) {
    zoomed = !!on; stage.classList.toggle('z', zoomed);
    if (!zoomed) { img.style.width = ''; scale = 1; stage.scrollTop = stage.scrollLeft = 0; return; }
    var r = img.getBoundingClientRect(), fx = e ? (e.clientX - r.left) / r.width : .5, fy = e ? (e.clientY - r.top) / r.height : .5;
    scale = 2.2; img.style.width = Math.round(stage.clientWidth * scale) + 'px';
    requestAnimationFrame(function () { stage.scrollLeft = img.offsetWidth * fx - stage.clientWidth / 2; stage.scrollTop = img.offsetHeight * fy - stage.clientHeight / 2; });
  }

  /* two-finger pinch on phones: scales the sheet, then pan by scrolling */
  var pinched = false;
  function pinch(node) {
    var pts = {}, d0 = 0, w0 = 0;
    node.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') pts[e.pointerId] = e; });
    node.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = e;
      var k = Object.keys(pts); if (k.length !== 2) return;
      var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (!d0) { d0 = d; if (!zoomed) { zoomed = true; stage.classList.add('z'); img.style.width = stage.clientWidth + 'px'; } w0 = img.offsetWidth; return; }
      pinched = true;
      img.style.width = Math.max(stage.clientWidth, Math.min(stage.clientWidth * 4, w0 * d / d0)) + 'px';
    });
    function up(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) d0 = 0; }
    node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  }

  function open() {
    var id = SETS[roomNow()]; if (!id || btn.hidden) return;
    lastFocus = document.activeElement;
    loadData(function () {
      var d = data[id]; if (!d || !d.sheets || !d.sheets.length) return;
      if (!box) build();
      set = { id: id, name: d.name, sheets: d.sheets };
      box.querySelector('#dw-h').textContent = d.name;
      box.querySelector('.dw-cta').href = '/designers/?drawings=' + encodeURIComponent(id) + '#build';
      kind = 'All'; kinds(); filter(0);
      box.hidden = false; document.documentElement.style.overflow = 'hidden';
      box.querySelector('.dw-x').focus();
      /* tell the page round the frame (the library's pop-up, same site) that the drawings are up, once; same origin only */
      if (!told && window.parent !== window) { told = true; try { window.parent.postMessage({ abb: 'drawings-open' }, location.origin); } catch (e) { /* no parent to tell */ } }
    });
  }
  function close() {
    if (!box) return;
    box.hidden = true; zoom(false); document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  btn.addEventListener('click', open);
  window.addEventListener('hashchange', refresh); window.addEventListener('resize', refresh);
  document.addEventListener('click', function () { setTimeout(refresh, 60); }, true);
  setInterval(refresh, 800);
  refresh();
})();
