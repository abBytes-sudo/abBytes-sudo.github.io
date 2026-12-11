/* Studio theme: the hero fold (scroll), the header over the dark hero, the work filter (the 3D slot is the meeting room's own meeting-room.js). */
(function () {
  'use strict';
  var d = document, w = window, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var calm = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var top = $('.top'), hero = $('[data-hero]');

  /* hero */
  if (hero) {
    var box = $('.box', hero), stage = $('.stage', hero), lit = $('.lit', hero), says = $$('[data-say]', hero);
    var st = getComputedStyle(hero), W = +st.getPropertyValue('--w'), L = +st.getPropertyValue('--l'), H = +st.getPropertyValue('--h');
    if (calm) d.documentElement.classList.add('calm');
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ease = function (a, b, p) { var t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
    var fit = function () {
      var vw = stage.clientWidth, vh = stage.clientHeight;
      var u = Math.min(vw * (vw < 900 ? .94 : .56) / (W + 2 * H), vh * (vw < 900 ? .7 : .8) / (L + 2 * H));
      box.style.setProperty('--u', u.toFixed(4)); hero.style.setProperty('--u', u.toFixed(4));
    };
    var raf = 0, last = -1;
    var draw = function () {
      raf = 0;
      var r = hero.getBoundingClientRect(), span = Math.max(1, r.height - w.innerHeight), p = calm ? 1 : clamp(-r.top / span);
      if (Math.abs(p - last) < .0005) return; last = p;
      var t = ease(.04, .4, p), f = ease(.3, .66, p), l = ease(.7, .9, p);
      box.style.setProperty('--tilt', (t * 56).toFixed(2) + 'deg');
      box.style.setProperty('--spin', (t * -28).toFixed(2) + 'deg');
      box.style.setProperty('--fold', f.toFixed(3));
      hero.style.setProperty('--fd', t.toFixed(3));
      lit.style.setProperty('--lit', l.toFixed(3));
      var k = p < .3 ? 0 : p < .68 ? 1 : 2;
      says.forEach(function (s, i) { s.classList.toggle('on', i === k); });
      if (top) top.classList.toggle('on-dark', r.bottom > 80);
    };
    var ask = function () { if (!raf) raf = w.requestAnimationFrame(draw); };
    fit(); draw();
    w.addEventListener('scroll', ask, { passive: true });
    w.addEventListener('resize', function () { fit(); last = -1; ask(); });
  } else if (top) top.classList.remove('on-dark');

  /* work filter */
  var chips = $('[data-chips]'), rows = $('[data-rows]');
  if (chips && rows) {
    var apply = function (k) {
      $$('a', chips).forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-f') === k); });
      $$('li', rows).forEach(function (li) { li.hidden = k !== 'all' && li.getAttribute('data-type') !== k; });
    };
    chips.addEventListener('click', function (ev) { var a = ev.target.closest('a[data-f]'); if (!a) return; ev.preventDefault(); apply(a.getAttribute('data-f')); history.replaceState(null, '', '#' + a.getAttribute('data-f')); });
    var h = (location.hash || '').slice(1); if (h && $('[data-f="' + h + '"]', chips)) apply(h);
  }
})();
