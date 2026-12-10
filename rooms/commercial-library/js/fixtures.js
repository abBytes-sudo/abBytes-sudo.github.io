/* Fixtures for the library rooms, on top of js/kit.js and js/forms.js: sanitaryware (basins, tubs, a
   wall-hung WC), taps and showers, glass screens, towels and rails, boxed-out walls with lit niches,
   toiletries. Same conventions: inches, y up; wall pieces in wall axes (u along, y up, d into the room).
   Load after forms.js. */
(function (host) {
  'use strict';
  var kit = (typeof module !== 'undefined' && module.exports) ? require('./kit.js') : host.RoomKit;
  var before = kit.forms;
  kit.forms = function (K) {
    if (before) before(K);
    var M = K.M, PI = K.PI, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf,
        range = K.range, lerp = K.lerp, within = K.within;
    var sg = function (v) { return v < 0 ? -1 : 1; };
    var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ss = function (v) { v = cl(v); return v * v * (3 - 2 * v); };
    /* a point on a superellipse of exponent n (2 an ellipse, 4 and up a squircle) */
    function se(th, n) { var c = Math.cos(th), s = Math.sin(th), e = 2 / n; return [sg(c) * Math.pow(Math.abs(c), e), sg(s) * Math.pow(Math.abs(s), e)]; }

    /* ================= sanitaryware ================= */
    /* A basin or a bath: a shell with a rolled rim, open at the top. Plan: a superellipse rx by rz of
       exponent n round (cx, cz). Outside from y0 to y0 + h, narrowing to `foot` at the bottom; inside down
       to `depth` below the rim. o: { n, foot, wall, depth, belly, m, drain } */
    function vessel(cx, cz, y0, rx, rz, h, o) {
      o = o || {};
      var n = o.n || 2, foot = o.foot === undefined ? .78 : o.foot, wall = o.wall || 1, depth = o.depth || h * .8, m = o.m === undefined ? M.sanitary : o.m;
      var belly = o.belly === undefined ? .06 : o.belly, seg = o.seg || 64;
      var P = function (th, k, y) { var q = se(th, n); return [cx + rx * k * q[0], y, cz + rz * k * q[1]]; };
      var outK = function (t) { return lerp(foot, 1, Math.pow(ss(t), .7)) + belly * Math.sin(PI * t) * (1 - t); };
      surf(range(seg), range(14), function (s, t) { return P(s * 2 * PI, outK(t), y0 + h * t); }, m, { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } });
      var kIn = 1 - wall / Math.min(rx, rz), top = y0 + h;
      surf(range(seg), range(6), function (s, t) {                 // the rolled rim
        var a = t * PI, k = lerp(1, kIn, (1 - Math.cos(a)) / 2), y = top + Math.sin(a) * wall * .35;
        return P(s * 2 * PI, k, y);
      }, m, { out: function (p) { return [0, 1, 0]; } });
      surf(range(seg), range(12), function (s, t) {                 // inside: steep at the rim, flat at the bottom
        var y = top - depth * Math.pow(t, 1.4), k = kIn * (1 - .55 * Math.pow(t, 2.6));
        return P(s * 2 * PI, k, y);
      }, m, { out: function (p) { return [cx - p[0], (p[1] - top) * .2 + .5, cz - p[2]]; } });
      var kb = kIn * .45, yb = top - depth;
      surf(range(seg), [0, 1], function (s, t) { return P(s * 2 * PI, kb * t, yb); }, m, { n: function () { return [0, 1, 0]; } });
      if (o.drain !== false) lathe(cx, cz, [[0, yb + .08], [Math.min(rx, rz) * .12, yb + .06], [Math.min(rx, rz) * .14, yb + .02]], 20, M.metal, { step: 99 });
      if (o.water) surf(range(seg), [0, 1], function (s, t) { return P(s * 2 * PI, kIn * .97 * t, top - o.water); }, M.clear, { n: function () { return [0, 1, 0]; } });
    }
    /* a slab with a superellipse plan and a rounded top edge: a WC seat and lid, a stool top */
    function seSlab(cx, cz, rx, rz, n, y0, y1, r, m, seg) {
      seg = seg || 56;
      var P = function (th, k, y) { var q = se(th, n); return [cx + (rx - k) * q[0], y, cz + (rz - k) * q[1]]; };
      surf(range(seg), range(4), function (s, t) { return P(s * 2 * PI, 0, lerp(y0, y1 - r, t)); }, m, { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } });
      surf(range(seg), range(4), function (s, t) { var a = t * PI / 2; return P(s * 2 * PI, r * (1 - Math.cos(a)), y1 - r + r * Math.sin(a)); }, m, { out: function (p) { return [p[0] - cx, 2, p[2] - cz]; } });
      surf(range(seg), [0, 1], function (s, t) { return P(s * 2 * PI, r + (Math.min(rx, rz) - r) * t, y1); }, m, { n: function () { return [0, 1, 0]; } });
    }
    /* A wall-hung WC in its own frame: centred on x = 0, the wall at z = 0, the bowl out towards +z.
       Rim at y = 16; o.m the china, o.seatM the seat and lid (china by default). */
    function wc(o) {
      o = o || {};
      var m = o.m === undefined ? M.sanitary : o.m, sm = o.seatM === undefined ? m : o.seatM;
      var seg = 60, len = 21.5, hw = 7.3;
      /* plan: square at the wall, round at the front */
      var plan = function (th, k) {
        var c = Math.cos(th), s = Math.sin(th), back = s < 0;
        var e = back ? .3 : .85;                              // flatter exponent towards the wall
        var x = sg(c) * Math.pow(Math.abs(c), e) * hw * k, z = len / 2 + sg(s) * Math.pow(Math.abs(s), back ? .25 : 1) * len / 2 * (back ? 1 : k);
        return [x, Math.max(0, z)];
      };
      surf(range(seg), range(12), function (s, t) {
        var k = lerp(.72, 1, Math.pow(ss(t), .6)), y = lerp(10.6, 15.2, t), p = plan(s * 2 * PI, k);
        return [p[0], y, p[1] * lerp(.9, 1, t)];
      }, m, { out: function (p) { return [p[0], -.3, p[2] - len / 2]; } });
      surf(range(seg), [0, 1], function (s, t) { var p = plan(s * 2 * PI, .72 * (1 - t)); return [p[0], 10.6, p[1] * .9 + (len / 2 * .1) * t]; }, m, { n: function () { return [0, -1, 0]; } });
      /* seat and closed lid */
      seSlab(0, len / 2 + .6, hw - .1, len / 2 - .2, 2.6, 15.2, 16.1, .35, sm);
      seSlab(0, len / 2 + .7, hw - .3, len / 2 - .5, 2.6, 16.15, 17.3, .5, sm);
      rbox(-4.5, 15.4, .2, 4.5, 17.6, 2.6, .5, sm, 3);    // the hinge block
    }
    /* the flush plate on the wall: wall axes, centred on u */
    function flushPlate(u, y, m) {
      rbox(u - 4.6, y - 3, 0, u + 4.6, y + 3, .45, .2, m === undefined ? M.metal : m, 3);
      rbox(u - 3.9, y - 2.3, .4, u - .15, y + 2.3, .6, .25, m === undefined ? M.metal : m, 3);
      rbox(u + .15, y - 2.3, .4, u + 3.9, y + 2.3, .6, .25, m === undefined ? M.metal : m, 3);
    }

    /* ================= taps and showers ================= */
    /* a spout out of the wall (wall axes): a round plate, a bar out to `reach` that bends down at the end */
    function wallSpout(u, y, reach, m, o) {
      o = o || {};
      m = m === undefined ? M.metal : m;
      var r = o.r || .45;
      if (o.square) rbox(u - 1.6, y - 1.6, 0, u + 1.6, y + 1.6, .35, .15, m, 3);
      within(K.frameOf([u, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { if (!o.square) lathe(0, 0, [[0, .35], [1.6, .3], [1.75, 0]], 28, m, { step: 99 }); });
      tube(function (s) {
        var a = Math.max(0, (s - .82) / .18);
        return [u, y - 1.6 * a * a, lerp(.2, reach, Math.min(1, s / .9)) + .6 * a];
      }, r, 14, 12, m);
      within(K.frameOf([u, y - 1.6, reach + .5], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { lathe(0, 0, [[0, -.15], [r * .8, -.15], [r, 0]], 14, M.black, { step: 99 }); });
    }
    /* a mixer handle on the wall (wall axes): a plate and a short lever */
    function wallMixer(u, y, m, o) {
      o = o || {};
      m = m === undefined ? M.metal : m;
      within(K.frameOf([u, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () {
        if (o.square) rbox(-2.4, -.5, -2.4, 2.4, 0, 2.4, .2, m, 3);
        else lathe(0, 0, [[0, -.4], [2.3, -.35], [2.4, 0]], 32, m, { step: 99 });
        lathe(0, 0, [[0, -1.6], [.7, -1.5], [.75, -.4], [.9, -.35]], 18, m, { step: 99 });
      });
      tube(function (s) { return [u + 2.6 * s, y - .25 * s, 1.4 + .3 * s]; }, .28, 4, 8, m);
    }
    /* a tall basin mixer standing on a counter, its spout towards +z (world) */
    function deckMixer(x, z, y, h, reach, m, o) {
      o = o || {};
      m = m === undefined ? M.metal : m;
      lathe(x, z, [[0, y], [1.1, y], [1.15, y + .3], [.7, y + .6], [.62, y + h]], 20, m, { step: 99 });
      tube(function (s) { var a = s * PI / 2; return [x, y + h + Math.sin(a) * 1.8 - (s > .98 ? 0 : 0), z + reach * (1 - Math.cos(a)) * (o.flat ? 0 : 1) + (o.flat ? reach * s : 0)]; }, .5, 16, 10, m);
      tube(function (s) { return [x, y + h + 1.8 - (o.flat ? 0 : 2.4 * s), z + reach]; }, .5, 4, 10, m);
      tube(function (s) { return [x - 1.4 * s, y + h * .55 + .1 * s, z - .2 - 1.6 * s]; }, .26, 4, 8, m);
    }
    /* a floor-standing bath filler: a column with a hooked spout and a hand shower */
    function floorFiller(x, z, h, dir, m) {
      m = m === undefined ? M.metal : m;
      var dx = dir[0], dz = dir[1];
      lathe(x, z, [[0, 0], [2.6, 0], [2.6, .3], [.75, .6], [.68, h]], 28, m, { step: 99 });
      tube(function (s) { var a = s * PI; return [x + dx * (1 - Math.cos(a)) * 3.2, h + Math.sin(a) * 3, z + dz * (1 - Math.cos(a)) * 3.2]; }, .6, 18, 10, m);
      tube(function (s) { return [x + dx * 6.4, h - 1.4 * s, z + dz * 6.4]; }, .6, 3, 10, m);
      rbox(x - dz * 1.2 - .5, h * .55, z + dx * 1.2 - .5, x - dz * 1.2 + .5, h * .55 + 7, z + dx * 1.2 + .5, .45, m, 3);
    }
    /* a rain shower from the ceiling: an arm down to a thin round or square head */
    function rainHead(x, z, ceil, drop, r, m, square) {
      m = m === undefined ? M.metal : m;
      lathe(x, z, [[0, ceil], [1.4, ceil], [1.2, ceil - .5], [.4, ceil - .6]], 18, m, { step: 99 });
      tube(function (s) { return [x, lerp(ceil - .5, ceil - drop + .4, s), z]; }, .4, 6, 10, m);
      var y = ceil - drop;
      if (square) { rbox(x - r, y - .35, z - r, x + r, y + .35, z + r, .3, m, 3); plane([x - r + .6, y - .37, z + r - .6], [2 * r - 1.2, 0, 0], [0, 0, -2 * r + 1.2], M.black, 3); }
      else { lathe(x, z, [[0, y + .4], [r - .3, y + .4], [r, y + .1], [r, y - .3], [r - .4, y - .4]], 48, m, { step: 99 }); lathe(x, z, [[r - .5, y - .41], [0, y - .41]], 48, M.black, { step: 99 }); }
    }
    /* a hand shower on a slide rail (wall axes) */
    function handShower(u, y0, y1, m) {
      m = m === undefined ? M.metal : m;
      tube(function (s) { return [u, lerp(y0, y1, s), 1.4]; }, .4, 6, 10, m);
      [y0, y1].forEach(function (y) { rbox(u - .7, y - .7, 0, u + .7, y + .7, 1.6, .3, m, 3); });
      within(K.frameOf([u, y1 - 9, 2.6], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
        tube(function (s) { return [0, -4 + 6 * s, 0]; }, .5, 4, 10, m);
        lathe(0, 0, [[0, 2], [1.6, 2], [1.8, 3], [1.4, 3.4], [0, 3.4]], 24, m, { step: 99 });
      });
    }

    /* ================= glass ================= */
    /* A glass screen standing from (x0, z0) to (x1, z1), floor (y0) to y1, `th` thick, in the 'clear'
       group (the viewer draws it see-through); then back to the group it was called from. o.frame a
       metal profile all round, o.channel a floor channel, o.bar a fixing bar to the wall at the top. */
    function glassPanel(x0, z0, x1, z1, y0, y1, o) {
      o = o || {};
      var was = K.groupNow(), th = o.th || .4, m = o.m === undefined ? M.metal : o.m;
      var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz * th / 2, nz = ux * th / 2;
      K.group('clear');
      within(K.frameOf([x0 - nx, 0, z0 - nz], [ux, 0, uz], [0, 1, 0], [-uz, 0, ux]), function () {
        box(0, y0, 0, l, y1, th, M.clear, 12);
      });
      K.group(was);
      within(K.frameOf([x0, 0, z0], [ux, 0, uz], [0, 1, 0], [-uz, 0, ux]), function () {
        var f = o.frame;
        if (f) {
          box(-.1, y1 - f, -.5, l + .1, y1 + .1, .5, m, 6);
          box(-.1, y0, -.5, l + .1, y0 + f, .5, m, 6);
          box(-.1, y0, -.5, f, y1, .5, m, 6); box(l - f, y0, -.5, l + .1, y1, .5, m, 6);
          if (o.mullion) o.mullion.forEach(function (k) { box(k * l - f / 2, y0, -.5, k * l + f / 2, y1, .5, m, 6); });
        }
        if (o.channel) box(-.1, y0, -.7, l + .1, y0 + 1.4, .7, m, 6);
        if (o.clamps) o.clamps.forEach(function (c) { rbox(c[0] - 1, c[1] - 1.2, -.6, c[0] + 1, c[1] + 1.2, .6, .3, m, 3); });
        if (o.handle) { var hu = o.handle[0], hy = o.handle[1]; [-1, 1].forEach(function (sd) { tube(function (s) { return [hu, hy - 6 + 12 * s, sd * (th / 2 + 1.4)]; }, .35, 6, 8, m); tube(function (s) { return [hu, hy + (s < .5 ? -5 : 5), sd * lerp(th / 2, th / 2 + 1.4, (s < .5 ? s : s - .5) * 2)]; }, .2, 2, 6, m); }); }
      });
      if (o.bar) {                                           // a fixing bar from the top of the screen to a wall: [x, z] of the wall end
        tube(function (s) { return [lerp(x1, o.bar[0], s), y1 - 1.5, lerp(z1, o.bar[1], s)]; }, .35, 8, 8, m);
      }
    }

    /* ================= rails and towels ================= */
    /* a towel bar on two posts (wall axes) */
    function towelBar(u0, u1, y, d, m, r) {
      m = m === undefined ? M.metal : m; r = r || .42;
      tube(function (s) { return [lerp(u0, u1, s), y, d]; }, r, Math.ceil((u1 - u0) / 4), 10, m);
      [u0 + 1, u1 - 1].forEach(function (u) {
        tube(function (s) { return [u, y, d * s]; }, .32, 3, 8, m);
        within(K.frameOf([u, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { lathe(0, 0, [[0, -.35], [1, -.3], [1.05, 0]], 20, m, { step: 99 }); });
      });
    }
    /* a towel folded over a bar at height y, d out from the wall: it hangs `drop` in front and a little
       less behind, with soft folds. Wall axes. */
    function towel(u0, u1, y, d, drop, m, seed) {
      m = m === undefined ? M.fabric : m;
      var sd = seed || 1, r = .9;
      surf(range(Math.ceil((u1 - u0) / 1.2)), range(34), function (s, t) {
        var u = lerp(u0, u1, s), w = .22 * Math.sin(s * 9 + sd) + .12 * Math.sin(s * 23 + sd * 3), yy, dd;
        if (t < .42) { var k = t / .42; yy = y - drop * .82 * (1 - k); dd = d - r - .2 + w * (1 - k) * .6; }
        else if (t < .58) { var a = (t - .42) / .16 * PI; yy = y + r * Math.sin(a) * .9; dd = d - r * Math.cos(a); }
        else { var k2 = (t - .58) / .42; yy = y - drop * k2; dd = d + r + .2 + w * k2 + .35 * k2 * k2; }
        var hem = Math.abs(.5 - s) > .47 ? .15 : 0;
        return [u + (t > .58 ? .4 * Math.sin(t * 7 + sd) * (t - .58) : 0), yy - hem, dd];
      }, m, { out: function (p) { return [0, (p[1] - y) * .02 + .1, p[2] - d]; } });
      rbox(u0 + .3, y - drop - .4, d + r - .1, u1 - .3, y - drop + .3, d + r + .9, .3, m, 4);     // the hem, so it has thickness
    }
    /* a heated towel ladder (wall axes) */
    function ladder(u, w, y0, y1, d, m, rungs) {
      m = m === undefined ? M.metal : m;
      [u, u + w].forEach(function (x) { tube(function (s) { return [x, lerp(y0, y1, s), d]; }, .55, 10, 10, m); [y0 + 2, y1 - 2].forEach(function (y) { tube(function (s) { return [x, y, d * s]; }, .35, 3, 8, m); }); });
      for (var i = 0; i < (rungs || 7); i++) { var y = lerp(y0 + 4, y1 - 3, i / ((rungs || 7) - 1)); tube(function (s) { return [lerp(u, u + w, s), y, d]; }, .35, 6, 8, m); }
    }
    /* a folded towel lying flat (world): a soft stack */
    function folded(x0, z0, x1, z1, y, n, m) {
      var h = y;
      for (var i = 0; i < n; i++) { K.soft(x0 + i * .2, h, z0 + i * .1, x1 - i * .2, h + 2.2, z1 - i * .1, 1, m === undefined ? M.fabric : m, { crown: .25, seed: i * 3 + x0 }); h += 2.2; }
      return h;
    }

    /* ================= walls with depth ================= */
    /* A boxed-out wall (wall axes) from u0..u1, y0..y1, standing out `dep`, with recessed openings:
       holes [{u0, u1, y0, y1, led, m, backM}]. The face is m; each opening is lined with its own m. */
    function boxWall(u0, u1, y0, y1, dep, m, holes, o) {
      o = o || {};
      holes = holes || [];
      var us = [u0, u1], ys = [y0, y1];
      holes.forEach(function (h) { us.push(h.u0, h.u1); ys.push(h.y0, h.y1); });
      us = us.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      ys = ys.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      for (var i = 0; i < us.length - 1; i++) for (var j = 0; j < ys.length - 1; j++) {
        var cu = (us[i] + us[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
        if (holes.some(function (h) { return cu > h.u0 && cu < h.u1 && cy > h.y0 && cy < h.y1; })) continue;
        plane([us[i], ys[j], dep], [us[i + 1] - us[i], 0, 0], [0, ys[j + 1] - ys[j], 0], m, o.step || 2);
      }
      if (o.top !== false) plane([u0, y1, dep], [u1 - u0, 0, 0], [0, 0, -dep], o.topM === undefined ? m : o.topM, 2);
      if (o.ends !== false) {
        if (o.ends !== 'right') plane([u0, y0, 0], [0, 0, dep], [0, y1 - y0, 0], m, 2);
        if (o.ends !== 'left') plane([u1, y0, dep], [0, 0, -dep], [0, y1 - y0, 0], m, 2);
      }
      holes.forEach(function (h) {
        var hm = h.m === undefined ? m : h.m, back = h.backM === undefined ? hm : h.backM, d0 = h.back || .05;
        plane([h.u0, h.y0, d0], [h.u1 - h.u0, 0, 0], [0, h.y1 - h.y0, 0], back, 1.5);
        plane([h.u0, h.y0, dep], [h.u1 - h.u0, 0, 0], [0, 0, d0 - dep], hm, 1.5);            // the sill
        plane([h.u0, h.y1, d0], [h.u1 - h.u0, 0, 0], [0, 0, dep - d0], hm, 1.5);             // the head
        plane([h.u0, h.y0, d0], [0, 0, dep - d0], [0, h.y1 - h.y0, 0], hm, 1.5);
        plane([h.u1, h.y0, dep], [0, 0, d0 - dep], [0, h.y1 - h.y0, 0], hm, 1.5);
        if (h.led) plane([h.u0 + .6, h.y1 - .05, d0 + 1], [h.u1 - h.u0 - 1.2, 0, 0], [0, 0, .7], M.led, 3);
      });
    }

    /* ================= things on counters ================= */
    /* a bottle with a pump or a cap: kind 0 pump, 1 round cap, 2 a squat jar */
    function bottle(x, z, y, h, r, m, kind) {
      m = m === undefined ? M.ceramic : m;
      if (kind === 2) { lathe(x, z, [[0, y], [r, y], [r * 1.05, y + h * .1], [r, y + h * .8], [r * .95, y + h * .82]], 28, m, { step: 99 }); lathe(x, z, [[r * .98, y + h * .8], [r, y + h], [0, y + h]], 28, M.wood, { step: 99 }); return; }
      lathe(x, z, [[0, y], [r * .95, y], [r, y + h * .06], [r, y + h * .72], [r * .7, y + h * .86], [r * .38, y + h * .9], [r * .38, y + h]], 28, m, { step: 99 });
      if (kind === 1) { lathe(x, z, [[r * .45, y + h * .9], [r * .45, y + h * 1.08], [0, y + h * 1.08]], 16, M.black, { step: 99 }); return; }
      lathe(x, z, [[r * .3, y + h], [r * .3, y + h + 1.2], [r * .18, y + h + 1.4], [r * .18, y + h + 2.3], [0, y + h + 2.4]], 12, M.metal, { step: 99 });
      tube(function (s) { return [x + 1.4 * s, y + h + 2.1 - .2 * s, z]; }, .16, 3, 6, M.metal);
    }
    /* a small round stone or ceramic tray */
    function dish(cx, cz, y, r, m) { lathe(cx, cz, [[0, y + .25], [r * .8, y + .25], [r, y + .7], [r * 1.02, y + .9], [r * .96, y + .95], [r * .9, y + .5], [0, y + .5]], 32, m === undefined ? M.stone : m, { step: 99 }); }

    K.se = se; K.vessel = vessel; K.seSlab = seSlab; K.wc = wc; K.flushPlate = flushPlate;
    K.wallSpout = wallSpout; K.wallMixer = wallMixer; K.deckMixer = deckMixer; K.floorFiller = floorFiller; K.rainHead = rainHead; K.handShower = handShower;
    K.glassPanel = glassPanel; K.towelBar = towelBar; K.towel = towel; K.ladder = ladder; K.folded = folded; K.boxWall = boxWall; K.bottle = bottle; K.dish = dish;
  };
})(this);
