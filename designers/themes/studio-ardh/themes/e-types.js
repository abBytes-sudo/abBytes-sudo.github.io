/* Built by themes-tools/build.py from ../types.js. Do not edit. */
/* The opening of Home: dark, then the lights come on.
   A drawing stands up into a bedroom, fills with light and is walked round (types-room.js, version 1's effect at
   version 1's pace), you go out through its window, and then the lights are switched on, lamp by lamp, in a
   restaurant, an office and a gym.
   The page already holds still pictures with their words; they stay for reduced motion, no script or no WebGL2. */
(function () {
  'use strict';
  if (!window.matchMedia) return;

  var STILL = window.matchMedia('(prefers-reduced-motion: reduce)');
  var PACE = 6.6, TOURED = 0.77;         /* version 1: its story runs over 6.6 screens; the walk round ends at .77 */
  var TOTAL = 6.45, SPEED = 1.5;      /* theme E: it ends as the window light fills the screen, 1.5 times faster */                      /* screens of scroll; everything below is in the same unit */
  var BEATS = [[-1, 0.40], [0.59, 1.78], [1.98, 3.02]];
  var WALL = [4.5, 5.24];                /* facing the doors and mirror, until the turn back to the window */
  var INSIDE = [0.46 * PACE, 5.08];      /* the walk round the bedroom: drag to look about */
  var HOMES = [3.04, 4.28], EXIT = [5.08, 6.45];
  var GLARE = [5.95, 6.45];              /* the window's light fills the screen ... */
  var CLOSE = [6.50, 6.86], GONE = [6.82, 7.04];   /* ... closes down to the first lamp, and is that lamp */
  var PHOTOS = [
    { start: 6.45, lights: [6.74, 7.45], out: [7.80, 7.98] },
    { start: 7.98, fade: [7.98, 8.09], lights: [8.08, 8.76], out: [9.10, 9.28] },
    { start: 9.28, fade: [9.28, 9.39], lights: [9.38, 10.08] }
  ];
  /* notes: the bedroom's two sets, and the dimensions on the drawing (until, or from and until) */
  var SETS = { window: [3.15, 4.34], wall: [4.54, 5.2] };
  var DIMS = { A: [-1, 2.45], B: [-1, 2.45], corner: [1.9, 2.96] };
  /* wall A and B: along the foot of the elevation while it lies flat, then up to the top of the standing wall,
     clear of the furniture; the corner: floor to ceiling */
  var ENDS = {
    A: [{ wall: 'A', a: [0, -13, 0], b: [0, 137, 3] }, { wall: 'A', a: [192, -13, 0], b: [192, 137, 3] }],
    B: [{ wall: 'B', a: [0, -13, 0], b: [0, 137, 3] }, { wall: 'B', a: [156, -13, 0], b: [156, 137, 3] }],
    corner: [{ p: [188, 0, 4] }, { p: [188, 132, 4] }]
  };
  var DIRS = { ur: [0.77, -0.64], ul: [-0.77, -0.64], dr: [0.77, 0.64], dl: [-0.77, 0.64], r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
  var NEAR = [99, 99, 99];           /* theme E: the photographs are never reached */            /* where each photograph is asked for */
  var JUMP = { homes: 3.14, restaurants: 7.65, offices: 8.95, gyms: 10.3 };
  var MAX = 40;                          /* lamps in one photograph */
  /* stepping inside the bedroom: where one arrives (inches, as in room-geo.js), eye height, walking pace, seconds */
  var SPOT = [96, 117], MIDDLE = [96, 80], EYE = 63, STRIDE = 52, TURN = 1.7, GO = 1.6, COME = 1.3, QUICK = 0.5;
  /* the view one arrives to: [x, z, which way]. An upright screen sees less across, so it stands further back */
  var ARRIVE = { wide: [96, 117, 2.34], tall: [62, 126, 2.13] };
  var MOVES = { ArrowUp: [1, 0, 0], KeyW: [1, 0, 0], ArrowDown: [-1, 0, 0], KeyS: [-1, 0, 0], KeyD: [0, 1, 0], KeyA: [0, -1, 0],
    ArrowLeft: [0, 0, 1], ArrowRight: [0, 0, -1] };         /* ahead, aside, turn */

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
  var span = function (a, b, v) { return ease((v - a) / (b - a)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var soft = function (v) { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };   /* a gentle start and stop */
  var round = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* a photograph in the dark, and the light its own lamps throw as they are switched on */
  var VS = '#version 300 es\nlayout(location=0)in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}';
  var FS = '#version 300 es\nprecision highp float;' +
    'uniform sampler2D uPic;uniform vec2 uView;uniform vec4 uBox;uniform float uAsp,uFill,uPower,uLift;uniform int uN;' +
    'uniform vec4 uA[' + MAX + '],uB[' + MAX + '];in vec2 q;out vec4 o;' +
    'void main(){' +
    'vec2 uv=(vec2(q.x+1.,1.-q.y)*.5*uView-uBox.xy)/uBox.zw;vec3 c=texture(uPic,uv).rgb;vec2 p=vec2(uv.x*uAsp,uv.y);' +
    'float core=0.,spill=0.,off=0.,halo=0.;' +
    'for(int i=0;i<uN;i++){' +
    'vec2 a=uA[i].xy,ab=uA[i].zw-a;float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.);vec2 d=p-a-ab*h;' +
    'float r=abs(uB[i].x),on=uB[i].z,dist=length(d);float body=1.-smoothstep(r*.7,r*1.5,dist);' +
    'core=max(core,body*on);off=max(off,body*(1.-on)*step(0.,uB[i].x));halo=max(halo,on*exp(-dist*dist/(r*r*6.+.0004)));' +
    'if(d.y>0.)d.y*=.6;' +                                    /* light falls further than it rises */
    'float g=length(d)/(uB[i].y*uB[i].w);spill=max(spill,on*exp(-g*g));}' +
    'float L=max(core,spill*.86);' +
    'vec3 dark=pow(c,vec3(1.3))*vec3(.070,.075,.100);' +
    'vec3 lit=c*mix(vec3(1.05,.97,.86),vec3(1.),max(core,uFill));' +
    'vec3 col=mix(dark,lit,L);' +
    /* a lamp not yet switched on stays dim: only its bright parts, so the wall round it leaves no blotch */
    'float bright=smoothstep(.42,.82,dot(c,vec3(.3,.55,.15)));col*=1.-.68*off*bright*(1.-core)*(1.-uFill);' +
    'col+=vec3(1.,.72,.38)*halo*.16*(1.-uFill);' +
    'col=mix(col,pow(c,vec3(uLift)),uFill);' +                  /* in the end the photograph itself (uLift 1) */
    'o=vec4(col*uPower,1.);}';

  function mount(root) {
    var run = root.querySelector('.types-run'), pin = root.querySelector('.types-pin');
    var canvas = root.querySelector('.types-canvas'), veil = root.querySelector('.types-veil'), shade = root.querySelector('.types-shade');
    var end = document.getElementById('types-end');
    var links = pin.querySelectorAll('.types-line a[data-to]');
    var firstWords = root.querySelector('.types-first .types-words');
    var beats = [firstWords].concat(Array.prototype.slice.call(root.querySelectorAll('.types-beat:not(#types-wall) .types-words')));
    var wall = root.querySelector('#types-wall .types-words');
    var el = function (id) { return document.getElementById('types-' + id); };
    var homes = el('homes');
    var photos = ['restaurants', 'offices', 'gyms'].map(function (id) { return photo(el(id)); });

    var gl = null, prog = null, quad = null, room = null, made = false, dead = false;
    var on = false, W = 0, H = 0, cur = 0, target = 0, lift = 0, t0 = 0, raf = 0, last = 0, type = null;
    var look = 0, tilt = 0, down = null, dragged = false;
    var got = null, settling = 0, later = 0;
    var nostir = /[?&]still\b/.test(location.search);

    function photo(node) {
      var img = node.querySelector('img'), set = JSON.parse(node.getAttribute('data-lights'));
      var nums = function (name, other) { var s = node.getAttribute(name); return s ? s.split(',').map(Number) : other; };
      var iw = +img.getAttribute('width'), ih = +img.getAttribute('height'), unit = 1200 * ih / iw;
      var focus = nums('data-focus', [0.5, 0.5]), tall = nums('data-focus-tall', focus);
      var a = new Float32Array(MAX * 4), b = new Float32Array(MAX * 4), at = [], n = 0;
      set.groups.forEach(function (g) {
        g.lamps.forEach(function (l) {
          if (n >= MAX) return;
          var x2 = l.length > 2 ? l[2] : l[0], y2 = l.length > 2 ? l[3] : l[1];
          a.set([l[0] / unit, l[1] / unit, x2 / unit, y2 / unit], n * 4);
          b.set([(g.soft ? -g.r : g.r) / unit, g.reach / unit, 0, 1], n * 4);   /* soft: not dimmed while off */
          at[n++] = g.at;
        });
      });
      return {
        node: node, words: node.querySelector('.types-words'), iw: iw, ih: ih, a: a, b: b, at: at, n: n, fill: set.fill,
        focus: focus, tall: tall, from: nums('data-from', focus), fromTall: nums('data-from-tall', tall),
        zoom: nums('data-zoom', [1])[0], zoomTall: nums('data-zoom-tall', [1])[0], lift: nums('data-lift', [1])[0],
        glow: nums('data-glow', null), unit: unit,
        files: img.getAttribute('srcset').split(',').map(function (s) { var p = s.trim().split(/\s+/); return { url: p[0], w: parseInt(p[1], 10) }; }),
        tex: null, asked: false
      };
    }

    /* ---------- stepping inside the bedroom ----------
       The scroll never moves. walk.pose is where the visitor stands; pose.k blends the camera from the story's view
       (0) to theirs (1), so every way in or out is the same glide, from wherever it happens to be. */
    var step = root.querySelector('.types-step'), ui = root.querySelector('.types-walk');
    var back = ui && ui.querySelector('.types-back'), way = ui && ui.querySelector('.types-way'), planBox = ui && ui.querySelector('.types-plan');
    var floor = null, plan = null, cam = null, backing = 0, closing = 0;
    var walk = { state: 'out', over: false, hold: false, at: 0, t: 0, from: 0, to: 0, dur: 1, pose: { k: 0, eye: [SPOT[0], EYE, SPOT[1]], yaw: 0, pitch: 0, d: null },
      path: [], face: null, v: [0, 0], pace: 0, keys: {}, hover: null, drag: null, ring: { x: 0, z: 0, a: 0 } };
    if (way && window.matchMedia('(pointer: coarse)').matches) way.textContent = way.getAttribute('data-touch');

    function glide(to, seconds) { walk.from = walk.pose.k; walk.to = to; walk.t = 0; walk.dur = seconds; }
    function still() { walk.path = []; walk.face = null; walk.v = [0, 0]; walk.pace = 0; walk.keys = {}; walk.hover = null; walk.drag = null; walk.ring.a = 0; }

    function mark(c) {
      cam = c;
      if (plan) plan.show(walk.pose.eye[0], walk.pose.eye[2], Math.atan2(-c.back[0], -c.back[2]), Math.atan(1 / c.p00));
    }
    function drawOver() {
      var out = room.draw({ p: Math.min(3.6 / PACE, TOURED), lift: 0, exit: 0, look: 0, tilt: 0, free: walk.pose, ring: walk.ring.a > 0.02 ? walk.ring : null });
      if (out) mark(out.cam);
    }

    function ready() {
      if (floor) return;
      floor = room.floor(SPOT);
      plan = floor.plan(planBox);
    }
    function stand(from) {
      var a = W < H ? ARRIVE.tall : ARRIVE.wide, spot = floor.nearest(a[0], a[1]), p = walk.pose;
      p.eye = [spot[0], EYE, spot[1]];
      /* round to the corner with the bed and the window in it, so the room opens up; but a visitor who had turned
         right away from there keeps facing the way they were */
      var yaw = Math.atan2(-from.back[0], -from.back[2]), swing = round(a[2] - yaw);
      p.yaw = Math.abs(swing) < 1.15 ? a[2] : yaw;
      p.pitch = -0.11;
      p.d = null;
    }

    function enter(ev) {
      if (walk.state === 'in' || walk.state === 'on' || dead || !context()) return;
      clearTimeout(closing);
      walk.at = window.scrollY;
      walk.keyed = !!ev && ev.detail === 0;          /* pressed from the keyboard: show where the focus is */
      if (!on) { enterOver(); return; }
      if (!room || !got || !got.cam) return;
      ready();
      still();
      if (walk.state === 'out') { stand(got.cam); walk.pose.k = 0; }
      walk.state = 'in';
      glide(1, GO * Math.max(0.45, 1 - walk.pose.k));
      down = null;
      canvas.classList.remove('is-floor');
      root.classList.remove('is-back', 'is-moved');
      root.classList.add('is-walking', 'is-stepped');
      back.focus({ preventScroll: true, focusVisible: walk.keyed });
      paint();
    }
    /* with reduced motion the page is still pictures: the same canvas opens over them, with a short fade */
    function enterOver() {
      step.setAttribute('aria-busy', 'true');
      load3d().then(function () {
        step.removeAttribute('aria-busy');
        if (on || walk.over || walk.state !== 'out' || Math.abs(window.scrollY - walk.at) > 4) return;
        walk.over = true;
        walk.state = 'on';
        root.classList.add('is-over', 'is-walking');
        W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
        sizeCanvas();
        ready();
        still();
        walk.pose.k = 0;
        stand(room.draw({ p: Math.min(3.6 / PACE, TOURED), lift: 0, exit: 0, look: 0, tilt: 0 }).cam);
        walk.pose.k = 1;
        drawOver();
        root.classList.remove('is-moved');
        root.classList.add('is-stepped');
        fade(0, 1);
        back.focus({ preventScroll: true });
      }, function () { step.removeAttribute('aria-busy'); });
    }

    /* The site stops every CSS transition under reduced motion, so this one short fade is asked for here */
    function fade(from, to) {
      walk.fades = [canvas, ui].map(function (n) { return n.animate ? n.animate([{ opacity: from }, { opacity: to }], { duration: 280, fill: 'forwards' }) : null; });
    }

    function refocus() {
      var a = document.activeElement;
      if (a !== back && a !== canvas && a !== document.body) return;
      if (step && !step.hidden && window.getComputedStyle(step).visibility === 'visible') step.focus({ preventScroll: true, focusVisible: walk.keyed });
      else if (a !== document.body) a.blur();
    }

    function leave(quick) {
      if (walk.state === 'out') return;
      if (walk.state === 'back') { if (quick && !walk.over && walk.dur > QUICK) glide(0, QUICK); return; }
      still();
      canvas.classList.remove('is-floor');
      walk.state = 'back';
      if (walk.over) {
        fade(1, 0);
        closing = setTimeout(stopWalk, 290);
        return;
      }
      root.classList.add('is-back');
      root.classList.remove('is-stepped', 'is-moved');
      glide(0, quick ? QUICK : COME * Math.max(0.45, walk.pose.k));
      if (!quick) refocus();
      paint();
    }
    /* at once, with nothing left behind */
    function stopWalk() {
      if (!walk || walk.state === 'out') return;
      var over = walk.over;
      walk.state = 'out';
      walk.over = false;
      walk.pose.k = 0;
      clearTimeout(closing);
      still();
      canvas.classList.remove('is-floor');
      root.classList.remove('is-over', 'is-walking', 'is-stepped', 'is-moved');
      (walk.fades || []).forEach(function (a) { if (a) a.cancel(); });
      walk.fades = null;
      if (over) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      refocus();
      clearTimeout(backing);
      backing = setTimeout(function () { root.classList.remove('is-back'); }, 600);
    }

    var open = function (x, z) { return floor.ok(x, z); };
    function moved() { root.classList.add('is-moved'); }

    /* one step of time inside; true while anything is still on the move */
    function walkOn(dt) {
      if (walk.state === 'out') return false;
      var p = walk.pose, s = dt / 1000, busy = false;
      if (!walk.over && walk.t < 1) {
        walk.t = Math.min(1, walk.t + s / walk.dur);
        p.k = walk.from + (walk.to - walk.from) * soft(walk.t);
        busy = true;
        if (walk.t >= 1) {
          if (walk.to === 1) walk.state = 'on';
          else { stopWalk(); render(cur); return false; }
        }
      }
      if (walk.state === 'back') return busy;

      var ahead = 0, aside = 0, turning = 0, code;
      for (code in walk.keys) { ahead += MOVES[code][0]; aside += MOVES[code][1]; turning += MOVES[code][2]; }
      ahead = Math.max(-1, Math.min(1, ahead)); aside = Math.max(-1, Math.min(1, aside)); turning = Math.max(-1, Math.min(1, turning));
      var x = p.eye[0], z = p.eye[2];
      if (turning) { p.yaw += turning * TURN * s; busy = true; }
      var sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), n = Math.sqrt(ahead * ahead + aside * aside) || 1;
      var ease2 = 1 - Math.exp(-11 * s);
      walk.v[0] += ((sin * ahead - cos * aside) / n * STRIDE - walk.v[0]) * ease2;
      walk.v[1] += ((cos * ahead + sin * aside) / n * STRIDE - walk.v[1]) * ease2;
      if (Math.abs(walk.v[0]) + Math.abs(walk.v[1]) > 0.5) {
        var nx = x + walk.v[0] * s, nz = z + walk.v[1] * s;
        if (!open(nx, nz)) { if (open(nx, z)) nz = z; else if (open(x, nz)) nx = x; else { nx = x; nz = z; } }    /* slide along it */
        x = nx; z = nz;
        busy = true;
      }
      if (walk.path.length) {
        var left = 0, px = x, pz = z;
        walk.path.forEach(function (q) { left += Math.sqrt((q[0] - px) * (q[0] - px) + (q[1] - pz) * (q[1] - pz)); px = q[0]; pz = q[1]; });
        walk.pace = Math.min(walk.pace + 150 * s, STRIDE * 1.15, 6 + left * 3.2);
        var go = walk.pace * s;
        while (go > 0 && walk.path.length) {
          var q = walk.path[0], dx = q[0] - x, dz = q[1] - z, d = Math.sqrt(dx * dx + dz * dz);
          if (d <= go || left < 0.4) { x = q[0]; z = q[1]; go -= d; walk.path.shift(); }
          else { x += dx / d * go; z += dz / d * go; go = 0; }
        }
        if (!walk.path.length) walk.pace = 0;
        busy = true;
      }
      p.eye = [x, EYE, z];
      if (walk.face !== null) {
        var swing = round(walk.face - p.yaw);
        p.yaw += swing * (1 - Math.exp(-2.8 * s));
        if (Math.abs(swing) < 0.01) walk.face = null; else busy = true;
      }

      var at = walk.path.length ? walk.path[walk.path.length - 1] : walk.hover, want = at && walk.state === 'on' ? 1 : 0;
      if (at) { walk.ring.x = at[0]; walk.ring.z = at[1]; }
      walk.ring.a += (want - walk.ring.a) * (1 - Math.exp(-14 * s));
      if (Math.abs(want - walk.ring.a) > 0.02) busy = true; else walk.ring.a = want;
      return busy;
    }

    /* from the plan, you also turn as you go, to arrive looking into the room and not at a wall */
    function goTo(spot, swivel) {
      if (!spot || walk.state !== 'on') return;          /* not on the way in: a second press is not a step */
      var here = [walk.pose.eye[0], walk.pose.eye[2]], there = floor.nearest(spot[0], spot[1]);
      walk.path = floor.path(here, there);
      var inward = [MIDDLE[0] - there[0], MIDDLE[1] - there[1]];
      if (Math.abs(inward[0]) + Math.abs(inward[1]) < 40) inward = [there[0] - here[0], there[1] - here[1]];
      walk.face = swivel ? Math.atan2(inward[0], inward[1]) : null;
      walk.hover = null;
      walk.pace = Math.max(walk.pace, 8);
      moved();
      paint();
    }
    function under(ev) {
      if (!cam) return null;
      var r = canvas.getBoundingClientRect();
      return floor.pick(cam, (ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2);
    }

    if (step && ui) {
      step.addEventListener('click', enter);
      back.addEventListener('click', function () { leave(false); });
      canvas.addEventListener('pointerdown', function (ev) {
        if (walk.state !== 'in' && walk.state !== 'on') return;
        if (walk.drag || ev.button > 0) return;
        walk.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: walk.pose.yaw, pitch: walk.pose.pitch, far: false, t: ev.timeStamp };
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a pointer that has already gone */ }
      });
      canvas.addEventListener('pointermove', function (ev) {
        if (walk.state !== 'in' && walk.state !== 'on') return;
        var d = walk.drag;
        if (d && ev.pointerId === d.id) {
          var dx = ev.clientX - d.x, dy = ev.clientY - d.y;
          if (!d.far && Math.abs(dx) + Math.abs(dy) < (ev.pointerType === 'mouse' ? 5 : 11)) return;
          d.far = true;
          var per = cam ? 2 * Math.atan(1 / cam.p11) / H * 1.15 : 0.003;       /* the room stays under the finger */
          walk.pose.yaw = d.yaw + dx * per;
          walk.pose.pitch = Math.max(-1.3, Math.min(1.3, d.pitch + dy * per));
          walk.face = null;
          walk.hover = null;
          moved();
          paint();
        } else if (!d && ev.pointerType === 'mouse') {
          var spot = under(ev);
          walk.hover = spot ? floor.nearest(spot[0], spot[1]) : null;
          canvas.classList.toggle('is-floor', !!spot);
          paint();
        }
      });
      canvas.addEventListener('pointerup', function (ev) {
        var d = walk.drag;
        if (!d || ev.pointerId !== d.id) return;
        walk.drag = null;
        if (!d.far && ev.timeStamp - d.t < 600) goTo(under(ev), false);
      });
      canvas.addEventListener('pointercancel', function () { walk.drag = null; });
      canvas.addEventListener('lostpointercapture', function () { walk.drag = null; });
      canvas.addEventListener('pointerleave', function () { if (walk.hover) { walk.hover = null; paint(); } });
      planBox.addEventListener('click', function (ev) { if (plan) goTo(plan.at(ev), true); });
      /* pressing on the room or the plan leaves the focus on Back, where it was put */
      [canvas, planBox].forEach(function (n) { n.addEventListener('mousedown', function (ev) { if (walk.state !== 'out' && walk.state !== 'back') ev.preventDefault(); }); });

      document.addEventListener('keydown', function (ev) {
        if ((walk.state !== 'in' && walk.state !== 'on') || ev.metaKey || ev.ctrlKey || ev.altKey) return;
        if (ev.key === 'Escape' || ev.key === 'Esc') { ev.preventDefault(); leave(false); return; }
        if (ev.key === 'Tab' && walk.over) { ev.preventDefault(); back.focus(); return; }
        if (MOVES[ev.code]) {
          ev.preventDefault();
          walk.keys[ev.code] = true;
          walk.path = [];
          walk.face = null;
          walk.hover = null;
          moved();
          paint();
        }
      });
      document.addEventListener('keyup', function (ev) { if (MOVES[ev.code]) delete walk.keys[ev.code]; });
      var drop = function () { walk.keys = {}; walk.drag = null; };
      window.addEventListener('blur', drop);
      document.addEventListener('visibilitychange', function () { drop(); last = 0; });
    }

    /* ---------- notes, as on a working drawing ---------- */
    var list = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };
    var notes = list('.types-note').map(function (n) {
      var nums = function (name) { var s = n.getAttribute(name); return s ? s.split(',').map(Number) : null; };
      return {
        node: n, dot: n.firstChild, lead: n.children[1], tag: n.lastChild, set: n.getAttribute('data-set'), dir: n.getAttribute('data-dir'),
        at: nums('data-at'), tall: nums('data-tall'), after: +n.getAttribute('data-after') || 0, w: 0, h: 0, on: false, spot: null
      };
    });
    var dims = list('.types-dim').map(function (n) { return { node: n, line: n.firstChild, tag: n.lastChild, of: n.getAttribute('data-of'), w: 0, h: 0, on: false }; });
    var solid = notes.filter(function (n) { return n.set === 'window' || n.set === 'wall'; });
    var bottomLine = pin.querySelector('.types-line'), hint = pin.querySelector('.types-hint');
    var captions = list('.types-words'), labels = list('.types-label');
    var above = Array.prototype.slice.call(document.querySelectorAll('header.top > *, .preview'));

    function measure() {
      notes.concat(dims).forEach(function (n) { n.w = n.tag.offsetWidth; n.h = n.tag.offsetHeight; });
    }
    function set(n, yes) {
      if (n.on !== yes) { n.on = yes; n.node.classList.toggle('on', yes); }
      if (!yes) n.spot = null;
    }

    /* what a note must not touch: the captions, "3D view", the hint, the header; boxes as [left, top, right, bottom] */
    function obstacles(now) {
      var P = pin.getBoundingClientRect(), out = [];
      var add = function (r, x, y) {
        if (r.width && r.bottom > P.top && r.top < P.bottom) out.push([r.left - P.left - x, r.top - P.top - y, r.right - P.left + x, r.bottom - P.top + y]);
      };
      var range = document.createRange();
      captions.forEach(function (w) {
        if (!w.classList.contains('on') && !(now - w.offAt < 500)) return;
        for (var c = w.firstChild; c; c = c.nextSibling) {
          range.selectNodeContents(c);
          each(range.getClientRects(), function (r) { add(r, 12, 18); });
        }
      });
      labels.forEach(function (l) { if (l.parentNode.classList.contains('on')) add(l.getBoundingClientRect(), 10, 8); });
      if (root.classList.contains('is-hint')) { range.selectNodeContents(hint); add(range.getBoundingClientRect(), 14, 12); }
      above.forEach(function (n) { add(n.getBoundingClientRect(), 8, 8); });
      return out;
    }
    var hits = function (box, others, gap) {
      return others.some(function (o) { return box[0] < o[2] + gap && box[2] > o[0] - gap && box[1] < o[3] + gap && box[3] > o[1] - gap; });
    };
    var inBox = function (x, y, others) { return hits([x, y, x, y], others, 4); };

    /* where the label of a dot at x,y can go: the way it last went, its own way, then any other */
    function fit(n, x, y, taken, dots, floor) {
      var reach = W < 700 ? 30 : 56, edge = W < 700 ? 10 : 20;
      var order = [n.dir, 'ur', 'ul', 'dr', 'dl', 'r', 'l', 'u', 'd'], tries = n.spot ? [n.spot] : [];
      [1, 1.8].forEach(function (far) { order.forEach(function (d) { tries.push([d, far]); }); });
      for (var i = 0; i < tries.length; i++) {
        var d = DIRS[tries[i][0]], len = reach * tries[i][1];
        var ax = x + d[0] * len, ay = y + d[1] * len;
        var left = d[0] > 0 ? ax : d[0] < 0 ? ax - n.w : ax - n.w / 2, top = d[0] ? ay - n.h / 2 : d[1] < 0 ? ay - n.h : ay;
        var box = [left, top, left + n.w, top + n.h];
        if (box[0] < edge || box[2] > W - edge || box[1] < edge || box[3] > floor) continue;
        if (hits(box, taken, 12) || dots.some(function (p) { return inBox(p[0], p[1], [box]); })) continue;
        if ([0.3, 0.55, 0.8].some(function (k) { return inBox(x + (ax - x) * k, y + (ay - y) * k, taken); })) continue;
        n.spot = tries[i];
        return { box: box, ax: ax, ay: ay };
      }
      return null;
    }

    var turned = function (n, x, y) { n.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; };
    var line = function (node, dx, dy) {
      node.style.width = Math.sqrt(dx * dx + dy * dy).toFixed(1) + 'px';
      node.style.transform = 'rotate(' + Math.atan2(dy, dx).toFixed(4) + 'rad)';
    };

    function annotate(y, k, t) {
      if (walk.state !== 'out') return;
      var now = performance.now(), taken = obstacles(now), dots = [], count = 0, most = W < 700 ? 2 : 3;
      var floor = H - bottomLine.offsetHeight - 14, shown = [];
      var ready = root.classList.contains('is-ready');

      /* the dimensions of the drawing */
      var order = y >= DIMS.corner[0] ? [2, 0, 1] : [0, 1, 2];
      order.forEach(function (j) {
        var m = dims[j];
        if (!m) return;
        var when = DIMS[m.of], a = got && got.pts[j * 2], b = got && got.pts[j * 2 + 1];
        var yes = ready && k < 0 && a && a.front && b.front && y >= when[0] && y <= when[1] && count < most && (m.of !== 'corner' || got.fold > 0.9);
        if (yes) {
          yes = false;
          var along = [0.5, 0.32, 0.68, 0.18, 0.82];
          for (var i = 0; i < along.length && !yes; i++) {
            var x = mix(a.x, b.x, along[i]), z = mix(a.y, b.y, along[i]), box = [x - m.w / 2, z - m.h / 2, x + m.w / 2, z + m.h / 2];
            if (box[0] < 8 || box[2] > W - 8 || box[1] < 8 || box[3] > floor || hits(box, taken, 8)) continue;
            if ([0, 0.25, 0.5, 0.75, 1].some(function (s) { return inBox(mix(a.x, b.x, s), mix(a.y, b.y, s), taken); })) continue;
            yes = true;
            turned(m.node, a.x, a.y);
            line(m.line, b.x - a.x, b.y - a.y);
            turned(m.tag, box[0] - a.x, box[1] - a.y);
            taken.push(box);
            count++;
          }
        }
        set(m, yes);
      });

      /* On a phone a room keeps the notes it opened with: one leaving the screen does not flash another in.
         (Turned by hand, whatever is there to be seen.) */
      var roamed = k < 0 && Math.abs(look) > 0.25 && y >= SETS.window[0] && y <= SETS.wall[1];
      var had = {};
      notes.forEach(function (n) {
        var here = n.set === 'window' || n.set === 'wall' ? k < 0 && y >= SETS[n.set][0] - 0.05 && y <= SETS[n.set][1] + 0.05
          : n.set === ['restaurants', 'offices', 'gyms'][k];
        if (!here) n.used = false;
        else if (n.used) had[n.set] = (had[n.set] || 0) + 1;
      });

      /* pinned labels: those already up are placed first, so they do not change places */
      notes.forEach(function (n) {
        var p = null;
        if (k < 0) {
          var j = solid.indexOf(n);
          if (ready && j >= 0 && got && got.pts.length) {
            var when = SETS[n.set], first = n.set === 'window' ? 0 : 3;
            var due = y >= when[0] + 0.07 * (j - first) && y <= when[1];
            var at = got.pts[6 + j];
            if ((due || roamed) && at.front && room.seen[6 + j]) p = [at.x, at.y];
          }
        } else if (n.set === ['restaurants', 'offices', 'gyms'][k]) {
          var f = photos[k], T = PHOTOS[k];
          if (f.tex && t >= n.after && y >= GONE[1] && (!T.out || y < T.out[0])) {
            var b = box(f, t), q = (H > W && n.tall) || n.at;
            p = [b[0] + q[0] / 1200 * b[2], b[1] + q[1] / f.unit * b[3]];
          }
        }
        if (p && (p[0] < 6 || p[0] > W - 6 || p[1] < 6 || p[1] > floor || inBox(p[0], p[1], taken))) p = null;
        if (p) shown.push({ n: n, p: p }); else set(n, false);
      });
      shown.sort(function (a, b) { return (b.n.on ? 1 : 0) - (a.n.on ? 1 : 0); });
      shown.forEach(function (s) {
        var n = s.n, x = s.p[0], z = s.p[1];
        var open = n.used || roamed || W >= 700 || (had[n.set] || 0) < most;
        var at = open && count < most && !inBox(x, z, taken) ? fit(n, x, z, taken, dots, floor) : null;
        if (at) {
          if (!n.used) { n.used = true; had[n.set] = (had[n.set] || 0) + 1; }
          turned(n.node, x, z);
          line(n.lead, at.ax - x, at.ay - z);
          turned(n.tag, at.box[0] - x, at.box[1] - z);
          taken.push(at.box);
          dots.push(s.p);
          count++;
        }
        set(n, !!at);
      });
    }

    /* the answers to "is anything in front of it?" come a frame late; and a caption takes a moment to leave */
    function settle() {
      settling = 0;
      if (!on || !room || cur >= PHOTOS[0].start) return;
      if (room.poll()) settling = requestAnimationFrame(settle);
      else annotate(cur, -1, 0);
    }
    function again(y, k, t) {
      if (k < 0 && room && !settling) settling = requestAnimationFrame(settle);
      clearTimeout(later);
      later = setTimeout(function () { if (on && cur === y) annotate(y, k, t); }, 560);
    }

    /* ---------- the canvas ---------- */
    function shader(kind, src) {
      var s = gl.createShader(kind);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function setup() {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      prog = { p: p, u: {} };
      ['uPic', 'uView', 'uBox', 'uAsp', 'uFill', 'uPower', 'uLift', 'uN', 'uA', 'uB'].forEach(function (n) { prog.u[n] = gl.getUniformLocation(p, n); });
      quad = gl.createVertexArray(); gl.bindVertexArray(quad);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }

    /* once each: the context (and the photograph shader), then the room. False means this device keeps the stills. */
    var loading = null;
    function context() {
      if (made) return !dead;
      made = true;
      gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
      if (!gl || !window.TypesRoom) { dead = true; return false; }
      canvas.addEventListener('webglcontextlost', function () { fail('graphics context lost'); });
      try { setup(); } catch (e) { fail(e.message); return false; }
      return true;
    }
    function load3d() {
      if (loading) return loading;
      loading = window.TypesRoom.create(gl, canvas, root.getAttribute('data-model'), root.getAttribute('data-light')).then(function (r) {
        room = r;
        if (step) step.hidden = false;
        if (!on) return;
        room.size(W, H);
        t0 = performance.now();
        paint();
      });
      loading.catch(function (e) { fail(e.message); });
      return loading;
    }
    function make() {
      if (!context()) return false;
      try { load3d(); } catch (e) { fail(e.message); return false; }
      return true;
    }
    function fail(why) {
      dead = true;
      if (window.console) console.warn('opening: ' + why);
      stopWalk();
      if (step) step.hidden = true;
      if (on) disable();
      root.classList.add('is-still');
    }

    /* how far the picture is drawn: covering the stage like CSS object-position, a touch closer while still dark */
    function box(f, t) {
      var tall = H > W, k = Math.max(W / f.iw, H / f.ih) * (tall ? f.zoomTall : f.zoom) * (1 + 0.06 * (1 - ease(t))), w = f.iw * k, h = f.ih * k;
      var a = tall ? f.fromTall : f.from, b = tall ? f.tall : f.focus, m = ease(t / 0.85);
      return [(W - w) * mix(a[0], b[0], m), (H - h) * mix(a[1], b[1], m), w, h];
    }

    function ask(f) {
      if (f.asked) return;
      f.asked = true;
      var need = Math.max(W / f.iw, H / f.ih) * f.iw * (H > W ? f.zoomTall : f.zoom) * Math.min(window.devicePixelRatio || 1, 1.75);
      var file = f.files[f.files.length - 1];
      for (var i = 0; i < f.files.length; i++) if (f.files[i].w >= need) { file = f.files[i]; break; }
      load(file.url).then(function (im) {
        if (dead) return;
        f.tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, f.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (im.close) im.close();
        paint();
      }, function () { f.asked = false; });
    }
    /* decoded away from the main thread where the browser can, so a picture arriving mid-walk holds nothing up */
    function load(url) {
      if (window.createImageBitmap && window.fetch) {
        return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.blob(); }).then(function (b) { return createImageBitmap(b); });
      }
      return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = url; });
    }

    function drawPhoto(f, t, power) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!f.tex) return;
      for (var i = 0; i < f.n; i++) {
        f.b[i * 4 + 2] = span(f.at[i], f.at[i] + 0.12, t);               /* the switch */
        f.b[i * 4 + 3] = 0.35 + 0.65 * span(f.at[i], f.at[i] + 0.45, t);  /* the light spreading from it */
      }
      var b = box(f, t), u = prog.u;
      gl.useProgram(prog.p); gl.bindVertexArray(quad);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.uniform1i(u.uPic, 5); gl.uniform2f(u.uView, W, H); gl.uniform4f(u.uBox, b[0], b[1], b[2], b[3]);
      gl.uniform1f(u.uAsp, f.iw / f.ih); gl.uniform1f(u.uFill, span(f.fill, 1, t)); gl.uniform1f(u.uPower, power); gl.uniform1f(u.uLift, f.lift);
      gl.uniform1i(u.uN, f.n); gl.uniform4fv(u.uA, f.a); gl.uniform4fv(u.uB, f.b);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);
    }

    /* the light from the window: it fills the screen, then draws in to the restaurant's first lamp. Round it
       the room is already dark; the photograph is never seen through the cream. */
    function glare(y) {
      if (y < CLOSE[0]) {
        veil.style.background = '';
        veil.style.opacity = span(GLARE[0], GLARE[1], y);
        return;
      }
      var f = photos[0], T = PHOTOS[0], b = box(f, clamp((y - T.lights[0]) / (T.lights[1] - T.lights[0])));
      var g = f.glow || [600, f.unit / 2], x = b[0] + g[0] / 1200 * b[2], z = b[1] + g[1] / f.unit * b[3];
      var far = 1.05 * Math.sqrt(Math.pow(Math.max(x, W - x), 2) + Math.pow(Math.max(z, H - z), 2));
      var s = span(CLOSE[0], CLOSE[1], y), r = far * Math.pow(0.09 * b[3] / far, s);
      var c = [Math.round(mix(250, 255, s)), Math.round(mix(236, 202, s)), Math.round(mix(205, 128, s))].join(',');
      veil.style.background = 'radial-gradient(circle at ' + x.toFixed(1) + 'px ' + z.toFixed(1) + 'px,rgba(' + c + ',1) 0,rgba(' + c + ',1) ' +
        (r * mix(1, 0.12, s)).toFixed(1) + 'px,rgba(' + c + ',.55) ' + (r * mix(1.15, 0.8, s)).toFixed(1) + 'px,rgba(' + c + ',0) ' + (r * mix(1.4, 2, s)).toFixed(1) + 'px)';
      veil.style.opacity = 1 - span(GONE[0], GONE[1], y);
    }

    /* ---------- one frame, y screens down ---------- */
    function show(words, yes) {
      if (!yes && words.classList.contains('on')) words.offAt = performance.now();
      words.classList.toggle('on', yes);
    }

    function render(y) {
      cur = y;
      var i, k = -1;
      for (i = 0; i < PHOTOS.length; i++) if (y >= PHOTOS[i].start) k = i;
      if (k >= 0 && walk.state !== 'out') stopWalk();
      for (i = 0; i < PHOTOS.length; i++) if (y >= NEAR[i] && y < PHOTOS[i].start + 2.4) ask(photos[i]);

      root.classList.toggle('is-photo', k >= 0);
      beats.forEach(function (b, j) { show(b, y >= BEATS[j][0] && y <= BEATS[j][1]); });
      show(homes.querySelector('.types-words'), y >= HOMES[0] && y <= HOMES[1]);
      if (wall) show(wall, y >= WALL[0] && y <= WALL[1]);
      homes.classList.toggle('on', y >= HOMES[0] && y < GLARE[0]);          /* "3D view" while the room shows */
      var inside = y >= INSIDE[0] - 0.06 && y <= INSIDE[1] + 0.05;
      root.classList.toggle('is-inside', inside);
      root.classList.toggle('is-hint', inside && !dragged);
      if (inside !== canvas.hasAttribute('tabindex')) { if (inside) canvas.setAttribute('tabindex', '0'); else canvas.removeAttribute('tabindex'); }
      root.classList.toggle('is-ending', y > TOTAL - 0.3);
      glare(y);
      shade.style.opacity = k < 0 ? 1 - 0.65 * span(5.2, 5.8, y) : 1;     /* no grey over the window's light */
      root.classList.toggle('is-bright', k === 2);

      var drawn = false, phase = 0;
      got = null;
      if (k < 0) {
        if (room) {
          var asks = ENDS.A.concat(ENDS.B, ENDS.corner).concat(solid.map(function (n) {
            var when = SETS[n.set];
            return { p: n.at, test: y >= SETS.window[0] - 0.1 && y <= SETS.wall[1] && (Math.abs(look) > 0.25 || (y >= when[0] - 0.1 && y <= when[1])) };
          }));
          var away = walk.state !== 'out';
          got = room.draw({ p: Math.min(y / PACE, TOURED), lift: lift, exit: clamp((y - EXIT[0]) / (EXIT[1] - EXIT[0])), look: look, tilt: tilt,
            pins: away ? null : asks, free: away ? walk.pose : null, ring: away && walk.ring.a > 0.02 ? walk.ring : null });
          if (away) mark(got.cam);
          drawn = true;
        }
      }
      photos.forEach(function (f, j) {
        var T = PHOTOS[j], t = clamp((y - T.lights[0]) / (T.lights[1] - T.lights[0]));
        var power = (T.fade ? span(T.fade[0], T.fade[1], y) : 1) * (T.out ? 1 - span(T.out[0], T.out[1], y) : 1);
        var mine = j === k, said = mine && t > 0.55 && (!T.out || y < T.out[0] + 0.07);
        show(f.words, said);
        f.node.classList.toggle('on', said);
        if (mine) { drawPhoto(f, t, power); drawn = !!f.tex; phase = t; }
      });
      if (drawn) root.classList.add('is-ready');
      annotate(y, k, phase);
      again(y, k, phase);

      var now = k >= 0 ? ['restaurants', 'offices', 'gyms'][k] : y >= INSIDE[0] - 0.15 ? 'homes' : null;
      if (now !== type) {
        type = now;
        each(links, function (a) {
          if (a.getAttribute('data-to') === 'types-' + now) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
    }

    function fromScroll() { return Math.max(0, Math.min(TOTAL, -run.getBoundingClientRect().top / H * SPEED)); }

    /* the picture follows the scroll with the same give as version 1; and on first view the walls stir */
    function frame(now) {
      raf = 0;
      if (!on && !walk.over) return;
      var dt = Math.min(64, now - (last || now - 16.7));
      last = now;
      if (walk.over) {                                      /* the room over the still pictures */
        var busy = walkOn(dt);
        if (walk.over) drawOver();
        if (busy) paint(); else last = 0;
        return;
      }
      var gap = target - cur, more = Math.abs(gap) > 0.003 && Math.abs(gap) < 1.2;
      var next = more ? cur + gap * (1 - Math.pow(0.84, dt / 16.7)) : target;
      var back = Math.exp(-9 * Math.abs(next - cur));       /* scrolling on brings the view back to the path */
      look *= back; tilt *= back;
      if (t0 && target < 0.015 && !nostir) {
        var k = (now - t0) / 2600;
        lift = 0.11 * ease(k);
        if (k < 1) more = true;
      }
      if (walkOn(dt)) more = true;
      render(next);
      if (more) paint(); else last = 0;
    }
    function paint() { if (!raf && (on || walk.over)) raf = requestAnimationFrame(frame); }

    /* while the stage fills the screen, a page's call bar would lie on "Skip" and the type names */
    function over(yes) { document.documentElement.classList.toggle('types-showing', yes); }

    function onScroll() {
      /* scrolling is never held: whoever scrolls while inside is brought back and the story carries on */
      if (walk.state !== 'out' && !walk.hold && Math.abs(window.scrollY - walk.at) > 4) leave(true);
      if (!on) return;
      over(root.getBoundingClientRect().bottom > (window.innerHeight || 800) * 0.6);
      target = fromScroll();
      var r = run.getBoundingClientRect();
      if (r.bottom > -50 && r.top < (window.innerHeight || 800) + 50) paint();
    }

    function jump(y) {
      window.scrollTo({ top: window.scrollY + run.getBoundingClientRect().top + y * H / SPEED, behavior: 'instant' });
      cancelAnimationFrame(raf);
      raf = 0;
      target = fromScroll();
      look = tilt = 0;
      for (var i = 0; i < PHOTOS.length; i++) if (y >= PHOTOS[i].start) ask(photos[i]);
      render(target);
    }

    function sizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2600000 / (W * H)));
      var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (cw !== canvas.width || ch !== canvas.height) { canvas.width = cw; canvas.height = ch; }
      if (room) room.size(W, H);
    }

    function layout() {
      if (!on) return;
      var inside = run.getBoundingClientRect().top < -1 && run.getBoundingClientRect().bottom > 1, keep = cur;
      run.style.height = '';
      W = pin.clientWidth || 1;
      H = pin.clientHeight || 1;
      run.style.height = Math.round(H + TOTAL * H / SPEED) + 'px';
      sizeCanvas();
      measure();
      if (inside) jump(keep);
      else { target = fromScroll(); render(target); }
      onScroll();
    }

    function enable() {
      if (!make()) { root.classList.add('is-still'); return; }
      on = true;
      root.classList.add('is-live');
      layout();
      paint();
    }

    function disable() {
      stopWalk();
      on = false;
      cancelAnimationFrame(raf);
      raf = 0;
      root.classList.remove('is-live', 'is-ready', 'is-photo', 'is-bright', 'is-inside', 'is-hint', 'is-ending');
      canvas.removeAttribute('tabindex');
      down = null; look = tilt = 0;
      over(false);
      run.removeAttribute('style');
      veil.removeAttribute('style');
      shade.removeAttribute('style');
      clearTimeout(later);
      cancelAnimationFrame(settling);
      settling = 0;
      each(root.querySelectorAll('.on'), function (n) { n.classList.remove('on'); });
      notes.concat(dims).forEach(function (n) { n.on = false; n.used = false; n.spot = null; });
      each(links, function (a) { a.removeAttribute('aria-current'); });
      type = null;
    }

    /* drag to look around, as in version 1. Up and down on a phone still scrolls the page (touch-action: pan-y). */
    function turn(l, t) {
      look = Math.max(-1.6, Math.min(1.6, l)); tilt = Math.max(-0.5, Math.min(0.5, t));
      dragged = true;
      root.classList.remove('is-hint');
      paint();
    }
    canvas.addEventListener('pointerdown', function (ev) {
      if (walk.state === 'out' && root.classList.contains('is-inside')) down = { x: ev.clientX, y: ev.clientY, look: look, tilt: tilt };
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!down) return;
      var dx = ev.clientX - down.x, dy = ev.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) < 4) return;
      turn(down.look + dx * 0.0045, ev.pointerType === 'mouse' ? down.tilt + dy * 0.003 : down.tilt);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { canvas.addEventListener(n, function () { down = null; }); });
    canvas.addEventListener('keydown', function (ev) {
      var k = { ArrowLeft: 0.18, ArrowRight: -0.18 }[ev.key];
      if (!k || walk.state !== 'out' || !root.classList.contains('is-inside')) return;
      ev.preventDefault();
      turn(look + k, tilt);
    });

    each(links, function (a) {
      a.addEventListener('click', function (ev) {
        var id = a.getAttribute('data-to').slice(6);
        if (!on || !(id in JUMP) || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
        ev.preventDefault();
        jump(JUMP[id]);
        /* from the keyboard (no mouse clicks counted), carry on to that type's own link */
        var go = el(id).querySelector('.types-go');
        if (ev.detail === 0 && go) go.focus({ preventScroll: true });
      });
    });

    var skip = pin.querySelector('.types-skip');
    if (skip && end) {
      skip.addEventListener('click', function (ev) {
        ev.preventDefault();
        end.scrollIntoView({ behavior: 'instant' });
        end.focus({ preventScroll: true });
      });
    }

    var sizing = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(sizing);
      walk.hold = walk.state !== 'out';      /* a rotation moves the page by itself: not the visitor scrolling */
      sizing = requestAnimationFrame(function () {
        if (on && (pin.clientWidth !== W || pin.clientHeight !== H)) layout();
        if (walk.over) { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; sizeCanvas(); drawOver(); }
        sizing = requestAnimationFrame(function () { walk.at = window.scrollY; walk.hold = false; });
      });
    });
    window.addEventListener('scroll', onScroll, { passive: true });

    var choose = function () {
      if (STILL.matches) {
        if (on) disable();
        root.classList.add('is-still');
        if (step && !dead && context()) step.hidden = false;       /* the room can still be stepped into */
      }
      else if (!on && !dead) {
        stopWalk();
        root.classList.remove('is-still');
        if (step) step.hidden = !room;
        enable();
      }
    };
    if (STILL.addEventListener) STILL.addEventListener('change', choose); else STILL.addListener(choose);
    choose();
    /* the labels are measured to place them: once more when the lettering has arrived */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (on) { measure(); render(cur); } });

    var wanted = location.hash.slice(7);
    if (on && location.hash.indexOf('#types-') === 0 && wanted in JUMP) jump(JUMP[wanted]);
  }

  each(document.querySelectorAll('.types[data-types]'), mount);
})();
