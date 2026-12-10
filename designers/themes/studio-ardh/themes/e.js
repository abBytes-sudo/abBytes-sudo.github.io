/* Theme E, Studio (trial). Two small things the live scripts don't do:
   1. the header knows whether it lies over something dark (the opening, a 3D screen) or the light page;
   2. the three things to try share one panel, a tab each. They all stay laid out side by side, so each one's own script
      measures it as usual; only the one chosen is in view and reachable. */
(function () {
  'use strict';
  var top = document.querySelector('.top');
  var darks = [].slice.call(document.querySelectorAll('.types, .s3, .reach, .phead, .stage, .proj, .rm'));
  function over() {
    if (!top) return;
    var y = top.getBoundingClientRect().bottom - 10, dark = darks.some(function (d) {
      if (d.classList.contains('e-near-end')) return false;      /* the opening ends in the light, so the header goes light with it */
      var r = d.getBoundingClientRect(); return r.top < y && r.bottom > y;
    });
    top.setAttribute('data-over', dark ? 'dark' : 'light');
  }
  addEventListener('scroll', function () { requestAnimationFrame(over); }, { passive: true });
  addEventListener('resize', over);
  over();

  /* the opening: how far through it you are, for the progress line and the cue to keep scrolling */
  var types = document.querySelector('.types'), run = document.querySelector('.types-run');
  function progress() {
    if (!types || !run || !types.classList.contains('is-live')) return;
    var r = run.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    types.style.setProperty('--p', p.toFixed(4));
    types.classList.toggle('e-near-end', p > 0.86);
    over();
  }
  addEventListener('scroll', function () { requestAnimationFrame(progress); }, { passive: true });
  addEventListener('resize', progress); addEventListener('load', progress); progress();

  var box = document.querySelector('.s3'); if (!box) return;
  /* fetch every picture in the panel once it is near, so a tab never opens on a blank */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es, io) {
    if (!es[0].isIntersecting) return; io.disconnect();
    [].forEach.call(box.querySelectorAll('img[loading="lazy"]'), function (i) { i.loading = 'eager'; });
  }, { rootMargin: '100% 0px' }).observe(box);
  var tabs = [].slice.call(box.querySelectorAll('[role="tab"]')), panes = [].slice.call(box.querySelectorAll('.s3-pane'));
  var view = box.querySelector('.s3-view'), track = box.querySelector('.s3-track'), mark = box.querySelector('.s3-mark');
  var list = box.querySelector('.s3-tabs'), at = 0;
  list.hidden = false; box.classList.add('tabbed');
  function fit() {
    view.style.height = panes[at].offsetHeight + 'px';
    var t = tabs[at]; mark.style.width = t.offsetWidth + 'px'; mark.style.transform = 'translateX(' + t.offsetLeft + 'px)';
  }
  function pick(i, focus) {
    at = i;
    tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
    panes.forEach(function (p, j) { p.inert = j !== i; p.classList.toggle('on', j === i); });
    track.style.transform = 'translateX(' + (-100 * i) + '%)';
    fit();
    if (focus) tabs[i].focus();
    dispatchEvent(new Event('scroll'));       /* the live scripts look again at what is on screen */
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(i); });
    t.addEventListener('keydown', function (ev) {
      var k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!k) return;
      ev.preventDefault(); pick((at + k + tabs.length) % tabs.length, true);
    });
  });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(fit); panes.forEach(function (p) { ro.observe(p); }); ro.observe(list); }
  addEventListener('resize', fit);
  pick(0);
  /* a link to one of the rooms opens its tab */
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href*="#bed-"], a[href*="#s3-"]'); if (!a) return;
    var id = a.getAttribute('href').split('#')[1], room = document.getElementById(id), pane = room && room.closest('.s3-pane');
    if (!pane) return;
    ev.preventDefault();
    pick(panes.indexOf(pane));
    box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
})();
