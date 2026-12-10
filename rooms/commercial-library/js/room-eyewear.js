/* The eyewear store (14 ft by 32 ft, 10 ft ceiling): one finished design, "Mirror band".
   The shopfront and its door on the south wall. Down both long walls a run of walnut stock drawers with bronze
   pulls, and above it a band with two glass ledges carrying ninety frames a side, each ledge a line of light: on
   the east wall the band is bronze-tinted mirror, on the west bronze glass, so the frames are seen twice. A walnut
   cove along the top of each long wall washes the ceiling. In the middle a fitting bar in fluted stone with a
   cognac leather top, six cognac stools on bronze and six small tilting mirrors. At the back the eye-test room
   behind a sliding door of fluted glass left half open, its chart of plain rings glowing at the far end, and the
   dispensing desk beside it. Deep olive linen walls, a floor of honed travertine in herringbone inside a green marble
   border, walnut, bronze, cognac leather, dark frames.
   All the furniture and fittings are this room's own; only the shell and small helpers come from the kit.
   After any change here run:  node tools/overlap.js eyewear  then  node tools/bake.js eyewear 600 band
   World: x west to east, z from the back wall (0) to the shopfront (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 168, L = 384, H = 120;
  var STYLES = ['band'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the back wall: the sight chart
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // east: the mirror band (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // west: the bronze glass band (u = L - z)
  };
  var SHOP = [12, 156], DOOR = [66, 102];                              // the shopfront and its door, by x
  var EB = [112, 362], WB = [130, 362];                                // the two bands, by z (east, west)
  var CAB = 16, TOPY = 38, BAND = [44, 82], LEDGE = [49, 65], LD = 7.5; // the drawers' depth and top; the band; the two ledges and their depth
  var BAR = [69, 99, 178, 298];                                        // the fitting bar: x0, x1, z0, z1
  var TR = { x: 96, z: 120, door: [26, 62] };                          // the eye-test room: its east wall, its front, the door opening
  var DESK = [110, 158, 58, 82];                                       // the dispensing desk: x0, x1, z0 (staff side), z1
  var DOWN = [[84, 196], [84, 238], [84, 280], [84, 340], [48, 64], [134, 70], [134, 30], [84, 150], [34, 160], [34, 240], [34, 320], [134, 160], [134, 240], [134, 320]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];

    /* ================= the floor: honed travertine in herringbone inside a green marble border and a brass fillet ================= */
    /* The herringbone is laid as a lattice of planks (l = 4w) turned 45 degrees, so its zigzag runs down the room;
       each plank is set in by a fine joint over a grout bed and clipped exactly at the fillet. */
    function herringbone() {
      group('floor'); piece('floor', 'none');
      /* along the long walls the border runs in front of the drawers, so it is seen there too */
      var B = 9, F = .6, w = 4.5, l = 18, g = .09, R2 = Math.SQRT1_2, up = function () { return [0, 1, 0]; };
      var S = CAB + B, X0 = S + F, X1 = W - S - F, Z0 = B + F, Z1 = L - B - F, cx = W / 2, cz = L / 2;
      /* the border, the fillet and the grout bed */
      [[0, 0, W, B], [0, L - B, W, L], [0, B, S, L - B], [W - S, B, W, L - B]].forEach(function (q) { plane([q[0], 0, q[3]], [q[2] - q[0], 0, 0], [0, 0, q[1] - q[3]], M.tile, 6); });
      [[S, B, W - S, B + F], [S, L - B - F, W - S, L - B], [S, B + F, S + F, L - B - F], [W - S - F, B + F, W - S, L - B - F]].forEach(function (q) { plane([q[0], .05, q[3]], [q[2] - q[0], 0, 0], [0, 0, q[1] - q[3]], M.metal, 30); });
      plane([X0, 0, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1], M.floor, 6);
      var tri = function (A, Bp, C) {
        var u = [Bp[0] - A[0], Bp[1] - A[1]], v = [C[0] - A[0], C[1] - A[1]];
        if (u[1] * v[0] - u[0] * v[1] < 0) { var T = Bp; Bp = C; C = T; }
        var P = [[A[0], .06, A[1]], [Bp[0], .06, Bp[1]], [C[0], .06, C[1]]];
        surf([0, 1], [0, 1], function (ss, t) { return ss ? (t ? P[2] : P[1]) : (t ? P[2] : P[0]); }, M.tile2, { n: up });
      };
      var clip = function (poly, inside, cut) {                                // one edge of Sutherland-Hodgman
        var out = [];
        for (var i = 0; i < poly.length; i++) {
          var a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
          if (ia) out.push(a);
          if (ia !== ib) out.push(cut(a, b));
        }
        return out;
      };
      var cutX = function (x) { return function (a, b) { var t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + t * (b[1] - a[1])]; }; };
      var cutZ = function (z) { return function (a, b) { var t = (z - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), z]; }; };
      var world = function (a, b) { return [cx + (a - b) * R2, cz + (a + b) * R2]; };
      var plank = function (a0, a1, b0, b1) {
        var poly = [world(a0 + g, b0 + g), world(a1 - g, b0 + g), world(a1 - g, b1 - g), world(a0 + g, b1 - g)];
        var xs = poly.map(function (p) { return p[0]; }), zs = poly.map(function (p) { return p[1]; });
        if (Math.max.apply(null, xs) <= X0 || Math.min.apply(null, xs) >= X1 || Math.max.apply(null, zs) <= Z0 || Math.min.apply(null, zs) >= Z1) return;
        poly = clip(poly, function (p) { return p[0] >= X0; }, cutX(X0));
        poly = clip(poly, function (p) { return p[0] <= X1; }, cutX(X1));
        poly = clip(poly, function (p) { return p[1] >= Z0; }, cutZ(Z0));
        poly = clip(poly, function (p) { return p[1] <= Z1; }, cutZ(Z1));
        for (var i = 1; i + 1 < poly.length; i++) tri(poly[0], poly[i], poly[i + 1]);
      };
      var N = Math.ceil((W + L) / w) + 4, Kn = Math.ceil((W + L) / l) + 2;
      for (var i = -N; i <= N; i++) for (var k = -Kn; k <= Kn; k++) {
        plank(i * w + k * l, i * w + k * l + l, i * w - k * l, i * w - k * l + w);                            // along the first diagonal
        plank(l + i * w + k * l, l + i * w + k * l + w, (i + 1) * w - l - k * l, (i + 1) * w - k * l);        // along the second
      }
    }

    /* ================= a pair of frames ================= */
    /* (own frame: centred between the lenses, at the bottom of the rims; front facing +z, temples going back to -z).
       kind 0 round, 1 square, 2 cat-eye, 3 wide rectangle; m the colour */
    function frames(kind, m) {
      var w = [2.0, 2.2, 2.3, 2.5][kind], h = [1.9, 1.7, 1.6, 1.4][kind], e = [2, 4, 3.2, 5][kind], br = .6, top = h;
      var rim = function (sg) {
        var cx = sg * (br / 2 + w / 2);
        tube(function (s) {
          var a = 2 * PI * s, c = Math.cos(a), sn = Math.sin(a);
          var r = 1 / Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(sn), e), 1 / e);
          var y = h / 2 + h / 2 * r * sn;
          if (kind === 2) y += .35 * Math.max(0, sn) * Math.max(0, sg * c) * 1.6;            // the cat-eye's lifted outer corner
          return [cx + w / 2 * r * c, y, 0];
        }, kind === 3 ? .16 : .13, 16, 4, m);
      };
      rim(-1); rim(1);
      tube(function (s) { var x = lerp(-br / 2 - .05, br / 2 + .05, s); return [x, top * .78 + .18 * Math.sin(PI * s), 0]; }, .1, 4, 4, m);
      [-1, 1].forEach(function (sg) {
        var x = sg * (br / 2 + w + .05);
        tube(function (s) { return [x + sg * .1 * s, top * .8 - .5 * s * s, -5.6 * s]; }, .1, 4, 4, m);
      });
    }
    var KINDS = [[0, 'black'], [1, 'black'], [2, 'wood'], [3, 'black'], [0, 'metal'], [1, 'wood'], [2, 'black'], [3, 'accent'], [1, 'metal'], [0, 'wood']];

    /* ================= the band on a long wall (wall axes) ================= */
    function band(u0, u1, mirror, seed) {
      /* the stock drawers: a walnut run, a recessed toe, the fronts lined out with dark reveals, bronze pulls */
      piece('drawers', 'none');                                    // against the wall: built in its axes, left out of the overlap check
      box(u0 + 1, 0, 1, u1 - 1, 4, CAB - 2, M.black, 40, 'y');
      rbox(u0, 4, 0, u1, TOPY - 1.2, CAB, .3, M.joinery, 8);
      rbox(u0 - .5, TOPY - 1.2, 0, u1 + .5, TOPY, CAB + .6, .3, M.joinery, 8);
      var n = Math.round((u1 - u0) / 24), dw = (u1 - u0) / n;
      for (var i = 0; i <= n; i++) box(u0 + i * dw - .15, 4.5, CAB - .1, u0 + i * dw + .15, TOPY - 1.6, CAB + .05, M.black, 40);
      [12, 21, 29].forEach(function (y) { box(u0 + .5, y - .15, CAB - .1, u1 - .5, y + .15, CAB + .05, M.black, 40, 'z'); });
      for (i = 0; i < n; i++) [8, 16.5, 25, 33].forEach(function (y) { box(u0 + (i + .5) * dw - 3, y, CAB, u0 + (i + .5) * dw + 3, y + .5, CAB + .6, M.metal, 40); });
      /* the band: bronze-tinted mirror (or bronze glass) between two thin bronze lines */
      piece('band', 'none');
      if (mirror) inGroup('mirror', function () { plane([u0, BAND[0], .3], [u1 - u0, 0, 0], [0, BAND[1] - BAND[0], 0], M.mirror, 6); });
      else plane([u0, BAND[0], .3], [u1 - u0, 0, 0], [0, BAND[1] - BAND[0], 0], M.feature, 6);
      [BAND[0] - .8, BAND[1]].forEach(function (y) { box(u0 - .5, y, 0, u1 + .5, y + .8, 1.1, M.metal, 40, 'z'); });
      /* a cove along the top of the wall: a walnut ledge with a line of light on it, washing the ceiling */
      piece('cove', 'none');
      rbox(u0, H - 13, 0, u1, H - 11.6, 7, .3, M.joinery, 8);
      plane([u0 + 1, H - 11.5, 1], [0, 0, 4.5], [u1 - u0 - 2, 0, 0], M.cove, 30);
      /* the two glass ledges on fine brackets, a line of light under each */
      piece('ledges', 'none');
      LEDGE.forEach(function (y) {
        inGroup('clear', function () { box(u0 + 1, y - .5, .4, u1 - 1, y, LD, M.clear, 40); });
        box(u0 + 1, y - .9, .4, u1 - 1, y - .5, 1.6, M.metal, 40, 'z');
        plane([u0 + 2, y - .92, .5], [u1 - u0 - 4, 0, 0], [0, 0, 1], M.led, 40);
        for (var u = u0 + 8; u < u1 - 4; u += 42) box(u - .2, y - 3, .4, u + .2, y - .5, LD - 1, M.metal, 4);
      });
      /* the frames: two rows, ninety in all */
      piece('frames', 'none');
      var per = 45, pitch = (u1 - u0 - 6) / per;
      LEDGE.forEach(function (y, r) {
        for (var k = 0; k < per; k++) {
          var q = KINDS[(k * 7 + r * 3 + seed) % KINDS.length], ux = u0 + 3 + (k + .5) * pitch;
          K.nest(K.frameOf([ux, y + .05, LD - 1.2], [.92, 0, 0], [0, .92, 0], [0, 0, .92]), function () { frames(q[0], M[q[1]]); });
        }
      });
      /* a small brass card stand every few feet, blank */
      for (var u = u0 + 30; u < u1 - 20; u += 60) rbox(u - 1.2, TOPY, CAB - 5, u + 1.2, TOPY + 3.2, CAB - 4.6, .2, M.metal, 8);
    }

    /* ================= the fitting bar, its stools and mirrors ================= */
    /* a stool: a round cognac leather seat on a bronze ring and four splayed bronze legs (own frame) */
    function stool() {
      var S = 24;
      [0, 1, 2, 3].forEach(function (k) {
        var a = PI / 4 + k * PI / 2;
        tube(function (s) { var r = lerp(8.2, 5.6, s); return [r * Math.cos(a), lerp(0, S - 2.5, s), r * Math.sin(a)]; }, .45, 3, 6, M.metal);
      });
      tube(function (s) { var a = 2 * PI * s; return [7.1 * Math.cos(a), 8, 7.1 * Math.sin(a)]; }, .42, 24, 6, M.metal);   // the foot ring
      lathe(0, 0, [[0, S - 2.6], [6.4, S - 2.6], [6.4, S - 1.8], [0, S - 1.8]], 20, M.metal, { step: 99 });
      lathe(0, 0, [[0, S - 1.8], [7.4, S - 1.8], [8, S - .6], [7.8, S + .9], [6.8, S + 1.6], [0, S + 1.8]], 24, M.sofa, { step: 99 });
    }
    /* a small tilting mirror on a walnut stand (own frame: facing +z) */
    function tiltMirror() {
      lathe(0, 0, [[0, 0], [3, 0], [3, .5], [.5, .9], [.5, 1], [0, 1]], 16, M.joinery, { step: 99 });
      [-1, 1].forEach(function (sg) { box(sg * 3.6 - .2, .8, -.4, sg * 3.6 + .2, 6.5, .4, M.joinery, 4); });
      box(-3.6, .8, -.4, 3.6, 1.2, .4, M.joinery, 4);
      K.nest(K.frameOf([0, 6.2, 0], [1, 0, 0], [0, Math.cos(.18), -Math.sin(.18)], [0, Math.sin(.18), Math.cos(.18)]), function () {
        rbox(-3.3, -2, -.35, 3.3, 7, .1, 1.4, M.joinery, 4);
        rbox(-3, -1.7, .1, 3, 6.7, .2, 1.2, M.sanitary, 4);
      });
    }
    /* a tray of lens blanks */
    function lensTray(x, z, y) {
      rbox(x - 6, y, z - 3.5, x + 6, y + .7, z + 3.5, .4, M.joinery, 8);
      inGroup('clear', function () {
        for (var i = 0; i < 6; i++) for (var j = 0; j < 2; j++) lathe(x - 5 + i * 2, z - 1.6 + j * 3.2, [[0, y + .7], [.85, y + .7], [.85, y + 1], [0, y + 1.15]], 12, M.clear, { step: 99 });
      });
    }
    function bar() {
      var x0 = BAR[0], x1 = BAR[1], z0 = BAR[2], z1 = BAR[3], cx = (x0 + x1) / 2, top = 34;
      piece('bar');
      rbox(cx - 6, 0, z0 + 10, cx + 6, 2, z1 - 10, .5, M.black, 30);                             // a dark plinth
      rbox(cx - 8, 2, z0 + 12, cx + 8, top - 2, z1 - 12, 1.5, M.stone, 8);                       // the spine, in stone
      [z0 + 12, z1 - 12].forEach(function (z) { rbox(cx - 9, 2, z - .8, cx + 9, top - 2, z + .8, .6, M.stone, 8); });
      for (var fz = z0 + 15; fz < z1 - 14; fz += 2.4) [-1, 1].forEach(function (sg) {             // flutes down both faces
        K.nest(K.frameOf([cx + sg * 8, 0, fz], [0, 0, 1], [0, 1, 0], [sg, 0, 0]), function () { surf(K.range(6), [0, 1], function (a, t) { var b = PI * a; return [-1.1 * Math.cos(b), lerp(4, top - 4, t), 1.1 * Math.sin(b) * .7]; }, M.stone, { out: function (q) { return [q[0], 0, q[2]]; } }); });
      });
      rbox(x0, top - 2.4, z0, x1, top - 1.6, z1, .3, M.metal, 8);                               // a bronze edge
      K.soft(x0 + .2, top - 1.6, z0 + .2, x1 - .2, top, z1 - .2, .6, M.sofa, { crown: .1 });     // the top: cognac leather
      [x0 + .2, x1 - .2].forEach(function (x) { K.rodZ(x, 8, z0 + 14, z1 - 14, .45, M.metal, 6); });
      [z0 + 14, z1 - 14].forEach(function (z) { K.rodX(cx - 8, x0 + .2, 8, z, .45, M.metal, 6); K.rodX(cx + 8, x1 - .2, 8, z, .45, M.metal, 6); });
      piece('bar-things', 'none');
      var zs = [z0 + 22, (z0 + z1) / 2, z1 - 22];
      zs.forEach(function (z, k) {
        [-1, 1].forEach(function (sg) {
          K.nest(K.facing([cx + sg * 9.5, top, z], [sg, 0, 0]), tiltMirror);
          var q = KINDS[(k * 3 + (sg > 0 ? 5 : 1)) % KINDS.length];
          K.nest(K.frameOf([cx + sg * 6, top + .05, z + 7], [0, 0, sg], [0, 1, 0], [sg, 0, 0]), function () { frames(q[0], M[q[1]]); });
        });
      });
      lensTray(cx, z0 + 6.5, top); lensTray(cx, z1 - 6.5, top);
      zs.forEach(function (z) { [-1, 1].forEach(function (sg) { piece('stool', 'round'); put(cx + sg * 30, z, -sg, 0, stool); }); });
    }

    /* ================= the eye-test room and the dispensing desk ================= */
    function testRoom() {
      var X = TR.x, Z = TR.z, d0 = TR.door[0], d1 = TR.door[1], t = 2.4;
      piece('test-walls');
      box(X - t, 0, 0, X + t, H, Z + t, M.paint, 8);
      box(0, 0, Z - t, d0, H, Z + t, M.paint, 8);
      box(d1, 0, Z - t, X - t, H, Z + t, M.paint, 8);
      box(d0, 84, Z - t, d1, H, Z + t, M.paint, 8);
      [[d0 - .8, d0], [d1, d1 + .8]].forEach(function (q) { box(q[0], 0, Z - t - .2, q[1], 84, Z + t + .2, M.joinery, 8); });
      box(d0 - .8, 84, Z - t - .2, d1 + .8, 84.8, Z + t + .2, M.joinery, 8);
      /* walnut fluting over the test room's outer faces: its east side and the front left of the door */
      piece('fluting', 'none');
      for (var fz = 2; fz < Z + t - 1; fz += 2.6) K.rodY(X + t, fz, 0, H - 1, .9, M.joinery, 6);
      for (var fx = 1.5; fx < d0 - 2; fx += 2.6) K.rodY(fx, Z + t, 0, H - 1, .9, M.joinery, 6);
      /* the sliding door, standing half open over the wall, on a bronze track: fluted glass in a walnut frame */
      piece('slide', 'none');
      box(d0 - 4, 86, Z + t, X + 2, 88, Z + t + 2.2, M.metal, 8);
      var s0 = (d0 + d1) / 2 + 2, s1 = s0 + (d1 - d0) + 2, fy = Z + t + 1.15;
      [[s0, s0 + 2.2], [s1 - 2.2, s1]].forEach(function (q) { rbox(q[0], .6, Z + t + .4, q[1], 85.6, Z + t + 1.9, .3, M.joinery, 8); });
      [[.6, 3.6], [82.6, 85.6]].forEach(function (q) { rbox(s0 + 2.2, q[0], Z + t + .4, s1 - 2.2, q[1], Z + t + 1.9, .3, M.joinery, 8); });
      inGroup('clear', function () {
        plane([s0 + 2.2, 3.6, fy], [s1 - s0 - 4.4, 0, 0], [0, 79, 0], M.frost, 6);
        for (var fx = s0 + 3.2; fx < s1 - 2.6; fx += 1.6) K.rodY(fx, fy + .35, 3.6, 82.6, .55, M.frost, 6);
      });
      box(s0 + 3, 36, Z + t + 1.9, s0 + 3.8, 52, Z + t + 2.5, M.metal, 8);
      /* inside: the chair, its stand with the lens arm, a small desk */
      piece('test-chair');
      K.nest(K.facing([46, 0, 92], [0, 0, -1]), function () {
        lathe(0, 0, [[0, 0], [9, 0], [9, 1.2], [3, 2], [2.6, 15], [0, 15]], 20, M.joinery, { step: 99 });
        rbox(-10, 15, -10, 10, 19.5, 9, 2.5, M.sofa, 8);
        K.nest(K.frameOf([0, 19, 9], [1, 0, 0], [0, Math.cos(.28), Math.sin(.28)], [0, -Math.sin(.28), Math.cos(.28)]), function () { rbox(-10, 0, 0, 10, 26, 4, 2.5, M.sofa, 8); });
        [-1, 1].forEach(function (sg) { rbox(sg * 11 - 2, 24, -8, sg * 11 + 2, 25.6, 8, .8, M.joinery, 8); box(sg * 11 - .6, 18, 5, sg * 11 + .6, 24, 6.2, M.joinery, 4); });
        rbox(-8, 4, -18, 8, 6, -11, .8, M.black, 8);                                                  // the footrest
        box(-1.2, 2, -12, 1.2, 4, -9, M.joinery, 4);
      });
      piece('test-stand');
      lathe(72, 80, [[0, 0], [8, 0], [8, 1], [2.2, 1.6], [2.2, 52], [0, 52]], 18, M.joinery, { step: 99 });
      K.rodX(46, 72, 50, 80, .9, M.joinery, 6);
      K.nest(K.frameOf([46, 47, 77], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
        rbox(-9, -3, -2, 9, 5, 2, 2, M.black, 8);
        [-4, 4].forEach(function (x) { lathe(x, -2.05, [[0, -2.06], [1.3, -2.06], [1.3, -2.2], [0, -2.2]].map(function (p) { return p; }), 12, M.clear, { step: 99 }); });
        K.nest(K.frameOf([0, 1, 2], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { [-4, 4].forEach(function (x) { lathe(x, 0, [[0, 0], [1.6, 0], [1.6, .6], [0, .6]], 14, M.sanitary, { step: 99 }); }); });
      });
      piece('test-desk');
      rbox(4, 0, 96, 24, 29, 113, .4, M.joinery, 8); rbox(3, 29, 95, 25, 30.2, 114, .4, M.trim, 8);
      piece('desk-things', 'none');
      rbox(8, 30.2, 100, 20, 30.6, 108, .2, M.black, 30); rbox(9, 30.6, 101, 19, 30.8, 107, .2, M.screen, 30);
    }
    /* the sight chart on the back wall of the test room (wall axes): a lit white box with rows of plain rings, each
       row smaller (no lettering) */
    function chart(u0) {
      var w = 22, h = 32, y0 = 46;
      rbox(u0 - 1, y0 - 1, 0, u0 + w + 1, y0 + h + 1, 2.4, .4, M.joinery, 8);
      plane([u0, y0, 2.45], [w, 0, 0], [0, h, 0], M.shade, 4);
      var rows = [[1, 4.2], [2, 3], [3, 2.2], [4, 1.6], [5, 1.2], [6, .9], [7, .7], [8, .55]], y = y0 + h - 3;
      rows.forEach(function (r) {
        var n = r[0], s = r[1], gap = s * .55, tot = n * s + (n - 1) * gap, x = u0 + (w - tot) / 2;
        y -= s;
        for (var i = 0; i < n; i++) {
          var lx = x + i * (s + gap), rc = s / 2, th = Math.max(.08, s * .1);
          tube(function (q) { var a = 2 * PI * q; return [lx + rc + (rc - th) * Math.cos(a), y + rc + (rc - th) * Math.sin(a), 2.55]; }, th, 14, 4, M.black);
        }
        y -= s * .7;
      });
      box(u0 + 2, y0 + 3.5, 2.45, u0 + w - 2, y0 + 3.75, 2.6, M.accent, 40);                          // a fine blue line under the eighth row
    }
    function desk() {
      var x0 = DESK[0], x1 = DESK[1], z0 = DESK[2], z1 = DESK[3];
      piece('dispensing-desk');
      rbox(x0 + 1, 0, z0, x1 - 1, 28.5, z0 + 16, .4, M.joinery, 8);
      plane([x1 - 1, 3, z0 + 16.02], [x0 - x1 + 2, 0, 0], [0, 23, 0], M.sofa, 8);
      [x0, x1 - 2.2].forEach(function (x) { rbox(x, 0, z0, x + 2.2, 28.5, z1, .4, M.joinery, 8); });
      rbox(x0 - .5, 28.5, z0 - .5, x1 + .5, 30, z1 + .5, .5, M.trim, 8);
      piece('desk-things', 'none');
      /* a lens meter: a small grey instrument with an eyepiece; a laptop; a pair of frames on a cloth */
      /* a stone urn of branches and a stone bowl at the desk's far end */
      lathe(x1 - 8, z0 + 8, [[0, 30], [3, 30], [3.4, 31], [2.4, 32.4], [4.6, 38], [5.2, 44], [4.6, 45], [0, 44]], 24, M.stone, { step: 99 });
      K.reseed(21); K.stems(x1 - 8, z0 + 8, 44, 38, 9);
      K.bowl(x1 - 20, z0 + 10, 30, 4.5, 2.4, M.stone);
      K.nest(K.facing([x0 + 10, 30, z0 + 8], [0, 0, 1]), function () {
        rbox(-4, 0, -4, 4, 2, 4, 1, M.joinery, 8); rbox(-2.4, 2, -3, 2.4, 13, 1, 1, M.joinery, 8);
        K.nest(K.frameOf([0, 12, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { rbox(-3, -2, -1, 3, 3, 5, 1, M.joinery, 8); });
        K.nest(K.frameOf([0, 13.2, -1], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { lathe(0, 0, [[0, 0], [1, 0], [1, 3], [0, 3]], 12, M.black, { step: 99 }); });
        lathe(0, 0, [[0, 6], [2.6, 6], [2.6, 6.4], [0, 6.4]], 16, M.black, { step: 99 });
      });
      K.laptop(x1 - 17, z0 + 9, 30, PI, M.black);
      rbox(x0 + 22, 30, z1 - 10, x0 + 31, 30.15, z1 - 3, .2, M.feature, 30);
      K.nest(K.frameOf([x0 + 26.5, 30.2, z1 - 6], [1, 0, 0], [0, 0, -1], [0, 1, 0]), function () { frames(1, M.black); });
      /* two chairs for the customer: walnut and cognac leather */
      [x0 + 13, x1 - 13].forEach(function (x) {
        piece('chair');
        put(x, z1 + 15, 0, -1, function () {
          [[-8, -7], [8, -7], [-8, 7], [8, 7]].forEach(function (q) { K.rodY(q[0], q[1], 0, 17, .5, M.joinery, 6); });
          rbox(-9, 17, -8.5, 9, 19.5, 8.5, 1.6, M.sofa, 8);
          K.nest(K.frameOf([0, 19, -8.2], [1, 0, 0], [0, Math.cos(.12), -Math.sin(.12)], [0, Math.sin(.12), Math.cos(.12)]), function () { rbox(-8.5, 0, -1.2, 8.5, 13, 1.2, 1.2, M.sofa, 8); });
          [-8, 8].forEach(function (x) { K.rodY(x, -7, 17, 31, .45, M.joinery, 6); });
        });
      });
      piece('staff-chair', 'round');
      put((x0 + x1) / 2, z0 - 12, 0, 1, stool);
    }

    /* ================= walls ================= */
    var T = {
      A: function () {
        chart(TR.door[0] + 1);
        /* behind the desk: a tall white cabinet of stock drawers, and a slim shelf of cases */
        rbox(TR.x + 6, 0, 0, W - 6, 30, 16, .3, M.joinery, 8);
        for (var u = TR.x + 6 + 11; u < W - 8; u += 11) box(u - .15, 2, 15.9, u + .15, 28, 16.05, M.trim, 40);
        box(TR.x + 6, 54, 0, W - 6, 55, 9, M.joinery, 8);
        K.reseed(4);
        for (u = TR.x + 12; u < W - 10; u += 7) rbox(u - 2.6, 55, 2, u + 2.6, 57.2, 7, 1, [M.black, M.feature, M.joinery, M.sofa][Math.floor(K.rnd() * 4)], 8);
      },
      B: function () { },
      C: function () { K.shopfront(W - SHOP[1], W - SHOP[0], H - 20, { door: [W - DOOR[1], W - DOOR[0]], transom: 88, m: M.joinery, riser: 14, riserM: M.joinery, pane: 48 }); },
      D: function () { }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: {}, step: 4 });

    /* ================= floor and furniture ================= */
    herringbone();
    group('furn');
    /* the two bands are built as furniture standing against their walls, so a wall cut away for the overview leaves them whole */
    K.within(K.wallFrame(WALLS.B), function () { band(EB[0], EB[1], true, 0); });
    K.within(K.wallFrame(WALLS.D), function () { band(L - WB[1], L - WB[0], false, 4); });
    bar();
    testRoom();
    desk();

    /* ================= ceiling ================= */
    piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN, []);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR };
  }

  var MX = W - .5;
  var MIRROR = { p: [MX, 63, 237], n: [-1, 0, 0], gap: 6, wall: 'B', pts: [[MX, 44, EB[0]], [MX, 44, EB[1]], [MX, 82, EB[0]], [MX, 82, EB[1]], [MX, 63, 237]] };
  var spec = {
    id: 'eyewear', name: 'Eyewear store', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.4, 2.5, 2.7] },
    softboxes: [
      [[.4, .42, .45], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, H - 34, 0], [0, 0, -1]],
      [[.1, .1, .11], [24, H - 3, 100], [W - 48, 0, 0], [0, 0, L - 140], [0, -1, 0]]
    ],
    view: {
      exposure: 1.25, balance: [.985, .995, 1.02],
      start: { yaw: 304, pitch: 40, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [128, 352], look: [107, 40, 173],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR,
      glows: []
    }
  };

  spec.ui = {
    tab: 'Eyewear store', title: 'Eyewear store', single: true,
    blurb: 'A 14 by 32 ft eyewear store, finished as one design: down both walls a band of bronze-tinted mirror and bronze glass with two lit glass ledges of frames, ninety a side, walnut drawers under them, a fluted stone fitting bar with a leather top, six cognac stools and tilting mirrors, and an eye-test room behind a fluted glass sliding door.',
    strip: [['paint', 1.2], ['floor', 1], ['seats', .8], ['band', .8], ['frames', .5]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Deep olive linen', opts: [['olive', 'Deep olive', '#4a4b35', { paint: '#4a4b35' }]] },
      { id: 'joinery', name: 'Walnut', note: 'The drawers, the cove, the door frame, the stands', opts: [['walnut', 'Walnut', '#4e3324', { joinery: '#4e3324', joineryGrain: .8 }]] },
      { id: 'stone', name: 'Stone', note: 'The fluted fitting bar and the desk top', opts: [['travertine', 'Warm travertine', ['#c4b08c', '#a8936e'], { stone: '#c4b08c', vein: '#a8936e' }]] },
      { id: 'seats', name: 'Leather', note: 'The stools, the chairs and the bar top', opts: [['cognac', 'Cognac', '#55301a', { sofa: '#55301a', sheen: .2, gloss: .45 }]] },
      { id: 'band', name: 'Glass band', note: 'The west wall\'s band, opposite the mirror', opts: [['bronze', 'Bronze glass', '#5a4a38', { feature: '#5a4a38', featureGrain: 0 }]] },
      { id: 'floor', name: 'Floor', note: 'Honed travertine in herringbone, a green marble border and a brass fillet', opts: [['stone', 'Travertine herringbone, green marble border', ['#c1aa83', '#2c3629'], { tile2: '#c1aa83', tileB: [1, [997, 997, 0, 0], '#a58e68'], tile: '#2c3629', tileA: [0, [997, 997, 0, 0], '#7d8f7c'], floor: '#7c6c54', floorB: '#73644e', floorKind: 15 }]] },
      { id: 'frames', name: 'Frames', note: 'Black, tortoiseshell, fine gold and one oxblood', opts: [['mixed', 'Mixed', '#111111', { black: '#111111', wood: '#5a3520', woodGrain: .6, accent: '#6a1d20' }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm white', '#fff1dc', { light: 'neutral' }]] }
    ],
    looks: [
      { id: 'band', name: 'Mirror band', line: 'A band of bronze-tinted mirror and bronze glass down both deep olive walls with ninety frames a side on lit glass ledges, walnut drawers, a fluted stone fitting bar with a cognac leather top, and an eye-test room behind fluted glass',
        set: { paint: 'olive', joinery: 'walnut', stone: 'travertine', seats: 'cognac', band: 'bronze', floor: 'stone', frames: 'mixed', light: 'warm' },
        extra: { trim: '#d9ccb2', linen: '#f1e9da', metal: [.52, .38, .2], rough: 1.3, sanitary: '#5e4529', mirror: '#b39e7e', screen: '#1d1f1c', art: ['#d8c8aa', '#4e3324', '#6a1d20'], mix: [1.1, .9, 1.1], accentLight: 'warm', night: { day: .03, lamps: 3, exposure: 1.3 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.eyewear = spec; }
})(this);
