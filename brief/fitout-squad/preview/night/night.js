/* Fitout Squad concept, Night direction. Everything here is enhancement: the pages read and navigate without it.
   Nothing is sent or stored anywhere. */
(function () {
  window.__night = true;
  var root = document.documentElement;
  var motion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* fade photographs in as they arrive */
  $$('.ph img').forEach(function (img) {
    if (img.complete) return;
    img.classList.add('wait');
    var done = function () { img.classList.remove('wait'); };
    img.addEventListener('load', done);
    img.addEventListener('error', done);
  });

  /* scroll reveal */
  var reveal = $$('.rv, .plate');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    reveal.forEach(function (el) { io.observe(el); });
  } else {
    reveal.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* header, parallax, process rail, lookbook progress: one scroll handler */
  var top = $('.top');
  var pars = motion ? $$('.par') : [];
  var steps = $('.steps');
  var fill = steps && $('.rail i', steps);
  var stepEls = steps ? $$('.step', steps) : [];
  var bar = $('.progress');
  var queued = false;

  function frame() {
    queued = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (top) top.classList.toggle('solid', y > 40);
    pars.forEach(function (el) {
      var host = el.parentNode.getBoundingClientRect();
      if (host.bottom < 0 || host.top > vh) return;
      var shift = Math.max(-1, Math.min(1, -host.top / host.height));
      el.style.transform = 'translate3d(0,' + (shift * host.height * 0.045).toFixed(1) + 'px,0)';
    });
    if (steps) {
      var line = vh * 0.68, r = steps.getBoundingClientRect();
      if (fill && motion) fill.style.transform = 'scaleY(' + Math.max(0, Math.min(1, (line - r.top) / r.height)).toFixed(3) + ')';
      stepEls.forEach(function (s) { s.classList.toggle('lit', s.getBoundingClientRect().top < line); });
    }
    if (bar) {
      var max = root.scrollHeight - vh;
      bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';
    }
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  frame();

  /* menu: native <details>, plus scroll lock, Escape, and close on tap */
  var menu = $('.menu');
  if (menu) {
    var sheetOpen = function () {
      root.classList.toggle('locked', menu.open);
      if (top) top.classList.toggle('solid', menu.open || window.scrollY > 40);
    };
    menu.addEventListener('toggle', sheetOpen);
    $$('.sheet a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.open = false; sheetOpen(); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); }
    });
    window.addEventListener('pageshow', function () { menu.open = false; sheetOpen(); });
  }

  /* lookbook chapter index */
  var chapLinks = $$('.chapnav a');
  if (chapLinks.length && 'IntersectionObserver' in window) {
    var strip = $('.chapnav ul');
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        chapLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + e.target.id) {
            a.setAttribute('aria-current', 'true');
            strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: motion ? 'smooth' : 'auto' });
          } else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    $$('section.chapter').forEach(function (s) { spy.observe(s); });
  }

  /* lookbook viewer */
  var viewer = $('.viewer');
  if (viewer && viewer.showModal) {
    var track = $('.track', viewer), title = $('.vt b', viewer), count = $('.count', viewer);
    var plates = $$('.plate'), current = 0, opener = null;
    plates.forEach(function (p) {
      var img = $('img', p), slide = document.createElement('div'), big = document.createElement('img');
      slide.className = 'slide';
      big.alt = img.alt; big.loading = 'lazy'; big.decoding = 'async';
      big.width = img.getAttribute('width'); big.height = img.getAttribute('height');
      big.dataset.src = img.getAttribute('src');
      slide.appendChild(big); track.appendChild(slide);
    });
    var slides = $$('.slide img', track);
    var load = function (i) {
      [i - 1, i, i + 1].forEach(function (n) {
        var im = slides[n];
        if (im && !im.getAttribute('src')) im.src = im.dataset.src;
      });
    };
    var label = function (i) {
      current = i; load(i);
      title.textContent = plates[i].dataset.title;
      count.textContent = (i + 1) + ' / ' + plates.length;
    };
    var go = function (i, smooth) {
      i = Math.max(0, Math.min(plates.length - 1, i));
      label(i);
      track.scrollTo({ left: i * track.clientWidth, behavior: smooth && motion ? 'smooth' : 'auto' });
    };
    plates.forEach(function (p, i) {
      $('button', p).addEventListener('click', function () {
        opener = this;
        viewer.showModal(); root.classList.add('locked'); go(i, false);
      });
    });
    var t;
    track.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (viewer.open && i !== current) label(i);
      }, 60);
    }, { passive: true });
    $('[data-prev]', viewer).addEventListener('click', function () { go(current - 1, true); });
    $('[data-next]', viewer).addEventListener('click', function () { go(current + 1, true); });
    $('[data-close]', viewer).addEventListener('click', function () { viewer.close(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1, true); }
    });
    viewer.addEventListener('close', function () {
      root.classList.remove('locked');
      if (opener) opener.focus({ preventScroll: true });
    });
  }

  /* enquiry preview: builds a readable summary on the page. Nothing leaves the browser. */
  var form = $('form.enquiry');
  if (form) {
    var want = new URLSearchParams(location.search).get('space');
    if (want) $$('input[name="Space"]', form).forEach(function (r) { if (r.dataset.key === want) r.checked = true; });
    var out = $('.summary', form), dl = $('dl', out);
    var render = function () {
      dl.textContent = '';
      ['Space', 'Emirate', 'Size', 'Timing', 'Work'].forEach(function (name) {
        var picked = $$('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; });
        var dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = name;
        dd.textContent = picked.length ? picked.join(', ') : 'Not chosen yet';
        dl.appendChild(dt); dl.appendChild(dd);
      });
    };
    $('[data-preview]', form).hidden = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      render(); out.hidden = false;
      out.scrollIntoView({ block: 'nearest', behavior: motion ? 'smooth' : 'auto' });
    });
    form.addEventListener('change', function () { if (!out.hidden) render(); });
  }
})();
