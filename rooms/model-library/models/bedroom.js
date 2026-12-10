/* Bedroom: sizes are taken from a king bed, standard doors and ceiling heights (see NOTES.md). Same rules as geo.js,
   whose kit it uses. After any change here run:  node tools/bake.js bedroom
   World: x from the window wall (west, 0) to the wardrobe wall (east, 220); z from the bed wall (north, 0) to the door
   wall (south, 180). The bedroom itself is x 0-160; an inner wall at x 160-166 with a round-cornered arch leads to a
   walk-through wardrobe along the east side. Walls: A north (bed), B east (wardrobes), C south (doors), D west (window). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var node = typeof module !== 'undefined' && module.exports;
  var ATLAS = node ? require('./atlas.js') : host.LibAtlas;

  var W = 220, L = 180, H = 120, IN = 160, IN1 = 166;   // inner wall from x 160 to 166
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }
  };
  var FRIEZE = [98, 112];                     // the fluted band under the lit edge of the ceiling
  var ARCH = [14, 56, 94, 13];                 // the opening in the inner wall: z0, z1, top, corner radius
  var BED = [80, 6];                           // centre of the bed's width, and its head
  var FAN = [80, 96];
  var DOWN = [[22, 150], [140, 150], [22, 40], [188, 30], [188, 100], [188, 160]];

  function make(K, F) {
    F = F || {};                                       // a look's furniture choices (models/looks.js): head, pend
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, run = K.run,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval, rect = K.rect;
    var pic = ATLAS.uv;
    var yawFrame = function (x, y, z, a) { return frameOf([x, y, z], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]); };

    /* ---------------- wall helpers (wall axes: u along, y up, d into the room) ---------------- */
    function panes(len, holes, m, d) {
      var u = 0;
      holes.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (h) {
        if (h[0] > u) plane([u, 0, d], [h[0] - u, 0, 0], [0, H, 0], m, 3);
        if (h[1] > 0) plane([h[0], 0, d], [h[2] - h[0], 0, 0], [0, h[1], 0], m, 3);
        if (h[3] < H) plane([h[0], h[3], d], [h[2] - h[0], 0, 0], [0, H - h[3], 0], m, 3);
        u = h[2];
      });
      if (u < len) plane([u, 0, d], [len - u, 0, 0], [0, H, 0], m, 3);
    }
    function reveal(h, depth, m) {
      plane([h[0], h[1], -depth], [0, h[3] - h[1], 0], [0, 0, depth], m, 4);
      plane([h[2], h[1], 0], [0, h[3] - h[1], 0], [0, 0, -depth], m, 4);
      plane([h[0], h[3], 0], [h[2] - h[0], 0, 0], [0, 0, -depth], m, 4);
      if (h[1] > 0) plane([h[0], h[1], -depth], [h[2] - h[0], 0, 0], [0, 0, depth], m, 4);
    }
    function skirting(u0, u1, m, hgt) { K.skirt(u0, u1, m, hgt); }
    function reeded(u0, u1, y0, y1, pitch, amp, m, d0, stepY) {
      var nf = Math.max(1, Math.round((u1 - u0) / pitch)), U = [], Y = [];
      for (var i = 0; i <= nf * 4; i++) U.push(i / (nf * 4));
      var ny = Math.max(1, Math.ceil((y1 - y0) / (stepY || 8)));
      for (i = 0; i <= ny; i++) Y.push(i / ny);
      surf(U, Y, function (s, t) {
        var f = (s * nf) % 1;
        return [lerp(u0, u1, s), lerp(y0, y1, t), d0 + amp * Math.pow(Math.abs(Math.sin(PI * f)), .7)];
      }, m, { out: function () { return [0, 0, 1]; } });
    }
    /* a raised moulding round a panel: a little ogee, 1.6 in wide */
    var OGEE = [[0, 0], [0, .35], [.35, .7], [.9, .85], [1.3, .5], [1.6, 0]];
    function panel(u0, y0, u1, y1) { run(rect(u0, y0, u1, y1), OGEE, M.trim, 0, false, 6); }
    function frame(u0, y0, u1, y1, w, depth, m) {
      box(u0, y0, 0, u1, y0 + w, depth, m, 6, 'z'); box(u0, y1 - w, 0, u1, y1, depth, m, 6, 'z');
      box(u0, y0 + w, 0, u0 + w, y1 - w, depth, m, 6, 'z'); box(u1 - w, y0 + w, 0, u1, y1 - w, depth, m, 6, 'z');
    }
    function picture(name, u0, y0, u1, y1, fw, depth, fm, mat) {
      if (mat) plane([u0 + fw - .3, y0 + fw - .3, .25], [u1 - u0 - 2 * fw + .6, 0, 0], [0, y1 - y0 - 2 * fw + .6, 0], mat, 4);
      var p = mat ? 2.4 : 0;
      plane([u0 + fw + p, y0 + fw + p, .45], [u1 - u0 - 2 * (fw + p), 0, 0], [0, y1 - y0 - 2 * (fw + p), 0], M.tex, 6, pic(name));
      frame(u0, y0, u1, y1, fw, depth, fm);
    }
    function door(u0, u1, top) {
      plane([u0 + 1.5, 0, .5], [u1 - u0 - 3, 0, 0], [0, top - 1.5, 0], M.blackdoor, 6);
      box(u0, 0, 0, u0 + 1.5, top, 1.1, M.blackdoor, 8, 'zy'); box(u1 - 1.5, 0, 0, u1, top, 1.1, M.blackdoor, 8, 'zy');
      box(u0, top - 1.5, 0, u1, top, 1.1, M.blackdoor, 8, 'z');
      var hx = u1 - 4.5;
      rbox(hx - .5, 38, .5, hx + .5, 42, 1.2, .3, M.brass, 2);
      tube(function (s) { return [hx - 4.5 * s, 40, 2.3]; }, .35, 6, 6, M.brass);
      tube(function (s) { return [hx, 40, 1.1 + 1.2 * s]; }, .3, 3, 6, M.brass);
    }
    /* the frieze, the trim under it and the ledge over it that hides the light */
    function frieze(u0, u1) {
      plane([u0, FRIEZE[0], 0], [u1 - u0, 0, 0], [0, FRIEZE[1] - FRIEZE[0], 0], M.trim, 6);
      reeded(u0, u1, FRIEZE[0] + 1.5, FRIEZE[1], 2.2, .8, M.trim, .3, 4);
      box(u0, FRIEZE[0] - 1.2, 0, u1, FRIEZE[0] + 1.5, 1.6, M.trim, 6, 'z');
      box(u0, FRIEZE[1], 0, u1, FRIEZE[1] + 1.4, 5, M.trim, 6, 'z');
      plane([u0, FRIEZE[1] - .05, 3.6], [u1 - u0, 0, 0], [0, 0, -1.4], M.strip, 6);
    }

    /* ---------------- walls ---------------- */
    var WIN = [50, 0, 140, 100];
    var DETAIL = {
      A: function () {                                 // the bed wall: three moulded panels, four small prints
        plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.sagewall, 3);
        skirting(0, IN, M.trim);
        frieze(0, IN);
        panel(44, 50, 116, 92); panel(9, 30, 37, 92); panel(123, 30, 151, 92);
        picture('botA', 60, 64, 74, 81, .8, 1, M.oak, M.linen);
        picture('botB', 86, 64, 100, 81, .8, 1, M.oak, M.linen);
        picture('botC', 16, 62, 30, 79, .8, 1, M.oak, M.linen);
        picture('botA', 130, 62, 144, 79, .8, 1, M.oak, M.linen);
      },
      B: function () {                                 // the far wall of the wardrobe passage
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.sagewall, 3);
      },
      C: function () {                                 // the bedroom door and, past the inner wall, the way to the bath
        panes(W, [[20, 0, 50, 84], [72, 0, 108, 84]], M.sagewall, 0);
        door(20, 50, 84); door(72, 108, 84);
        skirting(W - IN, 72, M.trim); skirting(108, W, M.trim);
        frieze(W - IN, W);
        panel(112, 30, 150, 92); panel(156, 30, 208, 92);
      },
      D: function () {                                 // the window, between linen curtains
        panes(L, [WIN], M.sagewall, 0);
        reveal(WIN, 5, M.sagewall);
        plane([WIN[0], 0, -5], [WIN[2] - WIN[0], 0, 0], [0, WIN[3], 0], M.daylight, 6);
        [WIN[0] + 1, WIN[0] + 44, WIN[2] - 3].forEach(function (u) { box(u, 0, -5, u + 2, WIN[3], -3.6, M.black, 8, 'z'); });
        box(WIN[0], 70, -5, WIN[2], 71.6, -3.6, M.black, 8, 'z');
        box(WIN[0], WIN[1], -5, WIN[2], WIN[1] + 2, -3.4, M.black, 8, 'z'); box(WIN[0], WIN[3] - 2, -5, WIN[2], WIN[3], -3.4, M.black, 8, 'z');
        skirting(0, WIN[0], M.trim); skirting(WIN[2], L, M.trim);
        frieze(0, L);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor ---------------- */
    group('floor');
    plane([0, 0, L], [W, 0, 0], [0, 0, -L], M.marbleC, 4);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the rug: cream with a brown lattice, fringed at the ends */
    var RUG = [30, 52, 130, 170];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.tex, 4, function (s, t) { return pic('rugB')(t, s); });
    box(RUG[0], 0, RUG[1], RUG[2], .5, RUG[3], M.cushBeige, 8, 'yY');

    /* the bed: cane headboard in an oak frame, a bent oak rail over it, oak base, quilted white cover and a sage throw */
    var bx = BED[0], bz = BED[1];
    if (F.head === 'channel') {                        // a tall upholstered headboard in upright channels, in a slim timber surround
      box(14, 17, 0, 146, 55, 1.2, M.oak, 6);
      for (var hc = 0; hc < 12; hc++) rbox(17.2 + hc * 10.5, 19, 1.2, 17.2 + hc * 10.5 + 10.1, 53, 4.6, 1.7, M.cushBeige, 4);
    } else {
      box(14, 17, 0, 146, 47, 1.4, M.oak, 6);
      [[16, bx - 1], [bx + 1, 144]].forEach(function (p) {
        plane([p[0], 19, 1.45], [p[1] - p[0], 0, 0], [0, 26, 0], M.cane, 2);
        box(p[0] - 2, 17, 1.4, p[0], 47, 2.6, M.oak, 6); box(p[1], 17, 1.4, p[1] + 2, 47, 2.6, M.oak, 6);
        box(p[0], 45, 1.4, p[1], 47, 2.6, M.oak, 6); box(p[0], 17, 1.4, p[1], 19, 2.6, M.oak, 6);
      });
      /* up from the frame at each end, round a 4 in bend, and across */
      var RR = 4, RA = 2, RB = 51.2 - RR - 46, RL = 2 * RB + PI * RR + (100 - 2 * RR);
      var rail = function (s) {
        var d = s * RL, th;
        if (d < RB) return [30, 46 + d];
        d -= RB; if (d < PI * RR / 2) { th = PI - d / RR; return [30 + RR + RR * Math.cos(th), 46 + RB + RR * Math.sin(th)]; }
        d -= PI * RR / 2; if (d < 100 - 2 * RR) return [30 + RR + d, 51.2];
        d -= 100 - 2 * RR; if (d < PI * RR / 2) { th = PI / 2 - d / RR; return [130 - RR + RR * Math.cos(th), 46 + RB + RR * Math.sin(th)]; }
        d -= PI * RR / 2; return [130, 46 + RB - d];
      };
      tube(function (s) { var p = rail(s); return [p[0], p[1], RA + .2]; }, .9, 60, 8, M.oak);
      /* reading lamps on the headboard */
      [bx - 28, bx + 28].forEach(function (x) {
        box(x - 1, 36, 1.4, x + 1, 43, 2.4, M.black, 4);
        tube(function (s) { return [x, 40 - 1.5 * s, 2.4 + 2.2 * s]; }, .9, 4, 10, M.black);
      });
    }
    rbox(bx - 39, 7, bz, bx + 39, 15, bz + 82, 1.2, M.oak, 6);
    [[bx - 36, bz + 3], [bx + 36, bz + 3], [bx - 36, bz + 79], [bx + 36, bz + 79]].forEach(function (p) { oval(p[0], p[1], 1.4, 1.4, 0, 7, M.oak, { round: .3 }); });
    rbox(bx - 38, 15, bz + 1, bx + 38, 25, bz + 80, 2.4, M.bedding, 5);
    /* the cover falls over the sides; the throw lies across the lower half */
    rbox(bx - 39.5, 12, bz + 26, bx + 39.5, 27, bz + 83, 2.6, M.bedding, 5);
    rbox(bx - 40, 11, bz + 34, bx + 40, 27.6, bz + 50, 2.2, M.mint, 4);
    /* pillows: two big white ones with a frill, two velvet sage cushions in front */
    [bx - 18, bx + 18].forEach(function (x, k) {
      K.pillow(x, 33, bz + 9, 15, 10, 4, -1.25, M.bedding, 0);
      K.pillow(x, 30, bz + 17, 11.5, 8, 3.6, -1.05, M.mint, 0);
    });
    /* floating oak bedside chests */
    [[14, 38], [122, 146]].forEach(function (p) {
      rbox(p[0], 14, 1.4, p[1], 27, 20, .6, M.oak, 4);
      plane([p[0] + .5, 20.4, 20.05], [p[1] - p[0] - 1, 0, 0], [0, .25, 0], M.walnut, 6);
      lathe((p[0] + p[1]) / 2, 20.3, [[0, 23.4], [.6, 23.5], [.6, 23.9], [0, 23.9]], 8, M.brass);
    });
    /* on the left: books, two candlesticks; on the right: a vase of dried grass */
    box(18, 27, 6, 27, 28.4, 14, M.bookD, 6); box(18.5, 28.4, 6.5, 26.5, 29.4, 13.5, M.bookA, 6);
    [31, 34].forEach(function (x, k) { lathe(x, 10, [[0, 27], [1.3, 27.1], [1.3, 27.6], [.35, 28], [.35, 33 + k * 2], [.6, 33.4 + k * 2], [0, 33.4 + k * 2]], 10, M.brass); tube(function (s) { return [x, 33.4 + k * 2 + 6 * s, 10]; }, .35, 4, 6, M.potdark); });
    lathe(138, 10, [[0, 27], [2.4, 27.1], [3.2, 30], [2.6, 34], [1.6, 35], [0, 35]], 14, M.glass);
    for (var i = 0; i < 10; i++) (function (a, h) {
      var tip = [138 + Math.cos(a) * 6, 35 + h, 10 + Math.sin(a) * 3];
      tube(function (s) { return [lerp(138, tip[0], s), lerp(34, tip[1] - 5, s), lerp(10, tip[2], s)]; }, .14, 6, 4, M.dry);
      K.ellipsoid(tip[0], tip[1], tip[2], 1.2, 5, 1.2, M.dry, 8, 6);
    })(i / 10 * 2 * PI, 6 + (i * 37 % 7));

    /* the bench at the foot: a sage herringbone cushion with oat sides on a slim oak frame */
    var BE = [bx - 30, bz + 92, bx + 30, bz + 108];
    rbox(BE[0] + .4, 13.6, BE[1] + .4, BE[2] - .4, 19, BE[3] - .4, 2.2, M.oat, 3);
    plane([BE[0] + 1.6, 19.02, BE[3] - 1.6], [BE[2] - BE[0] - 3.2, 0, 0], [0, 0, -(BE[3] - BE[1] - 3.2)], M.tex, 3, pic('bench'));
    [[BE[0] + 1, BE[1] + 1], [BE[2] - 1, BE[1] + 1], [BE[0] + 1, BE[3] - 1], [BE[2] - 1, BE[3] - 1], [bx, BE[1] + 1], [bx, BE[3] - 1]].forEach(function (p) { box(p[0] - .5, 0, p[1] - .5, p[0] + .5, 13.6, p[1] + .5, M.oak, 6); });
    box(BE[0] + .5, 12.6, BE[1] + .5, BE[2] - .5, 13.6, BE[1] + 1.5, M.oak, 6); box(BE[0] + .5, 12.6, BE[3] - 1.5, BE[2] - .5, 13.6, BE[3] - .5, M.oak, 6);
    box(BE[0] + .5, 3, BE[1] + .5, BE[2] - .5, 3.8, BE[1] + 1.5, M.oak, 6); box(BE[0] + .5, 3, BE[3] - 1.5, BE[2] - .5, 3.8, BE[3] - .5, M.oak, 6);

    /* plants: white flowers by the window, a monstera by the arch, a tall dracaena in the near corner */
    function potPlant(x, z, r, h, m) { lathe(x, z, [[0, 0], [r * .8, 0], [r, h * .3], [r, h], [r - .6, h], [r - .6, h - 1], [0, h - 1]], 22, m); }
    potPlant(10, 34, 8, 13, M.potdark);
    var fr = K.rng(11);
    for (i = 0; i < 26; i++) K.ellipsoid(10 + (fr() - .5) * 16, 16 + fr() * 22, 34 + (fr() - .5) * 16, 3.2, 2.6, 3.2, i % 3 ? M.leaf : M.bedding, 8, 6, [i + 3, .3]);
    for (i = 0; i < 9; i++) K.ellipsoid(10 + (fr() - .5) * 14, 30 + fr() * 10, 34 + (fr() - .5) * 14, 3.6, 3, 3.6, M.bedding, 10, 7, [i + 40, .28]);
    potPlant(148, 66, 8, 12, M.pot);
    var mr = K.rng(23);
    for (i = 0; i < 9; i++) (function (a, h) {
      var base = [148, 12, 66], tip = [148 + Math.cos(a) * 12, 12 + h, 66 + Math.sin(a) * 12];
      tube(function (s) { return [lerp(base[0], tip[0], s), lerp(base[1], tip[1], s) + 3 * Math.sin(PI * s), lerp(base[2], tip[2], s)]; }, .3, 8, 5, M.leaf);
      var dir = [Math.cos(a), 0, Math.sin(a)];
      K.blade(tip, [tip[0] + dir[0] * 14, tip[1] - 4, tip[2] + dir[2] * 14], 6, 3, M.leaf, 8, .15);
    })(i / 9 * 2 * PI + mr(), 20 + mr() * 30);
    lathe(150, 166, [[0, 0], [8, 0], [8.4, 14], [7.8, 15], [0, 15]], 22, M.pot);
    var dr = K.rng(31);
    [[0, 0, 62], [2, 1, 48]].forEach(function (cane, c) {
      var top = [150 + cane[0], cane[2], 166 + cane[1]];
      tube(function (s) { return [150 + cane[0] * s, 15 + (top[1] - 15) * s, 166 + cane[1] * s]; }, 1, 10, 6, M.trunk);
      for (var b = 0; b < 26; b++) {
        var a = dr() * 2 * PI, up = .2 + dr() * 1.1, l = 10 + dr() * 8;
        K.blade([top[0], top[1] - dr() * 6, top[2]], [top[0] + Math.cos(a) * l, top[1] + up * l * .7, top[2] + Math.sin(a) * l], .8, 2.5, M.leaf, 5, .2);
      }
    });

    /* the pendants each side of the bed: brass drums on long rods */
    [26, 134].forEach(function (x) {
      tube(function (s) { return [x, lerp(H, 60, s), 12]; }, .25, 8, 6, M.brass);
      if (F.pend === 'globe') {                        // an opal globe under a small brass cap
        lathe(x, 12, [[0, 60.6], [1.8, 60.6], [2.3, 59], [0, 59]], 14, M.brass);
        K.ellipsoid(x, 53.4, 12, 6.2, 6.2, 6.2, M.shade, 22, 14);
        return;
      }
      lathe(x, 12, [[8, 50], [8, 60.4], [1, 60.6], [0, 60.6]], 32, M.brass);
      lathe(x, 12, [[7.7, 60], [7.7, 50.2]], 32, M.shade);
      lathe(x, 12, [[0, 50.8], [7.7, 50.8]], 32, M.glass);
    });

    /* ---------------- the inner wall with its arch (it goes down with the wardrobe wall) ---------------- */
    group('atB');
    var A0 = ARCH[0], A1 = ARCH[1], AT = ARCH[2], AR = ARCH[3];
    function archTop(u) {
      if (u < A0 + AR) { var d = A0 + AR - u; return AT - AR + Math.sqrt(Math.max(0, AR * AR - d * d)); }
      if (u > A1 - AR) { d = u - (A1 - AR); return AT - AR + Math.sqrt(Math.max(0, AR * AR - d * d)); }
      return AT;
    }
    /* the edge of the opening, from the foot of one jamb round to the foot of the other */
    var edge = function (s) {
      var a = AT - AR, arc = PI * AR / 2, straight = A1 - A0 - 2 * AR, total = 2 * a + 2 * arc + straight, d = s * total, th;
      if (d < a) return [A0, d];
      d -= a; if (d < arc) { th = PI - d / AR; return [A0 + AR + AR * Math.cos(th), a + AR * Math.sin(th)]; }
      d -= arc; if (d < straight) return [A0 + AR + d, AT];
      d -= straight; if (d < arc) { th = PI / 2 - d / AR; return [A1 - AR + AR * Math.cos(th), a + AR * Math.sin(th)]; }
      d -= arc; return [A1, a - d];
    };
    var EDGE = []; for (i = 0; i <= 64; i++) EDGE.push(i / 64);
    function face(o, U, N, flip) {
      within(frameOf(o, U, [0, 1, 0], N), function () {
        var u = function (v) { return flip ? L - v : v; };
        /* full-height runs each side of the opening, then the head over it, following the round corners */
        [[0, A0], [A1, L]].forEach(function (p) { var a = u(p[0]), b = u(p[1]); plane([Math.min(a, b), 0, 0], [Math.abs(b - a), 0, 0], [0, H, 0], M.sagewall, 3); });
        surf(range(32), range(6), function (s, t) { var z = lerp(A0, A1, s); return [u(z), lerp(archTop(z), H, t), 0]; }, M.sagewall, { n: function () { return [0, 0, 1]; } });
      });
    }
    face([IN, 0, 0], [0, 0, 1], [-1, 0, 0], false);
    face([IN1, 0, L], [0, 0, -1], [1, 0, 0], true);
    /* the reveal of the opening, through the wall */
    surf(EDGE, [0, 1], function (s, t) { var e = edge(s); return [lerp(IN, IN1, t), e[1], e[0]]; }, M.sagewall, { out: function (p) { return [0, 46 - p[1], (A0 + A1) / 2 - p[2]]; } });
    plane([IN, H, 0], [0, 0, L], [IN1 - IN, 0, 0], M.sagewall, 12);
    within(frameOf([IN, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () {
      /* a slim casing round the arch */
      for (var k = 0; k < 64; k++) (function (s0, s1) {
        var p0 = edge(s0), p1 = edge(s1);
        var n0 = edge(Math.min(1, s0 + .005)), dx = n0[0] - p0[0], dy = n0[1] - p0[1], l = Math.sqrt(dx * dx + dy * dy) || 1, ox = dy / l, oy = -dx / l;
        var q = edge(Math.min(1, s1 + .005)), ex = q[0] - p1[0], ey = q[1] - p1[1], l2 = Math.sqrt(ex * ex + ey * ey) || 1, ox2 = ey / l2, oy2 = -ex / l2;
        surf([0, 1], [0, .5, 1], function (s, t) {
          var p = s ? p1 : p0, o = s ? [ox2, oy2] : [ox, oy], w = -2.6 * t;
          return [p[0] + o[0] * w, p[1] + o[1] * w, .9 * Math.sin(PI * t)];
        }, M.trim, { out: function () { return [0, 0, 1]; } });
      })(k / 64, (k + 1) / 64);
      skirting(0, A0, M.trim); skirting(A1, L, M.trim);
      frieze(0, L);
      /* the big painting in its moulded frame, a narrow panel by the arch */
      panel(76, 34, 132, 106);
      picture('hills', 82, 42, 126, 98, .9, 1.2, M.oak, null);
      panel(62, 12, 70, 92);
    });
    within(frameOf([IN1, 0, L], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { skirting(0, L - A1, M.trim); skirting(L - A0, L, M.trim); });

    /* the oak chest of drawers under the painting, a glass globe lamp on it */
    var CX0 = 140, CZ0 = 74, CZ1 = 136;
    rbox(CX0, 6, CZ0, IN, 33, CZ1, .5, M.oak, 5);
    rbox(CX0 - .6, 33, CZ0 - .6, IN, 34.4, CZ1 + .6, .4, M.oak, 5);
    [[CX0 + 1.5, CZ0 + 1.5], [CX0 + 1.5, CZ1 - 1.5], [IN - 2, CZ0 + 1.5], [IN - 2, CZ1 - 1.5]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [.7, 0], [1, 6], [0, 6]], 8, M.oak); });
    for (var r = 0; r < 3; r++) for (var c = 0; c < 2; c++) {
      var z0 = CZ0 + 1 + c * 30, y0 = 7 + r * 8.7;
      rbox(CX0 - .5, y0 + .25, z0 + .25, CX0 + .5, y0 + 8.45, z0 + 29.75, .35, M.oak, 6);
      lathe(CX0 - .9, z0 + 15, [[0, y0 + 3.6], [.5, y0 + 3.7], [.5, y0 + 4.9], [0, y0 + 5]], 8, M.brass);
    }
    lathe(150, 84, [[0, 34.4], [1.6, 34.5], [1.6, 36], [0, 36]], 12, M.brass);
    K.ellipsoid(150, 40.4, 84, 4.6, 4.6, 4.6, M.glass, 18, 12);

    /* the wardrobes along the far wall: cane panels in oak frames, lofts over, brass pulls */
    var WX = W - 24;
    box(WX, 0, 0, W, 2, L - 40, M.walnut, 8);
    for (var z = 2, n = 0; z + 18 <= L - 42; z += 18.5, n++) {
      box(WX - .6, 2, z, WX, 92, z + 18, M.oak, 8, 'X');
      plane([WX - .65, 7, z + 3], [0, 0, 12], [0, 80, 0], M.cane, 2);
      box(WX - .8, 92.5, z, WX, 112, z + 18, M.oak, 8, 'X');
      plane([WX - .85, 95.5, z + 3], [0, 0, 12], [0, 13.5, 0], M.cane, 2);
      var hz = n % 2 ? z + 2.4 : z + 15.6;
      box(WX - 2, 40, hz - .3, WX - .6, 56, hz + .3, M.brass, 4);
    }
    box(WX, 112, 0, W, H, L - 40, M.sagewall, 8);

    group('atA');
    box(.5, 0, .5, 1, .5, 1, M.trim, 4);
    group('atC');
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.trim, 4);

    group('atD');
    /* oat linen curtains each side of the window, gathered; a sheer between */
    function drape(z0, z1, folds, seed) {
      var parts = 6, Y = range(4);
      for (var p = 0; p < parts; p++) (function (p) {
        surf(range(folds * 8), Y, function (s, t) {
          var y = .4 + (FRIEZE[0] - 2) * (p + t) / parts, f = Math.sin(s * 2 * PI * folds + seed) + .25 * Math.sin(s * 2 * PI * folds * 2.3 + y * .05);
          return [2 + 2 + f * 2, y, lerp(z0, z1, s)];
        }, M.tex, { out: function () { return [1, 0, 0]; }, uv: function (s, t) { return pic('linen')(s, t); } });
      })(p);
    }
    drape(14, 50, 12, 0); drape(112, 168, 16, 2);
    group('sheer');
    surf(range(90), range(12), function (s, t) { return [3.4 + .5 * Math.sin(s * 2 * PI * 24), .4 + (FRIEZE[0] - 2) * t, lerp(50, 112, s)]; }, M.sheer, { out: function () { return [1, 0, 0]; } });
    group('atD');
    box(0, FRIEZE[0] - 1.4, 10, 8, FRIEZE[0] - .6, 160, M.trim, 6, 'x');

    /* ---------------- ceiling ---------------- */
    group('ceil');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.ceilp, 6);
    DOWN.forEach(function (p) {
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, rr = t ? 1.5 : 0; return [p[0] + rr * Math.cos(th), H - .1, p[1] + rr * Math.sin(th)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, rr = t ? 2.4 : 1.5; return [p[0] + rr * Math.cos(th), H - .15, p[1] + rr * Math.sin(th)]; }, M.black, { n: function () { return [0, -1, 0]; } });
    });
    /* the ceiling fan: a black motor, five walnut blades */
    var F = FAN;
    lathe(F[0], F[1], [[0, H], [3.4, H - .1], [3.4, H - 2], [.7, H - 3], [.7, 107], [0, 107]], 14, M.black);
    lathe(F[0], F[1], [[0, 107], [5.6, 106.6], [6, 104.6], [5, 102.6], [2.6, 101.6], [0, 101.4]], 20, M.black);
    lathe(F[0], F[1], [[0, 101.3], [2, 101.3]], 14, M.glass);
    for (i = 0; i < 5; i++) within(yawFrame(F[0], 104.6, F[1], i / 5 * 2 * PI + .4), function () {
      box(3, -.6, -1, 9, .2, 1, M.black, 4);
      within(frameOf([0, 0, 0], [1, 0, 0], [0, Math.cos(.12), Math.sin(.12)], [0, -Math.sin(.12), Math.cos(.12)]), function () { rbox(8, -.3, -2.9, 29, .3, 2.9, .3, M.walnut, 4); });
    });
  }

  var room = {
    id: 'bedroom', name: 'bedroom', size: [W, L], H: H, WALLS: WALLS, make: make,
    attach: { atA: 0, atB: 1, atC: 2, atD: 3 }, sheer: 3,
    albedo: {
      sagewall: [.82, .84, .79], trim: [.85, .86, .82], ceilp: [.88, .88, .85], marbleC: [.82, .74, .60], oak: [.66, .52, .36],
      bedding: [.86, .85, .82], mint: [.46, .58, .48], cane: [.72, .58, .38], cushBeige: [.70, .64, .54], oat: [.72, .68, .58]
    },
    emit: { downlight: [22, 19, 14], strip: [11, 8.6, 5.0], shade: [1.6, 1.15, .6], glass: [2.4, 1.9, 1.2] },
    softboxes: [[[.30, .29, .26], [10, H - 2, 30], [140, 0, 0], [0, 0, 130], [0, -1, 0]], [[.40, .37, .32], [IN1 + 2, H - 2, 4], [W - IN1 - 30, 0, 0], [0, 0, L - 8], [0, -1, 0]]],
    view: {
      exposure: 2.0, balance: [1.0, .99, .97], fill: 1.12,
      start: { yaw: -56 * PI / 180, pitch: 40 * PI / 180 },
      centre: [W / 2, 30, L / 2],
      entry: [40, 150], look: [90, 40, 10],
      env: [80, 60, 100],
      skirtEnds: {},
      glows: DOWN.map(function (p) { return [p[0], H - 1, p[1], 5, .3]; }).concat([[26, 50, 12, 12, .25], [134, 50, 12, 12, .25], [150, 40, 84, 8, .15]])
    }
  };

  if (node) module.exports = room; else { host.LibRooms = host.LibRooms || {}; host.LibRooms.bedroom = room; }
})(this);
