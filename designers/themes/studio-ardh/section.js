/* A section through the rooftop. Everything is in pixels of the 110 dpi sheet (section-tools/make.py), set against its own written
   sizes: 26'-6" = 1021 px, 21'-8" = 836 px and 33'-3" = 1282 px, which all give 38.53 px to the foot.
   Pointing measures up from the floor below and across from the wall to the left. A 5'-8" figure stands there for scale. */
(function () {
  'use strict';
  var root = document.querySelector('.sect'); if (!root) return;
  var FT = 38.53, X0 = 574, Y0 = 668, W = 2212, H = 1676;
  var GROUND = 2237, UPPER = 1782, ROOF = 955, LEFT = 666, EDGE = 1760, RIGHT = 2596;
  var TREADS = [[1834, 1910, 2113], [1910, 1978, 2134], [1978, 2046, 2154], [2046, 2099, 2175], [2099, 2146, 2196], [2146, 2183, 2217]];
  var box = root.querySelector('.sect-d'), inner = root.querySelector('.sect-in'), svg = inner.querySelector('svg');
  var up = svg.querySelector('.up'), across = svg.querySelector('.across'), who = svg.querySelector('.who');
  var ticks = svg.querySelectorAll('.tick'), spot = inner.querySelector('.sect-spot');
  var nUp = inner.querySelector('.n-up'), nAcross = inner.querySelector('.n-across');
  var buttons = [].slice.call(root.querySelectorAll('.sect-b button')), pics = [].slice.call(root.querySelectorAll('.sect-p img')),
      says = [].slice.call(root.querySelectorAll('.sect-say p'));
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var at = null, to = null, walk = null, raf = 0, picked = 0;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function feet(px) {
    var inches = Math.round(px / FT * 12), f = Math.floor(inches / 12), i = inches % 12;
    return f ? f + '′' + (i ? '-' + i + '″' : '') : i + '″';
  }
  function floorAt(x, y) { return x < EDGE && y < UPPER ? UPPER : GROUND; }
  function standAt(x, floor) {
    if (floor === UPPER) return UPPER;
    for (var i = 0; i < TREADS.length; i++) if (x >= TREADS[i][0] && x < TREADS[i][1]) return TREADS[i][2];
    return GROUND;
  }
  function line(el, a, b, c, d) { el.setAttribute('x1', a); el.setAttribute('y1', b); el.setAttribute('x2', c); el.setAttribute('y2', d); }
  function put(el, x, y) {     // sheet pixels to a place in the box
    el.style.transform = 'translate(' + (x - X0) / W * inner.clientWidth + 'px,' + (y - Y0) / H * inner.clientHeight + 'px) translate(-50%,-50%)';
  }
  function draw() {
    var x = at.x, y = at.y, floor = floorAt(x, y), wall = x < EDGE ? LEFT : EDGE, s = 9;
    line(up, x, y, x, floor); line(across, wall, y, x, y);
    line(ticks[0], x - s, floor + s, x + s, floor - s); line(ticks[1], wall - s, y + s, wall + s, y - s);
    spot.style.transform = 'translate(' + (x - X0) / W * inner.clientWidth + 'px,' + (y - Y0) / H * inner.clientHeight + 'px)';
    nUp.textContent = feet(floor - y); nAcross.textContent = feet(x - wall);
    put(nUp, x, y + (floor - y) * .36); put(nAcross, (x + wall) / 2, y);
    var k = H / inner.clientHeight;      // sheet pixels to one screen pixel
    nUp.style.visibility = (floor - y) / k > 78 ? '' : 'hidden';
    nAcross.style.visibility = (x - wall) / k > 76 ? '' : 'hidden';
    var side = x + 70 > (x < EDGE ? EDGE - 110 : RIGHT - 20) ? -1 : 1, px = x + side * 62;
    if (walk === null || walk.floor !== floor) walk = { x: px, floor: floor };
    walk.x += (px - walk.x) * (calm.matches ? 1 : .22);
    who.setAttribute('transform', 'translate(' + walk.x + ' ' + standAt(walk.x, floor) + ') scale(' + FT * 5.667 / 100 + ')');
    return Math.abs(px - walk.x) > .5;
  }
  function tick() {
    raf = 0;
    var f = calm.matches ? 1 : .2, dx = to.x - at.x, dy = to.y - at.y, more = Math.abs(dx) + Math.abs(dy) > .6;
    if (more) { at.x += dx * f; at.y += dy * f; } else { at.x = to.x; at.y = to.y; }
    if (draw() || more) raf = requestAnimationFrame(tick);
  }
  function go(x, y) {
    to = { x: clamp(x, LEFT, RIGHT), y: clamp(y, ROOF, GROUND) };
    if (!at) at = { x: to.x, y: to.y };
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function pan() {             // on a phone the drawing is wider than its frame, so bring the chosen part to the middle
    var b = buttons[picked], spare = inner.clientWidth - box.clientWidth;
    var x = (b.dataset.x - X0) / W * inner.clientWidth - box.clientWidth / 2;
    inner.style.setProperty('--pan', spare > 1 ? -clamp(x, 0, spare) + 'px' : '0px');
  }
  function pick(i) {
    picked = i;
    buttons.forEach(function (b, n) { b.setAttribute('aria-pressed', n === i); });
    pics.forEach(function (p, n) { if (n === i) p.loading = 'eager'; p.classList.toggle('on', n === i); });
    says.forEach(function (p, n) { p.classList.toggle('on', n === i); });
    pan(); go(+buttons[i].dataset.x, +buttons[i].dataset.y);
  }
  function point(ev) {
    var r = inner.getBoundingClientRect();
    go(X0 + (ev.clientX - r.left) / r.width * W, Y0 + (ev.clientY - r.top) / r.height * H);
  }
  inner.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse') point(ev); });
  inner.addEventListener('click', point);
  inner.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') go(+buttons[picked].dataset.x, +buttons[picked].dataset.y); });
  buttons.forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
  new ResizeObserver(function () { pan(); if (at) draw(); }).observe(box);
  [spot, nUp, nAcross, svg].forEach(function (el) { el.removeAttribute('hidden'); });
  root.querySelector('.sect-b').hidden = false;
  pick(0);
})();
