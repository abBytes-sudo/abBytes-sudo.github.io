/* The skin clinic lounge (16 ft by 24 ft, 9 ft 6 in ceiling): one finished design, "Marble dome".
   The front room of a dermatology clinic. One gesture: a plaster dome 8 ft across and 3 ft deep let into the
   ceiling, lit from a ring hidden at its base and rimmed in bronze, a single alabaster globe hanging from its
   crown over a curved reception desk of fluted ivory marble, its ends rounded like a pill, a polished marble top,
   floating on a recessed bronze plinth over a line of light. Behind the desk a lit arched niche of glass shelves
   between two tall arched doors in bronze frames with fluted glass. The lounge by the west window: a curved
   bouclé sofa facing the desk across a round marble table on a bronze foot, an arrangement of branches in a
   stone urn, two olive velvet chairs turned to it, a deep olive rug, ivory linen full height at the window, a
   tall stone urn of branches in the corner, one large abstract in sand tones under a picture light. The desk
   wall in deep olive, the other walls in warm stone limewash with shadow-gap panels, the ceiling ivory with a
   lit shadow gap round it, the dome lined in champagne leaf, honed limestone underfoot.
   Everything here is this room's own: the dome, the desk, the niche, the doors, the sofa, the chairs and the
   tables are built in this file. Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and
   js/kit-commercial.js. After any change here run:  node tools/bake.js clinic 600 dome
   World: x west to east, z from the consulting-room wall (0) to the way in (L). */
(function (host) {
  var PI = Math.PI;
  var W = 192, L = 288, H = 114;
  var STYLES = ['dome'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // north: the two consulting rooms and the niche (u = x)
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // east: the art (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // south: the way in (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // west: the window (u = L - z)
  };
  var DOOR = [104, 140], DH = 86;                                     // the way in, by x
  var CD = [[14, 50], [142, 178]], SPRING = 80;                       // the consulting-room doors (x) and where their arches spring
  var NICHE = [68, 124], NA = [80, 112, 40, 84];                      // the niche's panel (x), its arch: u0, u1, sill, spring
  var WIN = [140, 236], SILL = 14, HEAD = 100;                        // the window, by z, on the west wall
  var DOME = [96, 76, 46, 36];                                        // the dome: centre x, z, the hole's radius, its depth
  var DESK = { c: [96, 24], rf: 70, rb: 44, a: .77, h: 39.2, top: 1.8 };   // the desk: its arcs' centre, front and back radii, half its sweep
  var LOUNGE = [80, 192];                                             // the round table; the sofa curves round it
  var CHAIRS = [[52, 150], [106, 152]];
  var TREE = [176, 140], ART = [168, 228];
  var G = 5, GAP = 3;                                                 // the lit shadow gap round the ceiling: its width and height
  var DOWN = [[80, 192], [44, 236], [118, 236], [30, 60], [162, 60], [40, 112], [152, 116], [176, 172], [176, 222], [150, 268], [60, 150], [106, 152]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, range = K.range;
    K.finer();                                                          // chamfered box edges, rounder lathes
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    /* the finish (js/view.js): each lamp a spot, each strip a line, contact shade under what stands, the big blocks */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };

    /* ================= shapes this room is made of ================= */
    /* a line made of arcs: at(l) gives the point, the way it runs (t) and n, t turned a quarter */
    function pathOf(segs) {
      var list = [], T = 0;
      segs.forEach(function (g) { var len = Math.abs(g.arc[4] - g.arc[3]) * g.arc[2]; list.push({ g: g, l0: T, len: len }); T += len; });
      function at(l) {
        l = Math.max(0, Math.min(T, l));
        var s = list[0];
        for (var i = 0; i < list.length; i++) if (l >= list[i].l0 - 1e-9) s = list[i];
        var k = s.len ? (l - s.l0) / s.len : 0, g = s.g, th = g.arc[3] + (g.arc[4] - g.arc[3]) * k, sg = g.arc[4] > g.arc[3] ? 1 : -1;
        var p = [g.arc[0] + g.arc[2] * Math.cos(th), g.arc[1] + g.arc[2] * Math.sin(th)], t = [-Math.sin(th) * sg, Math.cos(th) * sg];
        return { p: p, t: t, n: [-t[1], t[0]] };
      }
      return { T: T, at: at };
    }
    /* where a ray from c along d leaves a convex shape (inside(p) true within it) */
    function exit(inside, c, d) { var lo = 0, hi = 400; for (var i = 0; i < 44; i++) { var m = (lo + hi) / 2; if (inside([c[0] + d[0] * m, c[1] + d[1] * m])) lo = m; else hi = m; } return [c[0] + d[0] * lo, c[1] + d[1] * lo]; }
    /* a flat face between a convex hole and a convex edge round it, both seen from c: P maps (a, b) to the room */
    function holeFace(hole, edge, c, corners, P, m, n) {
      var SA = range(72);
      corners.forEach(function (q) { var a = Math.atan2(q[1] - c[1], q[0] - c[0]); SA.push(((a / (2 * PI)) % 1 + 1) % 1); });
      SA = SA.sort(function (a, b) { return a - b; }).filter(function (v, i, A) { return i === 0 || v - A[i - 1] > 1e-6; });
      surf(SA, range(8), function (s, t) { var a = s * 2 * PI, d = [Math.cos(a), Math.sin(a)], h = exit(hole, c, d), e = exit(edge, c, d); return P(lerp(h[0], e[0], t), lerp(h[1], e[1], t)); }, m, { n: function () { return n; } });
    }
    var inRect = function (x0, y0, x1, y1) { return function (p) { return p[0] >= x0 - 1e-6 && p[0] <= x1 + 1e-6 && p[1] >= y0 - 1e-6 && p[1] <= y1 + 1e-6; }; };
    var inArch = function (u0, u1, y0, ys) { var c = (u0 + u1) / 2, r = (u1 - u0) / 2; return function (p) { return p[0] >= u0 - 1e-6 && p[0] <= u1 + 1e-6 && p[1] >= y0 - 1e-6 && (p[1] <= ys || Math.hypot(p[0] - c, p[1] - ys) <= r + 1e-6); }; };
    var inCircle = function (cx, cz, r) { return function (p) { return Math.hypot(p[0] - cx, p[1] - cz) <= r; }; };
    /* an arch's line, from the foot of one jamb up, over and down the other: points and the way out from the opening */
    function archLine(u0, u1, y0, ys) {
      var c = (u0 + u1) / 2, r = (u1 - u0) / 2, P = [], N = [], i;
      for (i = 0; i < 6; i++) { P.push([u0, lerp(y0, ys, i / 6)]); N.push([-1, 0]); }
      for (i = 0; i <= 28; i++) { var a = PI - PI * i / 28; P.push([c + r * Math.cos(a), ys + r * Math.sin(a)]); N.push([Math.cos(a), Math.sin(a)]); }
      for (i = 1; i <= 6; i++) { P.push([u1, lerp(ys, y0, i / 6)]); N.push([1, 0]); }
      return { P: P, N: N };
    }
    /* a band round an arch (wall axes): w wide on the wall, d0 to d1 off it, a reveal into the opening */
    function archBand(A, w, d0, d1, m) {
      var n = A.P.length, S = range(n - 1);
      var Q = function (s) { var k = Math.min(n - 1, Math.round(s * (n - 1))); return [A.P[k], A.N[k]]; };
      surf(S, [0, 1, 2, 3], function (s, t) {
        var q = Q(s), p = q[0], o = q[1], e = t < 1.5 ? 0 : w, d = t < .5 || t > 2.5 ? d0 : d1;
        return [p[0] + o[0] * e, p[1] + o[1] * e, d];
      }, m, { out: function (p, s) { var q = Q(s); return [-q[1][0] * .3, -q[1][1] * .3, 1]; } });
    }
    /* a slim lathe for small round things: bottles and jars with a bronze cap */
    function bottle(x, z, y, h, r, m, kind) {
      if (kind === 'jar') { lathe(x, z, [[0, y], [r, y], [r * 1.04, y + h * .1], [r, y + h * .78], [r * .9, y + h * .8], [0, y + h * .8]], 24, m, { step: 99 }); lathe(x, z, [[0, y + h * .8], [r * .92, y + h * .8], [r * .92, y + h], [0, y + h]], 24, M.metal, { step: 99 }); return; }
      lathe(x, z, [[0, y], [r, y], [r, y + h * .66], [r * .86, y + h * .74], [r * .36, y + h * .78], [r * .36, y + h * .82], [0, y + h * .82]], 24, m, { step: 99 });
      lathe(x, z, [[0, y + h * .82], [r * .42, y + h * .82], [r * .42, y + h], [0, y + h]], 16, M.metal, { step: 99 });
    }

    /* ================= the dome ================= */
    /* a smooth plaster dome let into the ceiling, built as rings so its light grades: a short drum, then a quarter
       ellipse to the crown; a ring of light at its foot, hidden on the ceiling's top; a slim bronze rim at the
       ceiling line; one fine bronze rod from the crown with an alabaster globe */
    function dome() {
      var cx = DOME[0], cz = DOME[1], r0 = DOME[2], R = r0 + 2.5, D = DOME[3], drum = 4;
      group('ceil'); piece('dome', 'none');
      var ring = function (r, y, a) { return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)]; };
      surf(range(96), range(3), function (s, t) { return ring(R, H + drum * t, s * 2 * PI); }, M.c1, { n: function (s) { var a = s * 2 * PI; return [-Math.cos(a), 0, -Math.sin(a)]; } });
      var rings = []; for (var i = 0; i <= 30; i++) rings.push(i / 30);
      surf(range(96), rings, function (s, t) { var f = t * PI / 2; return ring(R * Math.cos(f), H + drum + (D - drum) * Math.sin(f), s * 2 * PI); }, M.c1,
        { n: function (s, t) { var f = t * PI / 2, a = s * 2 * PI, nr = Math.cos(f) / R, ny = Math.sin(f) / (D - drum), l = Math.hypot(nr, ny); return [-nr / l * Math.cos(a), -ny / l, -nr / l * Math.sin(a)]; } });
      surf(range(96), [0, 1], function (s, t) { return ring(lerp(r0 + .6, R - .4, t), H + .06, s * 2 * PI); }, M.led, { n: function () { return [0, 1, 0]; } });   // the hidden light
      surf(range(96), [0, 1], function (s, t) { return ring(lerp(r0 - .1, r0 + .9, t), H - .06, -s * 2 * PI); }, M.metal, { n: function () { return [0, -1, 0]; } });   // the bronze rim
      tube(function (s) { return ring(r0 - .1, H - .2, s * 2 * PI); }, .3, 96, 5, M.metal);
      group('furn'); piece('pendant', 'none');
      var gy = 79;
      K.rodY(cx, cz, gy + 4.4, H + D - .3, .12, M.metal, 6);
      lathe(cx, cz, [[0, gy + 4], [1.3, gy + 4], [1.6, gy + 4.6], [.5, gy + 5.6], [0, gy + 5.8]], 16, M.metal, { step: 99 });
      K.orb(cx, gy, cz, 4.6, M.glass, 28);
      glow(cx, gy, cz, 16, .14); spot(cx, gy, cz, 700, .3, .75);
      for (var j = 0; j < 6; j++) { var a0 = j / 6 * 2 * PI, a1 = (j + 1) / 6 * 2 * PI; line(ring(r0 - 3, H + 5, a0), ring(r0 - 3, H + 5, a1), 30); }
    }

    /* ================= the ceiling: limewash, a lit shadow gap round it, the dome's hole, small trimless lights ================= */
    function ceiling() {
      group('ceil'); piece('ceiling', 'none');
      var cx = DOME[0], cz = DOME[1], r0 = DOME[2], q = r0 + 8;
      var flat = function (x0, z0, x1, z1) { if (x1 - x0 > .01 && z1 - z0 > .01) plane([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], M.trim, 6); };
      holeFace(inCircle(cx, cz, r0), inRect(cx - q, cz - q, cx + q, cz + q), [cx, cz], [[cx - q, cz - q], [cx + q, cz - q], [cx + q, cz + q], [cx - q, cz + q]],
        function (x, z) { return [x, H, z]; }, M.trim, [0, -1, 0]);
      flat(G, G, W - G, cz - q); flat(G, cz + q, W - G, L - G); flat(G, cz - q, cx - q, cz + q); flat(cx + q, cz - q, W - G, cz + q);
      /* the shadow gap: its fascia, its top, the light along the fascia washing the top of the walls */
      [[G, G, W - G, G, [0, 0, -1]], [W - G, G, W - G, L - G, [1, 0, 0]], [W - G, L - G, G, L - G, [0, 0, 1]], [G, L - G, G, G, [-1, 0, 0]]].forEach(function (e) {
        var len = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.ceil(len / 6);
        surf(range(n), [0, 1], function (s, t) { return [lerp(e[0], e[2], s), H + GAP * t, lerp(e[1], e[3], s)]; }, M.trim, { n: function () { return e[4]; } });
        surf(range(n), [0, 1], function (s, t) { return [lerp(e[0], e[2], s) + e[4][0] * .04, H + lerp(.9, 1.6, t), lerp(e[1], e[3], s) + e[4][2] * .04]; }, M.cove, { n: function () { return e[4]; } });
        var o = [e[4][0] * (G - 1.5), e[4][2] * (G - 1.5)];
        line([e[0] + o[0], H + 1.2, e[1] + o[1]], [e[2] + o[0], H + 1.2, e[3] + o[1]], 10);
      });
      [[0, 0, W, G], [0, L - G, W, L], [0, G, G, L - G], [W - G, G, W, L - G]].forEach(function (b) { plane([b[0], H + GAP, b[1]], [b[2] - b[0], 0, 0], [0, 0, b[3] - b[1]], M.trim, 6); });
      /* the walls carried up into the gap */
      [[0, 0, W, 0, [0, 0, 1]], [W, 0, W, L, [-1, 0, 0]], [W, L, 0, L, [0, 0, -1]], [0, L, 0, 0, [1, 0, 0]]].forEach(function (e) {
        surf(range(Math.ceil(Math.hypot(e[2] - e[0], e[3] - e[1]) / 6)), [0, 1], function (s, t) { return [lerp(e[0], e[2], s), H + (GAP + .1) * t - .05, lerp(e[1], e[3], s)]; }, e[4][2] === 1 ? M.accent : M.paint, { n: function () { return e[4]; } });
      });
      /* small trimless downlights */
      DOWN.forEach(function (d) {
        surf(range(14), [0, 1], function (s, t) { var a = s * 2 * PI; return [d[0] + 1.05 * t * Math.cos(a), H - .05, d[1] + 1.05 * t * Math.sin(a)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
        surf(range(14), [0, 1], function (s, t) { var a = s * 2 * PI, r = lerp(1.05, 1.4, t); return [d[0] + r * Math.cos(a), H - .04, d[1] + r * Math.sin(a)]; }, M.black, { n: function () { return [0, -1, 0]; } });
        glow(d[0], H - .5, d[1], 4, .25, 'ceil'); spot(d[0], H - 1, d[1], 1100, .62, .9);
      });
    }

    /* ================= the reception desk ================= */
    /* a bent pill on plan: two arcs about one centre and a half-round at each end. Fluted marble all round, on a
       recessed bronze plinth with a line of light under it, a polished marble top just proud of the flutes */
    function desk() {
      piece('desk');
      var c = DESK.c, a1 = PI / 2 + DESK.a, a2 = PI / 2 - DESK.a, rm = (DESK.rf + DESK.rb) / 2, hw = (DESK.rf - DESK.rb) / 2;
      var E = [c[0] + rm * Math.cos(a2), c[1] + rm * Math.sin(a2)], Wc = [c[0] + rm * Math.cos(a1), c[1] + rm * Math.sin(a1)];
      var LP = pathOf([
        { arc: [c[0], c[1], DESK.rf, a1, a2] }, { arc: [E[0], E[1], hw, a2, a2 - PI] },
        { arc: [c[0], c[1], DESK.rb, a2, a1] }, { arc: [Wc[0], Wc[1], hw, a1 + PI, a1] }
      ]);
      var g0 = LP.at(LP.T * .125), sg = g0.n[1] > 0 ? 1 : -1;       // the front arc's middle faces south: that fixes which way is out
      var at = function (l, d, y) { var g = LP.at(((l % LP.T) + LP.T) % LP.T); return [g.p[0] + g.n[0] * sg * d, y, g.p[1] + g.n[1] * sg * d]; };
      var outAt = function (l) { var g = LP.at(((l % LP.T) + LP.T) % LP.T); return [g.n[0] * sg, 0, g.n[1] * sg]; };
      var NF = Math.round(LP.T / 2.3), PF = LP.T / NF, S = [];
      for (var i = 0; i <= NF * 8; i++) S.push(i / (NF * 8));
      var groove = function (l) { var k = Math.sin(PI * l / PF); return -.5 * k * k; };
      /* the fluted body */
      surf(S, range(6), function (s, t) { var l = s * LP.T; return at(l, groove(l), lerp(4, DESK.h, t)); }, M.tile, { out: function (p, s) { return outAt(s * LP.T); } });
      var ring = range(Math.round(LP.T / 2.2));
      surf(ring, [0, 1], function (s, t) { return at(s * LP.T, lerp(-2.6, -.5, t), 4); }, M.tile, { n: function () { return [0, -1, 0]; } });
      /* the plinth, its line of light */
      surf(ring, [0, 1], function (s, t) { return at(s * LP.T, -2.6, lerp(0, 4, t)); }, M.brushed, { out: function (p, s) { return outAt(s * LP.T); } });
      surf(ring, [0, 1], function (s, t) { return at(s * LP.T, lerp(-2.4, -.6, t), 3.96); }, M.led, { n: function () { return [0, -1, 0]; } });
      for (var j = 0; j < 16; j++) line(at(LP.T * j / 16, 3, 3.6), at(LP.T * (j + 1) / 16, 3, 3.6), 7);
      /* the top: the arcs' band and a half-round at each end, an edge, the underside of its overhang */
      var y0 = DESK.h, y1 = DESK.h + DESK.top, o = 1.1;
      [[y1, 1], [y0, -1]].forEach(function (f) {
        surf(range(48), range(3), function (s, t) { var a = lerp(a1, a2, s), r = lerp(DESK.rb - o, DESK.rf + o, t); return [c[0] + r * Math.cos(a), f[0], c[1] + r * Math.sin(a)]; }, M.stone, { n: function () { return [0, f[1], 0]; } });
        [[E, a2, -1], [Wc, a1, 1]].forEach(function (e) {
          surf(range(20), [0, 1], function (s, t) { var a = e[1] + e[2] * s * PI; return [e[0][0] + (hw + o) * t * Math.cos(a), f[0], e[0][1] + (hw + o) * t * Math.sin(a)]; }, M.stone, { n: function () { return [0, f[1], 0]; } });
        });
      });
      surf(ring, range(2), function (s, t) { return at(s * LP.T, o, lerp(y0, y1, t)); }, M.stone, { out: function (p, s) { return outAt(s * LP.T); } });
      BX.push([[c[0] - rm - hw, 0, c[1] + DESK.rb * Math.cos(DESK.a) - 2], [c[0] + rm + hw, y1, c[1] + DESK.rf + 1]]);

      /* on the top: a bronze lamp, a marble tray with three bottles, an orchid, a closed leather folder */
      piece('desk-things', 'none');
      var onTop = function (a, r) { return [c[0] + r * Math.cos(PI / 2 + a), c[1] + r * Math.sin(PI / 2 + a)]; };
      var lp = onTop(.5, 57);
      K.tableLamp(lp[0], lp[1], y1, .64); glow(lp[0], y1 + 13, lp[1], 10, .1); spot(lp[0], y1 + 12, lp[1], 130, .15, .6);
      var tp = onTop(-.34, 59);
      K.within(K.facing([tp[0], y1, tp[1]], [Math.sin(-.34), 0, Math.cos(-.34)]), function () {
        rbox(-7, 0, -4.2, 7, .7, 4.2, .35, M.stone, 6);
        [[-3.6, 1.35, 8.2, M.ceramic], [0, 1.1, 6.4, M.sofa], [3.3, .95, 5, M.ceramic]].forEach(function (b, k) { bottle(b[0], -.4 + (k % 2) * .9, .7, b[2], b[1], b[3], k === 2 ? 'jar' : 'bottle'); });
      });
      var op = onTop(.16, 52);
      orchid(op[0], op[1], y1);
      var fp = onTop(-.08, 62);
      K.within(K.facing([fp[0], y1, fp[1]], [Math.sin(-.2), 0, Math.cos(-.2)]), function () { rbox(-5.5, 0, -4, 5.5, .55, 4, .2, M.sofa, 6); rbox(-5.3, .55, -3.8, 5.3, .62, 3.8, .1, M.metal, 6); });
    }
    /* a white orchid in a plain ivory pot: two arching stems of flowers, broad leaves at its foot */
    function orchid(x, z, y) {
      lathe(x, z, [[0, y], [2.6, y], [2.9, y + 4.6], [2.7, y + 4.8], [0, y + 4.4]], 24, M.ceramic, { step: 99 });
      [[1, .2], [-1, -.5], [.3, 2.3]].forEach(function (q) { var a = q[1]; K.within(K.facing([x, y + 4.6, z], [Math.cos(a), 0, Math.sin(a)]), function () { K.soft(-1, -.2, 0, 1, .3, 5.6, .9, M.leaf, { crown: .3, seed: 2 }); }); });
      [[.4, 1.2], [-.6, -.9]].forEach(function (q) {
        var a = q[1], d = [Math.cos(a), Math.sin(a)], pt = function (s) { return [x + d[0] * 5 * s * s, y + 4.5 + 15 * Math.sin(s * PI * .6) + 2 * s, z + d[1] * 5 * s * s]; };
        tube(pt, .1, 12, 4, M.bark);
        for (var i = 0; i < 5; i++) { var p = pt(.55 + i * .1); K.orb(p[0] + d[0] * .6, p[1] - .9, p[2] + d[1] * .6, 1.05, M.ceramic, 10, .45); }
      });
    }
    /* the staff's chair behind the desk */
    function staffChair(x, z) {
      piece('chair', 'round');
      put(x, z, .08, 1, function () {
        K.soft(-9.5, 16, -8.5, 9.5, 19.5, 9.5, 1.6, M.sofa, { crown: .4, seed: 3 });
        K.soft(-9, 19, -10.5, 9, 33, -7.6, 1.6, M.sofa, { crown: .3, seed: 5, shear: -.08 });
        [[-8, -7], [8, -7], [-8, 8], [8, 8]].forEach(function (q) { tube(function (s) { return [q[0] * lerp(1.1, 1, s), lerp(0, 16.2, s), q[1] * lerp(1.1, 1, s)]; }, .34, 2, 6, M.metal); });
      });
      foot(x, z, 12);
    }

    /* ================= the lounge ================= */
    /* the sofa: one curved run of white bouclé round the table, low and deep, on a recessed plinth */
    var SOFA = { r: 30, a: 1.0 };
    function sofa() {
      piece('sofa');
      var c = LOUNGE, r0 = SOFA.r;
      /* its section, front (a = 0) to back, floor up */
      var PR = [[2, 3.4], [33, 3.4], [35.5, 6], [35.6, 25.5], [34.6, 29.4], [32, 30.6], [29.2, 29.6], [27.9, 26.5], [27.4, 20], [25.4, 17.6], [8, 17.1], [2.4, 16.4], [.2, 13.6], [0, 6.4], [.8, 4]];
      var PT = (function () { var d = [0], i; for (i = 1; i <= PR.length; i++) { var a = PR[i - 1], b = PR[i % PR.length]; d.push(d[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return d.map(function (v) { return v / d[d.length - 1]; }); })();
      var pr = function (t) { var i = 0; while (i < PR.length - 1 && t > PT[i + 1]) i++; var a = PR[i], b = PR[(i + 1) % PR.length], k = (t - PT[i]) / ((PT[i + 1] - PT[i]) || 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
      var P = function (th, a, y) { return [c[0] + (r0 + a) * Math.cos(th), y, c[1] + (r0 + a) * Math.sin(th)]; };
      var A0 = PI / 2 - SOFA.a, A1 = PI / 2 + SOFA.a, n = 90, S = range(n);
      surf(S, PT, function (s, t) { var th = lerp(A0, A1, s), q = pr(t), cush = Math.sin(PI * ((s * 3) % 1)); return P(th, q[0], q[1] + (q[1] > 16.5 && q[0] < 26 ? .5 * cush : 0)); }, M.fabric,
        { out: function (p, s) { var th = lerp(A0, A1, s), m = P(th, 18, 15); return [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; } });
      /* two soft seams between three seats */
      [1 / 3, 2 / 3].forEach(function (f) { var th = lerp(A0, A1, f); tube(function (s) { var q = pr(lerp(PT[9], PT[11], s)); return P(th, q[0] - .05, q[1] - .25); }, .2, 6, 4, M.fabric); });
      /* the ends, closed with the section */
      [[A0, -1], [A1, 1]].forEach(function (e) {
        var tn = [-Math.sin(e[0]) * e[1], 0, Math.cos(e[0]) * e[1]];
        surf(range(PR.length * 2), [0, 1], function (s, t) { var q = pr(s); return P(e[0], lerp(18, q[0], t), lerp(15, q[1], t)); }, M.fabric, { n: function () { return tn; } });
      });
      /* a rounded bolster closing each end */
      [[A0, 1], [A1, -1]].forEach(function (e) {
        var p = P(e[0], 17.8, 0), tg = [-Math.sin(e[0]) * e[1], 0, Math.cos(e[0]) * e[1]];
        K.within(K.facing([p[0] - tg[0] * 3.2, 0, p[2] - tg[2] * 3.2], [-Math.cos(e[0]), 0, -Math.sin(e[0])]), function () {
          K.soft(-4.4, 2.6, -18.2, 4.4, 22.5, 18, 4.2, M.fabric, { crown: .5, seed: 9 });
          K.soft(-4.4, 2.6, -18.2, 4.4, 30.9, -8.6, 4.2, M.fabric, { crown: .5, seed: 4 });
        });
      });
      /* the plinth, set back in shade */
      surf(range(n), range(2), function (s, t) { return P(lerp(A0 + .03, A1 - .03, s), 4, 3.4 * t); }, M.black, { out: function (p, s) { var th = lerp(A0, A1, s); return [-Math.cos(th), 0, -Math.sin(th)]; } });
      /* cushions: olive velvet, sand linen */
      piece('cushions', 'none');
      [[.18, M.sofa], [.3, M.linen], [.8, M.sofa]].forEach(function (q) {
        var th = lerp(A0, A1, q[0]), p = P(th, 25, 17), f = [-Math.cos(th), 0, -Math.sin(th)];
        K.within(K.facing(p, f), function () { K.soft(-8, 0, -2.2, 8, 15, 2.2, 2.2, q[1], { crown: .8, belly: .6, seed: 7, shear: -.18 }); });
      });
      for (var k = 0; k <= 6; k++) { var th = lerp(A0, A1, k / 6); foot(c[0] + (r0 + 18) * Math.cos(th), c[1] + (r0 + 18) * Math.sin(th), 16, .3); }
      BX.push([[c[0] - r0 - 36, 0, c[1] + 16], [c[0] + r0 + 36, 30, c[1] + r0 + 36]]);
    }
    /* a lounge chair: a deep olive velvet tub, its back curving round into low arms, on four slim bronze legs */
    function loungeChair() {
      var R = 14.4, th = 2.8, A = 1.95;
      var top = function (al) { var k = Math.abs(al) / A; return 28 - 11 * k * k; };
      surf(range(56), range(16), function (s, t) {
        var al = lerp(-A, A, s), hgt = top(al) - 13, f = t * 2 * PI, rr = R - th / 2 + (th / 2) * Math.cos(f), y = 13 + (Math.sin(f) > 0 ? hgt * Math.sin(f) : 2.2 * Math.sin(f));
        return [rr * Math.sin(al), y, -rr * Math.cos(al)];
      }, M.sofa, { n: function (s, t) {
        var al = lerp(-A, A, s), f = t * 2 * PI, b = Math.sin(f) > 0 ? top(al) - 13 : 2.2, nr = b * Math.cos(f), ny = (th / 2) * Math.sin(f), l = Math.hypot(nr, ny) || 1;
        return [nr / l * Math.sin(al), ny / l, -nr / l * Math.cos(al)];
      } });
      K.soft(-12.6, 11, -12, 12.6, 17.6, 13.4, 2.6, M.sofa, { crown: .7, belly: .4, seed: 11 });
      lathe(0, 0, [[0, 10.6], [12.8, 10.6], [13.6, 11.4], [0, 11.4]], 40, M.metal, { step: 99 });   // a bronze ring under the seat
      [[-9.4, -8.6], [9.4, -8.6], [-9.4, 9], [9.4, 9]].forEach(function (q) { tube(function (s) { return [q[0] * lerp(1.12, 1, s), lerp(0, 10.8, s), q[1] * lerp(1.12, 1, s)]; }, function (s) { return lerp(.32, .5, s); }, 3, 8, M.metal); });
    }
    /* the round table: a polished marble top on a sculpted bronze foot; on it three art books, a bronze bowl and
       an arrangement of branches in a stone urn */
    function roundTable(cx, cz) {
      piece('table', 'round');
      lathe(cx, cz, [[0, 0], [11, 0], [11.2, .5], [6.4, 1.6], [3.4, 6], [3.1, 10], [5.4, 13.2], [9.6, 14.6], [9.4, 15], [0, 15]], 48, M.metal, { step: 1.5 });
      lathe(cx, cz, [[0, 15], [19.4, 15], [20, 15.6], [20, 16.6], [19.4, 17.1], [0, 17.1]], 64, M.stone, { step: 99 });
      foot(cx, cz, 16, .4);
      piece('table-things', 'none');
      var y = 17.1;
      [[0, 12, 9.5, 1.3, M.sofa], [.12, 11, 8.6, 1, M.linen], [-.08, 10, 8, 1.1, M.joinery]].reduce(function (h, b) {
        K.within(K.facing([cx - 7, h, cz + 6], [Math.sin(.4 + b[0]), 0, Math.cos(.4 + b[0])]), function () { rbox(-b[1] / 2, 0, -b[2] / 2, b[1] / 2, b[3], b[2] / 2, .12, b[4], 6); });
        return h + b[3];
      }, y);
      K.bowl(cx + 8, cz + 6, y, 5.4, 2.6, M.metal);
      /* the urn: honed stone, the kit's urn profile */
      var ux = cx + 3, uz = cz - 8;
      K.shapeVessel(ux, uz, y, 1, 12.5, M.pot);
      [[0, 0, 1], [1.1, .4, .8], [-1.3, -.5, .9]].forEach(function (q, i) { branch(ux + q[0], uz + q[1], y + 11, q[2], i); });
    }
    /* a tall branch with sparse leaves, leaning a little its own way */
    function branch(x, z, y, k, sd) {
      var lx = [.2, 1, -.9][sd], lz = [-.4, .6, .5][sd];
      var pt = function (s) { return [x + lx * 7 * s * s * k, y + 34 * k * s, z + lz * 7 * s * s * k]; };
      tube(pt, function (s) { return lerp(.3, .08, s); }, 12, 5, M.bark);
      [[.45, [-1, .3, .4]], [.58, [1, .5, -.2]], [.7, [-.4, .7, 1]], [.82, [.8, .6, .6]], [.94, [0, 1, -.3]]].forEach(function (q) {
        var p = pt(q[0]);
        tube(function (s) { return [p[0] + q[1][0] * 6 * s, p[1] + q[1][1] * 5 * s, p[2] + q[1][2] * 6 * s]; }, .07, 3, 4, M.bark);
        for (var i = 1; i <= 3; i++) { var f = i / 3; K.orb(p[0] + q[1][0] * 6 * f, p[1] + q[1][1] * 5 * f - .4, p[2] + q[1][2] * 6 * f, 1, M.leaf, 8, .32); }
      });
    }
    /* the side table at the sofa's end: a slim marble disc on one bronze stem, a lamp on it */
    function sideTable(cx, cz) {
      piece('side-table', 'round');
      lathe(cx, cz, [[0, 0], [7.4, 0], [7.4, .6], [1, 1.2], [.8, 21], [0, 21]], 32, M.metal, { step: 99 });
      lathe(cx, cz, [[0, 21], [9.4, 21], [9.8, 21.6], [9.4, 22.4], [0, 22.4]], 48, M.stone, { step: 99 });
      foot(cx, cz, 10);
      piece('lamp', 'none'); K.tableLamp(cx, cz, 22.4, .85); glow(cx, 41, cz, 14, .1); spot(cx, 39, cz, 160, .15, .6);
    }

    /* ================= on the walls (wall axes) ================= */
    /* a shadow-gap panel: a field of plaster a little proud, a dark line round it */
    function panel(u0, u1, y0, y1) {
      plane([u0 - .7, y0 - .7, .04], [u1 - u0 + 1.4, 0, 0], [0, y1 - y0 + 1.4, 0], M.black, 30);
      rbox(u0, y0, .05, u1, y1, .9, .12, M.paint, 6);
    }
    /* a consulting-room door: an arch 3 ft wide, a bronze frame, a leaf of fluted glass, the room's light behind */
    function archDoor(u0, u1) {
      var ys = SPRING, c = (u0 + u1) / 2, r = (u1 - u0) / 2;
      var topAt = function (u) { var d = Math.min(r, Math.abs(u - c)); return ys + Math.sqrt(r * r - d * d); };
      var ua = function (s) { return lerp(u0 + .2, u1 - .2, s); };
      surf(range(30), range(16), function (s, t) { var u = ua(s); return [u, t * topAt(u), .1]; }, M.sheer, { n: function () { return [0, 0, 1]; } });
      var US = range(Math.round((u1 - u0) / .25));
      surf(US, range(18), function (s, t) { var u = ua(s), k = Math.sin(PI * (u - u0) / 1.15); return [u, t * (topAt(u) - .2), .9 + .22 * k * k]; }, M.frost, { out: function () { return [0, 0, 1]; } });
      archBand(archLine(u0, u1, 0, ys), 2, 0, 1.9, M.brushed);
      box(u0, ys - .4, 0, u1, ys + .4, 1.4, M.brushed, 30);
      K.rodY(u1 - 4.2, 2.7, 30, 58, .38, M.metal, 8);
      [33, 55].forEach(function (y) { tube(function (s) { return [u1 - 4.2, y, 1.3 + 1.4 * s]; }, .22, 1, 5, M.metal); });
    }
    /* the niche: a deep panel of plaster standing 7 in off the north wall, a tall arch cut into it lined in bronze,
       glass shelves on a panel of warm light, jars and bottles in threes */
    function niche() {
      var x0 = NICHE[0], x1 = NICHE[1], D = 7, u0 = NA[0], u1 = NA[1], ya = NA[2], ys = NA[3], cxn = (u0 + u1) / 2, rr = (u1 - u0) / 2;
      var hole = inArch(u0, u1, ya, ys), cc = [cxn, (ya + ys) / 2];
      holeFace(hole, inRect(x0, 0, x1, H), cc, [[x0, 0], [x1, 0], [x1, H], [x0, H], [u0, ya], [u1, ya]], function (u, y) { return [u, y, D]; }, M.accent, [0, 0, 1]);
      [[x0, -1], [x1, 1]].forEach(function (e) { surf([0, 1], range(10), function (s, t) { return [e[0], H * t, D * s]; }, M.accent, { n: function () { return [e[1], 0, 0]; } }); });
      var A = archLine(u0, u1, ya, ys), n = A.P.length;
      A.P.push([u1, ya], [u0, ya]); A.N.push([0, -1], [0, -1]);
      surf(range(n + 1), [0, 1], function (s, t) { var k = Math.min(n + 1, Math.round(s * (n + 1))), p = A.P[k]; return [p[0], p[1], lerp(D, 1.4, t)]; }, M.brushed, { out: function (p, s) { var k = Math.min(n + 1, Math.round(s * (n + 1))); return [-A.N[k][0], -A.N[k][1], 0]; } });
      surf(range(30), range(12), function (s, t) { var u = lerp(u0, u1, s), d = Math.min(rr, Math.abs(u - cxn)); return [u, lerp(ya, ys + Math.sqrt(rr * rr - d * d), t), 1.4]; }, M.glass, { n: function () { return [0, 0, 1]; } });
      archBand(archLine(u0, u1, ya, ys), .9, D, D + .35, M.metal);
      rbox(u0 - 2, ya - 1.6, 0, u1 + 2, ya, D + 1.4, .3, M.stone, 6);                     // a marble sill
      glow(cxn, 66, D + 4, 26, .1, 'A');
      /* glass shelves and what stands on them, in threes */
      var rows = [[ya, [[-8, 0, 7, 0, M.ceramic], [-1.5, 2, 5.5, 0, M.sofa], [5.5, 4, 6.5, 0, M.ceramic]]],
        [56, [[-7.5, 'jar', 4, 2.2, M.sofa], [-1, 'bottle', 8, 1.5, M.ceramic], [6, 'jar', 5, 2.6, M.ceramic]]],
        [71, [[-6, 'bottle', 6.6, 1.3, M.ceramic], [.5, 'bottle', 8.6, 1.5, M.ceramic], [6.5, 'jar', 3.6, 1.9, M.sofa]]]];
      rows.forEach(function (r, i) {
        if (i) inGroup('clear', function () { rbox(u0 + .2, r[0] - .5, 1.5, u1 - .2, r[0], D - .3, .1, M.clear, 6); });
        r[1].forEach(function (q) { if (typeof q[1] === 'number') K.shapeVessel(cxn + q[0], 4.3, r[0], q[1], q[2], q[4]); else bottle(cxn + q[0], 4.2 + (q[0] > 0 ? .5 : -.3), r[0], q[2], q[3], q[4], q[1]); });
      });
      BX.push([[x0, 0, 0], [x1, H, D]]);
    }
    /* the way in: a glazed door in a slim bronze frame */
    function entryDoor(u0, u1) {
      var f = 1.6, dep = 3.6;
      plane([u0, 0, .12], [u1 - u0, 0, 0], [0, DH, 0], M.daylight, 6);
      var bar = function (a, y0, b, y1, d) { box(a, y0, 0, b, y1, d || dep, M.brushed, 30, 'z'); };
      bar(u0 - f, 0, u0, DH + f); bar(u1, 0, u1 + f, DH + f); bar(u0, DH, u1, DH + f);
      bar(u0, 0, u1, 5, 2.4); bar(u0, 0, u0 + 2.4, DH, 2.4); bar(u1 - 2.4, 0, u1, DH, 2.4); bar(u0, DH - 2.4, u1, DH, 2.4);
      K.rodY(u0 + 4.6, 3.6, 28, 60, .4, M.metal, 8);
    }
    /* the window: a slim bronze frame in three lights, a marble sill, ivory linen curtains full height drawn to the sides */
    function windowWest(u0, u1) {
      plane([u0, SILL, .12], [u1 - u0, 0, 0], [0, HEAD - SILL, 0], M.daylight, 5);
      var f = 1.4, cw = (u1 - u0) / 3;
      [[u0 - f, SILL - f, u1 + f, SILL], [u0 - f, HEAD, u1 + f, HEAD + f], [u0 - f, SILL, u0, HEAD], [u1, SILL, u1 + f, HEAD], [u0 + cw - .5, SILL, u0 + cw + .5, HEAD], [u0 + 2 * cw - .5, SILL, u0 + 2 * cw + .5, HEAD]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.2, M.brushed, 6, 'z'); });
      rbox(u0 - 2.5, SILL - f - 1, 0, u1 + 2.5, SILL - f, 3.6, .3, M.stone, 12);
      K.rodX(u0 - 16, u1 + 16, H - 4, 4.5, .3, M.metal, 8);
      K.drape(u0 - 15, u0 + 12, 1, H - 4.5, 3.2, .4, 4.5, M.drape);
      K.drape(u1 - 12, u1 + 15, 1, H - 4.5, 3.2, 1.7, 4.5, M.drape);
    }

    /* ================= the room ================= */
    var T = {
      A: function () {
        archDoor(CD[0][0], CD[0][1]); archDoor(CD[1][0], CD[1][1]);
        niche();
      },
      B: function () {
        panel(12, 66, 4, 108); panel(70, 124, 4, 108); panel(130, 162, 4, 108); panel(236, 282, 4, 108);
        K.picture(ART[0], 30, ART[1], 92, 7, M.metal, 4);
        K.rodX(ART[0] + 14, ART[1] - 14, 97, 3.4, .35, M.metal, 8);                       // a picture light
        plane([ART[0] + 15, 96.5, 3.8], [ART[1] - ART[0] - 30, 0, 0], [0, -.01, .8], M.led, 30);
      },
      C: function () {
        panel(6, 50, 4, 108); panel(54, 100, 4, 108); panel(W - DOOR[0] + 6, W - 6, 4, 108);
        entryDoor(W - DOOR[1], W - DOOR[0]);
      },
      D: function () {
        panel(6, L - WIN[1] - 6, 4, 108);
        windowWest(L - WIN[1], L - WIN[0]);
        panel(L - WIN[0] + 6, L - WIN[0] + 50, 4, 108); panel(L - WIN[0] + 54, L - WIN[0] + 98, 4, 108); panel(L - WIN[0] + 102, L - 6, 4, 108);
      }
    };

    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: { A: [], B: [], C: [], D: [] }, cornice: false, step: 4,
      bands: function (k) { return [[0, H, k === 'A' ? M.accent : M.paint]]; } });

    /* the floor: honed limestone in large slabs, thin joints */
    group('floor');
    surf(range(64), range(96), function (s, t) { return [s * W, 0, (1 - t) * L]; }, M.tile2, { n: function () { return [0, 1, 0]; } });
    group('furn');
    piece('rug', 'rug'); K.rug(20, 126, 142, 256, false);

    K.leafFine = true;
    desk(); staffChair(96, 40);
    sofa();
    CHAIRS.forEach(function (p, i) {
      piece('lounge-chair', 'round');
      var d = [LOUNGE[0] - p[0], LOUNGE[1] - p[1]], l = Math.hypot(d[0], d[1]), tw = i ? -.1 : .12, cs = Math.cos(tw), sn = Math.sin(tw);
      put(p[0], p[1], (d[0] * cs - d[1] * sn) / l, (d[0] * sn + d[1] * cs) / l, loungeChair);
      foot(p[0], p[1], 15, .4);
    });
    roundTable(LOUNGE[0], LOUNGE[1]);
    sideTable(22, 250);
    piece('plant', 'round'); K.shapeVessel(TREE[0], TREE[1], 0, 1, 26, M.pot); [[0, 0, 1.9], [1.6, .8, 1.6], [-1.8, -.6, 1.75]].forEach(function (q, i) { branch(TREE[0] + q[0], TREE[1] + q[1], 25.2, q[2], i); }); foot(TREE[0], TREE[1], 12);
    K.leafFine = false;

    ceiling();
    dome();

    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows,
      finish: { sun: 2.4, sunDir: [.8, -.85, .3], ao: .55, lamp: .42, soft: 220, art: 5, spots: SP, lines: LN, blobs: BL, boxes: BX, casters: [], nightFill: .04 } };
  }

  var spec = {
    id: 'clinic', name: 'Skin clinic lounge', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES, trimEnds: false,
    openings: [
      { wall: 'D', u: [L - WIN[1], L - WIN[0]], kind: 'window', y: [SILL, HEAD], cols: 3 }, { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' },
      { wall: 'A', u: CD[0], kind: 'door' }, { wall: 'A', u: CD[1], kind: 'door' }],
    skirt: { A: [], B: [], C: [], D: [] },
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.3, 2.26, 2.18], led: [12, 10, 7], downlight: [19, 17, 13], glass: [1.5, 1.32, 1.02], cove: [6.4, 5.5, 3.9], shade: [1.2, 1.0, .72] },
    softboxes: [
      [[.42, .42, .41], [6, SILL, WIN[0]], [0, 0, WIN[1] - WIN[0]], [0, HEAD - SILL, 0], [1, 0, 0]],
      [[.3, .3, .3], [DOOR[0], 4, L - 6], [DOOR[1] - DOOR[0], 0, 0], [0, DH - 4, 0], [0, 0, -1]],
      [[.1, .098, .094], [24, H - 3, 24], [W - 48, 0, 0], [0, 0, L - 48], [0, -1, 0]],
      [[.16, .16, .155], [DOME[0] - 30, H + 20, DOME[1] - 30], [60, 0, 0], [0, 0, 60], [0, -1, 0]],
      [[2.4, 2.12, 1.66], [7, SILL + 1, WIN[0] + 1], [0, 0, WIN[1] - WIN[0] - 2], [0, HEAD - SILL - 2, 0], [.8, -.52, .22], 80]
    ],
    view: {
      exposure: 1.45, balance: [1.02, 1.0, .96], eye: 52,
      start: { mode: 'in', yaw: 30, pitch: 38 }, centre: [W / 2, 30, L / 2],
      entry: [158, 240], look: [96, 62, 66],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Skin clinic', title: 'Skin clinic lounge', single: true,
    blurb: 'A 16 by 24 ft lounge for a dermatology clinic, finished as one design: a dome 8 ft across lined in champagne leaf, lit from a hidden ring at its foot and rimmed in bronze, with one alabaster globe hanging over a curved reception desk of fluted ivory marble on a line of light; a lit arched niche between two arched doors of bronze and fluted glass on a deep olive wall; a curved bouclé sofa and two olive velvet chairs round a marble table by a tall curtained window.',
    strip: [['plaster', 1], ['marble', 1], ['bronze', .7], ['velvet', .8], ['boucle', .8], ['floor', 1]],
    parts: [
      { id: 'plaster', name: 'Plaster', note: 'Warm stone limewash on the walls, deep olive on the desk wall, ivory ceiling, champagne leaf in the dome', opts: [['stone', 'Stone limewash', '#e2d6c3', { paint: '#e2d6c3', accent: '#45472b', trim: '#f5f0e7', c1: '#dcc49a' }]] },
      { id: 'marble', name: 'Marble', note: 'The fluted desk, its top, the table tops and the sills', opts: [['ivory', 'Ivory marble', '#ece4d6', { tile: '#ece4d6', tileA: [0, [200, 200, 0, 0], '#c7b597'], stone: '#f1ebe1', vein: '#a48e70' }]] },
      { id: 'floor', name: 'Floor', note: 'Honed limestone in large slabs, and the rug', opts: [['limestone', 'Warm limestone', ['#e2d5be', '#4c4a33'], { tile2: '#e2d5be', tileB: [1, [48, 24, .08, .5], '#d5c6ab'], rug: ['#4c4a33', '#3f3d2a', '#cdbd9f', 0] }]] },
      { id: 'bronze', name: 'Bronze', note: 'Door and window frames, the dome’s rim, the pendant, the lamps, the table foot', opts: [['bronze', 'Dark bronze', '#6e4f30', { metal: [.40, .27, .14], rough: 1.3 }]] },
      { id: 'velvet', name: 'Velvet', note: 'The two lounge chairs, the staff chair, the cushions', opts: [['olive', 'Olive velvet', '#545232', { sofa: '#545232', sheen: .75, gloss: .12 }]] },
      { id: 'boucle', name: 'Bouclé', note: 'The curved sofa', opts: [['white', 'White bouclé', '#f2eee6', { fabric: '#f2eee6', linen: '#dccfb6' }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps by day', opts: [['neutral', 'Soft white', '#fff4e2', { light: 'neutral' }]] }
    ],
    looks: [
      { id: 'dome', name: 'Marble dome', line: 'A plaster dome lit from its foot over a curved desk of fluted ivory marble; bronze, olive velvet and white bouclé against a deep olive wall, the dome lined in champagne leaf',
        set: { plaster: 'stone', marble: 'ivory', floor: 'limestone', bronze: 'bronze', velvet: 'olive', boucle: 'white', light: 'neutral' },
        extra: { brushed: '#7a5a38', joinery: '#cdb99a', drape: '#eee7db', sheer: '#f7f3ec', ceramic: '#f2ece2', sanitary: '#efe8dc', clear: '#e8eeec', frost: '#ece8df', shade: '#f1e5cf',
          pot: '#cfc2aa', leaf: '#66704b', bark: '#5b4a39', art: ['#e6d8c0', '#b48f62', '#5e4330'],
          mix: [1.2, .6, .9], accentLight: 'neutral', exposure: 1,
          night: { day: .02, lamps: 1.8, accent: 3.4, exposure: 1.35, light: 'warm', accentLight: 'warm' } } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.clinic = spec; }
})(typeof window !== 'undefined' ? window : this);
