/* Studio theme: the opening's progress line, the header over the dark hero, the work filter (the 3D slot is the meeting room's own meeting-room.js). */
(function () {
  'use strict';
  var d = document, w = window, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var calm = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var top = $('.top'), hero = $('[data-hero]');

  /* hero: the opening (opening.js and types-room.js: the drawing stands up, the lights come on, walk round) */

  var fx = d.documentElement.classList.contains('fx');

  /* the opening: how far through it you are, for the progress line and the cue to keep scrolling (theme E's e.js) */
  var types = $('.types'), trun = $('.types-run');
  var progress = function () {
    if (!types || !trun || !types.classList.contains('is-live')) return;
    var r = trun.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - w.innerHeight)));
    types.style.setProperty('--p', p.toFixed(4));
    types.classList.toggle('e-near-end', p > 0.86);
  };
  w.addEventListener('scroll', function () { w.requestAnimationFrame(progress); }, { passive: true });
  w.addEventListener('resize', progress); w.addEventListener('load', progress); progress();

  /* room by room: the scroll picks the room; the active still pushes in slowly */
  var rw = $('[data-rw]');
  if (rw && fx) {
    var figs = $$('.rw-f', rw), lis = $$('.rw-list li', rw), bar = $('.rw-bar', rw), cur = -1;
    var walk = function () {
      var r = rw.getBoundingClientRect();
      if (r.bottom < 0 || r.top > w.innerHeight) return;
      var n = figs.length, p = Math.min(.9999, Math.max(0, -r.top / Math.max(1, r.height - w.innerHeight)));
      var i = Math.floor(p * n), k = p * n - i;
      if (i !== cur) {
        figs.forEach(function (f, j) { f.classList.toggle('on', j === i); });
        lis.forEach(function (l, j) { l.classList.toggle('on', j === i); });
        cur = i;
      }
      figs[i].style.setProperty('--k', k.toFixed(3));
      bar.style.setProperty('--p', p.toFixed(4));
    };
    walk();
    w.addEventListener('scroll', function () { w.requestAnimationFrame(walk); }, { passive: true });
  }

  /* the header goes dark over the dark bands (the hero, room by room) */
  var darks = [hero, rw].filter(Boolean);
  var hdr = function () {
    if (!top) return;
    top.classList.toggle('on-dark', darks.some(function (s) { if (s.classList.contains('e-near-end')) return false; var r = s.getBoundingClientRect(); return r.top < 80 && r.bottom > 80; }));
  };
  hdr(); w.addEventListener('scroll', hdr, { passive: true });

  /* the looks: one stage, thumbnails pick; arrow keys move along */
  $$('[data-lk]').forEach(function (lk) {
    if (!fx) return;
    var fs = $$('.lk-f', lk), bs = $$('.lk-pick button', lk), cap = $('.lk-cap', lk);
    var set = function (i) {
      fs.forEach(function (f, j) { f.classList.toggle('on', j === i); });
      bs.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      cap.textContent = $('figcaption', fs[i]).textContent;
    };
    bs.forEach(function (b, i) {
      b.addEventListener('click', function () { set(i); });
      b.addEventListener('keydown', function (ev) {
        var k = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!k) return; ev.preventDefault();
        var j = (i + k + bs.length) % bs.length; set(j); bs[j].focus();
      });
    });
    set(0);
  });

  /* plan to room, and the lift-in of cards, sheets and steps, as each comes into view */
  if (fx && 'IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el); el.classList.add('in');
        if (el.hasAttribute('data-p2r')) w.setTimeout(function () { el.classList.add('lit'); }, 1750);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .2 });
    $$('[data-p2r]').forEach(function (el) { io.observe(el); });
    $$('.sheets, .grid, .how ol').forEach(function (g) {
      $$('.sheet, .card, li', g).forEach(function (el, i) { el.classList.add('rv'); el.style.setProperty('--d', (i % 4) * .08 + 's'); io.observe(el); });
    });
  } else if (fx) {
    $$('[data-p2r]').forEach(function (el) { el.classList.add('in', 'lit'); });
  }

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

/* The project covers as the live 3D model. The still stays as the poster in the same box (so nothing moves). The room's viewer
   (an embed frame) loads when the cover is near the screen, or on the first tap on a phone; scrolling over it stays scrolling
   until you click it. Without JS, or with reduced motion, it is the still and an "Open in 3D" link. */
(function () {
  'use strict';
  var w = window, d = document, fig = d.querySelector('figure.ph[data-cover3d]');
  if (!fig || (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var src = fig.getAttribute('data-cover3d'), phone = w.matchMedia && w.matchMedia('(pointer: coarse)').matches, frame = null;
  var tap = d.createElement('button');
  tap.type = 'button'; tap.className = 'cv-tap';
  tap.setAttribute('aria-label', phone ? 'Load the 3D model of this room' : 'Click to turn the 3D model of this room');
  var hint = d.createElement('p');
  hint.className = 'cv-hint'; hint.innerHTML = '<span class="cv-load">Loading the room…</span><span class="cv-do">Drag to turn · Step inside</span>';
  var done = d.createElement('button');
  done.type = 'button'; done.className = 'cv-done'; done.textContent = 'Scroll the page';
  fig.appendChild(tap); fig.appendChild(hint); fig.appendChild(done);
  fig.classList.add('cv-js');
  function load() {
    if (frame) return;
    frame = d.createElement('iframe');
    frame.className = 'cv-frame'; frame.title = 'The room in 3D: drag to turn, step inside'; frame.setAttribute('allow', 'fullscreen');
    frame.setAttribute('loading', 'eager'); frame.src = src;
    fig.classList.add('cv-loading');
    frame.addEventListener('load', function () { setTimeout(function () { fig.classList.remove('cv-loading'); fig.classList.add('cv-ready'); }, 900); });
    fig.insertBefore(frame, tap);
  }
  function act(on) { fig.classList.toggle('cv-act', !!on); }
  tap.addEventListener('click', function () { load(); act(true); });
  done.addEventListener('click', function () { act(false); });
  if (!phone) fig.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') act(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') act(false); });
  if (!phone && 'IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '300px 0px' });
    io.observe(fig);
  } else if (!phone) load();
})();
