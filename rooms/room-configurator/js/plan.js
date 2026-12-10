/* The little floor plan in the corner once you have stepped inside: the room from above, where you stand
   and which way you look. Click it to walk there. Reads root.viewer (js/view.js) and the plans that
   tools/plan.js draws from the room models into js/plans.js (window.RoomPlans). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function make(tag, attrs, into) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (into) into.appendChild(n);
    return n;
  }

  function Plan(root) {
    var box = root.querySelector('.bv-box'), api = root.viewer, ALL = window.RoomPlans || {}, id = root.getAttribute('data-room');
    var pick = function () { var st = api && api.style ? api.style() : ''; return ALL[id + ':' + st] || ALL[id] || ALL[id + ':' + ((api.room.styles || [])[0] || '')]; };
    var P = api && pick();
    if (!box || !P || !api) return;
    var X = P.size[0], Z = P.size[1], m = (P.T || 6) + 5;
    var wrap = document.createElement('div');
    wrap.className = 'bv-plan';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.title = 'Click the plan to walk there';
    var svg = make('svg', { viewBox: -m + ' ' + -m + ' ' + (X + 2 * m) + ' ' + (Z + 2 * m), focusable: 'false' }, wrap);
    var R0 = P.rug || [0, 0, 0, 0], rug = make('rect', { 'class': 'rug', x: R0[0], y: R0[1], width: R0[2] - R0[0], height: R0[3] - R0[1] }, svg);
    var things = make('path', { 'class': 'things', d: P.things }, svg);
    var first = ALL[id + ':' + ((api.room.styles || [])[0] || '')] || P;      // the walls are the same in every style
    make('path', { 'class': 'openings', d: P.openings || first.openings }, svg);
    make('path', { 'class': 'walls', d: P.walls || first.walls }, svg);
    var you = make('g', {}, svg), cone = make('path', { 'class': 'cone' }, you);
    make('circle', { 'class': 'dot', r: 4.6 }, you);
    box.appendChild(wrap);

    root.addEventListener('roomview:scene', function () {
      var Q = pick();
      if (!Q) return;
      things.setAttribute('d', Q.things);
      var q = Q.rug || [0, 0, 0, 0]; rug.setAttribute('x', q[0]); rug.setAttribute('y', q[1]); rug.setAttribute('width', q[2] - q[0]); rug.setAttribute('height', q[3] - q[1]);
    });
    root.addEventListener('roomview:ready', function () { root.dispatchEvent(new CustomEvent('roomview:scene')); });
    var shown = false, raf = 0, seen = true;
    function frame() {
      raf = 0;
      var s = api.state(), on = s.mode === 'in' && !s.move && !root.hidden;
      if (on !== shown) { shown = on; wrap.classList.toggle('on', on); }
      if (on) {
        var c = api.camera && api.camera(), half = c && c.p00 ? Math.atan(1 / c.p00) : .6;
        var r = 34, h = Math.min(half, .9), cx = r * Math.cos(h), cy = r * Math.sin(h);
        you.setAttribute('transform', 'translate(' + s.x.toFixed(1) + ' ' + s.z.toFixed(1) + ') rotate(' + (90 - s.head * 180 / Math.PI).toFixed(1) + ')');
        cone.setAttribute('d', 'M0 0L' + cx.toFixed(1) + ' ' + (-cy).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + 'Z');
      }
      if (seen) raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (hit) {
      seen = hit[hit.length - 1].isIntersecting;
      if (seen && !raf) raf = requestAnimationFrame(frame);
    }).observe(root);

    wrap.addEventListener('click', function (ev) {
      var s = api.state(), w = api.walk && api.walk();
      if (s.mode !== 'in' || s.move || !w) return;
      var mtx = svg.getScreenCTM();
      if (!mtx) return;
      var p = svg.createSVGPoint();
      p.x = ev.clientX; p.y = ev.clientY;
      p = p.matrixTransform(mtx.inverse());
      var at = w.nearest(Math.max(0, Math.min(X - 1, p.x)), Math.max(0, Math.min(Z - 1, p.y)));
      if (at) api.walkTo(at[0], at[1]);
    });
    ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) { wrap.addEventListener(t, function (ev) { ev.stopPropagation(); }, { passive: true }); });
  }

  function boot() {
    if (!window.IntersectionObserver || !window.requestAnimationFrame) return;
    var tries = 0;
    (function look() {
      var left = 0;
      Array.prototype.forEach.call(document.querySelectorAll('[data-room-view]'), function (root) {
        if (root.rvPlan) return;
        if (root.viewer && root.viewer.state) { root.rvPlan = true; Plan(root); } else left++;
      });
      if (left && ++tries < 60) setTimeout(look, 250);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
