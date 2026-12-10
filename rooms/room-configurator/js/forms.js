/* The shapes the rooms' styles are made of, on top of js/kit.js: wall treatments (fluting, slats,
   arched niches, lattice screens, rails) and families of furniture (sofas, chairs, tables, lamps).
   Same conventions as the kit: inches, y up. Wall pieces are in wall axes (u along, y up, d into the
   room). Seating is in its own frame: x along it 0..w, z from the back (0) to the front (d); stand
   it in the room with within(facing(...)). Load after kit.js. */
(function (host) {
  'use strict';
  var kit = (typeof module !== 'undefined' && module.exports) ? require('./kit.js') : host.RoomKit;
  kit.forms = function (K) {
    var M = K.M, PI = K.PI, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf,
        range = K.range, lerp = K.lerp, soft = K.soft, pillow = K.pillow, norm = K.norm, cross = K.cross;
    var pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
    var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

    /* ================= small parts ================= */
    /* a capped round bar from a to b */
    function rod(a, b, r, m, seg, caps) {
      var t = norm(K.sub(b, a)), up = Math.abs(t[1]) > .92 ? [1, 0, 0] : [0, 1, 0], A = norm(cross(t, up)), B = cross(A, t);
      seg = seg || 20;
      tube(function (s) { return [lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)]; }, r, Math.max(1, Math.ceil(K.len(K.sub(b, a)) / 6)), seg, m);
      if (caps === false) return;
      [[a, -1], [b, 1]].forEach(function (e) {
        surf(range(seg), [0, .6, 1], function (s, v) { var th = s * 2 * PI; return [0, 1, 2].map(function (k) { return e[0][k] + r * v * (A[k] * Math.cos(th) + B[k] * Math.sin(th)); }); }, m,
          { n: function () { return [t[0] * e[1], t[1] * e[1], t[2] * e[1]]; } });
      });
    }
    function ball(cx, cy, cz, r, m, seg, squash) {
      var p = [], n = 14, k = squash || 1;
      for (var i = 0; i <= n; i++) { var a = -PI / 2 + PI * i / n; p.push([Math.max(0, r * Math.cos(a)), cy + r * k * Math.sin(a)]); }
      lathe(cx, cz, p, seg || 28, m, { step: 99 });
    }
    /* a turned leg: beads and a vase shape, r at its widest */
    function turned(cx, cz, y0, h, r, m) {
      var P = [[.5, 0], [.62, .05], [.4, .1], [.5, .16], [.95, .3], [1, .42], [.7, .62], [.5, .72], [.8, .78], [.85, .84], [.6, .88], [.78, .93], [.78, 1]];
      lathe(cx, cz, P.map(function (q) { return [q[0] * r, y0 + q[1] * h]; }), 16, m, { step: 99 });
    }
    function bun(cx, cz, h, r, m) { lathe(cx, cz, [[0, 0], [r * .6, 0], [r, h * .45], [r * .8, h * .85], [r * .5, h]], 16, m, { step: 99 }); }
    function legs(pts, h, kind, m, r) {
      pts.forEach(function (p) {
        var dx = p[2] || 0, dz = p[3] || 0;
        if (kind === 'turned') turned(p[0], p[1], 0, h + .4, r || 1.5, m || M.wood);
        else if (kind === 'bun') bun(p[0], p[1], h + .3, r || 2, m || M.wood);
        else if (kind === 'block') box(p[0] - (r || 1), 0, p[1] - (r || 1), p[0] + (r || 1), h + .3, p[1] + (r || 1), m || M.wood, 6, 'Y');
        else if (kind === 'peg') tube(function (s) { return [p[0] + dx * s, h + .4 - (h + .4) * s, p[1] + dz * s]; }, function (s) { return (r || 1) * (1 - .35 * s); }, 3, 10, m || M.wood);
        else if (kind === 'pin') tube(function (s) { return [p[0] + dx * s, h + .4 - (h + .4) * s, p[1] + dz * s]; }, r || .45, 3, 8, m || M.metal);
        else K.leg(p[0], p[1], h, dx, dz, m);
      });
    }
    /* a flat band of thickness th following a path [y, z] across x0..x1: a sling, a strap */
    function ribbon(path, x0, x1, th, m, n) {
      n = n || 30;
      var nm = function (s) { var e = 1e-3, a = path(Math.max(0, s - e)), b = path(Math.min(1, s + e)), ty = b[0] - a[0], tz = b[1] - a[1], l = Math.sqrt(ty * ty + tz * tz) || 1; return [tz / l, -ty / l]; };
      [1, -1].forEach(function (side) {
        surf(range(n), range(4), function (s, t) { var p = path(s), q = nm(s); return [lerp(x0, x1, t), p[0] + q[0] * th / 2 * side, p[1] + q[1] * th / 2 * side]; }, m,
          { n: function (s) { var q = nm(s); return [0, q[0] * side, q[1] * side]; } });
      });
      [[x0, -1], [x1, 1]].forEach(function (e) {
        surf(range(n), [0, 1], function (s, t) { var p = path(s), q = nm(s), k = (t - .5) * th; return [e[0], p[0] + q[0] * k, p[1] + q[1] * k]; }, m, { n: function () { return [e[1], 0, 0]; } });
      });
    }

    /* ================= on walls ================= */
    /* fluting: half-round reeds side by side. o: pitch, gap, depth, m, concave */
    function flutes(u0, u1, y0, y1, d0, o) {
      o = o || {};
      var n = Math.max(1, Math.round((u1 - u0) / (o.pitch || 2.5))), p = (u1 - u0) / n, g = o.gap === undefined ? .35 : o.gap, w = p - g, dp = o.depth || 1;
      var S = [], cols = [0, .07, .22, .5, .78, .93, 1];
      for (var i = 0; i < n; i++) { cols.forEach(function (c, k) { if (k < 6 || g > .01) S.push((i * p + c * w) / (u1 - u0)); }); }
      S.push(1);
      var prof = function (u) {
        var x = (u - u0) % p; if (x > w) return 0;
        var k = (x - w / 2) / (w / 2), h = Math.sqrt(Math.max(0, 1 - k * k));
        return o.concave ? dp * (1 - h) : dp * h;
      };
      surf(S, range(Math.max(2, Math.ceil((y1 - y0) / 9))), function (s, t) { var u = lerp(u0, u1, s); return [u, lerp(y0, y1, t), d0 + prof(Math.min(u, u1 - 1e-4))]; },
        o.m === undefined ? M.feature : o.m, { out: function () { return [0, 0, 1]; } });
    }
    /* square slats standing off a backing. o: w, gap, depth, m */
    function slats(u0, u1, y0, y1, d0, o) {
      o = o || {};
      var w = o.w || 2.2, g = o.gap === undefined ? .8 : o.gap, n = Math.max(1, Math.floor((u1 - u0 + g) / (w + g))), pad = (u1 - u0 - n * w - (n - 1) * g) / 2;
      for (var i = 0; i < n; i++) { var u = u0 + pad + i * (w + g); box(u, y0, d0, u + w, y1, d0 + (o.depth || 1.5), o.m === undefined ? M.feature : o.m, 7, 'zyY'); }
    }
    /* the top of an arch from its left spring to its right one, as s -> [u, y].
       o: u0, u1, spring, rise (default half the width), cusps (lobes: 0 none), cuspDepth, tip (a point at the top) */
    function archTop(o) {
      var c = (o.u0 + o.u1) / 2, r = (o.u1 - o.u0) / 2, rise = o.rise === undefined ? r : o.rise, n = o.cusps || 0, cd = o.cuspDepth === undefined ? .1 : o.cuspDepth;
      return function (s) {
        var th = PI * (1 - s), k = 1;
        if (n) k = 1 - cd * (1 - Math.pow(Math.abs(Math.sin(n * th)), .6)) * Math.min(1, Math.sin(th) * 3);
        var y = o.spring + rise * k * Math.sin(th);
        if (o.tip) y += o.tip * Math.pow(Math.max(0, 1 - Math.abs(s - .5) * 5), 2);
        return [c + r * k * Math.cos(th), y];
      };
    }
    /* A false wall D thick from U0 to U1 with niches let into it. Each niche: u0, u1, y0 (sill),
       spring, and either flat:true (a square head at `spring`) or an arch (rise, cusps, tip).
       backM: the niche's back; edgeM: a thin bead round its mouth; lit: a strip of light under its head;
       shelves: [y, ...] shelves across it. */
    function nicheWall(U0, U1, H, D, m, list, o) {
      o = o || {};
      var step = o.step || 5, at = U0;
      list = list.slice().sort(function (a, b) { return a.u0 - b.u0; });
      var front = function (a, b) { if (b - a > .01) plane([a, 0, D], [b - a, 0, 0], [0, H, 0], m, step); };
      list.forEach(function (q) {
        front(at, q.u0); at = q.u1;
        var top = q.flat ? function (s) { return [lerp(q.u0, q.u1, s), q.spring]; } : archTop(q), c = (q.u0 + q.u1) / 2, w = q.u1 - q.u0;
        var S = range(Math.max(8, Math.ceil(w / (q.cusps ? 1.1 : 2.4))));
        if (q.y0 > .01) plane([q.u0, 0, D], [w, 0, 0], [0, q.y0, 0], m, step);
        surf(S, range(Math.max(2, Math.ceil((H - q.spring) / step))), function (s, t) { var p = top(s); return [p[0], lerp(p[1], H, t), D]; }, m, { n: function () { return [0, 0, 1]; } });
        var bm = q.backM === undefined ? m : q.backM, d1 = q.depth === undefined ? .12 : D - q.depth;
        surf(S, range(Math.max(3, Math.ceil((q.spring - q.y0 + w / 2) / step))), function (s, t) { var p = top(s); return [p[0], lerp(q.y0, p[1], t), d1]; }, bm, { n: function () { return [0, 0, 1]; } });
        var rm = q.revealM === undefined ? m : q.revealM, dd = D - d1;
        plane([q.u0, q.y0, d1], [0, q.spring - q.y0, 0], [0, 0, dd], rm, 3);
        plane([q.u1, q.y0, d1], [0, 0, dd], [0, q.spring - q.y0, 0], rm, 3);
        plane([q.u0, q.y0, d1], [0, 0, dd], [w, 0, 0], rm, 3);
        surf(S, range(Math.max(1, Math.ceil(dd / 3))), function (s, t) { var p = top(s); return [p[0], p[1], lerp(d1, D, t)]; }, rm,
          { out: function (p) { return [c - p[0], (q.y0 + q.spring) / 2 - p[1], 0]; } });
        if (q.edgeM !== undefined) {
          var er = q.edge || .45;
          tube(function (s) { var p = top(s); return [p[0], p[1], D + er * .4]; }, er, S.length * 2, 6, q.edgeM);
          tube(function (s) { return [q.u0, lerp(q.y0, q.spring, s), D + er * .4]; }, er, 3, 6, q.edgeM);
          tube(function (s) { return [q.u1, lerp(q.y0, q.spring, s), D + er * .4]; }, er, 3, 6, q.edgeM);
          tube(function (s) { return [lerp(q.u0, q.u1, s), q.y0, D + er * .4]; }, er, 3, 6, q.edgeM);
        }
        if (q.lit) plane([q.u0 + 1.5, q.spring - .25, d1 + .8], [w - 3, 0, 0], [0, 0, Math.min(2.2, dd - 1.2)], M.cove, 4);
        (q.shelves || []).forEach(function (y) { rbox(q.u0, y, d1, q.u1, y + 1.2, D - .3, .2, q.shelfM === undefined ? M.wood : q.shelfM, 5); });
      });
      front(at, U1);
      if (!o.openEnds) { plane([U0, 0, 0], [0, H, 0], [0, 0, D], m, step); plane([U1, 0, 0], [0, 0, D], [0, H, 0], m, step); }
    }
    /* an arch drawn on the wall as a raised band (no recess): a frame and, optionally, a filled face */
    function archBand(q, d0, m, o) {
      o = o || {};
      var top = archTop(q), w = o.w || 2, th = o.th || .8, c = (q.u0 + q.u1) / 2, S = range(Math.max(10, Math.ceil((q.u1 - q.u0) / 2)));
      var inner = archTop({ u0: q.u0 + w, u1: q.u1 - w, spring: q.spring, rise: (q.rise === undefined ? (q.u1 - q.u0) / 2 : q.rise) - w, cusps: q.cusps, cuspDepth: q.cuspDepth, tip: q.tip });
      surf(S, [0, 1], function (s, t) { var a = top(s), b = inner(s); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), d0 + th]; }, m, { n: function () { return [0, 0, 1]; } });
      surf(S, [0, 1], function (s, t) { var a = top(s); return [a[0], a[1], d0 + th * t]; }, m, { out: function (p) { return [p[0] - c, p[1] - q.spring, 0]; } });
      surf(S, [0, 1], function (s, t) { var a = inner(s); return [a[0], a[1], d0 + th * t]; }, m, { out: function (p) { return [c - p[0], q.spring - p[1], 0]; } });
      [[q.u0, q.u0 + w], [q.u1 - w, q.u1]].forEach(function (e) { box(e[0], q.y0, d0, e[1], q.spring, d0 + th, m, 6, 'z'); });
      if (o.fillM !== undefined) surf(S, range(Math.max(3, Math.ceil((q.spring - q.y0 + (q.u1 - q.u0) / 2) / 6))), function (s, t) { var b = inner(s); return [b[0], lerp(q.y0, b[1], t), d0 + .1]; }, o.fillM, { n: function () { return [0, 0, 1]; } });
    }
    /* a pierced screen: a diamond lattice in a frame, standing off its backing */
    function lattice(u0, y0, u1, y1, d0, o) {
      o = o || {};
      var cell = o.cell || 5, w = o.w || .7, m = o.m === undefined ? M.wood : o.m, d = d0 + (o.depth || 1), W = u1 - u0, Hh = y1 - y0, top = o.top;
      var inside = function (u, y) { if (!top) return y <= y1; var k = (u - u0) / W; if (k < 0 || k > 1) return false; return y <= top(k); };
      [1, -1].forEach(function (dir) {
        for (var c = -Hh; c < W + Hh; c += cell * 1.414) {
          var pts = [], n = Math.ceil(Hh / 1.5);
          for (var i = 0; i <= n; i++) { var y = y0 + Hh * i / n, u = u0 + (dir > 0 ? c + (y - y0) : W - c - (y - y0)); pts.push(u >= u0 && u <= u1 && inside(u, y) ? [u, y] : null); }
          var a = -1;
          for (i = 0; i <= n + 1; i++) {
            if (i <= n && pts[i]) { if (a < 0) a = i; continue; }
            if (a >= 0 && i - 1 > a) {
              (function (p, q) {
                var l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2;
                surf(range(Math.max(1, Math.ceil(l / 8))), [0, 1], function (s, t) { var k = t ? 1 : -1; return [lerp(p[0], q[0], s) + nx * k, lerp(p[1], q[1], s) + ny * k, d]; }, m, { n: function () { return [0, 0, 1]; } });
              })(pts[a], pts[i - 1]);
            }
            a = -1;
          }
        }
      });
      if (o.frame !== false && !top) K.run(K.rect(u0 - 1.4, y0 - 1.4, u1 + 1.4, y1 + 1.4), [[0, 0], [0, (o.depth || 1) + .5], [1.6, (o.depth || 1) + .5], [1.6, 0]], o.frameM === undefined ? m : o.frameM, d0, false, 6);
    }
    /* a rail along the wall: profile [[height above y, out], ...] from the wall up and back */
    function rail(u0, u1, y, m, P) {
      P = P || [[0, 0], [0, .7], [.5, 1.2], [1.4, 1.3], [1.9, .9], [2.5, .8], [2.5, 0]];
      K.along(u0, u1, P.map(function (q) { return [y + q[0], q[1]]; }), m === undefined ? M.trim : m, 5);
    }
    /* n picture-frame panels side by side across u0..u1 */
    function panels(u0, u1, y0, y1, n, gap, m, d0) {
      var w = (u1 - u0 - gap * (n - 1)) / n;
      for (var i = 0; i < n; i++) K.panel(u0 + i * (w + gap), y0, u0 + i * (w + gap) + w, y1, m, d0);
    }
    /* a thin strip of metal let into a surface */
    function inlay(u0, y0, u1, y1, d0, m) { box(u0, y0, d0, u1, y1, d0 + .22, m === undefined ? M.metal : m, 8, 'z'); }

    /* ================= sofas ================= */
    /* A sofa by parts. o:
       seats, seat (height), backH, armH, arm (width), back (thickness), lh (leg or plinth height)
       base: 'legs' | 'plinth' | 'frame'      legKind: 'taper' | 'turned' | 'bun' | 'block' | 'peg' | 'pin'      legM, baseM, lineM
       arms: 'track' | 'round' | 'roll' | 'slab' | 'none'    armL, armR: false leaves that end open
       backKind: 'loose' | 'tight' | 'camel'   hump    tuft: buttons on a tight back
       seatKind: 'loose' | 'bench'    frameM: the timber of a 'frame' base and of 'slab' arms
       cushions: [[x, size, turn, dz, material]]   bolsters: [x, ...] round ones lying front to back
       chaise: how far the right-hand seat runs forward */
    function couch(w, d, m, o) {
      o = o || {};
      var seats = o.seats || 3, seat = o.seat || 17, backH = o.backH || 31, armH = o.armH || 24, arm = o.arm === undefined ? 8 : o.arm, back = o.back || 7.5;
      var lh = o.lh === undefined ? 4.6 : o.lh, base = o.base || 'legs', arms = o.arms || 'track', fm = o.frameM === undefined ? M.wood : o.frameM;
      var aL = arms !== 'none' && o.armL !== false, aR = arms !== 'none' && o.armR !== false, y0 = lh;
      var x0 = aL ? arm : 0, x1 = aR ? w - arm : w, ins = 3.2;
      if (base === 'plinth') {
        rbox(1.6, 0, 1.6, w - 1.6, lh + .3, d - 1.2, .25, o.baseM === undefined ? M.black : o.baseM, 8);
        if (o.lineM !== undefined) box(1.3, lh - .55, 1.3, w - 1.3, lh, d - .9, o.lineM, 8, 'yY');
      } else {
        var xs = w > 64 ? [ins, w / 2, w - ins] : [ins, w - ins], pts = [];
        xs.forEach(function (x) { var dx = x < w / 2 - 1 ? -.6 : x > w / 2 + 1 ? .6 : 0; pts.push([x, ins + .6, dx, -.5], [x, d - ins, dx, .6]); });
        legs(pts, lh, o.legKind || 'taper', o.legM, o.legR);
        if (base === 'frame') { rbox(-.4, lh, -.4, w + .4, lh + 2.6, d + .4, .35, fm, 6); y0 = lh + 2.6; }
      }
      rbox(0, y0, 0, w, seat - 5.6, d, 1.4, m, 6);
      [[aL, 0, arm], [aR, w - arm, w]].forEach(function (a, side) {
        if (!a[0]) return;
        var r = Math.min(3.4, arm / 2 - .2);
        if (arms === 'round') rbox(a[1], y0, 0, a[2], armH, d, arm / 2 - .15, m, 3);
        else if (arms === 'roll') {
          var R = arm / 2 + .5, cx = (a[1] + a[2]) / 2 + (side ? .5 : -.5);
          rbox(a[1] + 1, y0, 0, a[2] - 1, armH - R * .6, d - .3, 1.2, m, 5);
          rod([cx, armH - R, .2], [cx, armH - R, d + .5], R, m, 22);
        } else if (arms === 'slab') rbox(a[1], 0, -.4, a[2], armH, d + .4, .35, fm, 6);
        else rbox(a[1], y0, 0, a[2], armH, d, r, m, 4);
      });
      var bk = o.backKind || 'loose', bx0 = x0 - (aL ? .6 : 0), bx1 = x1 + (aR ? .6 : 0);
      if (bk === 'loose') rbox(bx0, seat - 6, 0, bx1, backH - 4.5, back, 2.4, m, 5);
      else {
        var hump = bk === 'camel' ? (o.hump || 5) : 0, yb = seat - 6, hh = backH - yb;
        rbox(bx0 - (hump ? arm * .6 : 0), yb, 0, bx1 + (hump ? arm * .6 : 0), backH, back + 1, 2.6, m, 2.5, function (p) {
          var u = 2 * (p[0] - bx0) / (bx1 - bx0) - 1, t = cl((p[1] - yb) / hh), c = Math.cos(PI * cl(Math.abs(u)) / 2);
          var z = p[2] + (p[2] > back * .5 ? 1.1 * (1 - u * u * u * u) * Math.sin(PI * t) : 0) - 1.6 * t * (1 - (p[2] > back * .5 ? 0 : .4));
          return [p[0], p[1] + hump * c * c * t * t - (hump ? 2.2 * t * t * (1 - c * c) * 0 : 0), z];
        });
        if (o.tuft) for (var bi = 0; bi < Math.floor((bx1 - bx0) / 9); bi++) for (var bj = 0; bj < 2; bj++) {
          var ux = bx0 + 4.5 + bi * 9 + (bj ? 4.5 : 0); if (ux > bx1 - 3) continue;
          ball(ux, seat + 4 + bj * 6.5, back + 1.05 - (seat + 4 + bj * 6.5 - yb) / hh * 1.6, .55, m, 8, 1);
        }
      }
      var n = o.seatKind === 'bench' ? 1 : seats, sw = (x1 - x0) / n, i;
      for (i = 0; i < n; i++) soft(x0 + i * sw + .25, seat - 5.4, back + (bk === 'loose' ? 1.2 : 2.2), x0 + (i + 1) * sw - .25, seat + .7, d + .6, 2.2, m, { crown: n === 1 ? .6 : 1.1, seed: i * 7 + w });
      if (bk === 'loose') for (i = 0; i < seats; i++) {
        var bw = (x1 - x0) / seats;
        soft(x0 + i * bw + .4, seat + .6, back + 1.8, x0 + (i + 1) * bw - .4, backH + 1.6, back + 8.2, 2.6, m, { crown: .7, belly: 1.3, shear: -2.5 / (backH + 1 - seat), seed: i * 5 + 3 });
      }
      if (o.chaise) {
        var cw = sw + (aR ? 0 : 0), cx0 = w - cw - (aR ? arm : 0), cx1 = w;
        rbox(cx0, y0, d - 1, cx1, seat - 5.6, o.chaise, 1.4, m, 6);
        soft(cx0 + .3, seat - 5.4, d + .2, cx1 - .3, seat + .7, o.chaise + .5, 2.2, m, { crown: .8, seed: 91 });
        if (base === 'plinth') { rbox(cx0 + 1.6, 0, d - 2, cx1 - 1.6, lh + .3, o.chaise - 1.2, .25, o.baseM === undefined ? M.black : o.baseM, 8); if (o.lineM !== undefined) box(cx0 + 1.3, lh - .55, d - 2, cx1 - 1.3, lh, o.chaise - .9, o.lineM, 8, 'yY'); }
        else legs([[cx0 + ins, o.chaise - ins], [cx1 - ins, o.chaise - ins]], lh, o.legKind || 'taper', o.legM, o.legR);
      }
      var cz = back + (bk === 'loose' ? 11.4 : 5.6);
      (o.cushions || []).forEach(function (c) { var s = c[1] || 9; pillow(c[0], seat + 1 + s * .9, cz + (c[3] || 0), s, s, 2.8, bk === 'loose' ? .38 : .3, c[4] === undefined ? M.accent : c[4], c[2] || 0, 30); });
      (o.bolsters || []).forEach(function (x) { rod([x, seat + 4.1, back + 2.5], [x, seat + 4.1, d - 1.5], 3.4, o.bolsterM === undefined ? M.accent : o.bolsterM, 20); });
    }
    /* bends what is drawn along x round a centre in front of it: radius R at the back edge */
    function arc(w, R) { return function (p) { var th = (p[0] - w / 2) / R, r = R - p[2]; return [w / 2 + r * Math.sin(th), p[1], R - r * Math.cos(th)]; }; }

    /* ================= chairs ================= */
    /* leather slung between two rails on a rod frame */
    function slingChair(w, d, o) {
      o = o || {};
      var fm = o.frameM === undefined ? M.metal : o.frameM, m = o.m === undefined ? M.accent : o.m, r = .5;
      [1, w - 1].forEach(function (x) {
        tube(function (s) { var a = s * 2 * PI; return [x, 11.2 + 10.8 * pw(Math.sin(a), .3), d / 2 + (d / 2 - 1.2) * pw(Math.cos(a), .3)]; }, r, 64, 8, fm);
        tube(function (s) { return [x, lerp(21.6, 30.5, s), lerp(4.2, -1.2, s)]; }, r, 3, 8, fm);
      });
      rod([1, 16, d - 2.2], [w - 1, 16, d - 2.2], r, fm, 8, false);
      rod([1, 30.5, -1.2], [w - 1, 30.5, -1.2], r, fm, 8, false);
      rod([1, .5, 3], [w - 1, .5, 3], r, fm, 8, false);
      var path = K.spline([[0, 16.6, d - 2.2], [.2, 13.6, d * .68], [.42, 11.6, d * .42], [.58, 12.6, d * .27], [.78, 21, d * .1], [1, 31, -1.2]]);
      ribbon(function (s) { var p = path(s); return [p[0], p[1]]; }, 2.2, w - 2.2, .7, m, 36);
      [[1.2, 21.8], [w - 1.2, 21.8]].forEach(function (p) { rbox(p[0] - 1.1, p[1], 5, p[0] + 1.1, p[1] + .9, d - 5, .4, o.armM === undefined ? M.wood : o.armM, 5); });
      if (o.cushion) pillow(w / 2, 22.5, d * .2, 8.5, 5, 2.4, .7, m, 0, 26);
    }
    /* a high back with wings, rolled arms, a loose seat, turned front legs */
    function wingChair(w, d, m, o) {
      o = o || {};
      var seat = o.seat || 18, armH = o.armH || 25, backH = o.backH || 43, arm = 6, lh = o.lh || 7, back = 6, yb = seat - 5, hh = backH - yb;
      legs([[3.4, d - 3.4], [w - 3.4, d - 3.4]], lh, 'turned', o.legM, 1.5);
      legs([[3.4, 3.2, -.5, -1.4], [w - 3.4, 3.2, .5, -1.4]], lh, 'peg', o.legM, 1.1);
      rbox(0, lh, 0, w, seat - 5.4, d, 1.6, m, 5);
      rbox(arm - 1.5, yb, 0, w - arm + 1.5, backH, back, 2.6, m, 2.5, function (p) {
        var u = 2 * (p[0] - arm) / (w - 2 * arm) - 1, t = cl((p[1] - yb) / hh), c = Math.cos(PI * cl(Math.abs(u)) / 2);
        return [p[0], p[1] + 2.4 * c * c * t * t, p[2] - 3.6 * t + (p[2] > back * .5 ? .9 * (1 - u * u) * Math.sin(PI * t) : 0)];
      });
      [0, 1].forEach(function (side) {
        var xa = side ? w - arm : 0, cx = xa + arm / 2 + (side ? .6 : -.6), R = arm / 2 + .4;
        rbox(xa + .9, lh, 0, xa + arm - .9, armH - R * .6, d - .4, 1.2, m, 5);
        rod([cx, armH - R, .4], [cx, armH - R, d + .3], R, m, 20);
        var xw = side ? w - 3.4 : .4;                           // the wing: leans back with the chair, flares out at the front
        rbox(xw, armH - 2, back - 2.5, xw + 3, backH - 2.5, back + 9, 1.4, m, 3, function (p) {
          var t = cl((p[1] - yb) / hh), f = (p[2] - back + 2.5) / 11.5, top = cl((p[1] - (backH - 10)) / 7.5);
          return [p[0] + (side ? 1 : -1) * 1.8 * f * f, p[1] - 5 * top * top * f, p[2] - 3.6 * t - 2.2 * top * f];
        });
      });
      soft(arm + .4, seat - 5.2, back - 1.6, w - arm - .4, seat + 1, d + .7, 2.4, m, { crown: 1.2, seed: w + 2 });
      if (o.cushion) pillow(w / 2, seat + 1 + o.cushion * .9, back + 3.6, o.cushion, o.cushion * .7, 2.6, .34, M.accent, 0, 28);
    }
    /* a bent-cane chair: an arched back hoop, a woven panel in it, a loose seat pad */
    function caneChair(w, d, o) {
      o = o || {};
      var fm = o.frameM === undefined ? M.wood : o.frameM, cm = o.caneM === undefined ? M.linen : o.caneM, seat = o.seat || 16.5, backH = o.backH || 31, r = .75, cx = w / 2;
      var hoop = function (s) { var a = PI * s, k = pw(Math.sin(a), .55); return [cx - (w / 2 - 1) * pw(Math.cos(a), .7), seat - 1 + (backH - seat + 1) * k, 2.2 - 3.4 * k * (backH - seat) / 30]; };
      tube(hoop, r, 44, 8, fm);
      [[1, 2.2], [w - 1, 2.2]].forEach(function (p) { tube(function (s) { return [p[0] + (p[0] < cx ? -.8 : .8) * s, (seat - 1) * (1 - s), p[1] - 1.6 * s]; }, r, 3, 8, fm); });
      [[2.4, d - 2.6], [w - 2.4, d - 2.6]].forEach(function (p) { tube(function (s) { return [p[0] + (p[0] < cx ? -.8 : .8) * s, (seat - .5) * (1 - s), p[1] + 1.4 * s]; }, r, 3, 8, fm); });
      tube(function (s) { var a = s * 2 * PI; return [cx + (w / 2 - 1.6) * pw(Math.cos(a), .5), seat - 1.4, d / 2 + (d / 2 - 2) * pw(Math.sin(a), .5)]; }, r, 48, 8, fm);
      tube(function (s) { var a = s * 2 * PI; return [cx + (w / 2 - 2.6) * pw(Math.cos(a), .5), 6, d / 2 + (d / 2 - 3) * pw(Math.sin(a), .5)]; }, .45, 40, 6, fm);
      [0, 1].forEach(function (side) {                        // arms: a loop from the hoop round to the front leg
        var xs = side ? w - 1 : 1;
        tube(function (s) { return [xs, lerp(seat + 7.4, seat - 1, s * s * s), lerp(2, d - 2.6, Math.sin(s * PI / 2))]; }, r * .9, 14, 8, fm);
      });
      surf(range(22), range(8), function (s, t) { var p = hoop(lerp(.08, .92, s)), y = lerp(seat + 2.5, p[1] - 1.1, t); return [lerp(cx, p[0], .9), y, 2.2 - 3.4 * (y - seat + 1) / 30 + .25]; }, cm, { out: function () { return [0, 0, 1]; } });
      surf(range(22), range(8), function (s, t) { var p = hoop(lerp(.08, .92, s)), y = lerp(seat + 2.5, p[1] - 1.1, t); return [lerp(cx, p[0], .9), y, 2.2 - 3.4 * (y - seat + 1) / 30 - .15]; }, cm, { out: function () { return [0, 0, -1]; } });
      soft(2.4, seat - 1.2, 3.4, w - 2.4, seat + 2.4, d - 1.4, 1.6, o.m === undefined ? M.sofa : o.m, { crown: .9, seed: w });
      if (o.cushion) pillow(cx, seat + 2.6 + o.cushion * .8, 5.6, o.cushion, o.cushion * .75, 2.4, .3, M.accent, 0, 26);
    }
    /* a timber-framed lounge chair: square posts, arm rails, a slatted or panelled back, loose cushions.
       o.finials: turned tops on the back posts; o.slats: number of back slats (0: a panel); o.arch: an arched top rail */
    function frameChair(w, d, m, o) {
      o = o || {};
      var fm = o.frameM === undefined ? M.wood : o.frameM, seat = o.seat || 15.5, armH = o.armH || 22, backH = o.backH || 30, t = o.post || 1.8, lean = o.lean === undefined ? 3 : o.lean;
      var post = function (x, z, h, dz) { rbox(x - t / 2, 0, z - t / 2, x + t / 2, h, z + t / 2, .3, fm, 6, dz ? function (p) { return [p[0], p[1], p[2] - dz * cl((p[1] - seat) / (h - seat))]; } : null); };
      post(t / 2, t / 2, backH, lean); post(w - t / 2, t / 2, backH, lean);
      post(t / 2, d - t / 2, armH - .2); post(w - t / 2, d - t / 2, armH - .2);
      [t / 2, w - t / 2].forEach(function (x) {
        rbox(x - t / 2 - .3, armH - .2, -.2 - lean * (armH - seat) / (backH - seat), x + t / 2 + .3, armH + 1.2, d + .8, .4, fm, 5);
        rbox(x - t / 2 + .2, seat - 5, t, x + t / 2 - .2, seat - 2.4, d - t, .2, fm, 6);
      });
      rbox(t, seat - 5, d - t - .3, w - t, seat - 2.4, d - .3, .2, fm, 6); rbox(t, seat - 5, .3, w - t, seat - 2.4, t + .3, .2, fm, 6);
      plane([t, seat - 2.5, d - t], [w - 2 * t, 0, 0], [0, 0, -(d - 2 * t)], fm, 6);
      var zb = function (y) { return t / 2 - lean * cl((y - seat) / (backH - seat)); };
      rbox(t, backH - 2.6, zb(backH - 1.3) - t / 2 + .2, w - t, backH, zb(backH - 1.3) + t / 2 - .2, .3, fm, 5, o.arch ? function (p) { var u = 2 * (p[0] - t) / (w - 2 * t) - 1; return [p[0], p[1] + o.arch * (1 - u * u), p[2]]; } : null);
      if (o.slats) for (var i = 0; i < o.slats; i++) {
        var x = lerp(t + 1.6, w - t - 1.6, (i + .5) / o.slats);
        rbox(x - .7, seat + 1, -1, x + .7, backH - 2.4, .1, .2, fm, 6, function (p) { return [p[0], p[1], p[2] + zb(p[1])]; });
      } else rbox(t, seat + 2, -.5, w - t, backH - 2.4, .3, .2, fm, 6, function (p) { return [p[0], p[1], p[2] + zb(p[1])]; });
      if (o.finials) [t / 2, w - t / 2].forEach(function (x) { turned(x, zb(backH), backH - .2, 4.6, 1.5, fm); });
      soft(t + .3, seat - 2.4, t + .6, w - t - .3, seat + 2.8, d - .2, 2, m, { crown: 1, seed: w + 5 });
      soft(t + .6, seat + 2.6, 1.6, w - t - .6, backH - 1.6 + (o.arch || 0) * .3, 6.4, 2.2, m, { crown: .5, belly: 1, shear: -lean / (backH - seat) * .8, seed: w + 12 });
      if (o.bolster) rod([t + 2, seat + 5.6, 8.6], [w - t - 2, seat + 5.6, 8.6], 2.8, M.accent, 18);
      if (o.cushion) pillow(w / 2, seat + 3 + o.cushion * .85, 8.2, o.cushion, o.cushion * .8, 2.5, .34, M.accent, o.turn || 0, 26);
    }

    /* ================= tables ================= */
    /* a round drum: fluted if o.flutes, on a foot ring (o.footM), with a separate top (o.topM) */
    function drum(cx, cz, r, h, m, o) {
      o = o || {};
      var n = o.flutes || 0, y0 = o.footM === undefined ? 0 : 1, y1 = o.topM === undefined ? h : h - 1.2;
      if (o.footM !== undefined) lathe(cx, cz, [[0, 0], [r - .6, 0], [r - .6, 1]], 48, o.footM, { step: 99 });
      lathe(cx, cz, [[r - (n ? .1 : .5), y0], [r, y0 + (n ? 0 : .5)], [r, y1 - (n ? 0 : .5)], [r - (n ? .1 : .5), y1]], n ? n * 8 : 56, m,
        n ? { wave: function (th) { return 1 - (o.fluteDepth || .035) * Math.pow(Math.abs(Math.sin(th * n / 2)), .7); }, step: 4 } : { step: 4 });
      if (o.topM !== undefined) lathe(cx, cz, [[0, y1 - .01], [r + .5, y1], [r + .7, y1 + .35], [r + .7, h - .3], [r + .4, h], [0, h]], 56, o.topM, { step: 3 });
      else lathe(cx, cz, [[r - (n ? .1 : .5), y1], [0, y1]], 56, m, { step: 3 });
      if (o.groove) lathe(cx, cz, [[r + .02, o.groove], [r + .02, o.groove + .35]], 48, M.black, { step: 99 });
    }
    /* a thick slab on two slab ends */
    function slabTable(x0, z0, x1, z1, h, th, m, o) {
      o = o || {};
      var ins = o.inset === undefined ? 5 : o.inset, et = o.end || 2.6;
      rbox(x0, h - th, z0, x1, h, z1, .35, m, 5);
      [x0 + ins, x1 - ins - et].forEach(function (x) { rbox(x, 0, z0 + 1.5, x + et, h - th + .1, z1 - 1.5, .3, o.endM === undefined ? m : o.endM, 6); });
      if (o.shelf) rbox(x0 + ins + et - .1, o.shelf, z0 + 3, x1 - ins - et + .1, o.shelf + 1.2, z1 - 3, .2, m, 6);
    }
    /* an upholstered ottoman or bench with a tufted top on feet. o: feet 'bun' | 'turned' | 'block' | 'pin', lh, pitch, buttonM */
    function ottoman(x0, z0, x1, z1, h, m, o) {
      o = o || {};
      var lh = o.lh === undefined ? 3.2 : o.lh, p = o.pitch || 6.5, nx = Math.max(1, Math.round((x1 - x0) / p)), nz = Math.max(1, Math.round((z1 - z0) / p)), px = (x1 - x0) / nx, pz = (z1 - z0) / nz;
      legs([[x0 + 2.6, z0 + 2.6, -.4, -.4], [x1 - 2.6, z0 + 2.6, .4, -.4], [x0 + 2.6, z1 - 2.6, -.4, .4], [x1 - 2.6, z1 - 2.6, .4, .4]], lh, o.feet || 'bun', o.legM, o.legR);
      if (o.apronM !== undefined) rbox(x0 + .3, lh, z0 + .3, x1 - .3, lh + 2.4, z1 - .3, .3, o.apronM, 6);
      var yb = lh + (o.apronM !== undefined ? 2.2 : 0);
      rbox(x0, yb, z0, x1, h, z1, 2.2, m, o.plain ? 4 : 1.1, o.plain ? function (q) {
        var u = 2 * (q[0] - x0) / (x1 - x0) - 1, v = 2 * (q[2] - z0) / (z1 - z0) - 1, t = cl((q[1] - yb) / (h - yb));
        return [q[0], q[1] + .8 * (1 - u * u * u * u) * (1 - v * v * v * v) * t * t, q[2]];
      } : function (q) {
        var t = cl((q[1] - (h - 2.4)) / 2.4);
        var a = Math.abs(Math.sin(PI * (q[0] - x0) / px)), b = Math.abs(Math.sin(PI * (q[2] - z0) / pz));
        return [q[0], q[1] + (1.25 * Math.pow(a * b, .45) - .45) * t * t, q[2]];
      });
      if (!o.plain) for (var i = 1; i < nx; i++) for (var j = 1; j < nz; j++) ball(x0 + i * px, h - .42, z0 + j * pz, .55, o.buttonM === undefined ? m : o.buttonM, 8, .7);
    }
    /* a many-sided table: an n-sided top on a matching apron and square legs, rings of metal let into the top */
    function polyTable(cx, cz, r, h, n, m, o) {
      o = o || {};
      var poly = function (th) { var a = PI / n, k = ((th % (2 * a)) + 2 * a) % (2 * a) - a; return Math.cos(a) / Math.cos(k); };
      var ring = function (r0, y0, r1, y1, mm, seg) { lathe(cx, cz, [[r0, y0], [r1, y1]], seg || n * 6, mm, { wave: poly, step: 99 }); };
      ring(r, h - 1.6, r, h, m); ring(r, h, 0, h, m); ring(0, h - 1.6, r, h - 1.6, m);
      ring(r - 1.6, h - 5, r - 1.6, h - 1.6, m); ring(0, h - 5, r - 1.6, h - 5, m);
      (o.inlay || [r - 2.4, r * .56]).forEach(function (q) { lathe(cx, cz, [[q, h + .03], [q - .55, h + .03]], n * 6, o.inlayM === undefined ? M.metal : o.inlayM, { wave: poly, step: 99 }); });
      lathe(cx, cz, [[0, h + .035], [r * .2, h + .035]], n * 2, o.inlayM === undefined ? M.metal : o.inlayM, { wave: function (th) { return .62 + .38 * Math.abs(Math.cos(th * n / 2)); }, step: 99 });
      for (var i = 0; i < n; i += (o.legEvery || 2)) {
        var th = (i + .5) * 2 * PI / n, lx = cx + (r - 2.9) * Math.cos(th), lz = cz + (r - 2.9) * Math.sin(th);
        if (o.turnedLegs) turned(lx, lz, 0, h - 4.8, 1.5, m); else rbox(lx - 1.3, 0, lz - 1.3, lx + 1.3, h - 4.9, lz + 1.3, .3, m, 6);
      }
      if (o.shelf) { ring(r - 5, o.shelf, r - 5, o.shelf + 1, m); ring(r - 5, o.shelf + 1, 0, o.shelf + 1, m); }
    }
    /* a round top on a turned pedestal with a broad foot */
    function pedestal(cx, cz, r, h, top, base, o) {
      o = o || {};
      var th = o.th || 1.6, fr = o.foot === undefined ? r * .5 : o.foot;
      lathe(cx, cz, [[0, h - th], [r - .5, h - th], [r, h - th + .5], [r, h - .25], [r - .25, h], [0, h]], 48, top, { step: 3 });
      lathe(cx, cz, o.vase ? [[0, 0], [fr, 0], [fr, .8], [fr * .5, 1.8], [1.5, 3.4], [1.2, h * .32], [2.6, h * .5], [2.2, h * .62], [1.2, h * .78], [1.6, h - th - 1], [3.4, h - th]]
                           : [[0, 0], [fr, 0], [fr, 1], [fr * .84, 1.8], [2.4, 3.2], [2, h - th - 3], [r * .42, h - th]], 32, base === undefined ? top : base, { step: 5 });
    }
    /* a solid block of stone with a line of metal at its foot */
    function blockTable(x0, z0, x1, z1, h, m, o) {
      o = o || {};
      var f = o.foot === undefined ? .8 : o.foot;
      if (f) { box(x0 + .7, 0, z0 + .7, x1 - .7, f, z1 - .7, o.lineM === undefined ? M.metal : o.lineM, 8, 'yY'); }
      rbox(x0, f, z0, x1, h, z1, o.r === undefined ? .3 : o.r, m, 4);
    }
    /* a round top on slim splayed legs */
    function pinTable(cx, cz, r, h, top, legM, o) {
      o = o || {};
      lathe(cx, cz, [[0, h - 1.1], [r - .3, h - 1.1], [r, h - .8], [r, h - .2], [r - .2, h], [0, h]], 40, top, { step: 3 });
      lathe(cx, cz, [[r - 1.2, h - 1.6], [r - .9, h - 1.1]], 32, legM === undefined ? M.metal : legM, { step: 99 });
      var n = o.n || 4;
      for (var i = 0; i < n; i++) (function (a) {
        tube(function (s) { return [cx + (r - 1.4 + 1.2 * s) * Math.cos(a), (h - 1.4) * (1 - s), cz + (r - 1.4 + 1.2 * s) * Math.sin(a)]; }, function (s) { return .5 - .16 * s; }, 3, 8, legM === undefined ? M.metal : legM);
      })(i * 2 * PI / n + PI / n);
      if (o.shelf) lathe(cx, cz, [[0, o.shelf], [r - 1.2, o.shelf], [r - 1.2, o.shelf + .5], [0, o.shelf + .5]], 32, legM === undefined ? M.metal : legM, { step: 99 });
    }

    /* ================= lamps ================= */
    /* a paper lantern: ribbed, lit from inside. Hung from `hang` (a height) if given */
    function lantern(cx, cy, cz, r, o) {
      o = o || {};
      var k = o.squash || .86, n = 22, p = [];
      for (var i = 0; i <= n; i++) { var a = -PI / 2 + PI * (.06 + .88 * i / n), rib = 1 + .012 * (i % 2 ? 1 : -1); p.push([r * Math.cos(a) * rib, cy + r * k * Math.sin(a)]); }
      lathe(cx, cz, p, 40, M.shade, { step: 99 });
      var yt = p[n][1], yb = p[0][1];
      lathe(cx, cz, [[p[n][0] + .15, yt - .3], [p[n][0] + .15, yt + .3]], 24, o.m === undefined ? M.wood : o.m, { step: 99 });
      lathe(cx, cz, [[p[0][0] + .15, yb - .3], [p[0][0] + .15, yb + .3]], 24, o.m === undefined ? M.wood : o.m, { step: 99 });
      ball(cx, cy, cz, Math.min(1.6, r * .14), M.bulb, 10);
      if (o.hang) { tube(function (s) { return [cx, lerp(yt, o.hang, s), cz]; }, .3, 4, 6, M.black); lathe(cx, cz, [[0, o.hang - 1], [2.6, o.hang - .9], [2.8, o.hang], [0, o.hang]], 20, M.black, { step: 99 }); }
      if (o.stand !== undefined) {
        lathe(cx, cz, [[0, o.stand], [r * .5, o.stand], [r * .5, o.stand + 1.4], [0, o.stand + 1.4]], 24, o.m === undefined ? M.wood : o.m, { step: 99 });
        [0, 1, 2].forEach(function (j) { var a = j * 2 * PI / 3 + .4; tube(function (s) { return [cx + lerp(r * .4, p[0][0], s) * Math.cos(a), lerp(o.stand + 1.4, yb, s), cz + lerp(r * .4, p[0][0], s) * Math.sin(a)]; }, .28, 3, 6, o.m === undefined ? M.wood : o.m); });
      }
    }
    /* a glowing globe on a stem and a round foot */
    function globeLamp(cx, cz, y0, h, r, o) {
      o = o || {};
      var m = o.m === undefined ? M.metal : o.m, fr = o.foot || r * .62;
      lathe(cx, cz, [[0, y0], [fr, y0], [fr + .1, y0 + .5], [fr * .7, y0 + 1], [.9, y0 + 1.6], [.55, y0 + 3]], 28, o.footM === undefined ? m : o.footM, { step: 99 });
      lathe(cx, cz, [[.55, y0 + 3], [.55, y0 + h - 2 * r + .6]], 10, m, { step: 12 });
      lathe(cx, cz, [[.55, y0 + h - 2 * r + .5], [r * .42, y0 + h - 2 * r + .9], [r * .46, y0 + h - 2 * r + 1.5]], 20, m, { step: 99 });
      ball(cx, y0 + h - r, cz, r, M.glass, 30);
    }
    /* a floor lamp: stacked spheres for a stem, a drum shade */
    function sphereLamp(cx, cz, h, o) {
      o = o || {};
      var m = o.m === undefined ? M.metal : o.m, y = 0;
      lathe(cx, cz, [[0, 0], [6.4, 0], [6.4, 1.2], [0, 1.2]], 32, o.footM === undefined ? M.black : o.footM, { step: 99 }); y = 1.2;
      (o.spheres || [6.5, 5, 4, 3.2]).forEach(function (r) { ball(cx, y + r * .96, cz, r, m, 26); y += r * 1.86; });
      lathe(cx, cz, [[.5, y - .4], [.5, h - 9]], 8, m, { step: 12 });
      ball(cx, h - 6, cz, 1.1, M.bulb, 10);
      lathe(cx, cz, [[8.6, h - 12], [8.6, h]], 64, M.shade, { step: 2.4 });
      lathe(cx, cz, [[8.8, h - 12.2], [8.8, h - 11.7]], 40, m, { step: 99 }); lathe(cx, cz, [[8.8, h - .3], [8.8, h + .2]], 40, m, { step: 99 });
    }
    /* a slim floor lamp with a cone shade */
    function coneLamp(cx, cz, h, o) {
      o = o || {};
      var m = o.m === undefined ? M.black : o.m;
      lathe(cx, cz, [[0, 0], [5.4, 0], [5.4, .7], [.8, 1.1], [.45, 2]], 28, m, { step: 99 });
      lathe(cx, cz, [[.45, 2], [.45, h - 8]], 8, m, { step: 12 });
      ball(cx, h - 6, cz, 1, M.bulb, 10);
      lathe(cx, cz, [[7.4, h - 11], [2.2, h]], 56, M.shade, { step: 2.2 });
      lathe(cx, cz, [[2.2, h], [0, h + .2]], 24, m, { step: 99 });
    }
    /* an arc lamp: a block foot, a long arc of tube, a dome over the table */
    function arcLamp(x0, z0, x1, z1, h, o) {
      o = o || {};
      var m = o.m === undefined ? M.metal : o.m, dx = x1 - x0, dz = z1 - z0;
      rbox(x0 - 4.5, 0, z0 - 4.5, x0 + 4.5, 5.5, z0 + 4.5, .5, o.footM === undefined ? M.stone : o.footM, 4);
      tube(function (s) { var a = s * PI * .62, k = 1 - Math.cos(a), v = Math.sin(a); return [x0 + dx * k / (1 - Math.cos(PI * .62)), 5.5 + (h - 5.5) * v, z0 + dz * k / (1 - Math.cos(PI * .62))]; }, .55, 40, 8, m);
      var ye = 5.5 + (h - 5.5) * Math.sin(PI * .62), p = [];
      for (var i = 0; i <= 8; i++) { var a = PI / 2 * i / 8; p.push([8.5 * Math.sin(a) + .01, ye - 7.5 + 7 * Math.cos(a)]); }
      lathe(x1, z1, p.reverse(), 36, m, { step: 99 });
      lathe(x1, z1, [[0, ye - 7.2], [8, ye - 7.2]], 28, M.glass, { step: 4 });
      return ye - 8;
    }

    /* ================= lights that hang ================= */
    /* a chandelier: a turned stem, n curved arms, a candle and a small shade on each */
    function chandelier(cx, cz, ceil, drop, n, r) {
      var y = ceil - drop, m = M.metal;
      lathe(cx, cz, [[0, ceil - 1.4], [4, ceil - 1.2], [4.3, ceil - .1], [0, ceil]], 24, m, { step: 99 });
      lathe(cx, cz, [[.35, ceil - 1.2], [.35, y + 9]], 8, m, { step: 12 });
      lathe(cx, cz, [[.4, y + 9], [1.6, y + 8], [2.6, y + 5.6], [1.2, y + 3.4], [2, y + 1.6], [3, y], [1.4, y - 2.4], [.5, y - 3.2], [0, y - 4.4]], 20, m, { step: 99 });
      for (var i = 0; i < n; i++) (function (a) {
        var c = Math.cos(a), s2 = Math.sin(a);
        tube(function (s) { var k = 2 + (r - 2) * s, yy = y + 1 - 4.2 * Math.sin(PI * s) + 3.6 * s * s; return [cx + k * c, yy, cz + k * s2]; }, .38, 16, 6, m);
        var x = cx + r * c, z = cz + r * s2, y1 = y + 4.6;
        lathe(x, z, [[0, y1 - .3], [1.7, y1], [1.9, y1 + .5], [.5, y1 + .6], [.5, y1 + 3.4], [0, y1 + 3.4]], 12, m, { step: 99 });
        lathe(x, z, [[0, y1 + 3.4], [.45, y1 + 3.6], [.5, y1 + 4.6], [0, y1 + 5.4]], 8, M.bulb, { step: 99 });
        lathe(x, z, [[3.3, y1 + 2.6], [1.9, y1 + 6.6]], 20, M.shade, { step: 2.2 });
      })(i * 2 * PI / n + .26);
    }
    /* a long bar of light on two wires */
    function barLight(x0, x1, z, ceil, drop, m) {
      var y = ceil - drop;
      rbox(x0, y, z - 1.1, x1, y + 1.6, z + 1.1, .3, m === undefined ? M.metal : m, 6);
      plane([x0 + .6, y - .05, z + .7], [x1 - x0 - 1.2, 0, 0], [0, 0, -1.4], M.glass, 5);
      [x0 + 8, x1 - 8].forEach(function (x) { tube(function (s) { return [x, lerp(y + 1.6, ceil, s), z]; }, .24, 3, 6, M.black); });
      lathe((x0 + x1) / 2, z, [[0, ceil - .8], [3, ceil - .7], [3.2, ceil], [0, ceil]], 20, m === undefined ? M.metal : m, { step: 99 });
    }
    /* a six-sided glass lantern in a metal cage, on a chain */
    function hexLantern(cx, cz, ceil, drop, r, h) {
      var y = ceil - drop, m = M.metal, hex = function (th) { var a = PI / 6, k = ((th % (2 * a)) + 2 * a) % (2 * a) - a; return Math.cos(a) / Math.cos(k); };
      lathe(cx, cz, [[0, ceil - 1.2], [3.2, ceil - 1], [3.4, ceil], [0, ceil]], 20, m, { step: 99 });
      tube(function (s) { return [cx, lerp(y + 6, ceil - 1, s), cz]; }, .22, 4, 5, m);
      lathe(cx, cz, [[r, y - h], [r, y]], 36, M.glass, { wave: hex, step: 3 });
      lathe(cx, cz, [[0, y + 6], [.9, y + 5.2], [r * .45, y + 2.6], [r + .7, y + .3], [r + .7, y - .2]], 36, m, { wave: hex, step: 99 });
      lathe(cx, cz, [[r + .6, y - h + .3], [r + .6, y - h - .4], [r * .5, y - h - 1.6], [.8, y - h - 2.4], [0, y - h - 4]], 36, m, { wave: hex, step: 99 });
      for (var i = 0; i < 6; i++) (function (a) { tube(function (s) { return [cx + (r + .25) * Math.cos(a), lerp(y - h, y, s), cz + (r + .25) * Math.sin(a)]; }, .3, 3, 5, m); })(i * PI / 3 + PI / 6);
      ball(cx, y - h * .5, cz, 1.2, M.bulb, 10);
    }
    /* a wide woven dome with a globe under it */
    function domeLight(cx, cz, ceil, drop, r, m) {
      var y = ceil - drop, p = [];
      for (var i = 0; i <= 10; i++) { var a = PI / 2 * i / 10; p.push([r * Math.sin(a) + .01, y + r * .62 * Math.cos(a)]); }
      lathe(cx, cz, p.slice().reverse(), 56, m === undefined ? M.linen : m, { wave: function (th) { return 1 + .012 * Math.cos(th * 40); }, step: 2 });
      lathe(cx, cz, [[r + .3, y - .3], [r + .3, y + .5]], 48, M.wood, { step: 99 });
      tube(function (s) { return [cx, lerp(y + r * .62, ceil, s), cz]; }, .3, 4, 6, M.black);
      lathe(cx, cz, [[0, ceil - .8], [2.6, ceil - .7], [2.8, ceil], [0, ceil]], 20, M.black, { step: 99 });
      ball(cx, y + 2.2, cz, 3, M.glass, 20);
    }
    K.chandelier = chandelier; K.barLight = barLight; K.hexLantern = hexLantern; K.domeLight = domeLight;

    K.rod = rod; K.ball = ball; K.turned = turned; K.bun = bun; K.legs = legs; K.ribbon = ribbon;
    K.flutes = flutes; K.slats = slats; K.archTop = archTop; K.nicheWall = nicheWall; K.archBand = archBand; K.lattice = lattice; K.rail = rail; K.panels = panels; K.inlay = inlay;
    K.couch = couch; K.arc = arc; K.slingChair = slingChair; K.wingChair = wingChair; K.caneChair = caneChair; K.frameChair = frameChair;
    K.drum = drum; K.slabTable = slabTable; K.ottoman = ottoman; K.polyTable = polyTable; K.pedestal = pedestal; K.blockTable = blockTable; K.pinTable = pinTable;
    K.lantern = lantern; K.globeLamp = globeLamp; K.sphereLamp = sphereLamp; K.coneLamp = coneLamp; K.arcLamp = arcLamp;
  };
})(this);
