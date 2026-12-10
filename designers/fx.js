/* Infinite Systems · the moving parts of the page. Everything here is decoration:
   the page reads and works the same if this file never loads. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, w = window;
  w.FX = true;
  var CALM = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var LOW = root.classList.contains('lite') || !!(navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  var FINE = !!(w.matchMedia && w.matchMedia('(hover: hover) and (pointer: fine)').matches);
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  /* ---- things arrive as you reach them ---- */
  var rv = $$('[data-rv]');
  if (CALM || !('IntersectionObserver' in w)) { rv.forEach(function (e) { e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    rv.forEach(function (e) { io.observe(e); });
  }

  /* ---- a light that follows the cursor across the glass tiles ---- */
  if (FINE && !CALM) {
    $$('.steps>div,.inc>div:not(.plus),.need li,.lim>div,.modes>div,.cus article,.anim,.cv,.duo').forEach(function (e) { e.classList.add('sp'); });
    d.addEventListener('pointermove', function (e) {
      var t = e.target.closest && e.target.closest('.sp'); if (!t) return;
      var b = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - b.left) + 'px'); t.style.setProperty('--my', (e.clientY - b.top) + 'px');
    }, { passive: true });
  }

  /* ---- the room in the first screen leans to the cursor and tips back as you scroll ---- */
  var box = d.querySelector('[data-tilt]'), stage = box && box.querySelector('.stage');
  var tilt = { x: 0, y: 0, s: 0, raf: 0 };
  function lean() {
    tilt.raf = 0; if (!stage) return;
    stage.style.setProperty('--ry', (tilt.x * 7).toFixed(2) + 'deg');
    stage.style.setProperty('--rx', (-tilt.y * 5 + tilt.s * 9).toFixed(2) + 'deg');
    stage.style.setProperty('--px', (-tilt.x * 14).toFixed(1) + 'px');
    stage.style.setProperty('--py', (-tilt.y * 10 - tilt.s * 26).toFixed(1) + 'px');
  }
  function ask() { if (!tilt.raf) tilt.raf = requestAnimationFrame(lean); }
  if (box && !CALM && w.innerWidth > 980) {
    if (FINE) {
      box.addEventListener('pointermove', function (e) {
        var b = box.getBoundingClientRect();
        tilt.x = ((e.clientX - b.left) / b.width - .5) * 2; tilt.y = ((e.clientY - b.top) / b.height - .5) * 2; ask();
      }, { passive: true });
      box.addEventListener('pointerleave', function () { tilt.x = tilt.y = 0; ask(); });
    }
    w.addEventListener('scroll', function () {
      var s = Math.min(1, Math.max(0, w.scrollY / (w.innerHeight * .9)));
      if (Math.abs(s - tilt.s) > .004) { tilt.s = s; ask(); }
    }, { passive: true });
  }

  /* ---- the sky: a slow constellation that notices the cursor and the scroll ---- */
  var cv = d.getElementById('sky'), cx = cv && cv.getContext && cv.getContext('2d');
  if (!cx) return;
  var W = 0, H = 0, R = 1, nodes = [], mouse = { x: -9999, y: -9999 }, sy = 0, run = false, last = 0;
  var HUES = ['244,181,86', '255,79,216', '143,115,255', '69,224,184', '244,241,234', '244,241,234'];
  function seed() {
    var n = W < 700 ? 18 : W < 1100 ? 30 : 46; if (LOW) n = Math.round(n * .6);
    nodes = [];
    for (var i = 0; i < n; i++) {
      var z = .35 + Math.random() * .65;
      nodes.push({ x: Math.random() * W, y: Math.random() * H, z: z, vx: (Math.random() - .5) * .16 * z, vy: (Math.random() - .5) * .16 * z, r: (.8 + Math.random() * 1.9) * z, c: HUES[i % HUES.length], t: Math.random() * 6.28 });
    }
  }
  function size() {
    var nw = w.innerWidth, nh = w.innerHeight;
    if (nw === W && Math.abs(nh - H) < 120) return;           /* phones resize as the address bar hides: ignore that */
    W = nw; H = nh; R = Math.min(w.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * R); cv.height = Math.round(H * R); cx.setTransform(R, 0, 0, R, 0, 0);
    seed(); draw(0);
  }
  function draw(dt) {
    cx.clearRect(0, 0, W, H);
    var i, j, a, b, n = nodes.length, link = W < 700 ? 120 : 168, pos = [];
    for (i = 0; i < n; i++) {
      a = nodes[i];
      if (dt) {
        a.x += a.vx * dt; a.y += a.vy * dt; a.t += .0011 * dt;
        if (a.x < -30) a.x = W + 30; else if (a.x > W + 30) a.x = -30;
        if (a.y < -30) a.y = H + 30; else if (a.y > H + 30) a.y = -30;
      }
      var y = a.y - (sy * a.z * .12) % (H + 60); if (y < -30) y += H + 60;
      var x = a.x, dx = x - mouse.x, dy = y - mouse.y, q = dx * dx + dy * dy;
      if (q < 32400) { var f = (1 - Math.sqrt(q) / 180) * 16 * a.z, m = Math.sqrt(q) || 1; x += dx / m * f; y += dy / m * f; }
      pos.push(x, y);
    }
    cx.lineWidth = 1;
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var ex = pos[i * 2] - pos[j * 2], ey = pos[i * 2 + 1] - pos[j * 2 + 1], dd = ex * ex + ey * ey;
      if (dd < link * link) {
        cx.strokeStyle = 'rgba(' + nodes[i].c + ',' + ((1 - Math.sqrt(dd) / link) * .2).toFixed(3) + ')';
        cx.beginPath(); cx.moveTo(pos[i * 2], pos[i * 2 + 1]); cx.lineTo(pos[j * 2], pos[j * 2 + 1]); cx.stroke();
      }
    }
    for (i = 0; i < n; i++) {
      b = nodes[i]; var tw = .55 + Math.sin(b.t) * .3;
      cx.fillStyle = 'rgba(' + b.c + ',' + (tw * .16).toFixed(3) + ')';
      cx.beginPath(); cx.arc(pos[i * 2], pos[i * 2 + 1], b.r * 4.2, 0, 6.283); cx.fill();
      cx.fillStyle = 'rgba(' + b.c + ',' + tw.toFixed(3) + ')';
      cx.beginPath(); cx.arc(pos[i * 2], pos[i * 2 + 1], b.r, 0, 6.283); cx.fill();
    }
  }
  function frame(now) {
    if (!run) return;
    var dt = now - last;
    if (dt > 30) { last = now; draw(Math.min(dt, 64)); }      /* about 30 frames a second is plenty for a slow sky */
    requestAnimationFrame(frame);
  }
  function go(on) {
    on = on && !CALM && !LOW && !d.hidden;
    if (on === run) return; run = on;
    if (run) { last = performance.now(); requestAnimationFrame(frame); }
  }
  size();
  var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 160); });
  w.addEventListener('scroll', function () { sy = w.scrollY; if (!run) draw(0); }, { passive: true });
  if (FINE) {
    w.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    d.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
  }
  /* the sky is drawn once now and starts moving once the page has loaded and the browser is idle */
  var idle = function () { d.addEventListener('visibilitychange', function () { go(true); }); go(true); };
  var later = function () { if ('requestIdleCallback' in w) requestIdleCallback(idle, { timeout: 1500 }); else setTimeout(idle, 300); };
  if (d.readyState === 'complete') later(); else w.addEventListener('load', later, { once: true });
})();
