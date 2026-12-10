/* The little floor plan in the corner of a 3D bedroom, as the opening on Home has it: the room from above, where you
   stand and which way you look, and a click on it to walk there. It shows once you have stepped inside.
   Works with any viewer that exposes root.bedroom (bedroom-view.js, themes/e-bedroom.js, themes/configurator-view.js).
   Plans are drawn ahead of time from each room's model (outlines of the furniture, the rug, walls, doors, windows).
   Which plan: data-plan="gold" or "blue"; otherwise the gold mount gets gold and the rest blue (the B-01 room). */
(function () {
  'use strict';
  var PLANS = {"gold":{"size":[192,156],"T":5,"rug":[37,22,133,144],"top":"M34 0.5L128 0.5L127.5 5L125.5 6L120.5 5L119 6.5L119 11.5L116 14.5L117 19.5L115.5 22L113 22.5L123 23.5L122.5 26L119 26.5L119 31.5L118 32.5L119 55.5L116 56.5L120 59.5L120 84.5L118 85.5L117.5 89L109.5 88L106.5 89L98.5 89L97.5 88L85.5 89L83.5 87L74.5 89L52 88.5L50 84.5L50 81.5L47 80.5L47 77.5L49 73.5L47 66.5L47 61.5L51 56.5L50 43.5L52 41.5L52 38.5L50 36.5L50 30.5L52 29.5L52 26.5L48.5 26L48 23.5L58 22.5L54.5 22L52 19.5L53 13.5L51.5 12L49 16.5L43.5 20L37.5 20L32.5 17L30 12.5L30 5.5L32 1.5ZM139 0.5L152.5 0L155 2.5L157 6.5L157 11.5L155 15.5L151.5 18L148.5 20L143.5 20L137 15.5L135 11.5L135 6.5ZM188 43.5L189 43.5L190 46.5L189 49.5L190 50.5L190 59.5L189 60.5L190 61.5L189 63.5L190 64.5L189 67.5L190 68.5L189 70.5L190 71.5L190 76.5L189 77.5L190 78.5L190 89.5L189 90.5L190 91.5L190 105.5L189 106.5L190 110.5L187.5 113L186.5 112L181.5 112L180 109.5L179 104.5L183 100.5L183 94.5L188 94.5L188 86.5L189 85.5L188 84.5L188 66.5L189 65.5L187.5 62L183 61.5L182 55.5L179 51.5L179 49.5L181.5 44L186.5 45ZM148 140.5L189.5 140L190 155.5L174.5 156L132.5 156L132.5 153L147.5 153Z","things":"M26 0.5L127.5 0L128 4.5L122 6.5L122 22.5L123.5 24L126.5 24L128 27.5L128 33.5L127 34.5L128 42.5L126 44.5L127 49.5L127 57.5L126 58.5L127 72.5L126 73.5L126 83.5L125 84.5L126 90.5L124.5 92L118.5 92L114.5 91L109.5 91L108.5 92L98.5 92L97.5 91L92.5 91L91.5 92L80.5 92L79.5 91L76.5 92L65.5 92L64.5 91L49.5 92L44.5 91L44 86.5L45 84.5L43 80.5L44 75.5L41 69.5L44 58.5L43 57.5L44 44.5L42 42.5L42 37.5L43 36.5L42 27.5L43.5 24L47.5 24L49 22.5L49 18.5L46.5 18L43.5 20L37.5 20L34.5 18L26.5 18ZM131 0.5L160.5 0L161 16.5L159.5 18L151.5 18L148.5 20L143.5 20L140.5 18L132.5 18L131 16.5ZM188 43.5L189 43.5L190 46.5L189 49.5L190 50.5L190 59.5L189 60.5L190 61.5L189 63.5L190 64.5L189 67.5L190 68.5L189 70.5L190 71.5L190 76.5L189 77.5L190 78.5L190 89.5L189 90.5L190 91.5L190 105.5L189 106.5L190 110.5L188.5 113L181.5 112L180 108.5L179 104.5L183 100.5L183 91.5L188 91.5L188 86.5L189 85.5L188 84.5L188 66.5L189 65.5L187.5 64L186.5 65L182 63.5L182 55.5L179 51.5L179 49.5L181.5 44L186.5 45ZM155 139.5L166.5 140L170.5 139L171.5 140L178.5 140L182.5 139L190 140.5L189.5 156L169.5 156L132 155.5L132.5 153L147.5 153L148 140.5Z","walls":"M0 0L192 0M-5 -5L197 -5M192 0L192 48M192 108L192 156M197 -5L197 48M197 108L197 161M192 48L197 48M192 108L197 108M192 156L125 156M91 156L39 156M0 156L0 156M197 161L125 161M91 161L39 161M0 161L-5 161M125 156L125 161M91 156L91 161M39 156L39 161M0 156L0 161M0 156L0 0M-5 161L-5 -5","openings":"M192 48L192 108M194.5 48L194.5 108M197 48L197 108M122 157L94 157L94 159L122 159ZM36 157L3 157L3 159L36 159Z"},"blue":{"size":[156,192],"T":5,"rug":[7,30,125,111],"top":"M11 2.5L18.5 2L22 5.5L22 12.5L19 15.5L11.5 16L8 12.5L8 5.5ZM26 2.5L96.5 3L99.5 2L101 3.5L100.5 7L90 7.5L92.5 8L95 10.5L95 14.5L92.5 17L90.5 18L72 18.5L72 21.5L70.5 23L97.5 23L98 25.5L94.5 26L93.5 28L91 28.5L91 32.5L88 33.5L87.5 37L83 36.5L83 38.5L88 43.5L88 46.5L84.5 47L83.5 46L82.5 49L79 49.5L81 50.5L81 54.5L77 55.5L77 58.5L79 59.5L79 61.5L74.5 62L74 59.5L71.5 59L70.5 62L66.5 62L66 57.5L69.5 57L70 53.5L66.5 53L64 50.5L64 45.5L68.5 45L71 47.5L71.5 53L74 52.5L74.5 49L78 48.5L78 46.5L74 43.5L74 40.5L78 39.5L78 35.5L80 34.5L80 30.5L85 29.5L84.5 27L82.5 29L79.5 29L76.5 29L75.5 26L67.5 26L67 29.5L64.5 30L64 33.5L60.5 34L59.5 37L55.5 37L55 33.5L58.5 33L59 29.5L63 28.5L62.5 26L60.5 26L59.5 28L55.5 28L54.5 26L46.5 26L45.5 29L41.5 29L41 32.5L44.5 34L45.5 30L50 30.5L50 33.5L46 34.5L48 36.5L48 38.5L50 39.5L50 42.5L45.5 43L44.5 42L44 43.5L48 46.5L48.5 51L54 52.5L54 56.5L50 57.5L49.5 62L38.5 62L38 58.5L40.5 58L41 55.5L39.5 54L38.5 57L35.5 57L35 53.5L38 52.5L38 50.5L36 49.5L36 46.5L40 45.5L40 42.5L38 41.5L38 38.5L40 37.5L40 33.5L37.5 33L37 36.5L33.5 37L32 35.5L32 30.5L35 29.5L35 26.5L27.5 26L27 23.5L56 22.5L54 21.5L53.5 18L36.5 18L31.5 16L31 10.5L33.5 8L36 7.5L25.5 7L25 3.5ZM107 2.5L114.5 2L118 5.5L118 12.5L115 15.5L107.5 16L104 12.5L104 5.5ZM3 38.5L7.5 38L12 41.5L12 47.5L9 51.5L9 57.5L5.5 57L4 59.5L5 61.5L4 65.5L5 66.5L4 69.5L5 73.5L4 76.5L5 77.5L4 81.5L5 83.5L4 86.5L5 87.5L4 90.5L5 94.5L4 97.5L5 98.5L4 102.5L5 104.5L4 107.5L5 108.5L4 113.5L5 122.5L4 124.5L5 126.5L4 128.5L5 133.5L10 135.5L10 140.5L12 144.5L12 150.5L8.5 155L3 154.5L4 147.5L3 146.5L3 88.5L2 87.5L3 85.5L3 57.5L2 54.5L3 53.5L3 44.5L4 43.5L3 41.5L5 40.5ZM151 39.5L154.5 39L156 40.5L156 52.5L155 53.5L156 80.5L153.5 82L149 80.5L149 78.5L151 76.5L151 44.5L149 42.5L149 40.5Z","things":"M0 0.5L29.5 0L30.5 3L95.5 3L96.5 0L125.5 0L126 16.5L124.5 18L99 18.5L99 22.5L104 24.5L104 39.5L103 40.5L104 47.5L103 51.5L104 61.5L99 62.5L99 69.5L97.5 71L28.5 71L27 69.5L27 62.5L22 61.5L22 53.5L23 52.5L22 50.5L22 43.5L23 42.5L22 39.5L22 24.5L27 22.5L27 18.5L1.5 18L0 16.5ZM3 38.5L9.5 38L12 41.5L11 51.5L9 52.5L11 54.5L11 56.5L9 57.5L11 59.5L11 61.5L9 62.5L11 65.5L8.5 66L6.5 64L4 65.5L5 66.5L4 69.5L5 73.5L4 76.5L5 77.5L4 81.5L5 83.5L4 86.5L5 87.5L4 90.5L5 94.5L4 97.5L5 98.5L4 102.5L5 104.5L4 107.5L5 108.5L4 113.5L5 122.5L4 124.5L12 128.5L10 130.5L10 132.5L12 134.5L10 135.5L10 137.5L12 138.5L12 140.5L10 141.5L12 144.5L12 150.5L10 153.5L12 155.5L8.5 156L3 154.5L4 147.5L3 146.5L3 88.5L2 87.5L3 85.5L3 57.5L2 54.5L3 53.5L3 41.5L5 40.5ZM148 39.5L154.5 39L156 40.5L156 52.5L155 53.5L156 80.5L154.5 82L148 81.5ZM34 80.5L90.5 80L91 96.5L34.5 97Z","walls":"M0 0L156 0M-5 -5L161 -5M0 192L0 138M0 54L0 0M-5 197L-5 138M-5 54L-5 -5M0 138L-5 138M0 54L-5 54M156 192L108 192M48 192L0 192M161 197L108 197M48 197L-5 197M108 192L108 197M48 192L48 197M156 0L156 0M156 39L156 90M156 125L156 192M161 -5L161 0M161 39L161 90M161 125L161 197M156 0L161 0M156 39L161 39M156 90L161 90M156 125L161 125","openings":"M0 138L0 54M-2.5 138L-2.5 54M-5 138L-5 54M108 192L48 192M108 194.5L48 194.5M108 197L48 197M157 3L159 3L159 36L157 36ZM157 93L159 93L159 122L157 122Z"}};
  var NS = 'http://www.w3.org/2000/svg';
  function make(tag, attrs, into) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (into) into.appendChild(n);
    return n;
  }

  function Plan(root) {
    var box = root.querySelector('.bv-box'), api = root.bedroom;
    var key = root.getAttribute('data-plan') || (root.hasAttribute('data-bedroom-gold') ? 'gold' : 'blue'), P = PLANS[key];
    if (!box || !P) return;
    var X = P.size[0], Z = P.size[1], m = P.T + 5;
    var wrap = document.createElement('div');
    wrap.className = 'bv-plan';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.title = 'Click the plan to walk there';
    var svg = make('svg', { viewBox: -m + ' ' + -m + ' ' + (X + 2 * m) + ' ' + (Z + 2 * m), focusable: 'false' }, wrap);
    make('rect', { 'class': 'rug', x: P.rug[0], y: P.rug[1], width: P.rug[2] - P.rug[0], height: P.rug[3] - P.rug[1] }, svg);
    make('path', { 'class': 'top', d: P.top }, svg);
    make('path', { 'class': 'things', d: P.things }, svg);
    make('path', { 'class': 'openings', d: P.openings }, svg);
    make('path', { 'class': 'walls', d: P.walls }, svg);
    var you = make('g', {}, svg), cone = make('path', { 'class': 'cone' }, you);
    make('circle', { 'class': 'dot', r: 4.6 }, you);
    box.appendChild(wrap);

    var shown = false, raf = 0, seen = true;
    function frame() {
      raf = 0;
      var s = api.state(), on = s.mode === 'in' && !s.move;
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
      Array.prototype.forEach.call(document.querySelectorAll('.bv'), function (root) {
        if (root.bvPlan) return;
        if (root.bedroom && root.bedroom.state) { root.bvPlan = true; Plan(root); } else left++;
      });
      if (left && ++tries < 40) setTimeout(look, 250);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
