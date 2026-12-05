// Everything here is an enhancement. Without JS the pages read in full and the figures are already correct.
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io = 'IntersectionObserver' in window;
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // Menu: close after choosing, on Escape, or on a tap outside.
  var menu = document.querySelector('.menu');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  }

  // Scroll reveal. Only elements still below the fold are hidden first.
  if (io && !calm) {
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    all('[data-rv]').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('rv'); rv.observe(el); }
    });
    // A jump link must never land on something still invisible.
    window.addEventListener('hashchange', function () {
      var t = document.getElementById(location.hash.slice(1));
      if (t) { var h = t.closest('.rv'); if (h) h.classList.add('in'); }
    });
  }

  // Counters: count up once when the stat row enters view.
  var stats = document.querySelector('.stats');
  if (stats && io && !calm) {
    var once = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      once.disconnect();
      all('[data-count]').forEach(function (el) {
        var end = +el.getAttribute('data-count'), start = null;
        el.textContent = '0';
        requestAnimationFrame(function tick(t) {
          if (start === null) start = t;
          var p = Math.min(1, (t - start) / 900);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        });
        // If frames are throttled (background tab), still finish on the true figure.
        setTimeout(function () { el.textContent = end; }, 1300);
      });
    }, { threshold: 0.6 });
    once.observe(stats);
  }

  // Twelve steps: mark where the reader is.
  var steps = all('.steps li');
  if (steps.length) {
    var cells = all('.index a'), label = document.getElementById('now'), bar = document.querySelector('.bar i');
    var current = -2, queued = false, wide = window.matchMedia('(min-width: 960px)');
    var mark = function () {
      queued = false;
      var line = Math.min(window.innerHeight * 0.4, 200), n = 0;
      if (wide.matches) {
        // Four columns side by side, so scroll position says nothing: mark only the step that was tapped.
        n = steps.map(function (s) { return '#' + s.id; }).indexOf(location.hash);
      } else {
        steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < line) n = i; });
      }
      if (n === current) return;
      current = n;
      cells.forEach(function (c, i) {
        c.classList.toggle('on', i === n);
        if (i === n) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current');
      });
      if (label) label.textContent = 'Step ' + (n + 1) + ' of 12';
      if (bar) bar.style.transform = 'scaleX(' + (n + 1) / 12 + ')';
    };
    window.addEventListener('hashchange', mark);
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  // Approvals picker.
  var picker = document.querySelector('.picker');
  if (picker) {
    var show = function () {
      var v = picker.querySelector('input:checked').value;
      all('[data-answer]').forEach(function (a) { a.hidden = a.getAttribute('data-answer') !== v; });
    };
    picker.addEventListener('change', show);
    show();
  }

  // Where we work: one emirate at a time. Without JS all seven are listed.
  var panels = document.querySelector('.panels');
  if (panels) {
    var ems = all('.em'), pins = all('.map a');
    var pick = function (id) {
      if (!ems.some(function (x) { return x.id === id; })) return false;
      ems.forEach(function (x) { x.classList.toggle('on', x.id === id); });
      pins.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      return true;
    };
    panels.classList.add('tabbed');
    var start = location.hash.slice(1);
    if (pick(start)) document.getElementById(start).scrollIntoView(); else pick('dubai');
    pins.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var id = a.getAttribute('href').slice(1);
        pick(id);
        var box = document.getElementById(id).getBoundingClientRect();
        if (box.top > window.innerHeight * 0.6 || box.top < 0) document.getElementById(id).scrollIntoView();
      });
    });
    window.addEventListener('hashchange', function () { pick(location.hash.slice(1)); });
  }

  // Header: show which section is on screen.
  var spy = all('[data-spy]');
  if (spy.length && io) {
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        spy.forEach(function (a) {
          if (a.getAttribute('data-spy') !== e.target.id) return;
          if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    spy.forEach(function (a) { seen.observe(document.getElementById(a.getAttribute('data-spy'))); });
  }

  // Enquiry form. This is a concept: it validates, shows what would be sent, and sends nothing.
  var form = document.getElementById('enquiry');
  if (form) {
    var prefill = function (search) {
      var q = new URLSearchParams(search);
      ['service', 'emirate'].forEach(function (k) {
        var want = q.get(k), sel = form.elements[k];
        if (want) Array.prototype.forEach.call(sel.options, function (o) { if (o.text === want) sel.value = o.value; });
      });
    };
    prefill(location.search);
    // "?service=…#contact" and "?emirate=…#contact" links fill the form in place, without reloading the page.
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="?"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      prefill(a.getAttribute('href').split('#')[0]);
      var done = document.getElementById('sent');
      done.hidden = true; form.hidden = false;
      document.getElementById('contact').scrollIntoView();
    });
    var err = form.querySelector('.err'), sent = document.getElementById('sent');
    form.noValidate = true;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = Array.prototype.filter.call(form.elements, function (f) {
        if (!f.willValidate) return false;
        var wrong = !f.checkValidity() || (f.required && !f.value.trim());
        f.classList.toggle('bad', wrong);
        f.setAttribute('aria-invalid', wrong);
        return wrong;
      });
      if (bad.length) {
        err.textContent = 'Please complete: ' + bad.map(function (f) { return f.getAttribute('data-label'); }).join(', ') + '.';
        err.hidden = false;
        bad[0].focus();
        return;
      }
      err.hidden = true;
      var dl = sent.querySelector('dl');
      dl.textContent = '';
      Array.prototype.forEach.call(form.elements, function (f) {
        if (!f.name || !f.value.trim()) return;
        var row = document.createElement('div'), t = document.createElement('dt'), d = document.createElement('dd');
        t.textContent = f.getAttribute('data-label');
        d.textContent = f.value;
        row.appendChild(t); row.appendChild(d); dl.appendChild(row);
      });
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
    });
    sent.querySelector('button').addEventListener('click', function () {
      sent.hidden = true; form.hidden = false; form.elements.name.focus();
    });
  }
})();
