/* Version 2. Turns the lights on, and runs the picture viewer. Every page works without this file: all is simply lit.
   - .lamp[data-lamp="x y [x2 y2]"]: a picture that starts dark. Near the middle of the screen the lamp glows (.warm),
     then the room is lit (.on). x y are percent of the picture, not of the box that crops it.
   - [data-lit]: a section; gets .lit when its first lamp (or itself) comes on, which wakes its words (.wake).
   - .seqwords b: come on one after another. .steps li: each as you reach it, in turn if together.
   - .fade: a drawing; it stays light and only fades in.
   Reduced motion: lit at once. */
(function () {
  'use strict';
  var root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  root.classList.add('js');

  /* ---------- where each glow goes (the page allows no inline styles, so script sets it) ---------- */
  var lamps = $$('.lamp[data-lamp]');
  function aim(el) {
    var img = el.querySelector('img'), v = el.getAttribute('data-lamp').trim().split(/\s+/).map(Number);
    var bw = el.clientWidth, bh = el.clientHeight;
    var iw = img && +img.getAttribute('width'), ih = img && +img.getAttribute('height');
    if (!bw || !bh || !iw || !ih) return;
    var cw = img.offsetWidth || bw, ch = img.offsetHeight || bh;   // can be wider than the box, to lose an edge
    var s = Math.max(cw / iw, ch / ih);                       // object-fit: cover
    var at = getComputedStyle(img).objectPosition.split(' ');
    var ox = (cw - iw * s) * parseFloat(at[0]) / 100, oy = (ch - ih * s) * parseFloat(at[1]) / 100;
    for (var i = 0; i + 1 < v.length; i += 2) {
      var x = ox + v[i] / 100 * iw * s, y = oy + v[i + 1] / 100 * ih * s;
      if (x >= 0 && x <= bw && y >= 0 && y <= bh) {
        el.style.setProperty('--lx', x.toFixed(0) + 'px'); el.style.setProperty('--ly', y.toFixed(0) + 'px');
        el.classList.remove('no-glow');
        return;
      }
    }
    el.classList.add('no-glow');                              // the lamp is cropped off this screen: no false glow
  }
  var aimAll = function () { lamps.forEach(aim); };
  aimAll();
  if (window.ResizeObserver) { var ro = new ResizeObserver(function (es) { es.forEach(function (e) { aim(e.target); }); }); lamps.forEach(function (l) { ro.observe(l); }); }
  else addEventListener('resize', aimAll);

  /* ---------- lights on ---------- */
  /* now: already scrolled past, so it is simply lit, with no turn to wait for */
  function at_once(el) { el.classList.add('now'); setTimeout(function () { el.classList.remove('now'); }, 60); }
  function light(el, now) {
    var lit = function () { el.classList.add('on'); var room = el.closest('[data-lit]'); if (room) room.classList.add('lit'); };
    if (now) { at_once(el.closest('[data-lit]') || el); at_once(el); el.classList.add('warm'); lit(); return; }
    if (el.classList.contains('warm')) return;
    el.classList.add('warm');                                  // the lamp first,
    setTimeout(lit, calm ? 0 : 120);                           // then the room
  }
  function chain(items, gap, now) {
    items.forEach(function (it, i) {
      if (now || calm) { if (now) at_once(it); it.classList.add('on'); return; }
      setTimeout(function () { it.classList.add('on'); }, i * gap);
    });
  }

  if (!('IntersectionObserver' in window) || calm) {
    $$('.lamp').forEach(function (l) { light(l); }); $$('[data-lit]').forEach(function (r) { r.classList.add('lit'); });
    $$('.seqwords b, .steps li, .fade').forEach(function (b) { b.classList.add('on'); });
  } else {
    var waiting = [], pictures, words;
    var turn = function (t, now, nth) {
      var i = waiting.indexOf(t);
      if (i < 0) return;
      waiting.splice(i, 1); pictures.unobserve(t); words.unobserve(t);
      if (t.classList.contains('lamp')) light(t, now);
      else if (t.classList.contains('seqwords')) chain($$('b', t), 160, now);
      else if (t.classList.contains('fade')) { if (now) at_once(t); t.classList.add('on'); }
      else if (t.parentNode.classList.contains('steps')) { if (now) { at_once(t); t.classList.add('on'); } else setTimeout(function () { t.classList.add('on'); }, (nth || 0) * 160); }
      else { if (now) at_once(t); t.classList.add('lit'); }
    };
    var come = function (es) { var n = 0; es.forEach(function (e) { if (e.isIntersecting) turn(e.target, false, e.target.parentNode.classList.contains('steps') ? n++ : 0); }); };
    /* pictures start just above the bottom edge; the two things you read start a little higher, so they are seen to light */
    pictures = new IntersectionObserver(come, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    words = new IntersectionObserver(come, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    $$('.lamp, .fade').concat($$('[data-lit]').filter(function (el) { return !el.querySelector('.lamp'); }))
      .forEach(function (el) { waiting.push(el); pictures.observe(el); });
    $$('.seqwords, .steps li').forEach(function (el) { waiting.push(el); words.observe(el); });
    /* a quick scroll or a jump can carry something over the screen without the observers ever seeing it */
    var queued = false;
    var behind = function () {
      queued = false;
      waiting.slice().forEach(function (el) { if (el.getClientRects().length && el.getBoundingClientRect().bottom <= 0) turn(el, true); });
    };
    var check = function () { if (!queued && waiting.length) { queued = true; requestAnimationFrame(behind); } };
    addEventListener('scroll', check, { passive: true });
    addEventListener('load', check);
    check();
  }

  /* ---------- the menu stays: a slim bar once the page has moved. The Rooms page keeps it large while you walk the rooms ---------- */
  var top_ = $('.top'), open_ = $('.types');
  if (top_) {
    var menu = function () {
      var walking = root.classList.contains('rm-scroll') && !document.body.classList.contains('past');
      top_.classList.toggle('bar', scrollY > 40 && !walking);
      top_.classList.toggle('clear', !!open_ && open_.getBoundingClientRect().bottom > 80);
    };
    /* a frame later: rooms.js says on the same scroll whether the rooms are done */
    addEventListener('scroll', function () { requestAnimationFrame(menu); }, { passive: true }); addEventListener('resize', menu);
    menu();
  }

  /* ---------- phones: Call and WhatsApp, once the first screen has gone by; out of the way of the
     openings and the rooms you drag, of any button where the bar would lie, and wherever the number is on screen ---------- */
  var bar = $('.callbar');
  if (bar) {
    var inView = [];
    var buttons = $$('main .btn');
    var covers = function () {
      return buttons.some(function (b) { var r = b.getBoundingClientRect(); return r.height && r.bottom > innerHeight - 76 && r.top < innerHeight; });
    };
    var barShow = function () { bar.classList.toggle('show', scrollY > innerHeight * 0.9 && !inView.length && !covers()); };
    if ('IntersectionObserver' in window) {
      var watch = new IntersectionObserver(function (list) {
        list.forEach(function (x) {
          var at = inView.indexOf(x.target);
          if (x.isIntersecting && at < 0) inView.push(x.target);
          if (!x.isIntersecting && at > -1) inView.splice(at, 1);
        });
        barShow();
      });
      $$('.types, .stage, .mr-stage, .bv, .lens, .rm-pin, .reach-l, .foot').forEach(function (x) { watch.observe(x); });
    }
    addEventListener('scroll', barShow, { passive: true });
    barShow();
  }

  /* ---------- the signature at the foot of the page: fetched when it is about a screen away ---------- */
  var sign = $('.reach');
  if (sign && 'IntersectionObserver' in window && 'ResizeObserver' in window) {
    new IntersectionObserver(function (list, io) {
      if (!list[0].isIntersecting) return;
      io.disconnect();
      var s = document.createElement('script'); s.src = sign.dataset.src; document.head.appendChild(s);
    }, { rootMargin: '900px 0px' }).observe(sign);
  }

  /* ---------- viewer ---------- */
  var links = $$('a[data-lb]');
  if (links.length && window.HTMLDialogElement) {
    var dlg, stage, pic, cap, count, zoomBtn, set = [], at = 0, opener = null;

    var build = function () {
      dlg = document.createElement('dialog');
      dlg.className = 'lb';
      dlg.setAttribute('aria-label', 'Viewer');
      dlg.innerHTML =
        '<div class="lb-bar"><span class="lb-count"></span><span>' +
        '<button type="button" class="lb-zoom">Actual size</button> ' +
        '<button type="button" class="lb-close">Close</button></span></div>' +
        '<div class="lb-stage"><img alt=""></div>' +
        '<div class="lb-foot"><button type="button" class="lb-prev" aria-label="Previous">←</button>' +
        '<p class="lb-cap" aria-live="polite"></p>' +
        '<button type="button" class="lb-next" aria-label="Next">→</button></div>';
      document.body.appendChild(dlg);
      stage = $('.lb-stage', dlg); pic = $('img', stage); cap = $('.lb-cap', dlg);
      count = $('.lb-count', dlg); zoomBtn = $('.lb-zoom', dlg);

      $('.lb-close', dlg).addEventListener('click', function () { dlg.close(); });
      $('.lb-prev', dlg).addEventListener('click', function () { show(at - 1); });
      $('.lb-next', dlg).addEventListener('click', function () { show(at + 1); });
      zoomBtn.addEventListener('click', function () { zoom(); });
      pic.addEventListener('click', function (ev) { if (isSheet()) zoom(ev); });
      dlg.addEventListener('keydown', function (ev) {
        if (dlg.classList.contains('zoomed')) return;
        if (ev.key === 'ArrowLeft') show(at - 1);
        if (ev.key === 'ArrowRight') show(at + 1);
      });
      dlg.addEventListener('close', function () {
        document.body.classList.remove('lb-open');
        pic.removeAttribute('src');
        if (history.state && history.state.lb) history.back();
        if (opener) opener.focus({ preventScroll: true });
      });
      window.addEventListener('popstate', function () { if (dlg.open) dlg.close(); });

      var x0 = null, y0 = null;
      stage.addEventListener('touchstart', function (ev) {
        x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null;
        y0 = ev.touches[0].clientY;
      }, { passive: true });
      stage.addEventListener('touchend', function (ev) {
        if (x0 === null || dlg.classList.contains('zoomed')) return;
        var dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
      }, { passive: true });
    };

    var isSheet = function () { return set[at].getAttribute('data-lb') === 'sheet'; };

    /* Sheets open fitted to the screen; zooming keeps the tapped spot under the finger. */
    var zoom = function (ev) {
      var fx = 0.5, fy = 0.5;
      if (ev) {
        var r = pic.getBoundingClientRect();
        fx = (ev.clientX - r.left) / r.width; fy = (ev.clientY - r.top) / r.height;
      }
      var on = dlg.classList.toggle('zoomed');
      zoomBtn.textContent = on ? 'Fit to screen' : 'Actual size';
      if (on) {
        stage.scrollLeft = pic.offsetWidth * fx - stage.clientWidth / 2;
        stage.scrollTop = pic.offsetHeight * fy - stage.clientHeight / 2;
      }
    };

    var show = function (i) {
      at = (i + set.length) % set.length;
      var a = set[at];
      dlg.classList.remove('zoomed');
      dlg.classList.toggle('is-sheet', isSheet());
      zoomBtn.hidden = !isSheet();
      zoomBtn.textContent = 'Actual size';
      var text = a.getAttribute('data-cap');
      pic.src = a.href; pic.alt = text; cap.textContent = text;
      count.textContent = (at + 1) + ' / ' + set.length;
      $('.lb-prev', dlg).hidden = $('.lb-next', dlg).hidden = set.length < 2;
      stage.scrollTop = stage.scrollLeft = 0;
    };

    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[data-lb]');
      if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
      ev.preventDefault();
      if (!dlg) build();
      /* one entry per file, photos and sheets kept apart */
      var seen = {};
      var inLibrary = a.classList.contains('sheet-card');
      set = links.filter(function (l) {
        if (l.getAttribute('data-lb') !== a.getAttribute('data-lb') || seen[l.href]) return false;
        if (l.classList.contains('sheet-card') !== inLibrary) return false;
        seen[l.href] = 1; return true;
      });
      opener = a;
      dlg.showModal();
      document.body.classList.add('lb-open');
      history.pushState({ lb: 1 }, '');
      var i = 0;
      set.forEach(function (l, n) { if (l.href === a.href) i = n; });
      show(i);
    });
  }
})();
