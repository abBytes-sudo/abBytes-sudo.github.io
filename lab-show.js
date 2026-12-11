/* 3D Lab: a reel of exhibits. Each card shows a still of the real piece; "Run it live" loads the piece itself in its place.
   On a desktop the track is a sideways scroller with snap, moved by arrows, keys, thumbnails, a click on a neighbour or a trackpad;
   on a phone the cards stand one under another and the page simply scrolls.
   On a desktop the current card's caption is copied into .lb-cap under the reel. The address keeps the exhibit (#kitchen). */
(function () {
  'use strict';
  var d = document, trk = d.querySelector('.lb-trk');
  if (!trk) return;
  d.documentElement.classList.add('lb-js');
  var all = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var xs = all('.lb-x', trk), cap = d.querySelector('.lb-cap'), num = d.querySelector('.lb-n'),
      ths = all('.lb-th'), arrows = all('.lb-arr'),
      cur = -1, live = null, target = -1, raf = 0, ready = false, tgo = 0,
      calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function two(k) { return (k < 9 ? '0' : '') + (k + 1); }
  function setRun(x, on) { all('.lb-run', x).forEach(function (b) { b.textContent = on ? 'Stop' : 'Run it live'; }); }
  function bind(root, x) { all('.lb-run', root).forEach(function (b) { b.addEventListener('click', function () { toggle(x); }); }); }
  function copyCap() {
    if (!cap || cur < 0) return;
    var c = xs[cur].querySelector('.lb-c').cloneNode(true);
    cap.textContent = ''; cap.appendChild(c); bind(c, xs[cur]);
  }
  function stop() {
    if (!live) return;
    var x = live, f = x.querySelector('iframe');
    if (f) f.remove();
    x.classList.remove('is-live'); x.querySelector('.lb-pill').hidden = true; setRun(x, false);
    trk.classList.remove('lock'); live = null; copyCap();
  }
  function toggle(x) {
    if (live === x) { stop(); return; }
    stop(); var i = xs.indexOf(x); if (i !== cur) go(i);
    var f = d.createElement('iframe');
    f.title = x.querySelector('h2').textContent + ', running live';
    f.setAttribute('allow', 'fullscreen'); f.setAttribute('allowfullscreen', '');
    f.src = x.getAttribute('data-run');
    x.querySelector('.lb-fig').appendChild(f);
    x.classList.add('is-live'); x.querySelector('.lb-pill').hidden = false;
    live = x; trk.classList.add('lock'); setRun(x, true); copyCap();
  }
  function set(i) {
    if (i === cur) return;
    if (live && live !== xs[i]) stop();
    cur = i;
    xs.forEach(function (x, k) { x.classList.toggle('on', k === i); });
    ths.forEach(function (t, k) { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    if (num) num.textContent = two(i) + ' / ' + two(xs.length - 1);
    arrows.forEach(function (a) { a.disabled = (a.getAttribute('data-go') === '-1' ? i === 0 : i === xs.length - 1); });
    copyCap();
    if (ready) try { history.replaceState(null, '', '#' + xs[i].getAttribute('data-k')); } catch (e) { /* file: */ }
  }
  function left(i) { var x = xs[i]; return x.offsetLeft + x.offsetWidth / 2 - trk.clientWidth / 2; }
  function go(i, now) {
    i = Math.max(0, Math.min(xs.length - 1, i));
    var to = left(i); target = Math.abs(trk.scrollLeft - to) < 2 ? -1 : i;
    clearTimeout(tgo); tgo = setTimeout(function () { target = -1; }, 900);   // never wait on a move that does not land
    trk.scrollTo({ left: to, behavior: now || calm ? 'auto' : 'smooth' });
    set(i);
  }
  function side() { return trk.scrollWidth > trk.clientWidth + 2; }   // the sideways reel (desktop), not the phone list
  function nearest() {
    var mid = trk.scrollLeft + trk.clientWidth / 2, best = 0, bd = 1e9;
    xs.forEach(function (x, k) { var dd = Math.abs(x.offsetLeft + x.offsetWidth / 2 - mid); if (dd < bd) { bd = dd; best = k; } });
    return best;
  }
  trk.addEventListener('scroll', function () {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0; var k = nearest();
      if (target >= 0) { if (k === target) target = -1; return; }   // a move we started: wait until it lands
      set(k);
    });
  }, { passive: true });
  xs.forEach(function (x, k) {
    bind(x, x);
    x.querySelector('.lb-fig').addEventListener('click', function (ev) { if (k !== cur && side()) { ev.preventDefault(); go(k); } });
  });
  ths.forEach(function (t, k) { t.addEventListener('click', function () { go(k); }); });
  arrows.forEach(function (a) { a.addEventListener('click', function () { go(cur + +a.getAttribute('data-go')); }); });
  d.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Escape') stop();
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
  addEventListener('resize', function () { if (cur >= 0) trk.scrollTo({ left: left(cur) }); });
  /* the address keeps the exhibit as #kitchen; the cards' ids are x-kitchen, so the browser does not jump down to them.
     Older addresses: the first Lab's ids, and the experiments that now live on their own page. */
  var OLD = { ghatika: 'watch', revv: 'car', sthira: 'building', starlightridge: 'ridge' },
      MOVED = { turntable: 'studio', room: 'room', floor: 'building' };
  var h = location.hash.slice(1), at = 0;
  if (MOVED[h]) { location.replace('lab-experiments.html#' + MOVED[h]); return; }
  h = OLD[h] || h;
  xs.forEach(function (x, k) { if (x.getAttribute('data-k') === h) at = k; });
  go(at, true); ready = true;
  if (at && !side()) xs[at].scrollIntoView();   // phone list: open at the card the address names
  addEventListener('hashchange', function () {
    var k = (OLD[location.hash.slice(1)] || location.hash.slice(1));
    xs.forEach(function (x, n) { if (x.getAttribute('data-k') === k) { if (n !== cur) go(n); if (!side()) x.scrollIntoView(); } });
  });
})();
