/* The first of the home page's scripts (written by main-site/tools/perf.py).
   1. Marks low-end and data-saving devices with html.lite: f.js then skips WebGL (the page shows the flat project list)
      and hero.js draws the night sky once instead of animating it.
   2. Fetches what styles and runs the sections below the first screen only after the page is up: a second after the
      load event, or at the first scroll, tap or key press, the stylesheets (<link data-later-css>), then, once they are in, the scripts
      (<script type="text/x-later" data-later>) in their page order. A link straight to a section loads them at once.
      Without scripts, <noscript> twins of the stylesheets style the page. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, c = navigator.connection || {}, mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
  var lite = !!c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || (mem && mem <= 2) || (cores && cores <= 2) ||
    (window.matchMedia && matchMedia('(prefers-reduced-data: reduce)').matches);
  if (lite) root.classList.add('lite');

  var started = false;
  function later() {
    if (started) return; started = true;
    var waits = [].map.call(d.querySelectorAll('link[data-later-css]'), function (l) {
      return new Promise(function (ok) {
        l.onload = l.onerror = ok; l.rel = 'stylesheet'; l.href = l.getAttribute('data-later-css'); l.removeAttribute('data-later-css');
      });
    });
    var run = function () {
      [].forEach.call(d.querySelectorAll('script[data-later]'), function (s) {
        var n = d.createElement('script'); n.src = s.getAttribute('data-later'); n.async = false; s.parentNode.replaceChild(n, s);
      });
    };
    var once = false, go = function () { if (!once) { once = true; run(); } };
    Promise.all(waits).then(go); setTimeout(go, 4000);      // a stylesheet that never answers does not hold the scripts back
  }
  window.__later = later;
  if (location.hash.length > 1) { later(); return; }
  /* a moment after the load event (the first screen is up and nothing else is loading), or at once when the visitor
     scrolls, taps or presses a key, so nobody reaches a section before its styles */
  ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (t) { addEventListener(t, later, { once: true, passive: true }); });
  var settled = function () { setTimeout(later, 1000); };
  if (d.readyState === 'complete') settled(); else addEventListener('load', settled, { once: true });
})();
