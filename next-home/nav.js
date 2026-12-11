/* Header "Services": the word is a link to services.html (with a page transition), the chevron opens the dropdown.
   Source: main-site/tools/nav/nav.js, copied to next-home/nav.js by tools/nav_services.py (edit the source, not the copy).
   - Desktop: hover opens the list after a short delay and closes it after a longer one (no flicker); keyboard focus on
     "Services" opens it too; the chevron toggles it; Esc closes it and puts focus on the chevron; a click outside closes it.
   - Touch: "Services" navigates, the chevron opens the list. The phone menu (details.menu) is left alone, except that
     opening one closes the other.
   - Only a move to services.html gets the View Transition; every other link stays instant, as before. Without View
     Transitions the page fades out quickly; with reduced motion, nothing moves. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VT = 'CSSViewTransitionRule' in window;
  // dropdown item → the link it becomes on services.html (named there in nav.css; the services sit below the fold, so they just fade)
  var NAMES = { 'Interior designers': 'for-designers', 'Gyms and fitness studios': 'for-gyms', 'Retail brands and showrooms': 'for-retail' };
  function isServices(url) {
    try { var u = new URL(url, location.href); return u.origin === location.origin && /\/services\.html$/.test(u.pathname); }
    catch (e) { return false; }
  }
  var dd = d.querySelector('.top .dd[data-dd]');

  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var to = e.activation && e.activation.entry && e.activation.entry.url;
    if (!to || !isServices(to) || isServices(location.href)) { e.viewTransition.skipTransition(); return; }
    if (!dd) return;
    dd.querySelector('.dd-a').style.viewTransitionName = 'svc-head';
    if (dd.classList.contains('open')) dd.querySelector('.dd-p').style.viewTransitionName = 'dd-panel';   // fades out in 80 ms (nav.css)
    if (dd.classList.contains('open')) [].forEach.call(dd.querySelectorAll('.dd-p a'), function (a) {
      var n = NAMES[a.textContent.trim()]; if (n) a.style.viewTransitionName = 'vt-' + n;
    });
  });
  window.addEventListener('pageshow', function () { root.classList.remove('vt-fade'); });   // back to this page from the cache

  // services.html's phone menu (data-menu; the other pages' menus are handled by lp.js): a link, a tap outside or Esc closes it
  [].forEach.call(d.querySelectorAll('.top details.menu[data-menu]'), function (m) {
    m.addEventListener('click', function (e) { if (e.target.closest('a')) m.open = false; });
    d.addEventListener('click', function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); } });
  });
  if (!dd) return;

  var a = dd.querySelector('.dd-a'), b = dd.querySelector('.dd-b'), t = 0, pinned = false;   // pinned: opened by a click, so moving away doesn't close it
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  dd.classList.add('js-dd');
  function isOpen() { return dd.classList.contains('open'); }
  function set(open) {
    clearTimeout(t); if (!open) pinned = false;
    if (isOpen() === open) return;
    dd.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) [].forEach.call(d.querySelectorAll('.top details.menu[open]'), function (m) { m.open = false; });
  }
  b.addEventListener('click', function () { var o = !(isOpen() && pinned); set(o); pinned = o; });
  if (fine) {
    dd.addEventListener('mouseenter', function () { clearTimeout(t); t = setTimeout(function () { set(true); }, 110); });
    dd.addEventListener('mouseleave', function () { clearTimeout(t); if (pinned) return; t = setTimeout(function () { set(false); }, 280); });
  }
  a.addEventListener('focus', function () { try { if (a.matches(':focus-visible')) set(true); } catch (e) {} });
  dd.addEventListener('focusout', function (e) { if (!e.relatedTarget || !dd.contains(e.relatedTarget)) set(false); });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !isOpen()) return;
    var inside = dd.contains(d.activeElement); set(false); if (inside) b.focus();
  });
  d.addEventListener('click', function (e) { if (isOpen() && !dd.contains(e.target)) set(false); });
  [].forEach.call(d.querySelectorAll('.top details.menu'), function (m) {
    m.addEventListener('toggle', function () { if (m.open) set(false); });
  });

  if (!VT && !reduce) a.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || isServices(location.href)) return;
    e.preventDefault(); root.classList.add('vt-fade');
    setTimeout(function () { location.href = a.href; }, 170);
  });
})();
