/* The three room tabs: one room shows at a time. Arrow keys move between tabs; #living, #bedroom or #study in the
   address opens that room. The viewer starts a room when it comes into view, so a hidden room costs nothing. */
(function () {
  'use strict';
  var tabs = [].slice.call(document.querySelectorAll('.ml-tabs [role="tab"]'));
  if (!tabs.length) return;
  var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
  var at = 0, embed = document.documentElement.classList.contains('embed');
  function pick(i, focus) {
    if (i === at && !panes[i].hidden) { if (focus) tabs[i].focus(); return; }
    at = i;
    tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
    panes.forEach(function (p, j) { p.hidden = j !== i; p.classList.toggle('in', j === i); });
    if (focus) tabs[i].focus();
    var key = panes[i].id.replace(/^p-/, '');
    if (history.replaceState && !embed) history.replaceState(null, '', '#' + key);
    dispatchEvent(new Event('resize'));
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(i); });
    t.addEventListener('keydown', function (ev) {
      var k = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[ev.key]; if (!k) return;
      ev.preventDefault();
      pick(k === -99 ? 0 : k === 99 ? tabs.length - 1 : (at + k + tabs.length) % tabs.length, true);
    });
  });
  /* #living, #bedroom or #study opens that room; with &embed=1 (see embed.js) it is the only thing on the page */
  var keys = panes.map(function (p) { return p.id.replace(/^p-/, ''); });
  function fromHash() { var h = location.hash.replace(/^#/, '').split('&'), i = keys.indexOf(h[0]); if (i >= 0) pick(i); }
  fromHash();
  addEventListener('hashchange', fromHash);
})();
