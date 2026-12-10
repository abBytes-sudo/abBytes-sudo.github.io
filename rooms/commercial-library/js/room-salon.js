/* The salon (18 ft by 36 ft, 10 ft 6 in ceiling, six styling chairs): one finished design, "Terrazzo splash".
   Chocolate lime plaster walls, fluted floor to ceiling in the wash bay and between the back doors, travertine
   casings and ceiling, a honed travertine floor, walnut joinery, bronze and brass throughout. The south wall has the
   glazed entry door and a window: an oat bouclé sofa under the window on the left, a pill-shaped walnut reception
   desk on the right with lit retail shelves behind it. Down the west wall, six styling stations at 4 ft 6 in centres:
   a bronze-framed pill mirror lit round its edge, a terrazzo shelf with a power and tool slot, a footrest and a
   cognac leather chair on a bronze base. Down the east wall, past the desk: two oxblood velvet pedicure seats with
   foot basins, the oxblood lacquer colour bar (kept low so the island is seen from the door), and in the fluted bay
   under a pill-shaped raft the hero: a three-basin wash island cast as one block of cream terrazzo with oxblood,
   black and brass chips, standing clear of the floor on a line of light, with three oxblood velvet wash loungers, a
   pill of backlit onyx in a brass frame over it, brass sconces either side and a tall oxblood vessel of branches.
   At the north end the treatment room door, the staff door, and a towel and store niche. A 5 ft aisle runs clear
   down the middle under alabaster capsules.
   The island, the chairs, the sofa, the desk, the stations, the colour bar and the lamps are this room's own:
   they are built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js salon 600 terrazzo
   World: x west to east, z from the north wall (0) to the entry wall. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 216, L = 432, H = 126;
  var STYLES = ['terrazzo'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the north wall: doors and the towel niche (u = x)
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the east wall (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the entry wall (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the station wall (u = L - z)
  };
  var ST = [352, 298, 244, 190, 136, 82];                              // the six styling stations, by z (4 ft 6 in centres)
  var CHX = 34, MIRY = [36, 92], MIRA = 12, MIRD = 1.6;                // the chairs' x; the pill mirrors: bottom, top, half width, stand-off
  var ISL = [166, 30, 194, 170], ITOP = 34, IFOOT = 3.5;               // the wash island [x0, z0, x1, z1], its top, the height of its shadow line
  var BASX = 178, BAS = [ISL[1] + 70 / 3, 100, ISL[3] - 70 / 3];       // the basins: their x, and their z
  var PEDI = [312, 352];                                               // the two pedicure seats, by z
  var CBAR = [212, 284], RETAIL = [368, 430], DESK = [162, 398];       // the colour bar and the retail shelves on wall B (u = z); the desk's middle
  var SOFA = [43, L - 1];                                              // the waiting sofa's back, middle
  var WIN = [126, 202], SILL = 36, WTOP = 100;                         // the window on wall C (u = W - x)
  var ENTRY = [68, 116];                                               // the glazed entry door on wall C (u)
  var TREAT = [72, 108], STAFF = [176, 208], NICHE = [6, 62];          // on wall A (u = x)
  var AISLE = [70, 150, 230, 310];                                     // the alabaster capsules down the aisle, by z
  var DOWN = [[52, 352], [52, 244], [52, 136], [52, 298], [52, 190], [52, 82], [196, 230], [196, 266], [192, 332], [44, 404], [124, 412], [200, 384], [200, 414]];

  function make(K) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, range = K.range,
        piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, rnd = K.rnd;
    var glows = [];
    K.finer();                                           // chamfered edges, round things at 32 sides
    /* the finish (js/view.js): each lamp a spot, each strip a line, contact shade under what stands on the floor,
       the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

    /* ================= shapes ================= */
    /* a point round a pill standing upright (half width a, half height b, b >= a), s from 0 to 1 round it */
    function pillPt(s, a, b) {
      var st = 2 * (b - a), arc = PI * a, t = s * (2 * st + 2 * arc), q;
      if (t < st) return [a, -(b - a) + t];
      t -= st; if (t < arc) { q = t / a; return [a * Math.cos(q), (b - a) + a * Math.sin(q)]; }
      t -= arc; if (t < st) return [-a, (b - a) - t];
      t -= st; q = t / a; return [-a * Math.cos(q), -(b - a) - a * Math.sin(q)];
    }
    /* a filled pill: f(p) turns a point [across, along] of the pill into 3D; n its normal */
    function pillFill(a, b, f, m, n, seg) {
      surf(range(seg || 40), [0, 1], function (s, t) { var e = pillPt(s, a, b), sp = clamp(e[1], -(b - a), b - a); return f([e[0] * t, lerp(sp, e[1], t)]); }, m, { n: function () { return n; } });
    }
    /* the side of a pill from h0 to h1: f(p, h) turns a point of the pill at a height into 3D; out(p) is outwards */
    function pillSide(a, b, h0, h1, f, m, seg) {
      surf(range(seg || 40), [0, 1], function (s, t) { return f(pillPt(s, a, b), lerp(h0, h1, t)); }, m, {
        out: function (p, s) { var e = pillPt(s, a, b), sp = clamp(e[1], -(b - a), b - a); return f([e[0], e[1] - sp], 0).map(function (v, i) { return v - f([0, 0], 0)[i]; }); }
      });
    }
    /* chips of terrazzo laid on a face: o its corner, a and b unit axes along it (u to U, v to V), n its normal.
       o.r the smallest and largest chip, o.cover the share of the face, o.skip(u, v, r) to leave a place clear */
    var CHIPS;
    function chips(o0, a, b, n, U, V, opt) {
      var r0 = opt.r[0], r1 = opt.r[1], want = (opt.cover || .3) * U * V, got = 0, tries = 0, list = [], i, j;
      K.reseed(opt.seed || 1);
      while (got < want && tries < 6000) {
        tries++;
        var q0 = rnd(), cls = q0 < .4 ? 0 : q0 < .7 ? .33 : q0 < .88 ? .66 : 1;
        var r = lerp(r0, r1, cls) * (.9 + .2 * rnd()), u = r * .6 + rnd() * (U - r * 1.2), v = r * .6 + rnd() * (V - r * 1.2), ok = true;
        if (opt.skip && opt.skip(u, v, r)) continue;
        for (j = 0; j < list.length && ok; j++) { var q = list[j], du = q[0] - u, dv = q[1] - v; if (du * du + dv * dv < (q[2] + r) * (q[2] + r) * .82) ok = false; }
        if (!ok) continue;
        list.push([u, v, r]); got += 2.4 * r * r;
      }
      for (i = 0; i < list.length; i++) (function (c) {
        /* an irregular rounded pebble: a few low harmonics on the radius, squashed and turned */
        var k = c[2] > 2 ? 13 : 9, rot = rnd() * 2 * PI, sq = .6 + rnd() * .4, m = CHIPS[Math.floor(rnd() * CHIPS.length)];
        var h2 = .1 + .12 * rnd(), h3 = .05 + .09 * rnd(), h5 = .03 * rnd(), p2 = rnd() * 7, p3 = rnd() * 7, p5 = rnd() * 7;
        surf(range(k), [0, 1], function (s, t) {
          var e = Math.round(s * k) % k, th = 2 * PI * e / k, an = rot + th;
          var rr = c[2] * (.86 + h2 * Math.cos(2 * th + p2) + h3 * Math.cos(3 * th + p3) + h5 * Math.cos(5 * th + p5)) * t;
          var pu = c[0] + rr * Math.cos(an), pv = c[1] + rr * Math.sin(an) * sq;
          return [o0[0] + a[0] * pu + b[0] * pv + n[0] * .05, o0[1] + a[1] * pu + b[1] * pv + n[1] * .05, o0[2] + a[2] * pu + b[2] * pv + n[2] * .05];
        }, m, { n: function () { return n; } });
      })(list[i]);
    }
    /* a flat ring facing down (a downlight's trim, a lens) */
    function ringDown(cx, cz, r0, r1, y, m) {
      surf(range(18), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } });
    }
    /* a superellipse round a basin: its radius along the direction at angle a */
    function seR(a, hx, hz, p) { return Math.pow(Math.pow(Math.abs(Math.cos(a)) / hx, p) + Math.pow(Math.abs(Math.sin(a)) / hz, p), -1 / p); }

    /* ================= the hero: the three-basin wash island, cast as one block of terrazzo ================= */
    function island() {
      var x0 = ISL[0], z0 = ISL[1], x1 = ISL[2], z1 = ISL[3], y0 = IFOOT, y1 = ITOP, HX = 8.5, HZ = 11, P = 2.5, DEP = 7.2;
      /* the block: its four faces and its underside, on a dark plinth set well back */
      box(x0, y0, z0, x1, y1, z1, M.tile, 3, 'Y');
      box(x0 + 5, 0, z0 + 5, x1 - 5, y0, z1 - 5, M.black, 12, 'yY');
      /* the line of light under it, facing down, so the block floats */
      [[x0 + 1, z0 + 1, x0 + 4, z1 - 1], [x1 - 4, z0 + 1, x1 - 1, z1 - 1], [x0 + 4, z0 + 1, x1 - 4, z0 + 4], [x0 + 4, z1 - 4, x1 - 4, z1 - 1]].forEach(function (q) {
        plane([q[0], y0 - .06, q[1]], [q[2] - q[0], 0, 0], [0, 0, q[3] - q[1]], M.led, 6);
      });
      /* the top in three cells, each cut round its basin; the basins are cast into the block */
      var cut = [z0, z0 + (z1 - z0) / 3, z0 + 2 * (z1 - z0) / 3, z1];
      BAS.forEach(function (cz, i) {
        var R = [x0, cut[i], x1, cut[i + 1]], cx = BASX, A = [];
        for (var k = 0; k < 48; k++) A.push(2 * PI * k / 48);
        [[R[2], R[3]], [R[0], R[3]], [R[0], R[1]], [R[2], R[1]]].forEach(function (c) { var a = Math.atan2(c[1] - cz, c[0] - cx); A.push(a < 0 ? a + 2 * PI : a); });
        A.push(2 * PI); A.sort(function (p, q) { return p - q; });
        var S = A.map(function (a) { return a / (2 * PI); });
        surf(S, [0, 1], function (s, t) {
          var a = s * 2 * PI, c = Math.cos(a), sn = Math.sin(a), r = seR(a, HX, HZ, P);
          var kx = c > 1e-6 ? (R[2] - cx) / c : c < -1e-6 ? (R[0] - cx) / c : 1e9, kz = sn > 1e-6 ? (R[3] - cz) / sn : sn < -1e-6 ? (R[1] - cz) / sn : 1e9, kk = Math.min(kx, kz);
          return [cx + c * lerp(r, kk, t), y1, cz + sn * lerp(r, kk, t)];
        }, M.tile, { n: function () { return [0, 1, 0]; } });
        /* the bowl, falling from the rim to a drain */
        surf(range(40), range(7), function (s, t) {
          var a = s * 2 * PI, r = seR(a, HX, HZ, P) * Math.pow(Math.cos(t * PI / 2), .55);
          return [cx + r * Math.cos(a), y1 - DEP * Math.pow(Math.sin(t * PI / 2), .85), cz + r * Math.sin(a)];
        }, M.tile, { out: function (p) { return [cx - p[0], 4, cz - p[2]]; } });
        K.disc(cx, cz, y1 - DEP + .02, 1.3, .12, M.brushed, 12);
        /* a rubber neck rest on the near lip; the mixer and its spout on the far one; a hand spray beside it */
        rbox(x0 + .3, y1, cz - 4.5, cx - HX + .6, y1 + .9, cz + 4.5, .4, M.black, 4);
        var tx = x1 - 3.6;
        lathe(tx, cz, [[0, y1], [1.3, y1], [1.3, y1 + .5], [.6, y1 + 1]], 12, M.brushed, { step: 99 });
        K.rodY(tx, cz, y1 + .8, y1 + 8, .55, M.brushed, 8);
        tube(function (s) { var an = PI * s; return [tx - 4.4 + 4.4 * Math.cos(an), y1 + 8 + 4.4 * Math.sin(an), cz]; }, .55, 10, 8, M.brushed);
        K.rodY(tx - 8.8, cz, y1 + 6.4, y1 + 8, .6, M.brushed, 8);
        tube(function (s) { return [tx + .2, y1 + 5.5, cz + .4 + 3.6 * s]; }, .32, 1, 6, M.brushed);
        tube(function (s) { return [tx, y1 + .9, cz + 5.5 + 3.4 * s]; }, .7, 2, 8, M.brushed);
        K.disc(tx, cz + 9.2, y1 + .3, .9, .4, M.brushed, 10);
        /* the chips on this cell's top, clear of the bowl */
        chips([x0, y1, R[1]], [1, 0, 0], [0, 0, 1], [0, 1, 0], x1 - x0, R[3] - R[1], {
          r: [.35, 1.4], cover: .3, seed: 11 + i * 7,
          skip: function (u, v, r) { var dx = x0 + u - cx, dz = R[1] + v - cz; return Math.pow(Math.abs(dx) / (HX + r + .4), P) + Math.pow(Math.abs(dz) / (HZ + r + .4), P) < 1 || (u < 4.2 && Math.abs(dz) < 5.5 + r) || (u > 21 && Math.abs(dz) < 2.2 + r); }
        });
      });
      /* large chips on every face: the cut faces at the ends read as bold terrazzo up close */
      var C = { r: [.4, 1.8], cover: .28 };
      chips([x0, y0, z1], [1, 0, 0], [0, 1, 0], [0, 0, 1], x1 - x0, y1 - y0, Object.assign({ seed: 3 }, C));        // the south end, seen from the door
      chips([x1, y0, z0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], x1 - x0, y1 - y0, Object.assign({ seed: 5 }, C));      // the north end
      chips([x0, y0, z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], z1 - z0, y1 - y0, Object.assign({ seed: 7 }, C));        // the long face to the chairs
      chips([x1, y0, z1], [0, 0, -1], [0, 1, 0], [1, 0, 0], z1 - z0, y1 - y0, Object.assign({ seed: 9 }, C));       // the face to the wall
      /* on the top: a stack of towels at the north end, bottles between the basins */
      piece('island-things', 'none');
      K.folded(x0 + 3, z0 + 1.4, x0 + 13, z0 + 9.4, y1, 3, M.drape);
      [[cut[1], 0], [cut[2], 1]].forEach(function (q) {
        lathe(x1 - 4, q[0] - 1.6, [[0, y1], [1.4, y1], [1.4, y1 + 6.5], [.6, y1 + 7.6], [.6, y1 + 8.6], [0, y1 + 8.6]], 10, q[1] ? M.ceramic : M.sanitary, { step: 99 });
        lathe(x1 - 4.4, q[0] + 2, [[0, y1], [1.2, y1], [1.2, y1 + 5.6], [.5, y1 + 6.4], [.5, y1 + 7.2], [0, y1 + 7.2]], 10, M.trim, { step: 99 });
      });
      /* the glow of the line of light on the floor round it */
    }

    /* ================= this room's own furniture ================= */
    /* a white moulded styling chair on a chrome pump base (own frame: the seat on the origin, facing +z) */
    function stylingChair() {
      var m = M.sofa, A = 2.2, R1 = 11.6, R0 = 10.3, cz = .6, S = range(40);
      lathe(0, 0, [[0, 0], [10.5, 0], [10.8, .5], [10.2, 1.3], [3.2, 2], [2.2, 3]], 28, M.brushed, { step: 99 });
      lathe(0, 0, [[2.2, 3], [1.7, 3.4], [1.7, 7]], 14, M.brushed, { step: 99 });
      lathe(0, 0, [[1.7, 7], [2.4, 7.3], [2.4, 11.4], [1.2, 12]], 14, M.black, { step: 99 });
      box(6.6, 2.2, -1.3, 11.6, 3, 1.3, M.brushed, 12); tube(function (s) { return [lerp(2, 6.8, s), 2.6, 0]; }, .35, 1, 6, M.brushed);
      lathe(0, 0, [[0, 11.6], [5.4, 11.6], [6, 13.6], [0, 14]], 16, M.black, { step: 99 });
      rbox(-10, 13.5, -9.4, 10, 17.2, 10.2, 2, m, 4);
      K.soft(-9.2, 16.6, -7.8, 9.2, 20.4, 10.6, 2, m, { crown: .8, seed: 3 });
      var top = function (s) { var a = lerp(-A, A, s), k = Math.max(0, Math.cos(a * .78)); return 25.5 + 15.5 * Math.pow(k, 2.4); };
      var at = function (R, s, y) { var a = lerp(-A, A, s); return [R * Math.sin(a), y, cz - R * Math.cos(a)]; };
      surf(S, [0, 1], function (s, t) { return at(R1, s, lerp(13.5, top(s), t)); }, m, { out: function (p) { return [p[0], 0, p[2] - cz]; } });
      surf(S, [0, 1], function (s, t) { return at(R0, s, lerp(19.4, top(s), t)); }, m, { out: function (p) { return [-p[0], 0, cz - p[2]]; } });
      surf(S, [0, 1], function (s, t) { return at(lerp(R0, R1, t), s, top(s)); }, m, { out: function () { return [0, 1, 0]; } });
      [0, 1].forEach(function (e) {
        var a = lerp(-A, A, e), sg = e ? 1 : -1;
        surf([0, 1], [0, 1], function (s, t) { return at(lerp(R0, R1, s), e, lerp(13.5, top(e), t)); }, m, { out: function () { return [sg * Math.cos(a), 0, sg * Math.sin(a)]; } });
      });
    }
    /* a footrest in front of each chair: a rubber-topped chrome bar on two posts (own frame, facing +z) */
    function footrest() {
      rbox(-5.5, 0, -2.4, 5.5, .6, 2.4, .25, M.brushed, 6);
      [-4.2, 4.2].forEach(function (x) { K.rodY(x, 0, .6, 7, .45, M.brushed, 6); });
      rbox(-5.8, 7, -1.8, 5.8, 8.4, 1.8, .6, M.black, 4);
    }
    /* a wash chair: one white moulded shell from the neck to the foot, on a pedestal, with two arms (own frame:
       the head end at z = 0 against the island, the feet to +z) */
    function washChair() {
      var m = M.accent, Wd = 10.5, th = 2.6;
      var P = K.spline([[0, 1.2, 33.4], [.12, 5, 31], [.34, 16.5, 19.6], [.42, 21, 18.4], [.62, 33, 18.8], [.72, 37.5, 18.4], [.9, 45, 13.6], [1, 48.5, 11.8]]);
      var crown = function (s) { var u = 2 * s - 1; return 1.2 * (1 - u * u * u * u); };
      var S = range(8), T = range(36);
      surf(S, T, function (s, t) { var q = P(t); return [lerp(-Wd, Wd, s), q[1] + crown(s), q[0]]; }, m, { out: function () { return [0, 1, 0]; } });
      surf(S, T, function (s, t) { var q = P(t); return [lerp(-Wd, Wd, s), q[1] - th, q[0]]; }, m, { out: function () { return [0, -1, 0]; } });
      [-1, 1].forEach(function (sd) { surf([0, 1], T, function (s, t) { var q = P(t); return [sd * Wd, lerp(q[1] - th, q[1], s), q[0]]; }, m, { out: function () { return [sd, 0, 0]; } }); });
      [[0, -1], [1, 1]].forEach(function (e) { var q = P(e[0]); surf(S, [0, 1], function (s, t) { return [lerp(-Wd, Wd, s), lerp(q[1] - th, q[1] + crown(s), t), q[0]]; }, m, { out: function () { return [0, 0, e[1]]; } }); });
      rbox(-7.5, 1, 13, 7.5, 17.4, 35, 2.5, m, 5);
      box(-6.6, 0, 14, 6.6, 1, 34, M.black, 12, 'y');
      [-1, 1].forEach(function (sd) {
        rbox(sd * 10.2 - 1.3, 22.4, 13, sd * 10.2 + 1.3, 24.6, 33, 1.1, m, 4);
        rbox(sd * 10.2 - .8, 17, 27, sd * 10.2 + .8, 22.6, 30.5, .5, m, 4);
        rbox(sd * 10.2 - .8, 19, 14, sd * 10.2 + .8, 22.6, 17.5, .5, m, 4);
      });
    }
    /* a pedicure seat: a mustard armchair on a white plinth, a foot basin in the step in front (own frame: the
       back at z = 0, facing +z) */
    function pedicure() {
      var j = M.joinery, a = M.accent;
      box(-13, 0, .6, 13, 1, 27, M.black, 12, 'y'); rbox(-14, 1, 0, 14, 14, 28, .5, j, 6);
      rbox(-13, 14, 1, 13, 21, 27, 1.2, a, 5);
      K.soft(-9.6, 20.6, 6, 9.6, 25.4, 27.4, 2.2, a, { crown: 1.1, seed: 5 });
      K.soft(-9.8, 24.6, 2, 9.8, 47, 8.6, 2.6, a, { crown: .7, belly: 1, shear: -.1, seed: 9 });
      [-1, 1].forEach(function (sd) { rbox(sd * 11.6 - 2.1, 20.6, 1.6, sd * 11.6 + 2.1, 33, 26.6, 2, a, 4); });
      /* the step and its basin */
      box(-11, 0, 28, 11, 1, 49, M.black, 12, 'y');
      box(-12, 1, 28, 12, 10, 50, j, 6, 'Y');
      var cz = 39.5, R = [-12, 28, 12, 50], A = [];
      for (var k = 0; k < 36; k++) A.push(2 * PI * k / 36);
      [[R[2], R[3]], [R[0], R[3]], [R[0], R[1]], [R[2], R[1]]].forEach(function (c) { var an = Math.atan2(c[1] - cz, c[0]); A.push(an < 0 ? an + 2 * PI : an); });
      A.push(2 * PI); A.sort(function (p, q) { return p - q; });
      surf(A.map(function (v) { return v / (2 * PI); }), [0, 1], function (s, t) {
        var an = s * 2 * PI, c = Math.cos(an), sn = Math.sin(an), r = 8.2;
        var kx = c > 1e-6 ? R[2] / c : c < -1e-6 ? R[0] / c : 1e9, kz = sn > 1e-6 ? (R[3] - cz) / sn : sn < -1e-6 ? (R[1] - cz) / sn : 1e9, kk = Math.min(kx, kz);
        return [c * lerp(r, kk, t), 10, cz + sn * lerp(r, kk, t)];
      }, j, { n: function () { return [0, 1, 0]; } });
      lathe(0, cz, [[8.2, 10], [7.6, 6], [5.5, 4], [0, 3.8]], 24, M.brushed, { step: 99 });
      lathe(0, cz, [[8.2, 10.4], [8.9, 10.4], [8.9, 10], [8.2, 10]], 24, M.brushed, { step: 99 });
    }
    /* a technician's stool on a chrome base (own frame, centred) */
    function stool() {
      lathe(0, 0, [[0, 0], [7.5, 0], [7.7, .6], [2, 1.4], [1.3, 2.4]], 20, M.brushed, { step: 99 });
      lathe(0, 0, [[1.3, 2.4], [1.3, 16.4]], 10, M.brushed, { step: 99 });
      lathe(0, 0, [[0, 16.4], [7.6, 16.4], [8, 17.6], [8, 19.2], [7.3, 20.1], [0, 20.4]], 22, M.sofa, { step: 99 });
    }
    /* the waiting sofa: a teal base on a dark plinth, three seats, a rounded back and pill-ended arms (own frame:
       centred on x, the back at z = 0, facing +z) */
    function sofa() {
      var f = M.fabric, hw = 39, d = 31;
      box(-hw + 2, 0, 2, hw - 2, 3, d - 2, M.black, 12, 'y');
      rbox(-hw, 3, 0, hw, 14.5, d, 2.6, f, 5);
      rbox(-hw, 14, 0, hw, 31, 8.5, 4, f, 5);
      [-1, 1].forEach(function (sd) { rbox(sd > 0 ? hw - 6.5 : -hw, 14, 0, sd > 0 ? hw : -hw + 6.5, 25, d, 3.2, f, 4); });
      var sw = (2 * hw - 13) / 3;
      for (var i = 0; i < 3; i++) {
        var a = -hw + 6.5 + i * sw + .25, b = a + sw - .5;
        K.soft(a, 13.8, 8.2, b, 19.4, d + .4, 2.4, f, { crown: 1.1, seed: i * 7 + 2 });
        K.soft(a + .4, 18.6, 6.4, b - .4, 30, 12.4, 2.6, f, { crown: .6, belly: 1.1, shear: -.12, seed: i * 5 + 1 });
      }
      K.pillow(-hw + 15, 26, 15.4, 7.4, 7.4, 2.6, .38, M.accent, .2, 26);
      K.pillow(hw - 16, 25.6, 15.6, 7, 7, 2.6, .38, M.drape, -.15, 26);
    }
    /* a three-tier round trolley for a stylist's tools, on castors */
    function trolley(cx, cz) {
      var m = M.ceramic;
      for (var i = 0; i < 4; i++) { var an = PI / 4 + i * PI / 2; K.orb(cx + 5.4 * Math.cos(an), 1.1, cz + 5.4 * Math.sin(an), 1.1, M.black, 8); }
      [[3, 0], [15, 0], [28, 1]].forEach(function (q) { lathe(cx, cz, [[0, q[0]], [7.6, q[0]], [7.6, q[0] + 1.8], [7, q[0] + 1.8], [7, q[0] + .5], [0, q[0] + .5]], 24, m, { step: 99 }); });
      [0, 1, 2].forEach(function (i) { var an = i * 2 * PI / 3 + .3; K.rodY(cx + 6.8 * Math.cos(an), cz + 6.8 * Math.sin(an), 2.2, 29.8, .4, m, 6); });
      /* on it: a brush, a comb, two clips, a spray */
      rbox(cx - 3, 29, cz - 1, cx + 3, 30.4, cz + 1, .5, M.black, 4);
      box(cx - 1, 29, cz + 2.4, cx + 5.4, 29.3, cz + 3.2, M.black, 12);
      lathe(cx - 3.6, cz + 3, [[0, 29], [1.1, 29], [1.1, 33.2], [.5, 33.8], [.5, 35], [0, 35]], 10, M.trim, { step: 99 });
      K.folded(cx - 4, cz - 5.6, cx + 2, cz - 1.8, 16.8, 2, M.linen);
    }
    /* the reception desk: a white pill in plan with a terrazzo top, on a dark plinth (long way along z) */
    function desk(cx, cz) {
      var a = 12, b = 30, f = function (p, y) { return [cx + p[0], y, cz + p[1]]; };
      pillSide(a - 2, b - 2, 0, 4, f, M.black, 40);
      pillSide(a, b, 4, 38.8, f, M.joinery, 48);
      pillFill(a, b, function (p) { return [cx + p[0], 4, cz + p[1]]; }, M.joinery, [0, -1, 0], 40);
      pillSide(a + .8, b + .8, 38.8, 40.6, f, M.tile, 48);
      pillFill(a + .8, b + .8, function (p) { return [cx + p[0], 38.8, cz + p[1]]; }, M.tile, [0, -1, 0], 40);
      pillFill(a + .8, b + .8, function (p) { return [cx + p[0], 40.6, cz + p[1]]; }, M.tile, [0, 1, 0], 48);
      chips([cx - a - .8, 40.6, cz - b - .8], [1, 0, 0], [0, 0, 1], [0, 1, 0], 2 * a + 1.6, 2 * b + 1.6, {
        r: [.5, 1.6], cover: .28, seed: 21,
        skip: function (u, v, r) { var x = u - a - .8, z = v - b - .8, sp = clamp(z, -(b - a), b - a); return Math.hypot(x, z - sp) > a + .4 - r; }
      });
      /* a thin coral line round the body under the top */
      pillSide(a + .12, b + .12, 34.6, 35.2, f, M.brushed, 48);
      /* on it: a screen on a stand facing the staff, a card reader, a book, a vase of stems */
      piece('desk-things', 'none');
      var y = 40.6;
      rbox(cx + 1, y, cz - 6, cx + 6, y + .4, cz + 2, .2, M.black, 6); K.rodY(cx + 3.5, cz - 2, y + .4, y + 5, .5, M.black, 6);
      nestScreen(cx + 3.5, cz - 2, y + 5);
      rbox(cx + 4, y, cz + 9, cx + 7.4, y + 1.2, cz + 13.6, .4, M.black, 4);
      box(cx - 6, y, cz + 6, cx + 1, y + .8, cz + 15, M.linen, 12, 'y'); box(cx - 6.2, y + .8, cz + 6, cx + 1.2, y + 1, cz + 15, M.feature, 12);
      K.vase(cx - 3, cz - 20, y, 7, 2.6, M.trim, 0); K.stems(cx - 3, cz - 20, y + 7, 12, 4);
    }
    function nestScreen(x, z, y) {
      rbox(x - .6, y - 1, z - 8.5, x + .6, y + 9, z + 8.5, .4, M.black, 6);
      plane([x - .62, y - .4, z + 8], [0, 0, -16], [0, 9, 0], M.screen, 30);
    }
    /* a capsule pendant: an opal glass pill on a fine rod under a small coloured canopy */
    function capsule(x, z, drop, canM) {
      K.disc(x, z, H - .8, 2.6, .8, canM, 14); K.rodY(x, z, H - drop + 7, H - .8, .22, M.brushed, 4);
      lathe(x, z, [[0, H - drop + 7], [1.6, H - drop + 7], [1.6, H - drop + 8.2], [0, H - drop + 8.4]], 12, canM, { step: 99 });
      var r = 4.2, y1 = H - drop + 7, y0 = y1 - 16, P = [];
      for (var k = 0; k <= 8; k++) { var an = -PI / 2 + PI / 2 * k / 8; P.push([r * Math.cos(an), y0 + r + r * Math.sin(an)]); }
      for (k = 0; k <= 8; k++) { var an2 = PI / 2 * k / 8; P.push([r * Math.cos(an2), y1 - r + r * Math.sin(an2)]); }
      P[0][0] = 0; P[P.length - 1][0] = 0;
      lathe(x, z, P, 18, M.glass, { step: 99 });
      glow(x, (y0 + y1) / 2, z, 13, .12);
    }
    /* a flush door in a flat white casing (wall axes) */
    function flushDoor(u0, u1, h, m, sign) {
      [[u0 - 2.4, 0, u0, h + 2.4], [u1, 0, u1 + 2.4, h + 2.4], [u0, h, u1, h + 2.4]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], .9, M.trim, 12, 'z'); });
      rbox(u0 + .15, 0, 0, u1 - .15, h - .15, 1.5, .2, m, 8);
      /* two raised panels with a thin bead round each, so the slab reads as a panelled door */
      [[8, 34], [46, h - 7]].forEach(function (q) {
        rbox(u0 + 5, q[0], 1.5, u1 - 5, q[1], 1.95, .25, m, 8);
        rbox(u0 + 6.3, q[0] + 1.3, 1.95, u1 - 6.3, q[1] - 1.3, 2.25, .35, m, 8);
      });
      tube(function (s) { return [u1 - 4.2, 40, 1.5 + 2 * s]; }, .45, 1, 8, M.brushed);
      tube(function (s) { return [u1 - 4.2 - 5 * s, 40, 3.5]; }, .42, 3, 8, M.brushed);
      if (sign) rbox((u0 + u1) / 2 - 4, 58, 2.25, (u0 + u1) / 2 + 4, 66, 2.65, .3, M.brushed, 6);
    }

    /* ================= the walls ================= */
    CHIPS = [M.pot, M.pot, M.pot, M.black, M.black, M.brushed];                                      // oxblood, black and brass on a cream ground
    var skirt = function (u0, u1) { box(u0, 0, 0, u1, 3.6, .55, M.trim, 12, 'zy'); };
    var DET = {
      A: function () {
        skirt(0, TREAT[0] - 2.4); skirt(TREAT[1] + 2.4, STAFF[0] - 2.4); skirt(STAFF[1] + 2.4, W);
        flushDoor(TREAT[0], TREAT[1], 84, M.wood, true);
        flushDoor(STAFF[0], STAFF[1], 84, M.wood, true);
        rbox(STAFF[0] + 3, 3, 1.5, STAFF[1] - 3, 11, 1.75, .1, M.brushed, 30);
        K.flutes(TREAT[1] + 2.6, STAFF[0] - 2.6, 3.8, H - .4, 0, { pitch: 3.2, depth: .9, gap: .2, m: M.paint });
        /* the towel and store niche: a white built-in, cupboards under, open shelves of towels */
        var u0 = NICHE[0], u1 = NICHE[1], d = 16;
        box(u0, 0, 0, u1, 88, .3, M.joinery, 12, 'z');
        [[u0, u0 + 1.2], [u1 - 1.2, u1], [(u0 + u1) / 2 - .6, (u0 + u1) / 2 + .6]].forEach(function (q, i) { box(q[0], 4, 0, q[1], 88, i === 2 ? d - 1 : d, M.joinery, 12, 'z'); });
        box(u0, 0, 0, u1, 4, d - 2, M.black, 12, 'zY');
        box(u0, 4, 0, u1, 36, d - .4, M.joinery, 12, 'z');
        K.fronts(u0 + .4, u1 - .4, 4.6, 35.6, d - .4, 3, 'plain', M.joinery, { handleM: M.brushed });
        box(u0, 86.6, 0, u1, 88, d, M.joinery, 12, 'z');
        [36, 52, 68].forEach(function (y, r) {
          if (r) box(u0 + 1.2, y - 1.2, 0, u1 - 1.2, y, d - 1, M.joinery, 12, 'z');
          var mid = (u0 + u1) / 2;
          [[u0 + 2.5, mid - 1.6], [mid + 1.6, u1 - 2.5]].forEach(function (q, k) {
            var n = r === 2 && k ? 2 : 4, m = (r + k) % 3 === 1 ? M.drape : M.linen;
            K.folded(q[0] + .4, 2.5, q[1] - .4, 12.5, y, n, m);
          });
        });
        lathe(u0 + 14, 9, [[0, 88], [5, 88], [5.4, 96], [0, 96]], 16, M.cane, { step: 99 });
      },
      B: function () {
        skirt(0, L);
        /* the wash bay in fluted lime plaster, floor to ceiling, up to the colour bar */
        K.flutes(2, CBAR[0] - 6, 3.8, H - .4, 0, { pitch: 3.2, depth: .9, gap: .2, m: M.paint });
        /* over the island: a pill of backlit onyx in a brass frame, the room's glow */
        var oc = (ISL[1] + ISL[3]) / 2, oy = 84, oa = 20, ob = 32;
        pillFill(oa, ob, function (p) { return [oc + p[0], oy + p[1], 1.7]; }, M.onyx, [0, 0, 1], 56);
        pillSide(oa + 1.3, ob + 1.3, 0, 2.3, function (p, h) { return [oc + p[0], oy + p[1], h]; }, M.brushed, 56);
        tube(function (s) { var e = pillPt(s, oa + .65, ob + .65); return [oc + e[0], oy + e[1], 2.3]; }, .65, 72, 8, M.brushed);
        /* brass sconces either side, at the height of a seated client's eye */
        [ISL[1] - 14, ISL[3] + 14].forEach(function (u) { K.sconce(u, 64); });
        /* the colour bar: coral drawers, a white top, a rack of colour tubes on show, a strip of light over it */
        var u0 = CBAR[0], u1 = CBAR[1], k;
        box(u0 + .8, 0, 0, u1 - .8, 4, 21.4, M.black, 60, 'zY');
        rbox(u0, 4, 0, u1, 34.6, 23, .3, M.feature, 12);
        K.fronts(u0 + .5, u1 - .5, 4.6, 34.2, 23, 4, 'plain', M.feature, { handleM: M.brushed });
        rbox(u0 - .4, 34.6, -.2, u1 + .4, 36, 24.4, .3, M.stone, 30);
        plane([u0, 36, .3], [u1 - u0, 0, 0], [0, 44, 0], M.joinery, 12);
        [u0, u1 - 1.2].forEach(function (u) { box(u, 36, 0, u + 1.2, 80, 8.4, M.joinery, 12, 'z'); });
        box(u0, 78.6, 0, u1, 80, 8.4, M.joinery, 12, 'z');
        plane([u0 + 1.4, 78.5, 6.6], [u1 - u0 - 2.8, 0, 0], [0, 0, 1.2], M.led, 30);
        var TONES = [[M.linen, M.cane, M.wood, M.bark, M.black], [M.ceramic, M.pot, M.feature, M.bark, M.wood], [M.cane, M.pot, M.sanitary, M.drape, M.black], [M.linen, M.ceramic, M.cane, M.wood, M.bark]];
        [47, 59, 71].forEach(function (y, r) {
          box(u0 + 1.2, y - 1, 0, u1 - 1.2, y, 7.4, M.joinery, 30, 'z');
          var n = Math.floor((u1 - u0 - 5) / 1.55);
          for (k = 0; k < n; k++) {
            var u = u0 + 3.2 + k * 1.55, tm = TONES[r][Math.min(4, Math.floor(k / n * 5))];
            box(u - .58, y, 2.6, u + .58, y + 5.6, 3.76, M.brushed, 12, 'y');
            box(u - .5, y + 5.6, 2.66, u + .5, y + 6.6, 3.7, M.trim, 12, 'y');
            plane([u - .58, y + 1.6, 3.79], [1.16, 0, 0], [0, 2.6, 0], tm, 12);
          }
        });
        /* the mixing counter: bowls and brushes, a scale, foils, gloves, a timer */
        var y = 36;
        [[u0 + 14, M.black], [u0 + 22, M.sanitary], [u0 + 30, M.trim]].forEach(function (q, i) {
          lathe(q[0], 12 + (i % 2) * 2.5, [[0, y], [2, y], [3.6, y + 1], [3.9, y + 2.6], [3.6, y + 2.6], [3.2, y + 1.2], [0, y + .9]], 16, q[1], { step: 99 });
          tube(function (s) { return [q[0] - 1 + 6 * s, y + 2.2 + .5 * s, 12 + (i % 2) * 2.5 + 1 * s]; }, .22, 2, 5, M.black);
        });
        rbox(u0 + 38, y, 8, u0 + 46, y + 1, 16, .3, M.trim, 4); plane([u0 + 39.5, y + 1.02, 9.5], [0, 0, 3], [3.5, 0, 0], M.screen, 6);
        for (k = 0; k < 6; k++) box(u0 + 50, y + k * .12, 6, u0 + 58, y + k * .12 + .1, 15, M.brushed, 12, 'y');
        rbox(u0 + 61, y, 6, u0 + 67, y + 3.2, 14, .3, M.sanitary, 4);
        K.disc(u0 + 6, 16, y, 1.8, 1.4, M.trim, 14);
        glow(W - 7, 75, (u0 + u1) / 2 - 18, 16, .05, 'B'); glow(W - 7, 75, (u0 + u1) / 2 + 18, 16, .05, 'B');
        /* over the pedicure seats: a slim shelf of polish */
        K.wallShelf(PEDI[0] + 6, PEDI[1] - 6, 62, 4.6, { m: M.joinery, bracketM: M.brushed, th: 1, every: 30 });
        K.reseed(61);
        var POL = [M.pot, M.feature, M.drape, M.ceramic, M.sanitary, M.linen, M.black, M.accent];
        for (var pu = PEDI[0] + 8; pu < PEDI[1] - 8; pu += 1.9) lathe(pu, 2.4, [[0, 62], [.75, 62], [.75, 63.8], [.3, 64.1], [.3, 65.6], [0, 65.6]], 7, POL[Math.floor(rnd() * POL.length)], { step: 99 });
        /* the retail shelves behind the desk: a cupboard, a terrazzo top, open shelves of products, each lit */
        u0 = RETAIL[0]; u1 = RETAIL[1];
        box(u0 + .8, 0, 0, u1 - .8, 4, 12.6, M.black, 60, 'zY');
        rbox(u0, 4, 0, u1, 30, 14, .3, M.joinery, 12);
        K.fronts(u0 + .5, u1 - .5, 4.6, 29.6, 14, 3, 'plain', M.joinery, { handleM: M.brushed });
        rbox(u0 - .3, 30, -.2, u1 + .3, 31.6, 14.6, .3, M.stone, 30);
        plane([u0, 31.6, .3], [u1 - u0, 0, 0], [0, 61, 0], M.joinery, 12);
        [u0, (u0 + u1) / 2 - .6, u1 - 1.2].forEach(function (u) { box(u, 31.6, 0, u + 1.2, 92.6, 12, M.joinery, 12, 'z'); });
        var PROD = [M.pot, M.trim, M.ceramic, M.sanitary, M.trim, M.pot, M.black, M.ceramic];
        [31.6, 47, 62, 77].forEach(function (yy, r) {
          if (r) { box(u0 + 1.2, yy - 1.2, 0, u1 - 1.2, yy, 12, M.joinery, 30, 'z'); plane([u0 + 1.6, yy - 1.26, 9.4], [u1 - u0 - 3.2, 0, 0], [0, 0, 1], M.led, 30); }
          K.reseed(80 + r * 11);
          for (var u = u0 + 4; u < u1 - 3; u += 3.2 + rnd() * 1.4) {
            if (Math.abs(u - (u0 + u1) / 2) < 2.6) continue;
            var q = rnd(), m = PROD[Math.floor(rnd() * PROD.length)];
            if (q < .55) K.liteBottle(u, 6, yy, 6 + rnd() * 3, 1.3 + rnd() * .4, m, 0);
            else if (q < .85) K.liteBottle(u, 6, yy, 3.6 + rnd() * 1.6, 1.6, m, 1);
            else rbox(u - 1.4, yy, 3.6, u + 1.4, yy + 6.5, 8.6, .3, m, 30);
          }
        });
        box(u0, 91.4, 0, u1, 92.6, 12.6, M.joinery, 12, 'z');
        plane([u0 + 1.6, 91.34, 9.6], [u1 - u0 - 3.2, 0, 0], [0, 0, 1], M.led, 30);
        /* a blank slot for the owner's logo over the shelves */
        var um = (u0 + u1) / 2;
        pillFill(6.5, 18, function (p) { return [um + p[1], 106 + p[0], .9]; }, M.trim, [0, 0, 1], 32);
        pillSide(6.5, 18, 0, .9, function (p, h) { return [um + p[1], 106 + p[0], h]; }, M.trim, 32);
        glow(W - 9, 60, um - 14, 18, .05, 'B'); glow(W - 9, 60, um + 14, 18, .05, 'B');
      },
      C: function () {
        skirt(0, ENTRY[0] - 2.2); skirt(ENTRY[1] + 2.2, W);
        /* the glazed entry door: a white aluminium frame, a single leaf, a long pull, a transom over it */
        var u0 = ENTRY[0], u1 = ENTRY[1], f = 2.2, dt = 84;
        plane([u0, 0, .12], [u1 - u0, 0, 0], [0, WTOP, 0], M.daylight, 8);
        var bar = function (ua, ya, ub, yb, d) { box(ua, ya, 0, ub, yb, d || 2.6, M.brushed, 40, 'z'); };
        bar(u0 - f, 0, u0, WTOP + f); bar(u1, 0, u1 + f, WTOP + f); bar(u0, WTOP, u1, WTOP + f); bar(u0, dt, u1, dt + f);
        bar(u0, 0, u0 + 3, dt, 2.2); bar(u1 - 3, 0, u1, dt, 2.2); bar(u0 + 3, 0, u1 - 3, 7, 2.2); bar(u0 + 3, dt - 3, u1 - 3, dt, 2.2);
        tube(function (s) { return [u0 + 6.5, lerp(30, 62, s), 4.6]; }, .55, 2, 8, M.brushed);
        [33, 59].forEach(function (y) { tube(function (s) { return [u0 + 6.5, y, 2.2 + 2.4 * s]; }, .35, 1, 6, M.brushed); });
        /* the window over the sofa: a white frame, a bar across, a sill, a roller blind part way down */
        var w0 = WIN[0], w1 = WIN[1], wm = (w0 + w1) / 2;
        plane([w0, SILL, .12], [w1 - w0, 0, 0], [0, WTOP - SILL, 0], M.daylight, 6);
        [[w0 - f, SILL - f, w1 + f, SILL], [w0 - f, WTOP, w1 + f, WTOP + f], [w0 - f, SILL, w0, WTOP], [w1, SILL, w1 + f, WTOP], [wm - .8, SILL, wm + .8, WTOP]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.4, M.brushed, 8, 'z'); });
        rbox(w0 - 3.4, SILL - f - 1.4, 0, w1 + 3.4, SILL - f, 5, .4, M.trim, 12);
        K.blind(w0 - 1, w1 + 1, WTOP + 5, 84, 'roller', { m: M.linen, tubeM: M.trim });
      },
      D: function () {
        skirt(0, L);
        ST.forEach(function (z, i) {
          var uc = L - z, ym = (MIRY[0] + MIRY[1]) / 2, hb = (MIRY[1] - MIRY[0]) / 2;
          /* the pill mirror's edge: a lit band that throws a halo on the wall round it */
          pillSide(MIRA, hb, .2, MIRD, function (p, h) { return [uc + p[0], ym + p[1], h]; }, M.led, 40);
          /* a thin bronze frame round the glass, standing off the lit edge */
          tube(function (s) { var e = pillPt(s, MIRA + .5, hb + .5); return [uc + e[0], ym + e[1], MIRD + .15]; }, .5, 64, 6, M.brushed);
          /* the terrazzo shelf, its chips, a power and tool slot under its end, a ring for the dryer */
          box(uc - 15, 30.2, 0, uc + 15, 32, 10, M.tile, 4, 'z');
          chips([uc - 15, 32, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], 30, 10, { r: [.35, 1.1], cover: .3, seed: 40 + i });
          chips([uc - 15, 30.2, 10], [1, 0, 0], [0, 1, 0], [0, 0, 1], 30, 1.8, { r: [.3, .7], cover: .3, seed: 50 + i });
          box(uc + 7, 21.5, 0, uc + 14, 28.5, 2.4, M.trim, 12, 'z');
          [uc + 9, uc + 12].forEach(function (u) { rbox(u - .9, 23, 2.4, u + .9, 25.8, 2.7, .3, M.black, 6); });
          box(uc + 15, 30.6, 4.4, uc + 16.6, 31.6, 5.6, M.brushed, 12);
          tube(function (s) { var an = 2 * PI * s; return [uc + 18.4 + 1.8 * Math.cos(an), 31.1, 5 + 1.8 * Math.sin(an)]; }, .28, 16, 5, M.brushed);
          if (i % 3 !== 1) {                                    // a dryer standing in the ring, nozzle down
            lathe(uc + 18.4, 5, [[0, 24.8], [1.1, 24.8], [1.6, 27], [1.7, 32.4], [1.3, 33.2], [0, 33.4]], 12, i % 2 ? M.trim : M.black, { step: 99 });
            tube(function (s) { return [uc + 18.4 + 1.4 + 5 * s, 31.4 - 2.4 * s, 5]; }, .7, 2, 7, i % 2 ? M.trim : M.black);
          }
          /* on the shelf: a spray, a brush, a comb, sometimes a cup */
          K.reseed(30 + i * 3);
          lathe(uc - 11, 5, [[0, 32], [1.2, 32], [1.2, 37], [.5, 37.6], [.5, 38.8], [0, 38.8]], 10, i % 2 ? M.sanitary : M.trim, { step: 99 });
          rbox(uc - 11.6, 38.4, 4.6, uc - 10.4, 39.6, 6.6, .2, M.black, 4);
          rbox(uc - 6, 32, 5.5, uc + 2, 33.6, 7.6, .5, M.black, 4);
          box(uc + 3, 32, 2.6, uc + 10, 32.25, 3.6, M.black, 12, 'y');
          if (i % 2 === 0) K.cupSaucer(uc + 8, 6.6, 32, M.trim);
          glow(2.5, ym, z, 30, .055, 'D');
        });
      }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); DET[k](); }, { skirt: { A: [], B: [], C: [], D: [] }, cornice: false, step: 4 });

    /* the six mirrors, on wall D: a change of group drops the wall's own axes, so they are stood on it again */
    inGroup('mirror', function () {
      K.within(K.wallFrame(WALLS.D), function () {
        ST.forEach(function (z) {
          var uc = L - z, ym = (MIRY[0] + MIRY[1]) / 2;
          pillFill(MIRA, (MIRY[1] - MIRY[0]) / 2, function (p) { return [uc + p[0], ym + p[1], MIRD]; }, M.mirror, [0, 0, 1], 40);
        });
      });
    });

    /* ================= the floor ================= */
    K.floor(W, L, 4);

    /* ================= the furniture ================= */
    group('furn');
    piece('wash-island'); island();
    BAS.forEach(function (z, i) {
      piece('wash-chair'); put(ISL[0] - 1, z, -1, 0, washChair);
      { piece('towel', 'none'); K.folded(ISL[0] - 32, z - 6, ISL[0] - 22, z + 6, 19.9, 1, M.drape); }
    });
    ST.forEach(function (z) {
      piece('styling-chair', 'round'); put(CHX, z, -1, 0, stylingChair);
      piece('footrest'); put(13, z, -1, 0, footrest);
    });
    piece('trolley', 'round'); trolley(12, (ST[2] + ST[3]) / 2 - 2);
    piece('stool', 'round'); put(14, (ST[4] + ST[5]) / 2, 1, 0, stool);
    PEDI.forEach(function (z) {
      piece('pedicure-seat'); put(W - 1.5, z, -1, 0, pedicure);
      piece('stool', 'round'); put(147, z + 4, 1, 0, stool);
    });
    piece('reception-desk', 'round'); desk(DESK[0], DESK[1]);
    piece('stool', 'round'); put(188, DESK[1] + 6, -1, 0, stool);
    piece('sofa'); put(SOFA[0], SOFA[1], 0, -1, sofa);
    /* by the sofa: a small round table with magazines and a plant */
    piece('side-table', 'round');
    lathe(91, 418, [[0, 0], [5, 0], [5.2, .6], [1.2, 1.4], [1.2, 19], [7.5, 19.2], [7.5, 20.4], [0, 20.6]], 20, M.trim, { step: 99 });
    piece('table-things', 'none');
    box(87, 20.6, 414, 95, 21.2, 425, M.feature, 12, 'y'); box(87.6, 21.2, 413.4, 95.4, 21.6, 424, M.linen, 12, 'y');
    piece('plant', 'round'); K.vase(142, 13, 0, 21, 8.5, M.stone, 0); K.leafFine = true; K.reseed(31); K.stems(142, 13, 20.5, 50, 7);
    /* past the island's south end: a tall oxblood vessel of branches against the fluting */
    piece('plant', 'round'); K.vase(201, 199, 0, 27, 8.4, M.pot, 1); K.reseed(47); K.stems(201, 199, 26.5, 52, 8);
    K.leafFine = false;

    /* ================= the ceiling, the raft over the wash bay, the lamps ================= */
    group('furn'); piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN, []);
    /* a pill-shaped raft over the wash bay, lit from its top onto the ceiling, three small downlights under it */
    var RC = [(ISL[0] + ISL[2]) / 2 - 4, (ISL[1] + ISL[3]) / 2], ry = H - 13, rf = function (p, y) { return [RC[0] + p[0], y, RC[1] + p[1]]; };
    pillSide(27, 82, ry - 2.2, ry, rf, M.trim, 64);
    pillFill(27, 82, function (p) { return rf(p, ry - 2.2); }, M.trim, [0, -1, 0], 64);
    pillFill(27, 82, function (p) { return rf(p, ry); }, M.trim, [0, 1, 0], 64);
    pillFill(24.5, 79.5, function (p) { return rf(p, ry + .06); }, M.led, [0, 1, 0], 64);
    pillSide(27, 82, ry, ry + 1.4, rf, M.trim, 64);
    [[-14, -60], [14, -60], [-14, 60], [14, 60]].forEach(function (q) { K.rodY(RC[0] + q[0], RC[1] + q[1], ry, H, .15, M.brushed, 4); });
    BAS.forEach(function (z) { ringDown(BASX - 4, z, 0, 1.1, ry - 2.3, M.downlight); ringDown(BASX - 4, z, 1.1, 1.9, ry - 2.25, M.brushed); glow(BASX - 4, ry - 3, z, 6, .2, 'ceil'); });
    [-55, 0, 55].forEach(function (dz) { glow(RC[0], H - 3, RC[1] + dz, 36, .05, 'ceil'); });
    group('furn'); piece('light', 'none');
    capsule(DESK[0], DESK[1] - 14, 46, M.brushed); capsule(DESK[0], DESK[1] + 14, 50, M.brushed);
    /* a rhythm of alabaster capsules down the aisle, in place of a strip */
    AISLE.forEach(function (z) { capsule(90, z, 44, M.brushed); });
    DOWN.forEach(function (p) { glow(p[0], H - .5, p[1], 5, .3, 'ceil'); });
    /* the finish: spots for the lamps, lines for the strips, shade under what stands, the big blocks */
    DOWN.forEach(function (p) { spot(p[0], H - 1, p[1], 1300); });
    BAS.forEach(function (z) { spot(BASX - 4, ry - 3, z, 900); });
    AISLE.concat([DESK[1] - 14, DESK[1] + 14]).forEach(function (z, i) { spot(i < AISLE.length ? 90 : DESK[0], H - 40, z, 700, .25, .7); });
    ST.forEach(function (z) { line([5, 42, z], [5, 86, z], 14); });
    line([ISL[0] - 4.5, 5, ISL[1] + 4], [ISL[0] - 4.5, 5, ISL[3] - 4], 22); line([ISL[2] + 4.5, 5, ISL[1] + 4], [ISL[2] + 4.5, 5, ISL[3] - 4], 14);
    line([ISL[0] + 4, 5, ISL[3] + 4.5], [ISL[2] - 4, 5, ISL[3] + 4.5], 14);
    line([RC[0], ry + 5, RC[1] - 70], [RC[0], ry + 5, RC[1] + 70], 20);
    line([W - 10, 74, CBAR[0] + 4], [W - 10, 74, CBAR[1] - 4], 16);
    /* the sconces either side of the island, and the onyx between them */
    [ISL[1] - 14, ISL[3] + 14].forEach(function (z) { spot(W - 5.2, 66, z, 420, .1, .5); glow(W - 6, 64, z, 10, .3); });
    glow(W - 3, 84, (ISL[1] + ISL[3]) / 2, 46, .05);
    [42, 57, 72, 87].forEach(function (y) { line([W - 16, y, RETAIL[0] + 4], [W - 16, y, RETAIL[1] - 4], 8); });
    ST.forEach(function (z) { foot(CHX, z, 13); foot(13, z, 6, .25); });
    BAS.forEach(function (z) { foot(ISL[0] - 25, z, 12); });
    PEDI.forEach(function (z) { foot(W - 15, z, 16); foot(147, z + 4, 8, .25); });
    foot(SOFA[0], SOFA[1] - 16, 30, .3); foot(91, 418, 8); foot(DESK[0], DESK[1], 22, .3); foot(188, DESK[1] + 6, 8, .25); foot(12, (ST[2] + ST[3]) / 2 - 2, 8, .25);
    BX.push([[ISL[0], IFOOT, ISL[1]], [ISL[2], ITOP, ISL[3]]], [[DESK[0] - 12, 0, DESK[1] - 30], [DESK[0] + 12, 40, DESK[1] + 30]],
      [[W - 24, 0, CBAR[0]], [W, 36, CBAR[1]]], [[W - 14, 0, RETAIL[0]], [W, 92, RETAIL[1]]], [[SOFA[0] - 39, 0, SOFA[1] - 31], [SOFA[0] + 39, 31, SOFA[1]]],
      [[NICHE[0], 0, 0], [NICHE[1], 88, 16]]);
    PEDI.forEach(function (z) { BX.push([[W - 50, 0, z - 14], [W - 1.5, 14, z + 14]]); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR,
      finish: { art: 0, sun: .6, sunDir: [.18, -.62, -.76], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP, nightFill: .04 } };
  }

  var MX = MIRD, MZ = [ST[ST.length - 1] - MIRA, ST[0] + MIRA];
  var MIRROR = { p: [MX, 64, 216], n: [1, 0, 0], gap: 6, wall: 'D', pts: [[MX, MIRY[0], MZ[0]], [MX, MIRY[0], MZ[1]], [MX, MIRY[1], MZ[0]], [MX, MIRY[1], MZ[1]], [MX, 64, 216]] };
  var spec = {
    id: 'salon', name: 'Salon', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: WIN, kind: 'window', y: [SILL, WTOP], cols: 2 }, { wall: 'C', u: ENTRY, kind: 'door' },
      { wall: 'A', u: TREAT, kind: 'door' }, { wall: 'A', u: STAFF, kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.3, 2.4, 2.6], onyx: [2.4, 1.7, .9] },
    softboxes: [
      [[.4, .41, .44], [W - WIN[1], 10, L - 6], [WIN[1] - ENTRY[0], 0, 0], [0, WTOP - 10, 0], [0, 0, -1]],
      [[.1, .1, .104], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]],
      [[1.1, 1.03, .9], [W - WIN[1] + 4, SILL + .5, L - 7], [WIN[1] - WIN[0] - 8, 0, 0], [0, WTOP - SILL - 20, 0], [.18, -.62, -.76], 80]
    ],
    view: {
      exposure: 1.45, balance: [1.0, .99, .975],
      start: { yaw: 142, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [122, 236], look: [177.9, 38, 153.1],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR,
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Salon', title: 'Salon', single: true,
    blurb: 'An 18 by 36 ft salon with six styling chairs, finished as one design: a three-basin wash island cast in cream terrazzo with oxblood, black and brass chips under a pill of backlit onyx, fluted chocolate lime plaster, oxblood velvet wash loungers, cognac leather styling chairs at bronze-framed pill mirrors, and a honed travertine floor.',
    strip: [['paint', 1.2], ['terrazzo', 1], ['oxblood', .8], ['seats', .8], ['floor', 1]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Chocolate lime plaster, fluted floor to ceiling in the wash bay and between the back doors; the ceiling, the raft and the casings warm ivory', opts: [['chocolate', 'Chocolate lime plaster', ['#4a2b22', '#c9b393'], { paint: '#4a2b22', trim: '#c9b393' }]] },
      { id: 'terrazzo', name: 'Terrazzo', note: 'The wash island, the mirror shelves and the desk top: oxblood, black and brass chips on a cream ground', opts: [['cream', 'Cream terrazzo, oxblood and brass', ['#d6c8b1', '#6d1f25'], { tile: '#d6c8b1', tileA: [4, [997, 997, 0, 0], '#8e7c6b'] }]] },
      { id: 'oxblood', name: 'Oxblood', note: 'Chips, the colour bar lacquer, the pedicure velvet, the towels', opts: [['oxblood', 'Oxblood', '#5e1a20', { pot: '#6d1f25', feature: '#561a1f', featureGrain: 0, accent: '#5a1a20', drape: '#5e1a20' }]] },
      { id: 'cream', name: 'Cream', note: 'Chips and the towels; the sofa in oat bouclé', opts: [['cream', 'Cream and oat', '#e7dcc8', { ceramic: '#e7dcc8', fabric: '#b49d80', linen: '#eee5d5' }]] },
      { id: 'floor', name: 'Floor', note: 'Honed travertine in large slabs with a soft vein', opts: [['travertine', 'Honed travertine', ['#cdb99d', '#a0866b'], { floor: '#cdb99d', floorB: '#a0866b', floorKind: 0 }]] },
      { id: 'seats', name: 'Leather', note: 'The styling chairs and the stools: cognac leather on bronze (the wash loungers are oxblood velvet)', opts: [['cognac', 'Cognac leather', '#5a3320', { sofa: '#5a3320', sheen: .35, gloss: .55 }]] },
      { id: 'joinery', name: 'Joinery', note: 'The desk, the shelves, the niche and the pedicure plinths', opts: [['walnut', 'Walnut', '#5b3a27', { joinery: '#5b3a27', joineryGrain: 1 }]] },
      { id: 'wood', name: 'Doors', note: 'The treatment room and staff doors: panelled, in a chocolate lacquer a shade deeper than the walls', opts: [['chocolate', 'Chocolate lacquer', '#35201a', { wood: '#35201a', woodGrain: 0 }]] },
      { id: 'stone', name: 'Counter tops', note: 'Cream marble with a bold vein', opts: [['marble', 'Cream marble', ['#ece3d4', '#9c8269'], { stone: '#ece3d4', vein: '#9c8269' }]] },
      { id: 'fittings', name: 'Metal', note: 'Bronze: mirror frames, taps, chair bases, pulls, frames', opts: [['bronze', 'Bronze', '#8c6a3f', { metal: [.42, .3, .16], rough: 1.6, brushed: '#8c6a3f' }]] },
      { id: 'light', name: 'Lamp light', note: 'Soft white by day; warm at night', opts: [['neutral', 'Soft white', '#fff1dc', { light: 'neutral' }]] }
    ],
    looks: [
      { id: 'terrazzo', name: 'Terrazzo splash', line: 'A cream terrazzo wash island with oxblood, black and brass chips under backlit onyx, fluted chocolate lime plaster, oxblood velvet, cognac leather and honed travertine',
        set: { paint: 'chocolate', terrazzo: 'cream', oxblood: 'oxblood', cream: 'cream', floor: 'travertine', seats: 'cognac', joinery: 'walnut', wood: 'chocolate', stone: 'marble', fittings: 'bronze', light: 'neutral' },
        extra: { sanitary: '#121010', cane: '#c4a27a', bark: '#3b2a20', black: '#161413', onyx: '#efd8ae', art: ['#b4825f', '#5e1a20', '#e7dcc8'], glaze: .8,
          mix: [1.2, .3, .45], accentLight: 'warm',
          night: { day: .01, lamps: .85, accent: 2.3, light: 'warm', accentLight: 'warm', exposure: 1 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.salon = spec; }
})(this);
