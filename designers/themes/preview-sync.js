/* preview-sync.js · lets the abBytes selling page scroll two previews of this theme together (desktop and phone frames).
   Include once, at the end of <body>, on every theme page:  <script src="preview-sync.js" defer></script>
   It does nothing unless the page is inside a frame on one of the selling page's addresses (ALLOW below).
   Messages (window.postMessage, JSON-free plain objects):
     out  { ps: 'pos', id, sec, p, y }   the section in view (its id), how far through it (0–1), and the whole-page progress (0–1)
     in   { ps: 'go', sec, p, y }        scroll to that section and point (falls back to whole-page progress y when the section is missing)
     in   { ps: 'cfg', contain: true }   keep wheel and touch scrolling inside this frame (overscroll-behavior: contain)
   Sections are the page's <section>, <header>, <footer> and [data-ps] elements that carry an id, or else their order on the page. */
(function () {
  'use strict';
  var w = window, d = document;
  if (w.parent === w || w.__psync) return;
  w.__psync = true;
  var ALLOW = /^(https:\/\/(www\.)?infinitesystems\.in|https:\/\/abbytes-sudo\.github\.io)$/;
  var parentOrigin = '';
  try { parentOrigin = d.referrer ? new URL(d.referrer).origin : ''; } catch (e) { parentOrigin = ''; }
  var id = '', quiet = 0, raf = 0, lastSent = '';

  function sections() {
    var list = Array.prototype.slice.call(d.querySelectorAll('body > header, main > section, body > section, section[id], footer, [data-ps]'));
    return list.filter(function (e, i) { return list.indexOf(e) === i && e.offsetHeight > 40; });
  }
  function keyOf(e, i) { return e.id || ('#' + i); }
  function maxY() { return Math.max(1, (d.scrollingElement || d.documentElement).scrollHeight - w.innerHeight); }
  function where() {
    var list = sections(), mid = w.innerHeight * 0.35, best = null, bi = -1;
    list.forEach(function (e, i) { var r = e.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { best = e; bi = i; } });
    if (!best && list.length) { best = list[0]; bi = 0; }
    var p = 0;
    if (best) { var r = best.getBoundingClientRect(); p = Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height))); }
    return { sec: best ? keyOf(best, bi) : '', p: +p.toFixed(4), y: +(w.scrollY / maxY()).toFixed(4) };
  }
  function send() {
    raf = 0;
    if (Date.now() < quiet || !parentOrigin || !ALLOW.test(parentOrigin)) return;
    var o = where(), k = o.sec + ':' + o.p;
    if (k === lastSent) return; lastSent = k;
    w.parent.postMessage({ ps: 'pos', id: id, sec: o.sec, p: o.p, y: o.y }, parentOrigin);
  }
  w.addEventListener('scroll', function () { if (!raf) raf = w.requestAnimationFrame(send); }, { passive: true });

  w.addEventListener('message', function (e) {
    if (!ALLOW.test(e.origin) || e.source !== w.parent) return;
    var m = e.data; if (!m || typeof m !== 'object' || !m.ps) return;
    parentOrigin = e.origin;
    if (m.ps === 'hello') { id = String(m.id || ''); lastSent = ''; send(); return; }
    if (m.ps === 'cfg') { d.documentElement.style.overscrollBehavior = m.contain ? 'contain' : ''; d.body.style.overscrollBehavior = m.contain ? 'contain' : ''; return; }
    if (m.ps === 'go') {
      var list = sections(), target = null, i;
      for (i = 0; i < list.length; i++) if (keyOf(list[i], i) === m.sec) { target = list[i]; break; }
      var y = target ? target.getBoundingClientRect().top + w.scrollY + (+m.p || 0) * target.offsetHeight - w.innerHeight * 0.35 : (+m.y || 0) * maxY();
      quiet = Date.now() + 260;                 // the scroll this causes is not echoed back
      lastSent = '';
      w.scrollTo({ top: Math.max(0, Math.min(maxY(), y)), behavior: 'instant' });
    }
  });
})();
