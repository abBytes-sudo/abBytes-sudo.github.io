/* The designers selling page: themes (live, scroll-synced previews), the 3D room library, the cart and its running price,
   the full-screen 3D viewer, the content-pass interactions and the enquiry form.
   The room list is read from the library's own models.js (LIBRARY_BASE + 'library/models.js'); nothing 3D is copied here.
   If the library cannot be reached the page still works from the built-in list, with pictures only. */
(function () {
  'use strict';
  var d = document, w = window;
  var LIB = '';   /* absolute, so a same-origin base such as '/rooms/' works with new URL() */
  try { LIB = w.LIBRARY_BASE ? new URL(w.LIBRARY_BASE, location.href).href : ''; } catch (e) { LIB = w.LIBRARY_BASE || ''; }
  var AB = w.ASSET_BASE || '';        /* '../' on the short version in lite/ */
  var DEMOS = w.THEME_DEMOS || {};
  var THEMES = {
    studio: { name: 'Studio', note: 'Opens on a drawing that becomes a lit room. Bold type, a 3D room up front.', sw: '--a:#e9e2d4;--b:#b9893d' },
    atlas: { name: 'Atlas', note: 'Typographic. The home page is a working index of your projects.', sw: '--a:#f6f5f1;--b:#141414' },
    reel: { name: 'Reel', note: 'Dark and full-screen. Your photographs fill the page like a film.', sw: '--a:#101012;--b:#d8c6a4' },
    block: { name: 'Block', note: 'Split screens in your brand colour. Bold, graphic, hard-edged.', sw: '--a:#26272b;--b:#c8f03c' },
    custom: { name: 'Custom theme', note: 'Designed from nothing for your studio: your own layout, type and motion, from a mood board you approve. It adds ₹10,000, once, and runs at ₹0 a month like the others.', custom: true, sw: '' }
  };
  var IMGV = '15';                   /* bump with the theme pictures in img/, so a cached old picture is never shown */
  var CUSTOM_THEME = 10000;          /* a theme designed only for one studio: one-time, on top of the site */
  var STORE = 'abbytes-designers-cart-v1';
  /* Used until (or unless) the library answers. */
  var FALLBACK = [
    { group: 'living', name: 'Living room, seven looks', line: 'Change the whole look or one part at a time', status: 'working', looks: 7 },
    { group: 'living', name: 'Living & dining with bar', line: 'One open room: sofa, fluted divider, dining for six', status: 'ready' },
    { group: 'bedroom', name: 'Bedroom, seven looks', line: 'Bed, wardrobe and TV unit in each look', status: 'working', looks: 7 },
    { group: 'bedroom', name: 'Bedroom with panelled walls', line: 'Panelled walls, cane headboard, arched niche', status: 'ready' },
    { group: 'kitchen', name: 'Island kitchen with breakfast table', line: 'Four looks, day and night', status: 'working', looks: 4 },
    { group: 'more', name: 'Study', line: 'Bookshelves both sides, desk for two', status: 'ready' },
    { name: 'Parallel kitchen with utility', status: 'next' }, { name: 'L-shaped kitchen with breakfast counter', status: 'next' },
    { name: 'Master bathroom', status: 'building' }, { name: 'Dining room', status: 'next' }, { name: 'Home office', status: 'next' }, { name: 'Kids’ room', status: 'next' }
  ];
  /* Larger pictures kept with this page for the rooms it knows; any new room uses the library's own picture. */
  var LOCAL = { 'Living room, seven looks': AB + 'img/r-living.webp?v=16', 'Living & dining with bar': AB + 'img/r-living-dining.webp?v=16', 'Bedroom, seven looks': AB + 'img/r-bedroom.webp?v=16', 'Bedroom with panelled walls': AB + 'img/r-bedroom-panelled.webp?v=16', 'Island kitchen with breakfast table': AB + 'img/r-kitchen.webp?v=16', 'Study': AB + 'img/r-study.webp?v=16' };
  var SHORT = { 'Living room, seven looks': 'Living room', 'Living & dining with bar': 'Living & dining', 'Bedroom, seven looks': 'Bedroom', 'Bedroom with panelled walls': 'Panelled bedroom', 'Island kitchen with breakfast table': 'Island kitchen', 'Study': 'Study', 'Parallel kitchen with utility': 'Parallel kitchen', 'L-shaped kitchen with breakfast counter': 'L-shaped kitchen', 'Large island kitchen, wet and dry': 'Large island kitchen', 'Dining room for six': 'Dining room', 'Master bathroom': 'Master bathroom', 'Home office': 'Home office', 'Kids’ room': 'Kids’ room', 'Pooja room': 'Pooja room', 'Walk-in wardrobe': 'Walk-in wardrobe', 'Balcony sit-out': 'Balcony sit-out' };
  var GROUPS_FALLBACK = [{ id: 'living', name: 'Living rooms' }, { id: 'bedroom', name: 'Bedrooms' }, { id: 'kitchen', name: 'Kitchens' }, { id: 'more', name: 'Other rooms' }];
  var SWATCH = { 'marble-brass': ['#e6dccb', '#b9893d'], 'walnut': ['#6a4a35', '#c9bfae'], 'ivory-classic': ['#efe6d6', '#7a2e2e'], 'jaipur': ['#0f5c66', '#d2a544'], 'japandi': ['#e4dccb', '#a9a58b'], 'monochrome': ['#26262a', '#efeee9'], 'terracotta': ['#bd6a48', '#decbab'] };

  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var inr = function (n) { return n.toLocaleString('en-IN'); };
  var R = '<span class="r">₹</span>';
  var money = function (n) { return R + inr(n); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lc = function (x) { return /^[A-Z][a-z]/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x; };
  var and = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };

  /* Every version of this page. A new variation (e.g. v3/) is one line here; each page lists them in its footer. */
  /* light or dark (both pages): logos and the browser bar follow; the choice is remembered under abb-theme2 (light is the default since 10 Dec).
     The head script picks the start: the short page opens light, the full page dark, unless ?theme= or a stored choice says otherwise. */
  (function () { var h = d.documentElement, b = d.querySelector('[data-thm]');
    function paint() { var l = h.classList.contains('light');
      d.querySelectorAll('[data-logo]').forEach(function (i) { i.src = AB + 'img/brand/' + i.getAttribute('data-logo') + (l ? '-light' : '') + '.svg'; });
      var m = d.querySelector('meta[name=theme-color]'); if (m) m.content = l ? '#f3eee5' : '#050408';
      if (b) b.setAttribute('aria-label', l ? 'Switch to dark' : 'Switch to light'); }
    paint(); if (b) b.addEventListener('click', function () { h.classList.toggle('light');
      try { localStorage.setItem('abb-theme2', h.classList.contains('light') ? 'light' : 'dark'); } catch (e) {} paint(); w.dispatchEvent(new Event('resize')); });
  })();
  var VERSIONS = [
    { path: 'lite/', name: 'Short (light/dark)' },
    { path: '', name: 'Full (dark/light)' }
  ];
  $$('[data-versions]').forEach(function (box) {
    var here = (w.VERSION_PATH || '');
    box.innerHTML = '<summary>Other versions</summary><div>' + VERSIONS.map(function (v) {
      return v.path === here ? '<b>' + v.name + '</b>' : '<a href="' + AB + v.path + '">' + v.name + ' ›</a>';
    }).join('') + '</div>';
  });
  var state = { theme: 'studio', picked: {}, stage: '', lib: false, sel: {}, lk: {} };
  /* What each extra look on a room adds. The room in one look is already in the ladder.
     The number comes from the 3D library's own data (window.PRICING.perTheme in models.js). */
  function perLook() { var p = w.PRICING; return p && +p.perTheme > 0 ? +p.perTheme : 1000; }
  /* The looks chosen for a room: a list of positions in its look list, at least one. */
  function selOf(r) {
    var n = r.lookList.length; if (n < 2) return [];
    var a = (state.sel[r.name] || []).filter(function (k) { return k >= 0 && k < n; });
    return a.length ? a : [0];
  }
  function lookNames(r) { return selOf(r).map(function (k) { return r.lookList[k][0]; }); }
  var CALM = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var LITE = CALM || d.documentElement.classList.contains('lite') || !!(navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  var wide = function () { return w.innerWidth > 980; };
  /* Two colours for a look's dot, read from the words in its name. */
  var TINT = { marble: '#e6dccb', brass: '#b9893d', walnut: '#6a4a35', ivory: '#efe6d6', oak: '#c8a97a', sage: '#9aa58a', black: '#26262a', graphite: '#3a3d42', charcoal: '#33343a', onyx: '#1d1b1e', ink: '#1c2233', midnight: '#1b2238', stone: '#b8b2a6', white: '#f1efea', teak: '#a8743f', cane: '#d9b98a', navy: '#1f2d4a', forest: '#26473a', cognac: '#9a5a2c', leather: '#7a4a2a', tan: '#c79a6a', blush: '#e3b8b0', linen: '#e6dfd0', limewash: '#dcd6c8', bronze: '#8a6a3a', terracotta: '#bd6a48', jaipur: '#0f5c66', japandi: '#e4dccb', monochrome: '#26262a', statuario: '#f1efea', zellige: '#7fa08a', greige: '#b9b0a2', pale: '#e0d2b8', spa: '#5f6a6a', classic: '#7a2e2e', modern: '#c9bfae', wood: '#8a5a3a', jewel: '#d2a544', soft: '#a9a58b', luxe: '#efeee9', sand: '#decbab', earthy: '#b08a5a', warm: '#c9a25a' };
  function tint(label) {
    var out = []; String(label).toLowerCase().split(/[^a-z]+/).forEach(function (x) { if (TINT[x] && out.length < 2) out.push(TINT[x]); });
    return out.length === 2 ? out : out.length ? [out[0], '#8e8a80'] : ['#d9d9de', '#8e8e93'];
  }
  function lookId(l) { return (/look=([\w-]+)/.exec(l[1]) || [])[1] || ''; }
  function dotStyle(l) { var c = SWATCH[lookId(l)] || tint(l[0]); return '--a:' + c[0] + ';--b:' + c[1]; }
  function lookStill(r, k) {
    var l = r.lookList[k]; if (!l || !r.still) return r.pic;
    return r.still.replace(/(-700|-1400)?\.webp$/, '-' + lookId(l) + '.webp');
  }
  function swapImg(img, src, fallback) {
    if (!img || img.getAttribute('src') === src) return;
    var pre = new Image(); img.classList.add('sw');
    pre.onload = function () { img.src = src; img.classList.remove('sw'); };
    pre.onerror = function () { img.src = fallback; img.classList.remove('sw'); };
    pre.src = src;
  }
  var tw = {};
  function tween(key, to, draw) {
    var from = tw[key] ? tw[key].v : to;
    if (CALM || from === to || !w.requestAnimationFrame) { tw[key] = { v: to }; draw(to); return; }
    var st = tw[key] = { v: from }, t0 = 0;
    requestAnimationFrame(function step(now) {
      if (tw[key] !== st) return;
      if (!t0) t0 = now;
      var q = Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - q, 3);
      st.v = q < 1 ? Math.round((from + (to - from) * e) / 100) * 100 : to; draw(st.v);
      if (q < 1) requestAnimationFrame(step);
    });
  }
  var ALL = [], last = { lines: [], total: 0, from: false, rooms: [] };

  /* The room list. The library's models.js says which rooms exist and how finished each one is.
     The public copy of this page also carries the full list (window.MODELS_ALL, made by site-src/build-designers.sh):
     its statuses win, and a room the public library does not serve yet is listed as being finished instead of shown. */
  function rooms() {
    /* Until the live list answers, the copy baked into the public page (MODELS_ALL) stands in for it, so the first screen
       already shows the library's own pictures (no second picture swapped in a moment later, nothing fetched twice).
       If the library cannot be reached, the built-in list and the pictures kept with this page take over. */
    var lib = w.MODELS && w.MODELS.length ? w.MODELS : LIB && !state.libFail && w.MODELS_ALL && w.MODELS_ALL.length ? w.MODELS_ALL : null;
    var src = lib || FALLBACK;
    state.lib = !!lib;
    state.away = [];
    if (state.lib && w.MODELS_ALL && w.MODELS_ALL.length) {
      var here = {}; src.forEach(function (m) { here[m.name] = m; });
      src = w.MODELS_ALL.map(function (a) {
        var m = here[a.name];
        if (m) { var c = {}; Object.keys(m).forEach(function (k) { c[k] = m[k]; }); c.status = a.status; return c; }
        if (a.status === 'ready' || a.status === 'working') state.away.push(a.name);
        return { group: a.group, name: a.name, line: a.line, status: a.status === 'next' ? 'next' : 'away' };
      });
    }
    return src.map(function (m) {
      var ok = m.status === 'ready' || m.status === 'working', still = '', open = '';
      try { if (m.still && LIB) still = new URL(m.still, LIB + 'library/').href; } catch (e) { still = ''; }
      try { if (m.open && LIB && state.lib) open = new URL(m.open, LIB + 'library/').href; } catch (e) { open = ''; }
      var pic = state.lib ? still : LOCAL[m.name] || still;   /* the library's current picture; the copies here are only for when it can't be reached */
      /* A room the library still marks 'working' sells in one look until its other looks are finished (window.PRICING note in models.js). */
      var one = m.status === 'working' && state.lib, list = !one && m.looks && m.looks.length ? m.looks : [];
      return { name: m.name, group: m.group || '', short: SHORT[m.name] || m.name, line: m.line || '', live: ok && !!pic, pic: pic, big: pic.replace(/-700\.webp$/, '-1400.webp'), still: still, open: ok ? open : '', lookList: list,
        looks: one ? 0 : m.looks ? (m.looks.length || m.looks) : 0, one: one, status: m.status };
    });
  }
  function byName(n) { for (var i = 0; i < ALL.length; i++) if (ALL[i].name === n) return ALL[i]; return null; }
  function pickedRooms() { return Object.keys(state.picked).map(byName).filter(function (r) { return r && r.live; }); }   /* in the order they were added */
  /* Live looks (decided 11 Dec): a full configurator is a flat price per room, +₹3,000 for rooms 1–3 and +₹2,000 from the 4th,
     whatever its number of looks. Keeping only some looks costs perLook() each, never more than that flat price. */
  function capAt(i) { return i < 3 ? 1000 : 500; }   /* a configurator room costs this much more than the same room in one look: 3,000->4,000, 2,000->3,000, 1,500->2,000 */
  function posOf(r) { var p = pickedRooms(), i = p.indexOf(r); return i >= 0 ? i : p.length; }
  function looksCost(r, i) { return selOf(r).length > 1 ? capAt(i === undefined ? posOf(r) : i) : 0; }
  function sitePrice(m) { return m <= 0 ? 5000 : m === 1 ? 8000 : m === 2 ? 10000 : 12000 + (m - 3) * 1500; }   /* 4th room on: +₹1,500 each (decided 11 Dec) */
  var ITEM = !!w.ITEMISED_CART;   /* the short page itemises rooms: ladder step + live looks, and names the mode */
  function stepOf(i) { return sitePrice(i + 1) - sitePrice(i); }
  function modeWords(r) { var n = r.lookList.length, a = selOf(r); return n < 2 ? '1 look' : a.length < 2 ? '1 look' : 'configurator, ' + a.length + ' looks'; }
  function roomWords(m) { return m === 0 ? 'no 3D room' : m + ' 3D room' + (m > 1 ? 's' : ''); }

  /* ---- the cart's memory: kept on this device only ---- */
  function snapshot() {
    var add = {}, qty = {};
    $$('input[data-add]').forEach(function (i) { add[i.getAttribute('data-add')] = i.disabled ? i.getAttribute('data-was') === '1' : i.checked; });
    $$('[data-qty]').forEach(function (q) { qty[q.getAttribute('data-add')] = +q.getAttribute('data-n') || 0; });
    return { v: 1, theme: state.theme, picked: state.picked, sel: state.sel, lk: state.lk, add: add, qty: qty };
  }
  var saveT = 0, booted = false;
  function save() {
    if (!booted) return;
    clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(STORE, JSON.stringify(snapshot())); } catch (e) { /* private mode: the cart simply isn't kept */ } }, 250);
  }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 1) return false;
    if (THEMES[o.theme]) state.theme = o.theme;
    var p = {}; Object.keys(obj(o.picked)).forEach(function (k) { if (o.picked[k] === true) p[k] = true; }); state.picked = p;
    var s = {}; Object.keys(obj(o.sel)).forEach(function (k) { if (Array.isArray(o.sel[k])) s[k] = o.sel[k].filter(function (x) { return typeof x === 'number' && x >= 0 && x < 40; }).slice(0, 40); }); state.sel = s;
    var l = {}; Object.keys(obj(o.lk)).forEach(function (k) { if (typeof o.lk[k] === 'number') l[k] = o.lk[k]; }); state.lk = l;
    var add = obj(o.add), qty = obj(o.qty);
    $$('input[data-add]').forEach(function (i) { var n = i.getAttribute('data-add'); if (n in add) { i.checked = !!add[n]; i.removeAttribute('data-was'); } });
    $$('[data-qty]').forEach(function (q) { var n = q.getAttribute('data-add'); if (n in qty) setQty(q, Math.max(0, Math.min(+q.getAttribute('data-max') || 10, +qty[n] || 0))); });
    return true;
  }

  /* ---- themes ---- */
  function setTheme(k) {
    if (!THEMES[k]) return;
    var changed = k !== state.theme;
    state.theme = k;
    if (changed) PV.pos = null;
    d.documentElement.setAttribute('data-theme', k);
    $$('[data-t]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === k ? 'true' : 'false'); });
    $$('[data-t-add]').forEach(function (b) { b.innerHTML = THEMES[k].custom ? 'Custom theme added <i aria-hidden="true">✓</i>' : 'Add a custom theme'; b.classList.toggle('w', !!THEMES[k].custom); b.classList.toggle('l', !THEMES[k].custom); });
    $$('[data-t-img]').forEach(function (i) { i.src = AB + 'img/t-' + k + '.webp?v=' + IMGV; i.alt = THEMES[k].custom ? 'A custom theme: your own layout, type and colours' : THEMES[k].name + ' theme, shown with the demo studio'; });
    $$('[data-t-phone]').forEach(function (i) { i.src = AB + 'img/p-' + k + '.webp?v=' + IMGV; i.alt = (THEMES[k].custom ? 'A custom theme' : THEMES[k].name + ' theme') + ' on a phone'; });
    $$('[data-t-name]').forEach(function (e) { e.textContent = THEMES[k].name; });
    $$('[data-t-note]').forEach(function (e) { e.textContent = THEMES[k].note; });
    $$('[data-t-link]').forEach(function (a) { if (DEMOS[k]) { a.href = DEMOS[k]; a.hidden = false; } else a.hidden = true; });
    var sel = $('#ef-theme'); if (sel && sel.value !== 'unsure') sel.value = k;
    var cz = $('input[data-add="Theme customisation"]');
    if (cz) {                                   /* a custom theme already covers customising one: the two are never charged together */
      if (THEMES[k].custom) { if (!cz.disabled) { cz.setAttribute('data-was', cz.checked ? '1' : ''); cz.checked = false; cz.disabled = true; } }
      else if (cz.disabled) { cz.disabled = false; cz.checked = cz.getAttribute('data-was') === '1'; }
      var lab = cz.closest('.tog'); if (lab) { lab.classList.toggle('off', !!THEMES[k].custom); var sm = $('small', lab); if (sm) { if (!sm.getAttribute('data-txt')) sm.setAttribute('data-txt', sm.textContent); sm.textContent = THEMES[k].custom ? 'Included in your custom theme' : sm.getAttribute('data-txt'); } }
    }
    var show = $('[data-show]');
    if (show && changed) { show.classList.toggle('cus', !!THEMES[k].custom); if (!CALM) { show.classList.remove('sw'); void show.offsetWidth; show.classList.add('sw'); } }
    if (show) show.classList.toggle('cus', !!THEMES[k].custom);
    themeFrames();
    calc();
  }
  /* The other themes' pictures load once this part of the page comes near, so a tap on a chip never shows an empty frame. */
  var preloaded = false;
  function preloadThemes() {
    if (preloaded || LITE) return; preloaded = true;
    var pre = wide() ? 't-' : 'p-';
    Object.keys(THEMES).forEach(function (k) { if (k !== state.theme) { var im = new Image(); im.decoding = 'async'; im.src = AB + 'img/' + pre + k + '.webp?v=' + IMGV; } });
  }

  /* ---- live theme previews: the real theme sites, scrolled together ----
     Desktop: the desktop frame first, then the phone frame once that one has drawn (never two whole sites starting at once).
     Phones: one frame, the phone or the desktop view (a switch under the preview); it opens at the place the other was.
     Each theme page carries preview-sync.js, which reports its scroll ('pos') and follows ours ('go'). */
  var tlive = { near: false, want: !LITE && wide() };
  var PV = { pos: null, quiet: { desk: 0, phone: 0 } };
  function frameOf(kind) { var box = $('[data-t-frame="' + kind + '"]'); return box && $('iframe', box); }
  function originOf(u) { try { return new URL(u, location.href).origin; } catch (e) { return ''; } }
  function post(f, m) { var o = originOf(f.src); if (!o || o === 'null' || !f.contentWindow) return; try { f.contentWindow.postMessage(m, o); } catch (e) { /* the frame went away */ } }
  function fit(kind) {
    var box = $('[data-t-frame="' + kind + '"]'), f = box && $('iframe', box); if (!f) return;
    var W = kind === 'desk' ? 1280 : 390, sc = box.clientWidth / W;
    f.style.width = W + 'px'; f.style.height = Math.ceil(box.clientHeight / sc) + 'px'; f.style.transform = 'scale(' + sc + ')';
  }
  var tseq = 0;
  function makeFrame(kind, url, then) {
    var box = $('[data-t-frame="' + kind + '"]'); if (!box) return;
    var f = d.createElement('iframe');
    f.setAttribute('data-k', state.theme); f.title = THEMES[state.theme].name + ' theme, running live (' + (kind === 'desk' ? 'desktop' : 'phone') + ' size)';
    f.onload = function () {
      post(f, { ps: 'hello', id: kind }); post(f, { ps: 'cfg', contain: wide() });
      if (PV.pos) { PV.quiet[kind] = Date.now() + 600; post(f, { ps: 'go', sec: PV.pos.sec, p: PV.pos.p, y: PV.pos.y }); }
      setTimeout(function () { if (f.parentNode === box) { box.classList.add('on'); hint(); if (then) then(); } }, 600);
    };
    box.classList.remove('on'); box.textContent = ''; f.src = url; box.appendChild(f); fit(kind);   /* src first: no early load event from about:blank */
  }
  function themeFrames() {
    var show = $('[data-show]'); if (!show) return;
    var url = DEMOS[state.theme], go = tlive.near && tlive.want && !!url, seq = ++tseq, need = [];
    ['desk', 'phone'].forEach(function (kind) {
      var box = $('[data-t-frame="' + kind + '"]'); if (!box) return;
      var seen = box.parentNode.offsetParent !== null && box.clientWidth > 0;
      if (!go || !seen) { box.textContent = ''; box.classList.remove('on'); return; }
      var cur = $('iframe', box); if (cur && cur.getAttribute('data-k') === state.theme) { fit(kind); return; }
      box.textContent = ''; box.classList.remove('on'); need.push(kind);
    });
    if (need.length) {
      var next = need[1];
      makeFrame(need[0], url, next ? function () {
        var go2 = function () { if (seq === tseq && tlive.near) makeFrame(next, url); };
        if (w.requestIdleCallback) requestIdleCallback(go2, { timeout: 1500 }); else setTimeout(go2, 600);
      } : null);
    }
    $$('[data-t-live]').forEach(function (b) { b.hidden = !go; });
    $$('[data-t-try]').forEach(function (b) { b.hidden = !url || go; });
    hint();
  }
  function hint() {
    var on = $$('.tf.on').length, el = $('[data-t-hint]'); if (!el) return;
    el.hidden = !on || (wide() && on < 2);
    var t = wide() ? 'Scroll either one. The other follows.' : 'Switch between phone and desktop: it opens where you are.';
    var s = $('span', el); if (s && s.textContent !== t) s.textContent = t;
  }
  w.addEventListener('message', function (e) {
    var m = e.data; if (!m || typeof m !== 'object' || m.ps !== 'pos') return;
    var kind = ['desk', 'phone'].filter(function (k) { var f = frameOf(k); return f && f.contentWindow === e.source; })[0];
    if (!kind || e.origin !== originOf(frameOf(kind).src)) return;
    if (Date.now() < PV.quiet[kind]) return;            // the scroll we just caused there, not the visitor's
    PV.pos = { sec: String(m.sec || ''), p: +m.p || 0, y: +m.y || 0 };
    var other = kind === 'desk' ? 'phone' : 'desk', of = frameOf(other);
    if (of && of.parentNode.classList.contains('on')) { PV.quiet[other] = Date.now() + 400; post(of, { ps: 'go', sec: PV.pos.sec, p: PV.pos.p, y: PV.pos.y }); }
  });
  (function () {
    var show = $('[data-show]'); if (!show) return;
    if ('IntersectionObserver' in w) {
      var dwell = 0;                             /* the live previews start only once the frames have been on screen for a moment */
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          clearTimeout(dwell);
          if (e.isIntersecting) { preloadThemes(); dwell = setTimeout(function () { tlive.near = true; themeFrames(); }, 450); }
        });
      }, { threshold: 0.25 }).observe(show);
      new IntersectionObserver(function (es) {    /* far away (more than a screen off): the sites stop and their memory is freed */
        es.forEach(function (e) { if (!e.isIntersecting && tlive.near) { clearTimeout(dwell); tlive.near = false; themeFrames(); } });
      }, { rootMargin: '120% 0px 120% 0px' }).observe(show);
    }
    var rt, lastW = w.innerWidth; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (w.innerWidth !== lastW) { lastW = w.innerWidth; if (wide() && !LITE) tlive.want = true; } themeFrames(); }, 150); });
  })();

  /* ---- the stage ---- */
  function setStage(name) {
    var r = byName(name); if (!r) return;
    state.stage = name;
    var k = state.lk[name] || 0;
    $$('[data-stage-img]').forEach(function (i) { var s = r.lookList.length ? lookStill(r, k) : r.big; if (i.src !== s) i.src = s; i.setAttribute('data-fb', r.pic); i.alt = r.name + ', shown from above'; });
    $$('[data-stage-name]').forEach(function (e) { e.textContent = r.short; });
    $$('[data-stage-line]').forEach(function (e) { e.textContent = r.one ? 'One look now · more looks coming' : r.looks ? r.looks + ' looks, day and night' : r.line; });
    $$('[data-stage]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-stage') === name ? 'true' : 'false'); });
    var bar = $('[data-stage-lookbar]'), box = $('[data-stage-looks]');
    if (bar && box) {
      var ok = state.lib && r.lookList.length > 1 && !!r.still;
      bar.hidden = !ok;
      box.innerHTML = ok ? r.lookList.map(function (l, i) {
        return '<button type="button" data-slook="' + i + '" aria-label="' + esc(l[0]) + '" title="' + esc(l[0]) + '" aria-pressed="' + (i === k) + '" style="' + dotStyle(l) + '"></button>';
      }).join('') : '';
      $$('[data-stage-lookname]').forEach(function (e) { e.textContent = ok ? r.lookList[k][0] : ''; });
    }
    $$('[data-v3d-stage]').forEach(function (b) { b.hidden = !r.open; b.setAttribute('aria-label', 'View the ' + r.short.toLowerCase() + ' in 3D, full screen'); });
  }
  /* Which look a room is shown in: one position per room, shared by the hero, the room's tile, the cart and the viewer. */
  function setLook(name, k) {
    var r = byName(name); if (!r || !r.lookList.length) return;
    k = (k + r.lookList.length) % r.lookList.length; state.lk[name] = k;
    var src = lookStill(r, k);
    $$('[data-card]').forEach(function (c) { if (c.getAttribute('data-card') === name) swapImg($('img', c), src, r.pic); });
    if (state.stage === name) {
      $$('[data-slook]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-slook') === k ? 'true' : 'false'); });
      $$('[data-stage-lookname]').forEach(function (e) { e.textContent = r.lookList[k][0]; });
      swapImg($('[data-stage-img]'), src, r.pic);
    }
    if (VW.open && VW.name === name) vwLook();
    calc();
  }
  /* The looks a room goes on the site with. One is in the price; each one after it adds perLook(). */
  function lookLine(r) {
    var a = selOf(r), n = r.lookList.length;
    return a.length < 2 ? '<b>' + esc(r.lookList[a[0]][0]) + '</b><i>in the price</i>' : '<b>' + (a.length === n ? 'All ' + n : a.length) + ' looks</b><i>+' + money(looksCost(r)) + '</i>';
  }
  function richHint(r) {
    var a = selOf(r), n = r.lookList.length;
    return a.length < 2 ? 'On your site: <b>' + esc(r.lookList[a[0]][0]) + '</b>. Tap a colour to change it.' :
      '<b>' + (a.length === n ? 'All ' + n : a.length + ' of ' + n) + ' looks live</b>. Tap a colour to hide or show it; the price stays the same.';
  }
  function addLabels() {
    var m = pickedRooms().length;
    $$('[data-addl]').forEach(function (b) { var n = b.getAttribute('data-room'), r = byName(n); if (!r) return;
      b.innerHTML = state.picked[n] ? '<span class="tk" aria-hidden="true">✓</span> Added' : '+ Add · ' + money(sitePrice(m + 1) - sitePrice(m) + looksCost(r, m)); b.title = state.picked[n] ? 'Remove from your scope' : 'Add to your scope'; });
    $$('.room.rich[data-card]').forEach(function (c) { var r = byName(c.getAttribute('data-card')); if (!r) return;
      $$('[data-capl]', c).forEach(function (e) { var p = posOf(r); e.textContent = plain(stepOf(p) + capAt(p)) + ' · +' + plain(capAt(p)); }); $$('[data-onel]', c).forEach(function (e) { var p = posOf(r); e.textContent = plain(stepOf(p)); });
      $$('[data-rhint]', c).forEach(function (e) { e.innerHTML = richHint(r); }); });
  }
  function paintCard(name) {
    var r = byName(name); if (!r) return; var a = selOf(r);
    $$('[data-card]').forEach(function (c) {
      if (c.getAttribute('data-card') !== name) return;
      $$('[data-pl]', c).forEach(function (b) { b.setAttribute('aria-pressed', a.indexOf(+b.getAttribute('data-pl')) >= 0 ? 'true' : 'false'); });
      $$('[data-lkline]', c).forEach(function (e) { e.innerHTML = lookLine(r); });
      $$('[data-rmode]', c).forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-rmode') === 'full') === (a.length > 1) ? 'true' : 'false'); });
      $$('[data-rhint]', c).forEach(function (e) { e.innerHTML = richHint(r); });
      $$('[data-all]', c).forEach(function (b) { b.textContent = a.length === r.lookList.length ? 'Just one' : 'All ' + r.lookList.length; });
    });
  }
  function pickLook(name, k) {
    var r = byName(name); if (!r) return; var a = selOf(r).slice(), at = a.indexOf(k), show = k;
    if (at < 0) a.push(k); else if (a.length > 1) { a.splice(at, 1); show = a[a.length - 1]; }
    state.sel[name] = a; paintCard(name); setLook(name, show);
  }
  function allLooks(name) {
    var r = byName(name); if (!r) return; var n = r.lookList.length, a = selOf(r);
    state.sel[name] = a.length === n ? [state.lk[name] || 0] : r.lookList.map(function (l, i) { return i; });
    paintCard(name); calc();
  }
  function setPicked(name, on) { state.picked[name] = !!on; if (!on) delete state.picked[name]; calc(); }

  /* ---- the price ---- */
  function addOnList() {
    var out = [];
    $$('input[data-add]').forEach(function (i) {
      out.push({ kind: 'tog', name: i.getAttribute('data-add'), price: +i.getAttribute('data-price'), from: i.hasAttribute('data-from'), on: i.checked, off: i.disabled });
    });
    $$('[data-qty]').forEach(function (q) {
      out.push({ kind: 'qty', name: q.getAttribute('data-add'), price: +q.getAttribute('data-price'), n: +q.getAttribute('data-n') || 0, max: +q.getAttribute('data-max') || 10, on: (+q.getAttribute('data-n') || 0) > 0 });
    });
    return out;
  }
  function calc() {
    var picked = pickedRooms();
    var m = picked.length, lines = [], total = sitePrice(m), from = false;
    var th = THEMES[state.theme];
    lines.push([(th.custom ? 'Site' : th.name + ' theme') + ', ' + roomWords(m), sitePrice(m), false]);
    if (th.custom) { lines.push(['Custom theme, designed for you', CUSTOM_THEME, false, 'theme']); total += CUSTOM_THEME; }
    $$('input[data-add]:checked').forEach(function (i) {
      var p = +i.getAttribute('data-price'), f = i.hasAttribute('data-from');
      if (f) from = true;
      lines.push([i.getAttribute('data-add'), p, f]); total += p;
    });
    $$('[data-qty]').forEach(function (q) {
      var n = +q.getAttribute('data-n') || 0, p = +q.getAttribute('data-price');
      if (n) { lines.push([q.getAttribute('data-add') + (n > 1 ? 's' : '') + ' × ' + n, n * p, false]); total += n * p; }
    });
    var lk = 0, lr = 0; picked.forEach(function (r, i) { var c = looksCost(r, i); if (c) { lk += c; lr++; } });
    if (lk) { lines.splice(1, 0, ['Live looks on ' + lr + ' room' + (lr > 1 ? 's' : ''), lk, false]); total += lk; }
    if (ITEM) {
      var rl = picked.map(function (r, i) { var x = looksCost(r, i);
        return [r.short + ' · ' + modeWords(r), stepOf(i) + x, false, 'room', money(stepOf(i) + x)]; });
      lines = [[(th.custom ? 'Site' : th.name + ' theme'), sitePrice(0), false]].concat(rl, lines.slice(1).filter(function (l) { return !/^Live looks on/.test(l[0]); }));
    }
    var pre = from ? 'from ' : '';
    var extras = addOnList().filter(function (a) { return a.on; }).length;
    last = { lines: lines, total: total, from: from, extras: extras, rooms: picked.map(function (r) { return r.short; }),
      roomsFull: picked.map(function (r) { var n = r.lookList.length, a = lookNames(r); return r.short + (n > 1 ? (a.length === n ? ' (all ' + n + ' looks)' : ' (' + a.join(', ') + ')') : ''); }),
      roomsSay: picked.map(function (r) { var n = r.lookList.length, a = lookNames(r); if (ITEM) return r.short + ': ' + (n > 1 && a.length > 1 ? 'full configurator, ' + (a.length === n ? 'all ' + n : a.length) + ' looks' : n > 1 ? 'one look, ' + lc(a[0]) : 'one look');
        return r.short + (n > 1 ? (a.length === n ? ' with all ' + n + ' looks' : ' in ' + and(a)) : ''); }) };
    $$('[data-out=lines]').forEach(function (ul) {
      ul.innerHTML = lines.map(function (l) { return '<li><span>' + esc(l[0]) + '</span><b>' + (l[2] ? 'from ' : '') + (l[4] || money(l[1])) + '</b></li>'; }).join('');
    });
    $$('[data-out=roomlist]').forEach(function (e) { e.textContent = m ? last.roomsFull.join(', ') : 'none yet'; });
    $$('[data-out=count]').forEach(function (e) { e.textContent = countWords(); });
    cart();
    tween('total', total, function (v) {
      $$('[data-out=total]').forEach(function (e) { e.innerHTML = (from ? '<span class="fr">from </span>' : '') + money(v); });
      $$('[data-out=half]').forEach(function (e) { e.innerHTML = pre + money(Math.round(v / 2)); });
    });
    $$('[data-rung]').forEach(function (e) { e.classList.toggle('on', +e.getAttribute('data-rung') === Math.min(m, 4)); });
    $$('[data-room]').forEach(function (b) {
      var on = !!state.picked[b.getAttribute('data-room')], c = b.closest('.room');
      b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = on ? 'Added to your scope' : 'Add to your scope'; if (c) c.classList.toggle('on', on);
    });
    addLabels();
    $$('[data-mini-img]').forEach(function (i) { var src = AB + 'img/t-' + state.theme + '.webp?v=' + IMGV; if (i.getAttribute('src') !== src) i.src = src; });
    $$('[data-mini-name]').forEach(function (e) { e.textContent = th.name; });
    $$('[data-mini-rooms]').forEach(function (box) {
      var had = (box.getAttribute('data-names') || '').split('|');
      box.innerHTML = picked.slice(0, 5).map(function (r) { return '<span' + (had.indexOf(r.name) < 0 ? ' class="new"' : '') + ' data-mr="' + esc(r.name) + '"><img src="' + esc(lookStill(r, state.lk[r.name] || 0)) + '" alt=""></span>'; }).join('') + (picked.length > 5 ? '<em>+' + (picked.length - 5) + '</em>' : '');
      box.setAttribute('data-names', picked.map(function (r) { return r.name; }).join('|'));
    });
    if (VW.open) vwAdd();
    redraft();
    save();
    if (typeof cbWhy !== 'undefined' && cbWhy) cbarSync();
    d.dispatchEvent(new Event('scope:change'));   /* other layouts of the room picker (lite/rv.js) redraw on this */
  }
  function countWords() {
    var m = pickedRooms().length, x = last.extras || 0;
    return (m ? plural(m, '3D room') : 'No 3D rooms') + (THEMES[state.theme].custom ? ' · custom theme' : '') + (x ? ' · ' + plural(x, 'extra') : '');
  }

  /* ---- the cart: the same state drawn in three places (beside the rooms, in the final band, and in the phone sheet) ---- */
  var undoSnap = null, undoT = 0, moreOpen = {};
  function cartHTML(where) {
    var th = THEMES[state.theme], picked = pickedRooms(), m = picked.length, h = '';
    var shownTotal = tw.total ? tw.total.v : last.total;
    h += '<div class="c-h"><h4 tabindex="-1" data-ck="head">Your scope</h4><span class="c-n">' + esc(countWords()) + '</span>' +
      '<button type="button" class="c-e" data-c-empty data-ck="empty">Start over</button></div>';
    if (undoSnap) h += '<div class="c-undo" role="status"><span>Cart emptied.</span><button type="button" data-c-undo data-ck="undo">Undo</button></div>';
    h += '<div class="c-site"><div class="c-r"><span><b>' + (th.custom ? 'Your site' : esc(th.name) + ' theme') + '</b><small>' + (m ? 'With ' + roomWords(m) + '. The first room includes setting up 3D on your site.' : 'Every page, the form, hosting set-up') + '</small></span><b class="c-p">' + money(sitePrice(m)) + '</b></div>' +
      '<div class="c-th" role="group" aria-label="Theme">' + Object.keys(THEMES).map(function (k) {
        return '<button type="button" data-t="' + k + '" data-ck="t-' + k + '" aria-pressed="' + (k === state.theme) + '"' + (THEMES[k].custom ? ' class="cu"' : '') + '><i style="' + THEMES[k].sw + '"></i>' + (THEMES[k].custom ? 'Custom' : esc(THEMES[k].name)) + '</button>';
      }).join('') + '</div>';
    if (th.custom) h += '<div class="c-r c-x"><span>Custom theme, designed for you</span><b class="c-p">+' + money(CUSTOM_THEME) + '</b></div>';
    h += '</div>';
    h += '<div class="c-sec"><div class="c-st"><span>3D rooms</span><a href="#build" data-ck="addroom" data-sheet-go>' + (m ? '+ Add a room' : '+ Pick rooms') + '</a></div>';
    if (!m) h += '<p class="c-none">None yet. The site works without them; each room makes it turn in 3D.</p>';
    picked.forEach(function (r, ri) {
      var a = selOf(r), n = r.lookList.length, extra = Math.max(0, a.length - 1), key = 'r' + ri;
      var sub = ITEM ? (n > 1 && a.length > 1 ? 'Configurator · ' + a.length + ' looks, visitors switch them' : '1 look' + (n > 1 ? ' · ' + esc(r.lookList[a[0]][0]) : '')) : n > 1 ? (a.length === 1 ? esc(r.lookList[a[0]][0]) + ' · tap dots to add looks' : (a.length === n ? 'All ' + n : a.length) + ' looks · visitors switch them') : r.one ? 'One look · more looks coming' : 'As shown in the library';
      h += '<div class="c-room" data-card="' + esc(r.name) + '"><img src="' + esc(lookStill(r, state.lk[r.name] || 0)) + '" data-fb="' + esc(r.pic) + '" alt="" width="72" height="54"><div class="c-rm">' +
        '<div class="c-r"><span><b>' + esc(r.short) + '</b><small>' + sub + '</small></span><b class="c-p">' + (ITEM ? money(stepOf(ri) + looksCost(r, ri)) : extra ? '+' + money(looksCost(r, ri)) : '') + '</b></div>';
      if (n > 1) h += '<div class="dots" role="group" aria-label="Looks for the ' + esc(r.short.toLowerCase()) + ' on your site">' + r.lookList.map(function (l, i) {
        return '<button type="button" data-pl="' + i + '" data-ck="' + key + 'l' + i + '" aria-label="' + esc(l[0]) + '" title="' + esc(l[0]) + (i ? ' (an extra look)' : '') + '" aria-pressed="' + (a.indexOf(i) >= 0) + '" style="' + dotStyle(l) + '"></button>';
      }).join('') + '</div>';
      h += '<div class="c-ra">' + (r.open ? '<button type="button" data-v3d="' + esc(r.name) + '" data-ck="' + key + 'v">View in 3D</button>' : '') +
        '<button type="button" data-c-rm="' + esc(r.name) + '" data-ck="' + key + 'x" aria-label="Remove the ' + esc(r.short.toLowerCase()) + '">Remove</button></div></div></div>';
    });
    h += '</div>';
    var adds = addOnList(), on = adds.filter(function (a) { return a.on; }), off = adds.filter(function (a) { return !a.on && !a.off; });
    h += '<div class="c-sec"><div class="c-st"><span>Extras</span></div>';
    if (!on.length) h += '<p class="c-none">None. Add any of them now or later.</p>';
    on.forEach(function (a, i) {
      var key = 'a' + i + (a.kind === 'qty' ? 'q' : 't');
      h += '<div class="c-ad"><span><b>' + esc(a.name) + (a.kind === 'qty' && a.n > 1 ? 's' : '') + '</b><small>' + (a.kind === 'qty' ? money(a.price) + ' each' : a.from ? 'Quoted from ' + money(a.price) : 'One-time') + '</small></span>' +
        (a.kind === 'qty' ? '<span class="qty on"><button type="button" data-c-q="' + esc(a.name) + '" data-d="-1" data-ck="' + key + '-" aria-label="One fewer">−</button><output>' + a.n + '</output><button type="button" data-c-q="' + esc(a.name) + '" data-d="1" data-ck="' + key + '+" aria-label="One more"' + (a.n >= a.max ? ' disabled' : '') + '>+</button></span>'
          : '<button type="button" class="c-x" data-c-add="' + esc(a.name) + '" data-ck="' + key + '" aria-label="Remove ' + esc(lc(a.name)) + '">×</button>') +
        '<b class="c-p">' + (a.from ? '<small>from </small>' : '') + money(a.kind === 'qty' ? a.n * a.price : a.price) + '</b></div>';
    });
    if (off.length) {
      h += '<details class="c-more" data-more="' + where + '"' + (moreOpen[where] ? ' open' : '') + '><summary data-ck="more">+ Add extras <span>' + off.length + '</span></summary><div>' + off.map(function (a, i) {
        return '<button type="button" ' + (a.kind === 'qty' ? 'data-c-q="' + esc(a.name) + '" data-d="1"' : 'data-c-add="' + esc(a.name) + '"') + ' data-ck="m' + i + '"><span>' + esc(a.name) + '</span><b>' + (a.from ? 'from ' : '') + money(a.price) + (a.kind === 'qty' ? ' each' : '') + '</b></button>';
      }).join('') + '</div></details>';
    }
    h += '</div>';
    h += '<div class="c-tot"><div class="tot" data-out="total">' + (last.from ? '<span class="fr">from </span>' : '') + money(shownTotal) + '</div>' +
      '<div class="sub">One-time. <b data-out="half">' + (last.from ? 'from ' : '') + money(Math.round(shownTotal / 2)) + '</b> to start, the rest before it goes live.</div></div>' +
      '<a class="pill w" href="#enquiry" data-ck="send" data-sheet-go>' + (w.CART_CTA || 'Send this as an enquiry') + '</a>' +
      '<small class="c-fine">No payment here. It only writes your message. Kept on this device.</small>';
    return h;
  }
  function cart() {
    var ae = d.activeElement, host = ae && ae.closest ? ae.closest('[data-cart]') : null, keep = host ? [host.getAttribute('data-cart'), ae.getAttribute('data-ck')] : null;
    $$('[data-cart]').forEach(function (box) { box.innerHTML = cartHTML(box.getAttribute('data-cart')); });
    if (keep) {
      var box = $('[data-cart="' + keep[0] + '"]'), el = keep[1] && box && $('[data-ck="' + keep[1] + '"]', box);
      (el || (box && $('[data-ck="head"]', box)) || d.body).focus({ preventScroll: true });
    }
  }
  function emptyCart() {
    undoSnap = snapshot();
    state.picked = {}; state.sel = {};
    $$('input[data-add]').forEach(function (i) { i.checked = false; i.removeAttribute('data-was'); });
    $$('[data-qty]').forEach(function (q) { setQty(q, 0); });
    clearTimeout(undoT); undoT = setTimeout(function () { undoSnap = null; cart(); }, 9000);
    setTheme('studio');
  }
  function undoEmpty() {
    if (!undoSnap) return; var s = undoSnap; undoSnap = null; clearTimeout(undoT);
    restore(s); setTheme(state.theme);
  }
  d.addEventListener('toggle', function (e) { var t = e.target; if (t && t.matches && t.matches('details[data-more]')) moreOpen[t.getAttribute('data-more')] = t.open; }, true);

  function render() {
    ALL = rooms();
    var live = ALL.filter(function (r) { return r.live; }), soon = ALL.filter(function (r) { return !r.live; });
    function tile(r, rich) {
      if (rich) return richTile(r);
      var sub = r.one ? 'One look now · more looks coming' : /looks:/i.test(r.line) ? r.line : r.looks ? r.looks + ' looks, day and night' : r.line;
      var n = r.lookList.length, k = state.lk[r.name] || 0, on = !!state.picked[r.name], a = selOf(r);
      var mode = n > 1 ? '<div class="mode"><div class="dots" role="group" aria-label="Looks for ' + esc(r.short) + ' on your site">' + r.lookList.map(function (l, i) {
        return '<button type="button" data-pl="' + i + '" aria-label="' + esc(l[0]) + '" title="' + esc(l[0]) + '" aria-pressed="' + (a.indexOf(i) >= 0) + '" style="' + dotStyle(l) + '"></button>';
      }).join('') + '</div><div class="lkline"><span data-lkline>' + lookLine(r) + '</span><button type="button" data-all>' + (a.length === n ? 'Just one' : 'All ' + n) + '</button></div></div>' :
        r.one ? '<div class="mode one"><span class="lkone"><b>One look</b><i>in the price</i></span><span class="lksoon">More looks coming</span></div>' : '';
      var v3d = r.open ? '<button class="v3d" type="button" data-v3d="' + esc(r.name) + '" aria-label="View the ' + esc(r.short.toLowerCase()) + ' in 3D, full screen"><i aria-hidden="true">⤢</i>3D</button>' : '';
      return '<div class="room' + (on ? ' on' : '') + '" data-card="' + esc(r.name) + '"><button class="rb" type="button" data-room="' + esc(r.name) + '" aria-pressed="' + on + '" title="' + (on ? 'Added to your scope' : 'Add to your scope') + '"><img src="' + esc(lookStill(r, k)) + '" data-fb="' + esc(r.pic) + '" alt="" loading="lazy" width="700" height="525"><span class="tx"><b>' + esc(r.short) + '</b><small>' + esc(sub) + '</small></span><u></u></button>' + v3d + mode + '</div>';
    }
    function richTile(r) {
      var n = r.lookList.length, k = state.lk[r.name] || 0, on = !!state.picked[r.name], a = selOf(r);
      var g = (w.GROUPS && w.GROUPS.length ? w.GROUPS : GROUPS_FALLBACK).filter(function (x) { return x.id === r.group; })[0];
      var desc = r.line.replace(/^\w+ looks(, day and night)?:?\s*/i, ''); desc = desc ? desc.charAt(0).toUpperCase() + desc.slice(1) : r.name !== r.short ? r.name : '';
      var meta = n > 1 ? '<span class="sw" aria-hidden="true">' + r.lookList.map(function (l) { return '<i style="' + dotStyle(l) + '"></i>'; }).join('') + '</span><span>' + n + ' looks, day and night</span>' :
        '<span>One look now · more looks coming</span>';
      var mode = n > 1 ? '<div class="mode"><div class="rseg" role="group" aria-label="How the ' + esc(r.short.toLowerCase()) + ' goes on your site">' +
        '<button type="button" data-rmode="one" aria-pressed="' + (a.length < 2) + '"><b>Single look</b><small data-onel></small></button>' +
        '<button type="button" data-rmode="full" aria-pressed="' + (a.length > 1) + '"><b>Full configurator</b><small data-capl></small></button></div>' +
        '<div class="dots" role="group" aria-label="Looks for ' + esc(r.short) + ' on your site">' + r.lookList.map(function (l, i) {
        return '<button type="button" data-pl="' + i + '" aria-label="' + esc(l[0]) + '" title="' + esc(l[0]) + '" aria-pressed="' + (a.indexOf(i) >= 0) + '" style="' + dotStyle(l) + '"></button>';
      }).join('') + '</div><p class="rhint" data-rhint>' + richHint(r) + '</p></div>' : '';
      return '<div class="room rich' + (on ? ' on' : '') + '" data-card="' + esc(r.name) + '"><button class="rb" type="button" data-room="' + esc(r.name) + '" aria-pressed="' + on + '"><img src="' + esc(lookStill(r, k)) + '" data-fb="' + esc(r.pic) + '" alt="" loading="lazy" width="700" height="525">' +
        '<span class="tx">' + (g ? '<em>' + esc(g.name) + '</em>' : '') + '<b>' + esc(r.short) + '</b><small>' + esc(desc) + '</small></span></button>' +
        '<p class="rmeta">' + meta + '</p>' + mode +
        '<div class="racts"><button class="pill s add" type="button" data-room="' + esc(r.name) + '" aria-pressed="' + on + '" data-addl></button>' +
        (r.open ? '<button class="pill l s" type="button" data-v3d="' + esc(r.name) + '" aria-label="View the ' + esc(r.short.toLowerCase()) + ' in 3D, full screen">View in 3D <i aria-hidden="true">⤢</i></button>' : '') + '</div></div>';
    }
    $$('[data-rooms]').forEach(function (el) {
      var rich = el.hasAttribute('data-rich');
      var gs = (w.GROUPS && w.GROUPS.length ? w.GROUPS : GROUPS_FALLBACK).filter(function (g) { return live.some(function (r) { return r.group === g.id; }); });
      if (!state.grp || (state.grp !== 'all' && !gs.some(function (g) { return g.id === state.grp; }))) state.grp = 'all';
      function chip(id, name, n) { return '<button type="button" data-grp="' + esc(id) + '" aria-pressed="' + (state.grp === id) + '">' + esc(name) + ' <span>' + n + '</span></button>'; }
      var chips = gs.length > 1 ? '<div class="chips" role="group" aria-label="Kind of room">' + chip('all', 'All', live.length) +
        gs.map(function (g) { return chip(g.id, g.name, live.filter(function (r) { return r.group === g.id; }).length); }).join('') + '</div>' : '';
      var shown = state.grp === 'all' ? live : live.filter(function (r) { return r.group === state.grp; });
      el.innerHTML = chips + '<div class="rooms' + (rich ? ' rich' : '') + '">' + shown.map(function (r) { return tile(r, rich); }).join('') + '</div>'; addLabels();
    });
    $$('[data-soon]').forEach(function (el) {
      var away = soon.filter(function (r) { return r.status === 'away'; }), next = soon.filter(function (r) { return r.status !== 'away'; });
      var nm = function (a) { return esc(and(a.slice(0, 8).map(function (r) { return lc(r.short); }))); };
      el.innerHTML = (away.length ? '<b>Being finished:</b> ' + nm(away) + '. ' : '') + (next.length ? '<b>Coming next:</b> ' + nm(next) + '. ' : '') +
        (soon.length ? 'New rooms join the library as they are finished, and any of them can go on your site.' : '');
    });
    var railRooms = live;                          /* the rail under the hero room lists the same rooms as the picker */
    $$('[data-rail]').forEach(function (el) {
      el.innerHTML = railRooms.map(function (r) {
        return '<button type="button" data-stage="' + esc(r.name) + '" aria-label="Show the ' + esc(r.short.toLowerCase()) + '"><img src="' + esc(r.pic) + '" alt="" loading="lazy" width="700" height="525"><span>' + esc(r.short) + '</span></button>';
      }).join('');
    });
    if (!byName(state.stage) && railRooms[0]) state.stage = railRooms[0].name;
    if (state.stage) setStage(state.stage);
    calc();
    if (VW.open && VW.pending) { var p = VW.pending; VW.pending = ''; vwShow(p); }
  }
  /* A look picture the library no longer has falls back to the room's main picture. */
  d.addEventListener('error', function (e) {
    var im = e.target; if (!im || !im.getAttribute) return;
    var fb = im.getAttribute('data-fallback') || im.getAttribute('data-fb'); if (fb && im.getAttribute('src') !== fb) { im.removeAttribute('data-fallback'); im.removeAttribute('data-fb'); im.src = fb; }
  }, true);

  /* The scope, for other layouts of the room picker (lite/rv.js). Same rooms, prices and state as the cards above. */
  w.SCOPE = {
    rooms: function () { return ALL.filter(function (r) { return r.live; }); },
    has: function (n) { return !!state.picked[n]; },
    set: setPicked,
    setMany: function (names) { state.picked = {}; names.forEach(function (n) { state.picked[n] = true; }); calc(); },
    count: function () { return pickedRooms().length; },
    sitePrice: sitePrice, perLook: perLook, money: money, esc: esc,
    still: function (r) { return lookStill(r, state.lk[r.name] || 0); },
    lk: function (n) { return state.lk[n] || 0; }, sel: selOf,
    stepAt: function (i) { return stepOf(i); },
    looksCost: function (n) { var r = byName(n); return r ? looksCost(r) : 0; }, capOf: function (n) { var r = byName(n); return r ? capAt(posOf(r)) : 3000; }, pos: function (n) { var r = byName(n); return r ? posOf(r) : 0; },
    setSel: function (n, a) { state.sel[n] = a; paintCard(n); calc(); }, setLook: setLook, pickLook: pickLook, dot: dotStyle,
    last: function () { return last; }
  };

  /* ---- the full-screen 3D viewer ----
     Nothing 3D loads until it opens. While the room loads, the view falls into the black hole; one room at a time.
     It opens over the page with its own history entry, so Back (or Esc, or ×) closes it and returns to the same scroll spot. */
  var VW = { el: $('[data-vw]'), open: false, at: 0, name: '', y: 0, back: null, tok: 0, bh: null, pending: '', f: null, libFail: false };
  function vwRooms() { return ALL.filter(function (r) { return r.live && r.open; }); }
  function vwUrl(r) {
    var u = r.open, l = r.lookList[state.lk[r.name] || 0], id = l && lookId(l);
    if (u.indexOf('#') < 0) u += '#';
    if (id) u += (/#$/.test(u) ? '' : '&') + 'look=' + id;
    return u + (/#$/.test(u) ? '' : '&') + 'embed=1';
  }
  function vwLock(on) { d.documentElement.classList.toggle('vw-on', on); }
  function vwOpen(name, from) {
    if (!VW.el) return;
    if (!VW.open) {
      VW.y = w.scrollY; VW.back = from || d.activeElement; VW.open = true;
      try { history.pushState({ abbView: 1 }, ''); } catch (e) { /* no history: Esc and × still close it */ }
      closeSheet(true);
      VW.el.hidden = false; vwLock(true);
      if (!VW.bh && w.BH) VW.bh = w.BH.mount($('.vw-bh', VW.el), { scale: w.innerWidth < 760 ? .34 : .42, steps: w.innerWidth < 760 ? 100 : 150 });
      var fs = $('[data-vw-fs]', VW.el); if (fs) fs.hidden = !(VW.el.requestFullscreen || VW.el.webkitRequestFullscreen);
      requestAnimationFrame(function () { VW.el.classList.add('in'); });
      $('[data-vw-close]', VW.el).focus({ preventScroll: true });
    }
    if (!vwRooms().length) {
      VW.pending = name || 'Living room, seven looks';
      vwLoading(VW.libFail ? 'The 3D rooms could not load' : 'Reaching the 3D room library', VW.libFail ? 'Check your connection and try again in a moment.' : 'One moment');
      if (VW.bh && VW.bh.ok && !VW.libFail) VW.bh.fall(1800);
      return;
    }
    vwShow(name);
  }
  function vwLoading(t, s) {
    VW.el.classList.remove('ready'); VW.el.classList.add('loading');
    $('[data-vw-loadtxt]', VW.el).textContent = t; $('[data-vw-loadsub]', VW.el).textContent = s || '';
  }
  function vwShow(name, step) {
    var list = vwRooms(); if (!list.length) return;
    var i = 0; list.forEach(function (r, k) { if (r.name === name) i = k; });
    if (step) i = (VW.at + step + list.length) % list.length;
    var r = list[i]; VW.at = i; VW.name = r.name;
    var tok = ++VW.tok, box = $('[data-vw-frame]', VW.el);
    $('[data-vw-name]', VW.el).textContent = r.short;
    $$('[data-vw-step]', VW.el).forEach(function (b) { b.hidden = list.length < 2; });
    vwLooks(r); vwAdd();
    vwLoading('Opening the ' + r.short.toLowerCase(), 'Loading the 3D model');
    box.textContent = '';
    var f = d.createElement('iframe'); VW.f = f;
    f.title = r.short + ' in 3D'; f.setAttribute('allow', 'fullscreen; xr-spatial-tracking'); f.setAttribute('allowfullscreen', '');
    var loaded = new Promise(function (res) { f.onload = function () { res(true); }; setTimeout(function () { res(false); }, 15000); });
    var slow = setTimeout(function () { if (tok === VW.tok) $('[data-vw-loadsub]', VW.el).textContent = 'Still loading. Big rooms take a few seconds on a slow connection.'; }, 6500);
    f.src = vwUrl(r); box.appendChild(f);
    var fall = VW.bh && VW.bh.ok ? VW.bh.fall(step ? 1000 : 1500) : new Promise(function (res) { setTimeout(res, CALM ? 0 : 500); });
    Promise.all([fall, loaded]).then(function () {
      if (tok !== VW.tok || !VW.open) return;
      return (VW.bh && VW.bh.ok ? VW.bh.bloom(CALM ? 1 : 560) : Promise.resolve()).then(function () {
        if (tok !== VW.tok || !VW.open) return;
        clearTimeout(slow);
        setTimeout(function () { if (tok === VW.tok) { VW.el.classList.remove('loading'); VW.el.classList.add('ready'); setTimeout(function () { if (tok === VW.tok && VW.bh) VW.bh.stop(); }, 700); } }, 80);   // a frame later, so the iframe has drawn
      });
    });
  }
  function vwLooks(r) {
    var box = $('[data-vw-looks]', VW.el), wrap = box.parentNode, k = state.lk[r.name] || 0;
    wrap.hidden = r.lookList.length < 2;
    box.innerHTML = r.lookList.length < 2 ? '' : r.lookList.map(function (l, i) {
      return '<button type="button" data-vlook="' + i + '" aria-label="' + esc(l[0]) + '" title="' + esc(l[0]) + '" aria-pressed="' + (i === k) + '" style="' + dotStyle(l) + '"></button>';
    }).join('');
    $('[data-vw-look]', VW.el).textContent = r.lookList.length > 1 ? r.lookList[k][0] : r.one ? 'One look now · more looks coming' : '';
  }
  function vwLook() {                              /* a new look: the model changes in place (the address after # only), no reload */
    var r = byName(VW.name); if (!r) return;
    vwLooks(r);
    if (VW.f) { var u = vwUrl(r); try { VW.f.contentWindow.location.replace(u); } catch (e) { VW.f.src = u; } }
  }
  function vwAdd() {
    var r = byName(VW.name), b = $('[data-vw-add]', VW.el), p = $('[data-vw-price]', VW.el); if (!r || !b) return;
    var on = !!state.picked[r.name], m = pickedRooms().length;
    /* what adding this room would add: its place on the ladder, plus any extra looks already chosen for it */
    var add = sitePrice(m + 1) - sitePrice(m) + looksCost(r, m);
    b.innerHTML = on ? '<svg class="tk" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6l3.1 3.1L13 4.8"/></svg>Added to your scope' : '+ Add to your scope · ₹' + inr(add);
    b.classList.toggle('w', !on); b.classList.toggle('g', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var rm = $('[data-vw-rm]', VW.el); if (rm) rm.hidden = !on;
    p.innerHTML = 'Your total: ' + (last.from ? 'from ' : '') + money(last.total);
  }
  function vwClose(fromHistory) {
    if (!VW.open) return;
    VW.open = false; VW.tok++; VW.pending = '';
    if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) { /* already out */ } }
    $('[data-vw-frame]', VW.el).textContent = ''; VW.f = null;
    if (VW.bh) VW.bh.stop();
    VW.el.classList.remove('in', 'ready', 'loading'); VW.el.hidden = true; vwLock(false);
    w.scrollTo({ top: VW.y, behavior: 'instant' });
    if (VW.back && VW.back.focus && d.contains(VW.back)) VW.back.focus({ preventScroll: true });
    if (!fromHistory && history.state && history.state.abbView) history.back();
  }
  w.addEventListener('popstate', function () { if (VW.open) vwClose(true); });
  if (VW.el) {
    VW.el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); vwClose(); return; }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('.looks')) { vwShow('', e.key === 'ArrowLeft' ? -1 : 1); return; }
      if (e.key === 'Tab') {                        // keep the keyboard inside the viewer
        var f = $$('button:not([hidden]), iframe', VW.el).filter(function (x) { return x.offsetParent !== null || x.tagName === 'IFRAME'; });
        if (!f.length) return;
        if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---- the phone cart: a bar at the foot of the screen that opens into a sheet; it hands over to the cart in the final band ---- */
  var SH = $('[data-sheet]'), CB = $('[data-cbar]'), cbWhy = { past: false, end: false };
  function cbarSync() { if (CB) CB.hidden = wide() || !(last.total > 5000) || !cbWhy.past || cbWhy.end || (SH && !SH.hidden) || VW.open; }   /* only once something is in the scope */
  function openSheet() {
    if (!SH) return; SH.hidden = false; d.documentElement.classList.add('sh-on'); cbarSync();
    requestAnimationFrame(function () { SH.classList.add('in'); }); $('.sh-x', SH).focus({ preventScroll: true });
  }
  function closeSheet(quick) {
    if (!SH || SH.hidden) return; SH.classList.remove('in'); d.documentElement.classList.remove('sh-on');
    var done = function () { SH.hidden = true; cbarSync(); };
    if (quick || CALM) done(); else setTimeout(done, 260);
  }
  if (SH) SH.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSheet(); var o = $('[data-sheet-open]'); if (o) o.focus(); } });
  if ('IntersectionObserver' in w && CB) {
    var heroEl = $('#hero'), ends = $$('#final, #enquiry, .foot'), endSeen = {};
    if (heroEl) new IntersectionObserver(function (es) { cbWhy.past = !es[es.length - 1].isIntersecting && es[es.length - 1].boundingClientRect.top < 0; cbarSync(); }).observe(heroEl);
    var eo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { endSeen[e.target.id || 'foot'] = e.isIntersecting; });
      cbWhy.end = Object.keys(endSeen).some(function (k) { return endSeen[k]; }); cbarSync();
    }, { rootMargin: '0px 0px -30% 0px' });
    ends.forEach(function (x) { eo.observe(x); });
    w.addEventListener('resize', cbarSync);
  }

  /* ---- clicks ---- */
  d.addEventListener('click', function (e) {
    var tg = e.target;
    var v3 = tg.closest('[data-v3d]'); if (v3) { e.preventDefault(); vwOpen(v3.getAttribute('data-v3d'), v3); return; }
    if (tg.closest('[data-v3d-stage]')) { vwOpen(state.stage, tg.closest('[data-v3d-stage]')); return; }
    if (VW.open) {
      if (tg.closest('[data-vw-close]')) { vwClose(); return; }
      var vs = tg.closest('[data-vw-step]'); if (vs) { vwShow('', +vs.getAttribute('data-vw-step')); return; }
      var vl = tg.closest('[data-vlook]'); if (vl) { setLook(VW.name, +vl.getAttribute('data-vlook')); return; }
      if (tg.closest('[data-vw-add]')) {
        if (!state.picked[VW.name]) {
          setPicked(VW.name, true);
          if (!CALM) [$('[data-vw-add]', VW.el), $('[data-vw-price]', VW.el)].forEach(function (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); setTimeout(function () { e.classList.remove('pop'); }, 900); });
        }
        return;
      }
      var la = tg.closest('[data-lall]'); if (la) { var lr = la.closest('[data-lrooms]'); if (lr) lr.classList.add('all'); return; }   /* short version: all rooms */
      if (tg.closest('[data-vw-rm]')) { setPicked(VW.name, false); var ab = $('[data-vw-add]', VW.el); if (ab) ab.focus(); return; }
      if (tg.closest('[data-vw-fs]')) {
        var el = VW.el;
        if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        return;
      }
    }
    if (tg.closest('[data-sheet-open]')) { openSheet(); return; }
    if (tg.closest('[data-sheet-close]')) { closeSheet(); var o = $('[data-sheet-open]'); if (o && !CB.hidden) o.focus(); return; }
    if (tg.closest('[data-sheet-go]') && SH && !SH.hidden) closeSheet(true);       // then the link goes on to its place on the page
    var t = tg.closest('[data-t]');
    if (t) {
      setTheme(t.getAttribute('data-t'));
      var row = t.parentNode;                   /* phones: the chips are one scroll row; bring the picked one fully into view */
      if (row && row.scrollWidth > row.clientWidth + 2) {
        var dx = t.getBoundingClientRect().left - row.getBoundingClientRect().left - 20;
        if (row.scrollTo) row.scrollTo({ left: row.scrollLeft + dx, behavior: CALM ? 'auto' : 'smooth' }); else row.scrollLeft += dx;
      }
      return;
    }
    if (tg.closest('[data-c-empty]')) { emptyCart(); return; }
    if (tg.closest('[data-c-undo]')) { undoEmpty(); return; }
    var crm = tg.closest('[data-c-rm]'); if (crm) { setPicked(crm.getAttribute('data-c-rm'), false); return; }
    var cad = tg.closest('[data-c-add]');
    if (cad) { var inp = $$('input[data-add]').filter(function (i) { return i.getAttribute('data-add') === cad.getAttribute('data-c-add'); })[0]; if (inp && !inp.disabled) { inp.checked = !inp.checked; calc(); } return; }
    var cq = tg.closest('[data-c-q]');
    if (cq) { var qw = $$('[data-qty]').filter(function (q) { return q.getAttribute('data-add') === cq.getAttribute('data-c-q'); })[0]; if (qw) { setQty(qw, Math.max(0, Math.min(+qw.getAttribute('data-max') || 10, (+qw.getAttribute('data-n') || 0) + (+cq.getAttribute('data-d') || 0)))); calc(); } return; }
    var s = tg.closest('[data-stage]'); if (s) { setStage(s.getAttribute('data-stage')); return; }
    var sl = tg.closest('[data-slook]'); if (sl) { setLook(state.stage, +sl.getAttribute('data-slook')); return; }
    var rmo = tg.closest('[data-rmode]');
    if (rmo) { var cn = rmo.closest('[data-card]').getAttribute('data-card'), cr = byName(cn); if (!cr) return;
      state.sel[cn] = rmo.getAttribute('data-rmode') === 'full' ? cr.lookList.map(function (l, i) { return i; }) : [state.lk[cn] || 0]; paintCard(cn); calc(); return; }
    var pl = tg.closest('[data-pl]');
    if (pl && pl.closest('.room.rich')) {      /* single look: the tap swaps it; configurator: the tap drops or adds one, never below 2 */
      var rn = pl.closest('[data-card]').getAttribute('data-card'), k = +pl.getAttribute('data-pl'), sa = selOf(byName(rn)).slice(), at = sa.indexOf(k);
      if (sa.length < 2) sa = [k]; else if (at < 0) sa.push(k); else if (sa.length > 2) sa.splice(at, 1); else return;
      state.sel[rn] = sa; paintCard(rn); if (sa.indexOf(k) >= 0) setLook(rn, k); calc(); return; }
    if (pl) { pickLook(pl.closest('[data-card]').getAttribute('data-card'), +pl.getAttribute('data-pl')); return; }
    var al = tg.closest('[data-all]');
    if (al) { allLooks(al.closest('[data-card]').getAttribute('data-card')); return; }
    if (tg.closest('[data-t-try]')) { tlive.want = true; tlive.near = true; themeFrames(); return; }
    var pv = tg.closest('[data-pv]');
    if (pv) {
      var sh = $('[data-show]'), dk = pv.getAttribute('data-pv') === 'desk';
      sh.classList.toggle('dk', dk); $$('[data-pv]').forEach(function (b) { b.setAttribute('aria-pressed', b === pv ? 'true' : 'false'); });
      themeFrames(); return;
    }
    var r = tg.closest('[data-room]');
    if (r) { var n = r.getAttribute('data-room'); state.picked[n] = !state.picked[n]; if (!state.picked[n]) delete state.picked[n]; calc(); if (state.picked[n]) fly(r, n); return; }
    var gp = tg.closest('[data-grp]'); if (gp) { state.grp = gp.getAttribute('data-grp'); render(); var again = $('[data-grp="' + state.grp + '"]'); if (again) again.focus(); return; }
    var q = tg.closest('[data-qty] button');
    if (q) {
      var wq = q.parentNode, cur = +wq.getAttribute('data-n') || 0, max = +wq.getAttribute('data-max') || 10;
      setQty(wq, Math.max(0, Math.min(max, cur + (q === wq.firstElementChild ? -1 : 1)))); calc();
    }
  });
  /* A picked room flies into the little picture of your site. */
  function fly(btn, name) {
    if (CALM || !wide()) return;
    var img = $('img', btn), to = $$('[data-mr]').filter(function (x) { return x.getAttribute('data-mr') === name; })[0];
    if (!img || !to || !img.animate) return;
    var a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), g = img.cloneNode();
    g.className = 'fly'; g.removeAttribute('loading');
    g.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px;margin:0;transform-origin:0 0';
    d.body.appendChild(g); to.style.visibility = 'hidden';
    var an = g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + (b.width / a.width) + ',' + (b.height / a.height) + ')', opacity: .9 }], { duration: 640, easing: 'cubic-bezier(.5,0,.2,1)' });
    an.onfinish = an.oncancel = function () { g.remove(); to.style.visibility = ''; };
  }
  function setQty(wq, n) {
    var max = +wq.getAttribute('data-max') || 10, bs = $$('button', wq);
    wq.setAttribute('data-n', n); $('output', wq).textContent = n; wq.classList.toggle('on', n > 0);
    bs[0].disabled = n <= 0; bs[1].disabled = n >= max;
    var u = wq.getAttribute('data-unit'), row = wq.closest('.qrow'), sm = row && $('[data-qsum]', row);   /* running sum, e.g. "3 pages · ₹3,000" */
    if (u && sm) { var per = +wq.getAttribute('data-per') || 0; sm.hidden = !n; sm.textContent = n ? n + ' ' + u + (n > 1 ? 's' : '') + (per ? ' · ' + n * per + ' more pages' : '') + ' · ₹' + inr(n * (+wq.getAttribute('data-price') || 0)) : ''; }
  }
  $$('[data-qty]').forEach(function (q) { setQty(q, 0); });
  d.addEventListener('change', function (e) { if (e.target.matches('input[data-add]')) calc(); });

  /* ---- the content-pass pieces ---- */
  /* Theirs and yours: a divider the visitor drags (or moves with the arrow keys). It nudges once when it first comes into view. */
  (function () {
    var vs = $('[data-vs]'); if (!vs) return;
    var h = $('.vs-h', vs), touched = false, x = 50;
    function set(v) {
      x = Math.max(3, Math.min(97, v)); vs.style.setProperty('--x', x + '%'); vs.style.setProperty('--n', x);
      h.setAttribute('aria-valuenow', Math.round(x)); h.setAttribute('aria-valuetext', x > 62 ? 'Mostly what they usually get' : x < 38 ? 'Mostly what they get from you' : 'Half and half');
    }
    function at(e) { var r = vs.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }
    var drag = false;
    vs.addEventListener('pointerdown', function (e) { if (e.button) return; drag = true; touched = true; vs.classList.add('drag'); try { vs.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } set(at(e)); });
    vs.addEventListener('pointermove', function (e) { if (drag) set(at(e)); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { vs.addEventListener(n, function () { drag = false; vs.classList.remove('drag'); }); });
    h.addEventListener('keydown', function (e) {
      var k = e.key, s = e.shiftKey ? 15 : 5;
      if (k === 'ArrowLeft' || k === 'ArrowDown') set(x - s); else if (k === 'ArrowRight' || k === 'ArrowUp') set(x + s); else if (k === 'Home') set(3); else if (k === 'End') set(97); else return;
      touched = true; e.preventDefault();
    });
    set(50);
    if (CALM || !('IntersectionObserver' in w) || !w.requestAnimationFrame) return;
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var t0 = 0, keys = [[0, 50], [.38, 24], [.72, 66], [1, 50]];
      setTimeout(function () {
        requestAnimationFrame(function step(now) {
          if (touched) return; if (!t0) t0 = now;
          var q = Math.min(1, (now - t0) / 2200), i = 1; while (i < keys.length - 1 && q > keys[i][0]) i++;
          var a = keys[i - 1], b = keys[i], u = (q - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u);
          set(a[1] + (b[1] - a[1]) * e); if (q < 1) requestAnimationFrame(step);
        });
      }, 500);
    }, { threshold: .55 });
    io.observe(vs);
  })();

  /* One link: who it's for (clients or employers), and the lines from the link out to where it goes. */
  (function () {
    var hub = $('[data-hub]'), say = $('[data-audl]'); if (!hub) return;
    var TXT = { c: 'On WhatsApp, Instagram and your visiting card. Clients see your rooms before they call.', e: 'On your CV, LinkedIn and applications. Studios see your real projects in 3D.' };
    function aud(v) {
      hub.setAttribute('data-aud', v); if (say) say.textContent = TXT[v];
      $$('[data-aud]').forEach(function (b) { if (b !== hub) b.setAttribute('aria-pressed', b.getAttribute('data-aud') === v ? 'true' : 'false'); });
      $$('li[data-for]', hub).forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-for').indexOf(v) >= 0); });
      lines();
    }
    function lines() {
      var svg = $('.hub-ln', hub), c = $('.hub-c', hub), lis = $$('li[data-for]', hub);
      var big = w.matchMedia('(min-width: 761px)').matches;
      if (!big) { svg.innerHTML = ''; lis.forEach(function (li) { li.style.left = li.style.top = ''; }); return; }
      var W = hub.clientWidth, H = hub.clientHeight, cx = W / 2, cy = H / 2, n = lis.length;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var out = '';
      lis.forEach(function (li, i) {
        var ang = -Math.PI / 2 + i * 2 * Math.PI / n, x = cx + Math.cos(ang) * W * .37, y = cy + Math.sin(ang) * H * .39;
        li.style.left = x + 'px'; li.style.top = y + 'px'; li.style.setProperty('--i', i);
        out += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="' + (li.classList.contains('on') ? 'on' : '') + '" style="--i:' + i + '"/>';
      });
      svg.innerHTML = out;
      void c;
    }
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-aud]'); if (b && b !== hub && b.tagName === 'BUTTON') aud(b.getAttribute('data-aud')); });
    var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(lines, 120); });
    aud('c');
    if ('IntersectionObserver' in w) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { hub.classList.add('lit'); io.disconnect(); } }, { threshold: .35 }); io.observe(hub); } else hub.classList.add('lit');
  })();

  /* Scroll-driven bits: the turning room tile, and the timeline filling as it scrolls. */
  (function () {
    var turn = $('.beat.turn .bp'), tl = $('[data-tl]'), raf = 0;
    if (CALM) { if (tl) { tl.style.setProperty('--p', 1); $$('li', tl).forEach(function (li) { li.classList.add('on'); }); } return; }
    function tick() {
      raf = 0; var vh = w.innerHeight;
      if (turn) { var r = turn.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) { var p = (vh - r.top) / (vh + r.height); turn.style.setProperty('--t', ((p - .5) * 22).toFixed(2) + 'deg'); } }
      if (tl) {
        var b = tl.getBoundingClientRect(), q = Math.max(0, Math.min(1, (vh * .78 - b.top) / Math.max(1, b.height * .9))), lis = $$('li', tl);
        tl.style.setProperty('--p', q.toFixed(3));
        lis.forEach(function (li, i) { li.classList.toggle('on', q >= i / Math.max(1, lis.length - 1) - .02); });
      }
    }
    w.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    tick();
  })();

  /* Questions: one open at a time. */
  (function () {
    var faq = $('[data-faq]'); if (!faq) return;
    faq.addEventListener('toggle', function (e) { if (e.target.open) $$('details', faq).forEach(function (x) { if (x !== e.target) x.open = false; }); }, true);
  })();

  /* The black hole: behind the hero room and behind the final call. Each runs only while on screen. */
  (function () {
    if (!w.BH) return;
    var idle = function () { if ('requestIdleCallback' in w) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300); };
    if (d.readyState === 'complete') idle(); else w.addEventListener('load', idle, { once: true });   /* never competes with the first screen */
    function go() {
    var hero = $('[data-bh="hero"]'), fin = $('[data-bh="final"]');
    if (hero) w.BH.mount(hero, { dist: 33, lift: 6.5, roll: -.22, fov: 44, scale: w.innerWidth < 760 ? .3 : .42, steps: w.innerWidth < 760 ? 90 : 140 });
    if (fin) {
      var bf = w.BH.mount(fin, { dist: 30, lift: 4.6, roll: -.12, fov: 46, scale: w.innerWidth < 760 ? .3 : .38, steps: w.innerWidth < 760 ? 90 : 130 });
      var place = function () {      /* the hole sits behind the words: left on wide screens, above the cart on phones */
        var c = $('.fin-c'), box = fin.getBoundingClientRect(); if (!c || !box.width) return;
        var r = c.getBoundingClientRect(), cx = (r.left + r.width / 2 - box.left) / box.width, cy = (r.top + r.height * .45 - box.top) / box.height;
        bf.set({ sx: (cx - .5) * box.width / box.height, sy: (.5 - cy), dist: box.width / box.height < 1.1 ? 52 : 30 });
      };
      place(); var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(place, 160); });
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(place);
    }
    }
  })();

  /* ---- the enquiry form: Web3Forms, the same way as the portfolio's form ---- */
  var KEY = '32d1d6ab-19cf-4e28-8221-fc94f1af2625', API = 'https://api.web3forms.com/submit', MAIL = 'contact.abbytes@gmail.com';
  var f = $('#ef'), nm = $('#ef-name'), st = $('#ef-studio'), em = $('#ef-email'), wa = $('#ef-wa'), city = $('#ef-city'), sel = $('#ef-theme'), msg = $('#ef-msg');
  var rew = $('#ef-rew'), err = $('#ef-err'), send = $('#ef-send'), stat = $('#ef-st'), fail = $('#ef-fail'), mail = $('#ef-mail'), ok = $('#ef-ok');
  var auto = true, lastDraft = '', busy = false;
  var have = $('#ef-have');
  function plain(n) { return '₹' + inr(n); }
  function themeWords() { return sel && sel.value === 'unsure' ? '' : THEMES[state.theme].name; }
  function themeSay(th) { return THEMES[state.theme].custom ? ' with a custom theme designed for it' : ' in the ' + th + ' theme'; }
  function addOns() { return last.lines.slice(1).filter(function (l) { return !l[3]; }).map(function (l) { return l[0]; }); }
  function estimate() { return (last.from ? 'from ' : '') + plain(last.total); }
  function draft() {
    var s = [], studio = st.value.trim(), th = themeWords(), m = last.rooms.length, a = addOns();
    s.push('I’d like a portfolio site for ' + (studio || 'my studio') + (th ? themeSay(th) : '; I have not picked a theme yet') +
      (m ? (th ? ', with ' : '. I want ') + roomWords(m) + ': ' + and(last.roomsSay) : (th ? ', with ' : '. I want ') + 'no 3D rooms for now') + '.');
    if (a.length) s.push('Add-ons: ' + and(a.map(lc)) + '.');
    s.push('Your page prices it ' + (last.from ? '' : 'at ') + estimate() + '.');
    if (city.value.trim()) s.push('I’m in ' + city.value.trim() + '.');
    var hv = have ? have.selectedIndex : 0;
    s.push(hv === 1 ? 'I have 3D renders and working drawings to send, and my resume.' : hv === 2 ? 'I have 3D renders but no working drawings, and I can send my resume.' : hv === 3 ? 'I will use the ready-made rooms, and I can send my resume.' : 'What should I send first?');
    var first = nm.value.trim().split(/\s+/)[0] || '';
    return 'Hi,\n\n' + s.join(' ') + (first ? '\n\n' + first : '');
  }
  function redraft(force) {
    if (!msg || (!auto && !force)) return;
    lastDraft = draft(); msg.value = lastDraft; auto = true; if (rew) rew.hidden = true;
  }
  function payload() {
    var name = nm.value.trim(), th = themeWords() || 'Not sure yet', m = last.rooms.length;
    var o = {
      access_key: KEY,
      subject: 'Designer site enquiry from ' + name + ': ' + th + ', ' + roomWords(m) + ', ' + estimate(),
      from_name: name + ' via the designers page',
      name: name, whatsapp: wa.value.trim()
    };
    if (st.value.trim()) o.studio = st.value.trim();
    if (city.value.trim()) o.city = city.value.trim();
    if (em.value.trim()) o.email = em.value.trim();   /* WhatsApp is required (decided 10 Dec), email optional */
    o.theme = th === THEMES.custom.name ? 'Custom theme (+₹10,000)' : th;
    o['3d rooms'] = m ? last.roomsFull.join(', ') : 'None';
    o['add-ons'] = addOns().join(', ') || 'None';
    o.estimate = estimate();
    if (have && have.value) o['renders and drawings'] = have.value;
    o.message = msg.value.trim() || draft();
    o['sent from'] = location.origin + location.pathname;
    return o;
  }
  function summary(o) { return 'Theme: ' + o.theme + '\n3D rooms: ' + o['3d rooms'] + '\nAdd-ons: ' + o['add-ons'] + '\nEstimate: ' + o.estimate + (o['renders and drawings'] ? '\nRenders and drawings: ' + o['renders and drawings'] : ''); }
  function bad(el, on) { el.classList.toggle('bad', on); el.setAttribute('aria-invalid', on ? 'true' : 'false'); }
  if (f) {
    [nm, st, city].forEach(function (i) { i.addEventListener('input', function () { redraft(); }); });
    if (have) have.addEventListener('change', function () { redraft(); });
    sel.addEventListener('change', function () { if (sel.value !== 'unsure') setTheme(sel.value); else redraft(); });
    msg.addEventListener('input', function () { auto = msg.value === lastDraft; rew.hidden = auto; });
    rew.addEventListener('click', function () { redraft(true); msg.focus(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return;
      var digits = wa.value.replace(/\D/g, '').length, noName = !nm.value.trim(), noWa = digits < 10 || digits > 15,
        noMail = !!em.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em.value.trim());
      bad(nm, noName); bad(wa, noWa); bad(em, noMail);
      if (noName || noWa || noMail) { err.textContent = noName && noWa ? 'Add your name and your WhatsApp number so I can reply.' : noName ? 'Add your name so I know who to reply to.' :
        noWa ? (digits ? 'That WhatsApp number looks incomplete. Add the full number, with the country code if outside India.' : 'Add your WhatsApp number so I can reply.') : 'That email address does not look complete. Fix it or leave it empty.';
        err.hidden = false; (noName ? nm : noWa ? wa : em).focus(); return; }
      err.hidden = true; fail.hidden = true;
      var o = payload();
      mail.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(o.subject) + '&body=' + encodeURIComponent(o.message + '\n\n' + summary(o) + '\nWhatsApp: ' + o.whatsapp + (o.email ? '\nEmail: ' + o.email : ''));
      function done() {
        f.hidden = true; ok.hidden = false; $('#ef-ok-mail').textContent = 'WhatsApp ' + o.whatsapp + (o.email ? ' and ' + o.email : ''); $('#ef-ok-sum').textContent = summary(o); ok.focus();
      }
      if ($('.hp', f).checked) { done(); return; }                    // a bot ticked the hidden box: say thanks, send nothing
      busy = true; send.disabled = true; stat.textContent = 'Sending…';
      var ctl = w.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(o), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw new Error('refused'); }); })
        .then(done)
        .catch(function () { fail.hidden = false; })
        .then(function () { clearTimeout(timer); busy = false; send.disabled = false; stat.textContent = ''; });
    });
  }

  /* ---- the header shows which part of the page is on screen ---- */
  if ('IntersectionObserver' in w) {
    var navs = $$('.top nav a'), navFor = {};
    navs.forEach(function (a) { var id = (a.getAttribute('href') || '').slice(1); if (id && d.getElementById(id)) navFor[id] = a; });
    navFor.win = navFor.link = navFor.why; navFor.custom = navFor.build; navFor.enquiry = navFor.final; navFor.steps = navFor.own = navFor.need;
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navs.forEach(function (a) { if (a === navFor[e.target.id]) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (x) { so.observe(x); });
  }

  /* ---- start: what this visitor picked last time (if anything), then the built-in list, then again when the library answers ---- */
  try { restore(JSON.parse(localStorage.getItem(STORE) || 'null')); } catch (e) { /* nothing kept, or storage is off */ }
  render();
  setTheme(state.theme);
  booted = true;
  if (LIB && !(w.MODELS && w.MODELS.length)) w.MODELS_ALL && w.MODELS_ALL.length ? afterLoad(liveList) : liveList();
  function afterLoad(fn) { if (d.readyState === 'complete') setTimeout(fn, 0); else w.addEventListener('load', fn, { once: true }); }
  /* The live room list. Where the page carries the baked list, that list already drew the page, so the live one is only
     fetched once the page has loaded, to refresh it (a room withdrawn since the build disappears then). */
  function liveList() {
    var sc = d.createElement('script');
    sc.src = LIB + 'library/models.js';
    sc.onload = function () { if (w.MODELS && w.MODELS.length) render(); };
    sc.onerror = function () { VW.libFail = true; if (!state.libFail) { state.libFail = true; render(); } if (VW.open && VW.pending) vwLoading('The 3D rooms could not load', 'Check your connection and try again in a moment.'); };
    d.head.appendChild(sc);
  }

  /* Pictures below the first screen are sent without their address (data-lsrc, data-lsrcset) and get it once the page has
     loaded, or at the first scroll, tap or key, so they never compete with the first screen. They still load lazily. */
  (function () {
    var done = false;
    function go() {
      if (done) return; done = true;
      $$('img[data-lsrc]').forEach(function (i) {
        var ss = i.getAttribute('data-lsrcset'); if (ss) { i.setAttribute('srcset', ss); i.removeAttribute('data-lsrcset'); }
        i.src = i.getAttribute('data-lsrc'); i.removeAttribute('data-lsrc');
      });
    }
    if (location.hash.length > 1) { go(); return; }
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (t) { w.addEventListener(t, go, { once: true, passive: true }); });
    afterLoad(function () { setTimeout(go, 200); });
  })();
})();
