/* The coffee shop (22 ft by 28 ft, 11 ft ceiling, about fourteen seats): one finished design, "Chocolate & cream".
   Walls in glossy chocolate lacquer panels under a reeded cream plaster band that runs round the top of the room.
   Facing the door, the hero: a long curved counter with a figured walnut front and a cream travertine top, a
   chrome espresso machine on it with three group heads, a grinder, a stack of cups and a glass pastry dome, and
   five big opal globes on thin chrome rods hanging from a curved reeded bulkhead that follows the counter. Behind
   it a walnut back counter and two lit shelves of cream cups and jars in threes. Down the west wall a long cream
   bouclé banquette with a channel-tufted back, three tulip tables with burgundy marble tops, chrome and cognac
   leather chairs, and one large arched mirror in a thin chrome frame between two opal sconces. Down the east
   wall two tall windows with deep travertine ledges, a table at each, an olive tree in a chocolate glazed
   planter by the counter's end. The floor a cream and chocolate checker of large honed stone laid on the
   diagonal. Every piece is this room's own: built in this file.
   After any change run:  node tools/bake.js cafe 600 cocoa
   World: x west to east, z from the north wall (0) to the shopfront.
   (The three looks this replaced are in parked/room-cafe-three-looks.js.) */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 264, L = 336, H = 132;
  var STYLES = ['cocoa'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the back wall: back counter, shelves, a jib door (u = x, d = z)
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the windows (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the banquette and the mirror (u = L - z, d = x)
  };
  var BAND = 106;                                                      // the reeded plaster band: from here to the ceiling
  var SILL = 34, WT = 98, WIN = [[128, 184], [232, 288]];              // the east windows (u = z)
  var DOOR = [120, 168], SHOP = [16, 248];                             // the shopfront and its door, by x
  var STAFF = [8, 42];                                                 // the jib door in the back wall, by x
  var ARC = { cx: 132, cz: -220, R: 300, Lh: 76, a: 14, h: 40 };       // the counter: its arc, half its straight run, half its depth, its top
  var MA = -3;                                                         // the machine stands this far back from the counter's middle line
  var BACK = [50, 214], BD = 23, BH = 37.5, SHELF = [58, 76];          // the back counter, by x; its depth and top; the two shelves
  var BQ = [120, 300], BQD = 24;                                       // the banquette, by z; its depth
  var BT = [150, 210, 270], BTX = 42;                                  // the tables at the banquette
  var MID = [176, 222], EAST = [[226, 156], [226, 260]];               // the other tables
  var TREE = [240, 92];
  var MIR = { z: 210, y0: 44, y1: 100, a: 24, d: 1.4 };                // the arched mirror on wall D
  var GLOBES = [-64, -32, 0, 32, 64], GY = 82, GR = 8.5;               // the globes, along the counter's arc; their middle, radius
  var DOWNS = [[BTX + 4, 150], [BTX + 4, 270], [MID[0], MID[1]], [EAST[0][0], EAST[0][1]], [EAST[1][0], EAST[1][1]], [96, 300], [190, 300], [132, 196]];

  function make(K) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, range = K.range,
        piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, rnd = K.rnd;
    var glows = [];
    K.finer();                                           // chamfered edges, round things at 32 sides
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    var onWall = function (k, fn) { K.within(K.wallFrame(WALLS[k]), fn); };

    /* ================= shapes ================= */
    /* the counter's arc: a point `ac` out from its middle line (+ to the room), `al` along it, at height y */
    function arcP(ac, al, y) { var th = al / ARC.R, r = ARC.R + ac; return [ARC.cx + r * Math.sin(th), y, ARC.cz + r * Math.cos(th)]; }
    function arcDir(al) { var th = al / ARC.R; return [Math.sin(th), Math.cos(th)]; }
    /* a point round a pill (half width a across, half length b along), s from 0 to 1 round it: [across, along] */
    function pillPt(s, a, b) {
      var st = 2 * (b - a), arc = PI * a, t = s * (2 * st + 2 * arc), q;
      if (t < st) return [a, -(b - a) + t];
      t -= st; if (t < arc) { q = t / a; return [a * Math.cos(q), (b - a) + a * Math.sin(q)]; }
      t -= arc; if (t < st) return [-a, (b - a) - t];
      t -= st; q = t / a; return [-a * Math.cos(q), -(b - a) - a * Math.sin(q)];
    }
    var pillOut = function (s, a, b) { var e = pillPt(s, a, b), sp = clamp(e[1], -(b - a), b - a), dx = e[0], dz = e[1] - sp, l = Math.hypot(dx, dz) || 1; return [e, dx / l, dz / l]; };
    var bentOut = function (s, a, b, y) { var q = pillOut(s, a, b), p0 = arcP(q[0][0], q[0][1], y), p1 = arcP(q[0][0] + q[1] * .1, q[0][1] + q[2] * .1, y); return [p1[0] - p0[0], 0, p1[2] - p0[2]]; };
    /* the side of the bent pill from h0 to h1; s0..s1 a part of the way round */
    function bentSide(a, b, h0, h1, m, seg, s0, s1, rows) {
      var S = range(seg).map(function (v) { return lerp(s0 || 0, s1 === undefined ? 1 : s1, v); });
      surf(S, range(rows || 1), function (s, t) { var e = pillPt(s, a, b); return arcP(e[0], e[1], lerp(h0, h1, t)); }, m, { out: function (p, s) { return bentOut(s, a, b, 0); } });
    }
    /* the bent pill filled flat at y, facing up or down */
    function bentFill(a, b, y, m, up, seg) {
      surf(range(seg || 96), range(3), function (s, t) { var e = pillPt(s, a, b), sp = clamp(e[1], -(b - a), b - a); return arcP(e[0] * t, lerp(sp, e[1], t), y); }, m, { n: function () { return [0, up ? 1 : -1, 0]; } });
    }
    /* a ring under the bent pill (a lit toe line): from a0 to a1 across, at y, facing down */
    function bentRing(a0, a1, b0, b1, y, m, seg) {
      surf(range(seg || 96), [0, 1], function (s, t) { var e0 = pillPt(s, a0, b0), e1 = pillPt(s, a1, b1); return arcP(lerp(e0[0], e1[0], t), lerp(e0[1], e1[1], t), y); }, m, { n: function () { return [0, -1, 0]; } });
    }
    /* reeds: a half-round rib every `pitch` along u, `dep` proud */
    var reed = function (u, pitch, dep) { var f = u / pitch - Math.floor(u / pitch), x = 2 * f - 1; return dep * Math.sqrt(Math.max(0, 1 - x * x)); };
    /* the side of the bent pill in reeds, from h0 to h1 */
    function bentReeds(a, b, h0, h1, m, pitch, dep) {
      var P = 4 * (b - a) + 2 * PI * a, n = Math.ceil(P / pitch) * 6;
      surf(range(n), [0, 1], function (s, t) {
        var q = pillOut(s, a, b), r = reed(s * P, pitch, dep);
        return arcP(q[0][0] + q[1] * r, q[0][1] + q[2] * r, lerp(h0, h1, t));
      }, m, { out: function (p, s) { return bentOut(s, a, b, 0); } });
    }
    /* an arch (half width a, its straight sides h tall from 0, a half round on top), s from 0 to 1 round it */
    function archPt(s, a, h) {
      var P = 2 * h + PI * a + 2 * a, t = s * P;
      if (t < h) return [-a, t];
      t -= h; if (t < PI * a) { var q = PI - t / a; return [a * Math.cos(q), h + a * Math.sin(q)]; }
      t -= PI * a; if (t < h) return [a, h - t];
      t -= h; return [a - t, 0];
    }
    /* a smooth path through points (Catmull-Rom), s from 0 to 1 */
    function path(P) {
      return function (s) {
        var n = P.length - 1, f = clamp(s, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
        var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)], k2 = k * k, k3 = k2 * k;
        return [0, 1, 2].map(function (c) { return .5 * (2 * p1[c] + (p2[c] - p0[c]) * k + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * k2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * k3); });
      };
    }
    /* a sphere as a lathe (bottom at the axis, out, up to the top at the axis) */
    function ball(x, y, z, r, m, seg) {
      var P = [];
      for (var k = 0; k <= 20; k++) { var an = -PI / 2 + PI * k / 20; P.push([r * Math.cos(an), y + r * Math.sin(an)]); }
      P[0][0] = 0; P[20][0] = 0;
      lathe(x, z, P, seg || 32, m, { step: 99 });
    }

    /* ================= the floor: cream and chocolate honed stone, 28 in squares laid on the diagonal ================= */
    /* A 4 in grid in which every cell a joint crosses is cut along its diagonal, so the joints are exact; runs of
       cells inside one stone are drawn as one strip. */
    function diamondFloor() {
      group('floor'); piece('floor', 'none');
      var s = 4, P = 40, X0 = 12, up = function () { return [0, 1, 0]; };
      var colour = function (x, z) { var a = Math.floor((x - X0 + z) / P), b = Math.floor((x - X0 - z) / P); return ((a + b) % 2 + 2) % 2 ? M.floor : M.tile2; };   // the dark stone: a honed, softly clouded brown
      var md = function (v) { return ((v % P) + P) % P === 0; };
      var tri = function (A, B, C) {
        var u = [B[0] - A[0], B[2] - A[2]], v = [C[0] - A[0], C[2] - A[2]];
        if (u[1] * v[0] - u[0] * v[1] < 0) { var T = B; B = C; C = T; }
        var m = colour((A[0] + B[0] + C[0]) / 3, (A[2] + B[2] + C[2]) / 3);
        surf([0, 1], [0, 1], function (ss, t) { return ss ? (t ? C : B) : (t ? C : A); }, m, { n: up });
      };
      for (var z = 0; z < L; z += s) {
        var run = null;
        var flush = function () {
          if (!run) return;
          var r = run, n = (r[1] - r[0]) / s;
          surf(range(n), [0, 1], function (ss, t) { return [lerp(r[0], r[1], ss), 0, t ? z : z + s]; }, colour((r[0] + r[1]) / 2, z + s / 2), { n: up });
          run = null;
        };
        for (var x = 0; x < W; x += s) {
          var anti = md(x + z + s - X0), main = md(x - z - X0);
          if (anti || main) {
            flush();
            var a = [x, 0, z], b = [x + s, 0, z], c = [x + s, 0, z + s], d = [x, 0, z + s];
            if (anti) { tri(a, b, d); tri(b, c, d); } else { tri(a, b, c); tri(a, c, d); }
          } else if (run) run[1] = x + s; else run = [x, x + s];
        }
        flush();
      }
    }

    /* ================= this room's own pieces ================= */
    /* the counter: a long curved body in two tones of figured walnut on a dark recessed plinth with a lit toe,
       a thin chrome line under a cream travertine top with a rounded edge */
    function counter() {
      var a = ARC.a, b = ARC.Lh + a, h = ARC.h, P = 4 * (b - a) + 2 * PI * a, n = Math.round(P / 12.25);
      bentSide(a - 2.2, b - 2.2, 0, 4.2, M.black, 96);
      bentRing(a - 2, a - .4, b - 2, b - .4, 3.9, M.led, 96);
      for (var i = 0; i < n; i++) bentSide(a, b, 4, h - 1.8, i % 2 ? M.joinery : M.wood, 4, i / n, (i + 1) / n, 8);
      bentRing(a - 2.2, a, b - 2.2, b, 4, M.black, 96);
      bentSide(a + .15, b + .15, h - 2.8, h - 2.2, M.metal, 120);
      bentSide(a + 1.5, b + 1.5, h - 1.8, h, M.stone, 120, 0, 1, 2);
      bentRing(a - .5, a + 1.5, b - .5, b + 1.5, h - 1.8, M.stone, 96);
      bentFill(a + 1.5, b + 1.5, h, M.stone, true, 120);
    }
    /* the espresso machine: three groups, brushed steel with walnut cheeks, polished chrome trim, cups on top
       (own frame: centred, its working side to +z, standing at y) */
    function machine(y) {
      var b = M.brushed, c = M.metal, w = 18;
      [[-15, -8], [15, -8], [-15, 6.5], [15, 6.5]].forEach(function (q) { lathe(q[0], q[1], [[0, y], [1.4, y], [1.1, y + 1.4], [0, y + 1.4]], 16, c, { step: 99 }); });
      rbox(-w, y + 1.4, -10, w, y + 5.6, 8, .8, b, 6);
      rbox(-w, y + 5.4, -10, w, y + 20, -.6, 1.2, b, 6);
      rbox(-w, y + 12.6, -1.6, w, y + 20, 8.8, 1.4, b, 6);
      [-1, 1].forEach(function (sd) { rbox(sd < 0 ? -w - 1.2 : w - .2, y + 1.2, -10.4, sd < 0 ? -w + .2 : w + 1.2, y + 20.4, 9, .5, M.wood, 6); });
      rbox(-w + .6, y + 20, -9.6, w - .6, y + 20.6, 8.2, .25, c, 6);
      box(-w + 1, y + 17.4, 8.8, w - 1, y + 18.2, 9.1, c, 12);
      box(-w + 1, y + 13.2, 8.8, w - 1, y + 13.7, 9.1, c, 12);
      /* the cup rail round the top and cups upside down on it */
      var RX = 15.5, R0 = -7.6, R1 = 6.4, per = 4 * RX + 2 * (R1 - R0);
      tube(function (s) { var t = s * per; if (t < 2 * RX) return [-RX + t, y + 23, R1]; t -= 2 * RX; if (t < R1 - R0) return [RX, y + 23, R1 - t]; t -= R1 - R0; if (t < 2 * RX) return [RX - t, y + 23, R0]; t -= 2 * RX; return [-RX, y + 23, R0 + t]; }, .28, 64, 6, c);
      [[-15.5, -7.6], [15.5, -7.6], [-15.5, 6.4], [15.5, 6.4]].forEach(function (q) { K.rodY(q[0], q[1], y + 20.6, y + 23, .28, c, 6); });
      [[-10, -3.6], [-5.5, 1.8], [-1, -3.4], [4, 2], [9, -3.2], [12.6, 2.2]].forEach(function (q) { lathe(q[0], q[1], [[0, y + 20.6], [1.6, y + 20.6], [1.25, y + 23], [0, y + 23]], 16, M.ceramic, { step: 99 }); });
      /* two gauges in chrome bezels on the front */
      [-6, 6].forEach(function (x) {
        K.nest(K.frameOf([x, y + 15.9, 8.8], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () {
          lathe(0, 0, [[0, 0], [1.9, 0], [1.9, .45], [1.55, .55], [0, .55]], 24, c, { step: 99 });
          lathe(0, 0, [[0, .5], [1.5, .5], [1.5, .58], [0, .58]], 24, M.ceramic, { step: 99 });
        });
      });
      /* the three group heads, each with a portafilter and a walnut handle */
      [-11, 0, 11].forEach(function (x) {
        lathe(x, 4.4, [[0, y + 10.4], [2.4, y + 10.4], [2.7, y + 11.2], [2.7, y + 12.7], [0, y + 12.7]], 24, c, { step: 99 });
        lathe(x, 4.4, [[0, y + 8.6], [2.1, y + 8.6], [2.45, y + 10.4], [0, y + 10.4]], 24, c, { step: 99 });
        K.rodY(x, 4.4, y + 7.6, y + 8.7, .35, c, 6);
        tube(function (s) { return [x, y + 9.4 - 1 * s, lerp(6.6, 12.4, s)]; }, .5, 2, 8, c);
        tube(function (s) { return [x, y + 8.4 - .9 * s, lerp(12.2, 17, s)]; }, function (s) { return .72 + .12 * Math.sin(PI * s); }, 4, 10, M.wood);
        rbox(x - .5, y + 12.6, 7.4, x + .5, y + 13.4, 9.6, .25, M.black, 6);
      });
      /* the drip tray and its grate */
      rbox(-16, y + 5.4, 1.6, 16, y + 6.4, 9.6, .35, c, 6);
      for (var k = 0; k < 6; k++) K.rodX(-15.4, 15.4, y + 6.55, 2.6 + k * 1.3, .16, c, 4);
      /* two steam wands with knobs */
      [-1, 1].forEach(function (sd) {
        tube(function (s) { return [sd * lerp(w - 2.6, w - 1.8, s), y + 13 - 7.4 * s * s, lerp(8.6, 11.4, s)]; }, .34, 6, 6, c);
        lathe(sd * (w - 2.6), 7.4, [[0, y + 20.6], [.9, y + 20.6], [.9, y + 21.6], [0, y + 21.8]], 12, M.black, { step: 99 });
      });
    }
    /* the grinder: brushed steel, a dark spout, a glass hopper of beans (own frame, facing +z, at y) */
    function grinder(y) {
      rbox(-4.2, y, -5.4, 4.2, y + 1.4, 6.4, .5, M.brushed, 6);
      rbox(-3.4, y + 1.4, -5.4, 3.4, y + 15.4, 1.6, 1, M.brushed, 6);
      rbox(-3.6, y + 1.4, -5.6, -3.1, y + 15.2, 1.8, .2, M.wood, 6); rbox(3.1, y + 1.4, -5.6, 3.6, y + 15.2, 1.8, .2, M.wood, 6);
      rbox(-1.1, y + 8, 1.4, 1.1, y + 10.2, 3.6, .4, M.black, 6);
      lathe(0, -1.9, [[0, y + 15.4], [3.2, y + 15.4], [3.4, y + 16.6], [1.8, y + 17], [0, y + 17]], 24, M.metal, { step: 99 });
      lathe(0, -1.9, [[0, y + 16.9], [1.7, y + 16.9], [3.7, y + 21.4], [0, y + 22]], 24, M.c3, { step: 99 });
      inGroup('clear', function () { lathe(0, -1.9, [[1.75, y + 16.8], [4.1, y + 23.2], [4.1, y + 23.4]], 24, M.clear, { step: 99 }); });
      lathe(0, -1.9, [[0, y + 23.3], [4.4, y + 23.3], [4.4, y + 23.9], [1.2, y + 24.5], [0, y + 24.7]], 24, M.black, { step: 99 });
      lathe(0, 3.6, [[0, y + 1.4], [1.6, y + 1.4], [1.9, y + 4.6], [1.7, y + 4.6], [1.45, y + 1.8], [0, y + 1.8]], 24, M.brushed, { step: 99 });
    }
    /* a glass dome on a cream cake stand, croissants and small chocolate cakes under it (at x, z, standing at y) */
    function pastryDome(x, z, y) {
      lathe(x, z, [[0, y], [3.4, y], [3.6, y + .5], [1.1, y + 1.3], [.9, y + 4], [6.6, y + 4.3], [7.2, y + 4.9], [0, y + 5]], 32, M.ceramic, { step: 99 });
      var top = y + 5;
      [[-2.6, -2, .4], [2.4, -2.6, 2.2], [0, 2.8, -.6]].forEach(function (q, i) {
        var cx = x + q[0], cz = z + q[1], an = q[2];
        tube(function (s) { var t = (s - .5) * 2.4; return [cx + 2.4 * Math.sin(t) * Math.cos(an) - (2.4 * Math.cos(t) - 1.6) * Math.sin(an), top + 1, cz + 2.4 * Math.sin(t) * Math.sin(an) + (2.4 * Math.cos(t) - 1.6) * Math.cos(an)]; },
          function (s) { return .35 + 1.15 * Math.pow(Math.sin(PI * s), 1.4); }, 12, 10, M.c1);
      });
      [[3.6, 2.2], [-3.8, 2.4], [.4, -.2]].forEach(function (q) {
        lathe(x + q[0], z + q[1], [[0, top], [1.5, top], [1.5, top + 1.4], [1.2, top + 1.7], [0, top + 1.7]], 20, M.c3, { step: 99 });
        lathe(x + q[0], z + q[1], [[0, top + 1.65], [.6, top + 1.65], [.4, top + 2.2], [0, top + 2.3]], 12, M.ceramic, { step: 99 });
      });
      inGroup('clear', function () { lathe(x, z, [[7.1, top], [7.1, top + 4.4], [6.3, top + 7.4], [4.2, top + 9.4], [1.4, top + 10.2], [0, top + 10.3]], 32, M.clear, { step: 99 }); });
      lathe(x, z, [[0, top + 10.2], [.7, top + 10.2], [1.1, top + 11.2], [.5, top + 11.8], [0, top + 11.9]], 16, M.metal, { step: 99 });
    }
    /* a stack of cups on saucers */
    function cupStack(x, z, y, n) {
      for (var i = 0; i < n; i++) {
        var yy = y + i * 2.5;
        lathe(x, z, [[0, yy], [2.6, yy], [2.7, yy + .25], [0, yy + .3]], 16, M.ceramic, { step: 99 });
        lathe(x, z, [[0, yy + .3], [1.15, yy + .3], [1.75, yy + 2.5], [0, yy + 2.5]], 16, M.ceramic, { step: 99 });
      }
    }
    /* the chair: a slim chrome sled frame, a cognac leather seat and a curved leaning back (own frame: the seat
       centred on the origin, facing +z) */
    function chair() {
      var c = M.metal, m = M.sofa, X = 8.9;
      [-1, 1].forEach(function (sd) {
        var x = sd * X;
        tube(path([[x, 31, -12.8], [x, 24, -11.6], [x, 16.4, -10], [x, 7, -9.2], [x, .9, -8.4], [x, .45, -6.6], [x, .45, 6.4], [x, .9, 8.2], [x, 7.5, 8.8], [x, 15.2, 9], [x, 15.7, 7.4], [x, 15.7, -8.6]]), .42, 64, 8, c);
        K.disc(x, -8, 0, .9, .3, M.black, 10); K.disc(x, 7.2, 0, .9, .3, M.black, 10);
      });
      K.rodX(-X, X, 15.7, 7.2, .38, c, 8); K.rodX(-X, X, 15.7, -8.2, .38, c, 8);
      K.soft(-9, 15.9, -8.6, 9, 18.9, 9.6, 1.6, m, { crown: .8, seed: 5 });
      rbox(-8.6, 21, -12.8, 8.6, 31.6, -10.4, 1.1, m, 4, function (p) { return [p[0], p[1], p[2] + .016 * p[0] * p[0] - .12 * (p[1] - 21)]; });
    }
    /* a tulip table: one flared cream pedestal, a burgundy marble top with a soft edge */
    function tulip(cx, cz, r, h) {
      lathe(cx, cz, [[0, 0], [9.6, 0], [9.8, .5], [9.2, 1.4], [6, 2.4], [3.4, 4.4], [2.2, 9], [2, 17], [2.6, h - 6], [4.6, h - 3], [6.4, h - 1.8], [0, h - 1.7]], 40, M.sanitary, { step: 3 });
      lathe(cx, cz, [[0, h - 1.8], [r - .6, h - 1.8], [r, h - 1.3], [r, h - .5], [r - .4, h], [0, h]], 56, M.tile, { step: 99 });
    }
    /* the banquette: a chocolate lacquer base on a dark plinth, three bouclé seat cushions, a channel-tufted back,
       rounded ends (in world axes, along wall D) */
    function banquette() {
      var z0 = BQ[0], z1 = BQ[1], d = BQD, f = M.fabric;
      box(2.5, 0, z0 + 2.5, d - 3, 4, z1 - 2.5, M.black, 12, 'y');
      rbox(.4, 4, z0 + 2, d - 1, 12.4, z1 - 2, .6, M.pot, 8);
      box(d - 1.4, 4.1, z0 + 3, d - .9, 4.5, z1 - 3, M.metal, 30);
      var seg = 3, sl = (z1 - z0 - 8) / seg;
      for (var i = 0; i < seg; i++) K.soft(8.4, 12.2, z0 + 4 + i * sl + .25, d + .4, 18.2, z0 + 4 + (i + 1) * sl - .25, 2.2, f, { crown: 1, seed: i * 7 + 3 });
      var n = Math.round((z1 - z0 - 8) / 5.2), cw = (z1 - z0 - 8) / n;
      for (var k = 0; k < n; k++) {
        var za = z0 + 4 + k * cw + .04, zb = za + cw - .08;
        rbox(.6, 16, za, 8.6, 38.5, zb, 1.7, f, 7, function (p) { var t = clamp((p[1] - 16) / 22.5, 0, 1); return p[0] > 4 ? [p[0] + 1.3 * Math.sin(PI * t) - 1.8 * t, p[1], p[2]] : p; });
      }
      box(.3, 16, z0 + 4, 3, 37, z1 - 4, f, 8, 'x');
      [z0, z1].forEach(function (z, e) { var s = e ? -1 : 1; rbox(0, 4, Math.min(z, z + s * 4.4), d + .6, 30, Math.max(z, z + s * 4.4), 2.1, f, 5); });
      put(10.6, z0 + 18, 1, 0, function () { K.pillow(0, 25.5, 0, 7.6, 7.6, 2.4, .3, M.drape, .08, 26); });
      put(10.6, z1 - 20, 1, 0, function () { K.pillow(0, 25.5, 0, 7.6, 7.6, 2.4, .3, M.drape, -.12, 26); });
    }
    /* an opal globe on a thin chrome rod, from a small canopy at `top` */
    function globe(x, z, top, y, r) {
      K.disc(x, z, top - .8, 2.6, .8, M.metal, 24);
      K.rodY(x, z, y + r - .3, top - .8, .24, M.metal, 6);
      lathe(x, z, [[0, y + r - .6], [1.9, y + r - .6], [1.6, y + r + 1.2], [0, y + r + 1.4]], 20, M.metal, { step: 99 });
      ball(x, y, z, r, M.glass, 40);
      glow(x, y, z, r * 2.6, .12);
    }
    /* the olive tree in a chocolate glazed planter: three twisting stems, a loose head of narrow grey-green leaves */
    function olive(cx, cz) {
      K.reseed(23);
      lathe(cx, cz, [[0, 0], [9.4, 0], [10.6, 1.2], [13.4, 8], [14, 16], [13.2, 21.4], [12.8, 22], [12.4, 22], [12.4, 21], [0, 21]], 36, M.pot, { step: 2.5 });
      lathe(cx, cz, [[0, 20.9], [12.2, 20.9], [12.2, 21.2], [0, 21.2]], 36, M.bark, { step: 99 });
      for (var st = 0; st < 3; st++) (function (a0) {
        var bx = cx + Math.cos(a0) * 2.2, bz = cz + Math.sin(a0) * 2.2, top = 58 + rnd() * 10, wob = 2.5 + rnd() * 2;
        var stem = function (s) { return [bx + Math.cos(a0) * 6 * s * s + wob * Math.sin(s * 5 + a0), lerp(21, top, s), bz + Math.sin(a0) * 6 * s * s + wob * Math.cos(s * 4 + a0)]; };
        tube(stem, function (s) { return 1.9 - .9 * s; }, 10, 7, M.bark);
        for (var b = 0; b < 4; b++) (function (a, out, up) {
          var o = stem(1), end = [o[0] + Math.cos(a) * out, o[1] + up, o[2] + Math.sin(a) * out];
          var at = function (s) { return [lerp(o[0], end[0], s), o[1] + up * (1.4 * s - .4 * s * s), lerp(o[2], end[2], s)]; };
          tube(at, function (s) { return 1 - .75 * s; }, 5, 5, M.bark);
          for (var j = 0; j < 62; j++) {
            var s = .25 + .75 * rnd(), p = at(s), bb = rnd() * 2 * PI, k = 3 + 8 * rnd();
            K.leafAt([p[0] + Math.cos(bb) * k, p[1] + (rnd() - .45) * 12, p[2] + Math.sin(bb) * k], [Math.cos(bb), (rnd() - .55) * 1.2, Math.sin(bb)], 3.2 + rnd() * 1.4, .5 + rnd() * .2);
          }
        })(a0 + (b - 1.5) * .9 + rnd() * .4, 12 + rnd() * 12, 16 + rnd() * 22);
      })(st * 2 * PI / 3 + .4);
    }
    /* a mushroom table lamp: a chrome foot and stem, an opal dome shade (at x, z, standing at y) */
    function mushroom(x, z, y) {
      lathe(x, z, [[0, y], [3.4, y], [3.5, y + .5], [1, y + 1.1], [0, y + 1.2]], 32, M.metal, { step: 99 });
      K.rodY(x, z, y + 1, y + 11, .42, M.metal, 8);
      lathe(x, z, [[0, y + 10.6], [5.6, y + 10.6], [5.7, y + 11.2], [5.2, y + 13.4], [3.9, y + 15.4], [1.6, y + 16.5], [0, y + 16.7]], 40, M.shade, { step: 1 });
      glow(x, y + 12, z, 14, .14); spot(x, y + 10, z, 170, .1, .6);
    }
    /* a wall sconce: a chrome plate and arm, a small opal globe (wall axes: u along, d out) */
    function sconce(u, y) {
      rbox(u - 2, y - 5, 0, u + 2, y + 5, .7, .35, M.metal, 6);
      tube(function (s) { return [u, y + 2.5 * s * s, .7 + 5.6 * s]; }, .32, 6, 6, M.metal);
      lathe(u, 6.3, [[0, y + 2.2], [1.3, y + 2.2], [1.1, y + 3.4], [0, y + 3.5]], 16, M.metal, { step: 99 });
      ball(u, y + 6.6, 6.3, 3.6, M.glass, 32);
    }

    /* ================= the walls ================= */
    /* lacquer panels with a thin dark reveal between them, under the reeded band */
    var JOINTS = { A: [46, 88, 132, 176, 218], B: [64, 120, 192, 224, 296], C: [], D: [48, 96, 156, 204, 252, 300] };
    var bands = function (k) {
      var len = WALLS[k].len, J = JOINTS[k], out = [[BAND, H, M.trim]], u = 0, m = k === 'A' ? M.c4 : M.pot;   // the back wall faces the shopfront: satin, so it reads as chocolate, not as a mirror of the street
      J.forEach(function (j) { out.push([0, BAND, m, u, j - .25], [0, BAND, M.black, j - .25, j + .25]); u = j + .25; });
      out.push([0, BAND, m, u, len]);
      return out;
    };
    var skirt = function (u0, u1) { box(u0, 0, 0, u1, 4.2, .7, M.pot, 12, 'z'); };
    var band = function (len) {
      /* the reeds, their underside, a light under them that washes down the lacquer; at the top a thin set-back
         light line under the ceiling, so the room has a lit top edge */
      surf(range(Math.ceil(len / 2.4) * 6), [0, 1], function (s, t) { return [s * len, lerp(BAND, H - 2, t), .5 + reed(s * len, 2.4, 1.2)]; }, M.trim, { out: function () { return [0, 0, 1]; } });
      plane([0, H - 2, 1.75], [len, 0, 0], [0, 0, -1.75], M.trim, 30);
      plane([0, H - 1.25, 1.1], [len, 0, 0], [0, .8, 0], M.led, 30);
      plane([0, BAND, 0], [len, 0, 0], [0, 0, 1.75], M.trim, 30);
      plane([.5, BAND - .06, .35], [len - 1, 0, 0], [0, 0, .9], M.led, 30);
    };
    var DET = {
      A: function () {
        skirt(0, STAFF[0] - .5); skirt(STAFF[1] + .5, W); band(W);
        /* the jib door: a lacquer leaf in a thin reveal, a long chrome pull */
        rbox(STAFF[0], 0, 0, STAFF[1], 84, 1, .15, M.c4, 8);
        [[STAFF[0] - .5, 0, STAFF[0], 84.5], [STAFF[1], 0, STAFF[1] + .5, 84.5], [STAFF[0] - .5, 84, STAFF[1] + .5, 84.5]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], .3, M.black, 12, 'z'); });
        tube(function (s) { return [STAFF[1] - 4, lerp(32, 52, s), 2.8]; }, .45, 2, 8, M.metal);
        [34, 50].forEach(function (y) { tube(function (s) { return [STAFF[1] - 4, y, 1 + 1.8 * s]; }, .3, 1, 6, M.metal); });
      },
      B: function () {
        skirt(0, L); band(L);
        WIN.forEach(function (w) {
          var u0 = w[0], u1 = w[1], f = 1.6, um = (u0 + u1) / 2;
          plane([u0, SILL, .12], [u1 - u0, 0, 0], [0, WT - SILL, 0], M.daylight, 6);
          [[u0 - f, WT, u1 + f, WT + f], [u0 - f, SILL, u0, WT], [u1, SILL, u1 + f, WT], [um - .6, SILL, um + .6, WT], [u0, 76 - .5, u1, 76 + .5]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.2, M.black, 8, 'z'); });
          K.blind(u0 - 1, u1 + 1, WT + 5, 84, 'roller', { m: M.linen, tubeM: M.trim });
        });
      },
      C: function () {
        band(W);
        K.shopfront(W - SHOP[1], W - SHOP[0], 100, { door: [W - DOOR[1], W - DOOR[0]], transom: 86, m: M.pot, riser: 16, riserM: M.pot, pane: 46, handleM: M.metal });
      },
      D: function () { skirt(0, L); band(L); }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); DET[k](); }, { skirt: { A: [], B: [], C: [], D: [] }, cornice: false, step: 4, bands: bands });
    for (var k in WALLS) {
      var Wk = WALLS[k], o = Wk.o, U = Wk.U, Nn = Wk.N, pt = function (u, y, d) { return [o[0] + U[0] * u + Nn[0] * d, y, o[2] + U[2] * u + Nn[2] * d]; };
      line(pt(4, BAND - 4, 4), pt(Wk.len - 4, BAND - 4, 4), 10);
      line(pt(4, H - 1, 3), pt(Wk.len - 4, H - 1, 3), 4);
    }

    /* the mirror on wall D: a change of group drops the wall's own axes, so it is stood on it again */
    var MU = L - MIR.z, MH = MIR.y1 - MIR.y0 - MIR.a;
    inGroup('mirror', function () {
      onWall('D', function () {
        surf(range(72), [0, 1], function (s, t) { var e = archPt(s, MIR.a, MH); return [MU + e[0] * t, MIR.y0 + lerp(MH * .6, e[1], t), MIR.d]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
      });
    });

    /* ================= the floor ================= */
    diamondFloor();

    /* ================= the furniture ================= */
    group('furn');
    /* the mirror's chrome frame and backing, the two sconces */
    piece('mirror-frame', 'none');
    onWall('D', function () {
      surf(range(72), [0, 1], function (s, t) { var e = archPt(s, MIR.a + 1.4, MH); return [MU + e[0] * t, MIR.y0 - 1.4 + lerp(MH * .6, e[1], t), MIR.d - .3]; }, M.black, { n: function () { return [0, 0, 1]; } });
      tube(function (s) { var e = archPt(s, MIR.a + .6, MH); return [MU + e[0], MIR.y0 - .6 + e[1], MIR.d + .1]; }, .55, 96, 8, M.metal);
      [MU - 46, MU + 46].forEach(function (u) { sconce(u, 66); });
    });
    [MIR.z + 46, MIR.z - 46].forEach(function (z) { glow(6.3, 72.6, z, 12, .12); spot(6.3, 72.6, z, 260, .2, .7); });

    piece('counter'); counter();
    /* on the counter: the machine, the grinder, cups, the pastry dome, a tray, three small vessels */
    piece('counter-things', 'none');
    var CT = ARC.h, at = function (ac, al) { return arcP(ac, al, 0); };
    (function () { var p = at(MA, 0), d = arcDir(0); put(p[0], p[2], d[0], d[1], function () { machine(CT); }); })();
    (function () { var p = at(-2, 31), d = arcDir(31); put(p[0], p[2], d[0], d[1], function () { grinder(CT); }); })();
    (function () { var p = at(-1, -26); cupStack(p[0] - 1.4, p[2] - 1.6, CT, 4); cupStack(p[0] + 3.4, p[2] + 2.2, CT, 3); })();
    (function () { var p = at(1, -41); pastryDome(p[0], p[2], CT); })();
    (function () {
      var p = at(0, 58), d = arcDir(58);
      put(p[0], p[2], d[0], d[1], function () {
        K.tray(-8.5, -6, 8.5, 6, CT, M.metal);
        [[-4.4, -1.6], [0, 2.2], [4.4, -1.4]].forEach(function (q) { K.cupSaucer(q[0], q[1], CT + .35, M.ceramic); });
      });
    })();
    (function () {
      var lp = at(-1, -76); mushroom(lp[0], lp[2], CT);
      var p = at(0, -60);
      K.shapeVessel(p[0] - 2.4, p[2] - 1, CT, 0, 9.5, M.ceramic); K.shapeVessel(p[0] + 2.2, p[2] - 2.4, CT, 2, 6, M.pot); K.shapeVessel(p[0] + 1.6, p[2] + 2.8, CT, 3, 4.5, M.ceramic);
      K.stems(p[0] - 2.4, p[2] - 1, CT + 9.4, 10, 3);
    })();

    /* the back counter and the shelves (wall A: wall axes are the room's) */
    piece('back-counter');
    box(BACK[0] + 1, 0, 0, BACK[1] - 1, 4, BD - 2.5, M.black, 30, 'zy');
    box(BACK[0], 4, 0, BACK[1], BH - 1.5, BD - .4, M.joinery, 12, 'z');
    K.fronts(BACK[0] + .4, BACK[1] - .4, 4.5, BH - 2, BD - .4, 6, 'plain', M.wood, { handleM: M.metal });
    rbox(BACK[0] - .6, BH - 1.5, -.2, BACK[1] + .6, BH, BD + .8, .35, M.stone, 12);
    piece('shelves', 'none');
    SHELF.forEach(function (y) {
      box(BACK[0] + 8, y - 1.6, 0, BACK[1] - 8, y, 9.6, M.wood, 12, 'z');
      plane([BACK[0] + 10, y - 1.66, 6.6], [BACK[1] - BACK[0] - 20, 0, 0], [0, 0, 1.4], M.led, 30);
      [BACK[0] + 16, (BACK[0] + BACK[1]) / 2, BACK[1] - 16].forEach(function (x) { K.rodZ(x, y - 2.4, 0, 7, .35, M.metal, 6); });
      line([BACK[0] + 12, y - 5, 7], [BACK[1] - 12, y - 5, 7], 9);
    });
    piece('shelf-things', 'none');
    K.reseed(7);
    var G3 = [
      function (x, y) { [-3.8, 0, 3.8].forEach(function (dx, i) { cupStack(x + dx, 4.8, y, 3 - (i === 1 ? 0 : 1)); }); },
      function (x, y) { [[-3.8, 6.4, M.pot], [0, 8.2, M.ceramic], [3.8, 5.2, M.pot]].forEach(function (q) { K.liteBottle(x + q[0], 4.8, y, q[1], 1.7, q[2], 1); }); },
      function (x, y) { K.shapeVessel(x - 4, 4.8, y, 0, 11, M.ceramic); K.shapeVessel(x, 4.8, y, 2, 7, M.ceramic); K.shapeVessel(x + 3.8, 4.8, y, 3, 5, M.pot); }
    ];
    [SHELF[0], SHELF[1]].forEach(function (y, r) { [72, 102, 132, 162, 192].forEach(function (x, i) { G3[(i + r) % 3](x, y); }); });
    /* on the back counter: three bags of beans, a stack of plates, three glass jars, a cake stand */
    [[64, M.linen], [69.5, M.c3], [75, M.linen]].forEach(function (q, i) { rbox(q[0] - 2.4, BH, 6, q[0] + 2.4, BH + 8.5 - i % 2, 10, .6, q[1], 6); });
    for (var pl = 0; pl < 7; pl++) lathe(100, 10, [[0, BH + pl * .5], [4.6, BH + pl * .5], [4.8, BH + pl * .5 + .42], [0, BH + pl * .5 + .42]], 32, M.ceramic, { step: 99 });
    [152, 158, 164].forEach(function (x, i) {
      var hh = 9 - i;
      lathe(x, 9, [[0, BH], [2.2, BH], [2.2, BH + hh * .65], [0, BH + hh * .65]], 16, i === 1 ? M.c1 : M.c3, { step: 99 });
      inGroup('clear', function () { lathe(x, 9, [[2.4, BH], [2.4, BH + hh], [1.6, BH + hh + .5], [1.6, BH + hh + 1]], 16, M.clear, { step: 99 }); });
      lathe(x, 9, [[0, BH + hh + .9], [1.9, BH + hh + .9], [1.9, BH + hh + 1.8], [0, BH + hh + 1.9]], 16, M.metal, { step: 99 });
    });
    K.vase(196, 10, BH, 12, 4, M.ceramic, 1); K.stems(196, 10, BH + 11.5, 12, 3);
    BX.push([[BACK[0], 0, 0], [BACK[1], BH, BD]]);

    /* the banquette, its three tables and a chair at each */
    piece('banquette'); banquette();
    K.reseed(3);
    BT.forEach(function (z, i) {
      piece('table', 'round'); tulip(BTX, z, 13, 29.6);
      piece('chair', 'round'); K.scatter(BTX + 23, z + (i - 1) * 1.5, -1, 0, chair, { deg: 7, off: .8 });
      piece('table-things', 'none');
      K.cupSaucer(BTX - 5.5, z + 3.5, 29.6, M.ceramic); K.cupSaucer(BTX + 5, z - 4, 29.6, M.ceramic);
      if (i !== 1) K.disc(BTX + 1, z + 5.5, 29.6, 3.4, .25, M.ceramic, 24);
      K.menuTent(BTX - 1, z - 6 + i, 29.6, 1, 0, M.linen);
      if (i === 1) { K.budVase(BTX, z + 5.5, 29.6, M.pot); }
      foot(BTX, z, 11); foot(BTX + 23, z, 12, .3);
    });
    BX.push([[0, 0, BQ[0]], [BQD, 38, BQ[1]]]);
    [140, 210, 280].forEach(function (z) { foot(12, z, 34, .25); });

    /* the middle table and the two by the windows, two chairs at each */
    var pair = function (x, z, vase) {
      piece('table', 'round'); tulip(x, z, 13, 29.6);
      piece('chair', 'round'); K.scatter(x, z - 23, 0, 1, chair, { deg: 8, off: .8 });
      piece('chair', 'round'); K.scatter(x, z + 23, 0, -1, chair, { deg: 8, off: .8 });
      piece('table-things', 'none');
      K.cupSaucer(x + 2.5, z - 6, 29.6, M.ceramic); K.cupSaucer(x - 2.5, z + 6, 29.6, M.ceramic);
      K.disc(x + 5.8, z + 3, 29.6, 3.4, .25, M.ceramic, 24);
      K.menuTent(x - 6, z - 1, 29.6, 0, 1, M.linen);
      if (vase) K.budVase(x + 1, z + 1, 29.6, M.pot);
      foot(x, z, 11); foot(x, z - 23, 12, .3); foot(x, z + 23, 12, .3);
    };
    pair(MID[0], MID[1], true); pair(EAST[0][0], EAST[0][1], false); pair(EAST[1][0], EAST[1][1], true);

    /* the window ledges: deep travertine, books, a vase, a small bowl */
    piece('ledges', 'none');
    onWall('B', function () {
      WIN.forEach(function (w, i) {
        rbox(w[0] - 4, SILL - 1.8, -.2, w[1] + 4, SILL, 12.5, .4, M.stone, 12);
        rbox(w[0] - 2, SILL - 5, 0, w[1] + 2, SILL - 1.8, 10, .3, M.pot, 12);
      });
    });
    K.reseed(11);
    var bs = K.bookStack(W - 7, SILL, WIN[0][0] + 12, 3, 9, 10, PI / 2 + .1);
    K.shapeVessel(W - 7, WIN[0][0] + 12, bs, 2, 5.5, M.pot);
    K.vase(W - 6.5, WIN[0][1] - 10, SILL, 13, 4.2, M.ceramic, 0); K.stems(W - 6.5, WIN[0][1] - 10, SILL + 12.5, 14, 4);
    K.bookStack(W - 7, SILL, WIN[1][1] - 14, 2, 10, 10, PI / 2 - .08);
    K.bowl(W - 6.5, WIN[1][0] + 22, SILL, 4.5, 2.4, M.pot);
    mushroom(W - 6.5, WIN[1][0] + 9, SILL);

    /* the olive tree by the counter's end */
    piece('planter', 'round'); olive(TREE[0], TREE[1]);
    foot(TREE[0], TREE[1], 16, .4);

    /* ================= the ceiling: flat cream, a curved reeded bulkhead over the counter, the lamps ================= */
    /* the ceiling in satin chocolate, small deep-set downlights in it */
    group('ceil'); piece('ceiling', 'none');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.c4, 6);
    var ring0 = function (cx, cz, r0, r1, y, m) { surf(range(24), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } }); };
    DOWNS.forEach(function (p) { ring0(p[0], p[1], 0, 1.1, H - .1, M.downlight); ring0(p[0], p[1], 1.1, 1.8, H - .08, M.black); ring0(p[0], p[1], 1.8, 2.3, H - .12, M.metal); });
    piece('bulkhead', 'none');
    var BA = ARC.a + 8, BB = ARC.Lh + BA;
    bentReeds(BA, BB, BAND, H - 2, M.trim, 2.4, 1.1);
    bentFill(BA + 1.1, BB + 1.1, H - 2, M.trim, true, 120);
    bentSide(BA, BB, H - 2, H, M.trim, 120);
    bentSide(BA + .5, BB + .5, H - 1.25, H - .45, M.led, 120);
    bentFill(BA, BB, BAND, M.trim, false, 120);
    group('furn'); piece('light', 'none');
    GLOBES.forEach(function (al) {
      var p = arcP(0, al, 0);
      globe(p[0], p[2], BAND, GY, GR);
      spot(p[0], GY - GR - 1, p[2], 620, .2, .65);
    });
    DOWNS.forEach(function (p) { spot(p[0], H - 1, p[1], 900, .55, .86); glow(p[0], H - .5, p[1], 5, .25, 'ceil'); });
    line(arcP(ARC.a - 1.2, -ARC.Lh, 3.6), arcP(ARC.a - 1.2, 0, 3.6), 12); line(arcP(ARC.a - 1.2, 0, 3.6), arcP(ARC.a - 1.2, ARC.Lh, 3.6), 12);

    /* the counter as three blocks for occlusion */
    [-ARC.Lh, -ARC.Lh / 3, ARC.Lh / 3].forEach(function (al) {
      var p0 = arcP(-ARC.a, al, 0), p1 = arcP(ARC.a, al + 2 * ARC.Lh / 3, ARC.h);
      BX.push([[Math.min(p0[0], p1[0]), 0, Math.min(p0[2], p1[2])], [Math.max(p0[0], p1[0]), ARC.h, Math.max(p0[2], p1[2])]]);
    });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR,
      finish: { art: 0, sun: 1.6, sunDir: [-1, -.75, .3], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP, nightFill: .04 } };
  }

  var MZ = [MIR.z - MIR.a, MIR.z + MIR.a];
  var MIRROR = { p: [MIR.d, (MIR.y0 + MIR.y1) / 2, MIR.z], n: [1, 0, 0], gap: 6, wall: 'D',
    pts: [[MIR.d, MIR.y0, MZ[0]], [MIR.d, MIR.y0, MZ[1]], [MIR.d, MIR.y1, MZ[0]], [MIR.d, MIR.y1, MZ[1]], [MIR.d, (MIR.y0 + MIR.y1) / 2, MIR.z]] };
  var spec = {
    id: 'cafe', name: 'Coffee shop', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WIN.map(function (w) { return { wall: 'B', u: w, kind: 'window', cols: 2, y: [SILL, WT] }; }).concat([
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'A', u: STAFF, kind: 'door' }]),
    skirt: { A: [], B: [], C: [], D: [] },
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.2, 2.25, 2.4] },
    softboxes: [
      [[.36, .37, .4], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, 86, 0], [0, 0, -1]],
      [[.2, .207, .22], [W - 7, SILL, WIN[0][0] - 6], [0, 0, WIN[1][1] - WIN[0][0] + 12], [0, WT - SILL, 0], [-1, 0, 0]],
      [[.06, .06, .062], [40, H - 3, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
    ].concat(WIN.map(function (w) { return [[1.25, 1.12, .92], [W - 7, SILL + .5, w[0] + .5], [0, 0, w[1] - w[0] - 1], [0, 42, 0], [-.6, -.76, .25], 80]; })),
    view: {
      exposure: 1.36, balance: [1.02, .99, .96],
      start: { yaw: 34, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [140, 284], look: [132, 54, 80],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR,
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Coffee shop', title: 'Coffee shop', single: true,
    blurb: 'A 22 by 28 ft coffee shop for about fourteen, finished as one design: a long curved counter in figured walnut with a cream travertine top and a chrome espresso machine, five opal globes on chrome rods under a reeded cream bulkhead, chocolate lacquer walls, a cream bouclé banquette under an arched mirror, burgundy marble tulip tables, chrome and cognac leather chairs, and a cream and chocolate stone floor laid on the diagonal.',
    strip: [['walls', 1.2], ['walnut', 1], ['travertine', .8], ['marble', .7], ['floor', 1.2]],
    parts: [
      { id: 'walls', name: 'Walls', note: 'Chocolate lacquer panels, a satin chocolate ceiling; the skirting, the planter and the jars in the same glaze', opts: [['lacquer', 'Chocolate lacquer', '#3b2418', { paint: '#3b2418', pot: '#3b2418', c4: '#3a2317' }]] },
      { id: 'plaster', name: 'Plaster', note: 'The reeded band and the curved bulkhead over the counter', opts: [['cream', 'Cream plaster', '#ece2cf', { trim: '#ece2cf' }]] },
      { id: 'walnut', name: 'Walnut', note: 'The counter front in two close tones of figured walnut, the back counter, the shelves, the machine cheeks', opts: [['figured', 'Figured walnut', ['#54311d', '#5d3821'], { wood: '#54311d', woodGrain: 1, joinery: '#5d3821', joineryGrain: 1 }]] },
      { id: 'travertine', name: 'Counter top', note: 'Cream travertine: the counter, the back counter, the window ledges', opts: [['travertine', 'Cream travertine', ['#dccbab', '#b89f78'], { stone: '#dccbab', vein: '#b89f78' }]] },
      { id: 'marble', name: 'Table tops', note: 'Burgundy marble on cream tulip pedestals', opts: [['burgundy', 'Burgundy marble', ['#3e1117', '#9a6a62'], { tile: '#3e1117', tileA: [0, [997, 997, 0, 0], '#9a6a62'] }]] },
      { id: 'floor', name: 'Floor', note: 'Cream and chocolate honed stone, 28 in squares on the diagonal', opts: [['checker', 'Cream and chocolate stone', ['#bca580', '#62503f'], { tile2: '#bca580', tileB: [1, [997, 997, 0, 0], '#ad9573'], floor: '#62503f', floorB: '#584738', floorKind: 15 }]] },
      { id: 'boucle', name: 'Banquette', note: 'Cream bouclé, chocolate velvet cushions', opts: [['cream', 'Cream bouclé', '#e9e0ce', { fabric: '#e9e0ce', drape: '#4a2a1c' }]] },
      { id: 'leather', name: 'Chairs', note: 'Cognac leather on slim chrome frames', opts: [['cognac', 'Cognac leather', '#45291c', { sofa: '#45291c', sheen: .14, gloss: .35 }]] },
      { id: 'fittings', name: 'Metal', note: 'Chrome: the machine, the globe rods, the chair frames, the mirror frame', opts: [['chrome', 'Chrome', '#d4d6d8', { metal: [.66, .67, .68], rough: 1, brushed: '#b8bbbe' }]] },
    ],
    looks: [
      { id: 'cocoa', name: 'Chocolate & cream', line: 'A curved walnut counter with a travertine top and a chrome espresso machine under five opal globes, chocolate lacquer walls under a reeded cream band, a cream bouclé banquette, burgundy marble tulip tables and chrome and cognac chairs on a diagonal cream and chocolate stone floor',
        set: { walls: 'lacquer', plaster: 'cream', walnut: 'figured', travertine: 'travertine', marble: 'burgundy', floor: 'checker', boucle: 'cream', leather: 'cognac', fittings: 'chrome' },
        extra: { ceramic: '#efe6d6', sanitary: '#ebe2d2', linen: '#eee5d5', black: '#15100d', bark: '#5d4c3c', leaf: '#77806a', c1: '#c4873f', c3: '#3a2216',
          clear: '#e8ecea', shade: '#f1e6d2', glaze: .55,
          emit: { shade: [1.25, .95, .55], bulb: [30, 21, 10], glass: [2.4, 1.85, 1.1], cove: [6.2, 4.4, 2.2], downlight: [22, 17, 10.5], led: [9, 6.6, 3.6] },   // the warm lamps
          mix: [1.2, .45, .6], accentLight: 'warm', exposure: 1,
          night: { day: .015, lamps: 1.6, accent: 2.6, accentLight: 'warm', exposure: 1.15 } } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.cafe = spec; }
})(this);
