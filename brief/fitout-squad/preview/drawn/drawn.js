/* Loaded in <head> so the .js class is set before first paint. Everything here is an
   enhancement: with the file blocked, the pages still read and every link still works. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  function menu() {
    var btn = document.querySelector('.menu-btn');
    var nav = document.getElementById('nav');
    if (!btn || !nav) return;
    var top = document.querySelector('.top');
    var wide = window.matchMedia('(min-width: 900px)');
    var behind = document.querySelectorAll('main, .foot, .concept');

    function set(open) {
      if (open) root.style.setProperty('--menu-top', Math.round(top.getBoundingClientRect().bottom) + 'px');
      nav.classList.toggle('open', open);
      root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
      each(behind, function (el) { el.inert = open; });
    }
    btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); }
    });
    if (wide.addEventListener) wide.addEventListener('change', function () { set(false); });
    /* coming back with the browser's back button must not restore an open menu */
    window.addEventListener('pageshow', function (e) { if (e.persisted) set(false); });
  }

  function reveal() {
    var items = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window) || calm.matches) {
      each(items, function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        /* anything already scrolled past (an anchor jump) is shown too */
        if (en.isIntersecting || en.boundingClientRect.top < 0) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    each(items, function (el) { io.observe(el); });
    window.addEventListener('beforeprint', function () { each(items, function (el) { el.classList.add('in'); }); });
  }

  /* the twelve steps: a line fills as you read, and each number inks in as it is passed */
  function steps() {
    var box = document.querySelector('.phases');
    if (!box) return;
    var fill = box.querySelector('.rail i');
    var rows = box.querySelectorAll('.steps li');
    var queued = false;
    function draw() {
      queued = false;
      var mark = window.innerHeight * 0.7;
      var r = box.getBoundingClientRect();
      var p = calm.matches ? 1 : Math.min(1, Math.max(0, (mark - r.top) / r.height));
      if (fill) fill.style.transform = 'scaleY(' + p.toFixed(3) + ')';
      each(rows, function (li) {
        li.classList.toggle('on', calm.matches || li.getBoundingClientRect().top < mark);
      });
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    draw();
  }

  function layers() {
    var bar = document.querySelector('.layers');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      each(document.querySelectorAll('[data-layer="' + b.value + '"]'), function (g) {
        g.classList.toggle('off', !on);
      });
    });
  }

  function filters() {
    var bar = document.querySelector('.filters');
    if (!bar) return;
    var cards = document.querySelectorAll('.book > li');
    var count = document.getElementById('count');
    function apply(value) {
      var n = 0;
      each(bar.querySelectorAll('button'), function (b) {
        b.setAttribute('aria-pressed', b.value === value ? 'true' : 'false');
      });
      each(cards, function (li) {
        var show = value === 'all' || li.getAttribute('data-sector') === value;
        li.hidden = !show;
        li.classList.remove('filtered');
        if (show) {
          n += 1;
          void li.offsetWidth;
          li.classList.add('filtered', 'in');
        }
      });
      if (count) count.textContent = n + (n === 1 ? ' plate' : ' plates') + ' shown';
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) apply(b.value);
    });
    function fromHash() {
      var h = location.hash.slice(1);
      if (h && bar.querySelector('button[value="' + h.replace(/[^a-z]/g, '') + '"]')) apply(h);
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  /* The enquiry form is a demonstration. It validates, then says plainly that nothing was sent.
     There is no action, no network call and no storage. */
  function brief() {
    var form = document.getElementById('brief-form');
    if (!form) return;
    var done = document.getElementById('sent');
    var button = form.querySelector('button[type="submit"]');
    button.disabled = false;

    function check(field) {
      var err = document.getElementById('e-' + field.name);
      var value = field.value.trim();
      var msg = '';
      if (field.required && !value) msg = field.getAttribute('data-missing');
      else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) msg = 'That email address looks incomplete.';
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) { err.textContent = msg; err.hidden = !msg; }
      return !msg;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      each(form.querySelectorAll('input, select, textarea'), function (f) {
        if (!check(f) && !first) first = f;
      });
      if (first) { done.hidden = true; first.focus(); return; }
      done.hidden = false;
      done.focus();
    });
    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') check(e.target);
    });
  }

  function start() { menu(); reveal(); steps(); layers(); filters(); brief(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
