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
  var FAN = [80, 47];                         // over the middle of the bed
  /* downlights on a setting-out grid: two rows of two, symmetrical about the bed's centre line (x 80) and clear of the fan's
     sweep, and two on the centre line of the wardrobe walk-through */
  var DOWN = [[24, 112], [136, 112], [24, 152], [136, 152], [181, 40], [181, 110]];

  function make(K, F) {
    F = F || {};                                       // a look's furniture choices (models/looks.js): head, pend
    if (F.theme === 'japandi') return makeJapandi(K, F);   // the other themes are built in full below; this is the first, 'panelled'
    if (F.theme === 'walnut') return makeWalnut(K, F);
    if (F.theme === 'deco') return makeDeco(K, F);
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
    var WIN = [50, 0, 140, 92];                       // head +2337, under the curtain track and the frieze
    var DETAIL = {
      A: function () {                                 // the bed wall: three moulded panels, four small prints
        plane([0, 0, 0], [IN1, 0, 0], [0, H, 0], M.sagewall, 3);
        /* the passage end of the wall (x 166 to 220) goes down with the inner wall (group atB, world axes: wall A's are the same), so the cut-away never shows the passage */
        group('atB'); plane([IN1, 0, 0], [W - IN1, 0, 0], [0, H, 0], M.sagewall, 3); group('wallA');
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
    plane([0, 0, L], [IN1, 0, 0], [0, 0, -L], M.marbleC, 4);
    group('atB'); plane([IN1, 0, L], [W - IN1, 0, 0], [0, 0, -L], M.marbleC, 4);      // the passage floor: it goes down with the inner wall

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the rug: cream with a brown lattice, fringed at the ends */
    var RUG = [30, 52, 130, 170];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.rugTex, 4, function (s, t) { return pic('rugB')(t, s); });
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
    plane([BE[0] + 1.6, 19.02, BE[3] - 1.6], [BE[2] - BE[0] - 3.2, 0, 0], [0, 0, -(BE[3] - BE[1] - 3.2)], M.benchTex, 3, pic('bench'));
    [[BE[0] + 1, BE[1] + 1], [BE[2] - 1, BE[1] + 1], [BE[0] + 1, BE[3] - 1], [BE[2] - 1, BE[3] - 1], [bx, BE[1] + 1], [bx, BE[3] - 1]].forEach(function (p) { box(p[0] - .5, 0, p[1] - .5, p[0] + .5, 13.6, p[1] + .5, M.oak, 6); });
    box(BE[0] + .5, 12.6, BE[1] + .5, BE[2] - .5, 13.6, BE[1] + 1.5, M.oak, 6); box(BE[0] + .5, 12.6, BE[3] - 1.5, BE[2] - .5, 13.6, BE[3] - .5, M.oak, 6);
    box(BE[0] + .5, 3, BE[1] + .5, BE[2] - .5, 3.8, BE[1] + 1.5, M.oak, 6); box(BE[0] + .5, 3, BE[3] - 1.5, BE[2] - .5, 3.8, BE[3] - .5, M.oak, 6);

    /* plants: white flowers by the window, 200 off wall D (clear of the curtain's stack-back) and past the bedside chest's drawers; a tall dracaena by the chest */
    function potPlant(x, z, r, h, m) { lathe(x, z, [[0, 0], [r * .8, 0], [r, h * .3], [r, h], [r - .6, h], [r - .6, h - 1], [0, h - 1]], 22, m); }
    potPlant(15, 48, 7, 13, M.potdark);
    var fr = K.rng(11);
    for (i = 0; i < 26; i++) K.ellipsoid(15 + (fr() - .5) * 10, 16 + fr() * 22, 48 + (fr() - .5) * 14, 3.2, 2.6, 3.2, i % 3 ? M.leaf : M.bedding, 8, 6, [i + 3, .3]);
    for (i = 0; i < 9; i++) K.ellipsoid(15 + (fr() - .5) * 9, 30 + fr() * 10, 48 + (fr() - .5) * 12, 3.6, 3, 3.6, M.bedding, 10, 7, [i + 40, .28]);
    var DR = [151, 140];                          // the dracaena: by the chest on the inner wall, clear of the door's swing and the hero's view
    lathe(DR[0], DR[1], [[0, 0], [8, 0], [8.4, 14], [7.8, 15], [0, 15]], 22, M.pot);
    var dr = K.rng(31);
    [[0, 0, 62], [2, 1, 48]].forEach(function (cane, c) {
      var top = [DR[0] + cane[0], cane[2], DR[1] - cane[1]];
      tube(function (s) { return [DR[0] + cane[0] * s, 15 + (top[1] - 15) * s, DR[1] - cane[1] * s]; }, 1, 10, 6, M.trunk);
      for (var b = 0; b < 26; b++) {
        var a = dr() * 2 * PI, up = .2 + dr() * 1.1, l = 10 + dr() * 8;
        K.blade([top[0], top[1] - dr() * 6, top[2]], [Math.min(IN - 2, Math.max(3, top[0] + Math.cos(a) * l)), top[1] + up * l * .7, Math.min(L - 2, top[2] + Math.sin(a) * l)], .8, 2.5, M.leaf, 5, .2);   // kept inside the walls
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

    /* the oak chest of drawers under the painting, a glass globe lamp on it: 450 deep and 914 long, set past the foot of the
       bed so the bed's side keeps 1041 clear its whole length and the door's swing clears its corner by 615 */
    var CX0 = IN - 17.7, CZ0 = 92, CZ1 = 128, CP = (CZ1 - CZ0 - 2) / 2;
    rbox(CX0, 6, CZ0, IN, 33, CZ1, .5, M.oak, 5);
    rbox(CX0 - .6, 33, CZ0 - .6, IN, 34.4, CZ1 + .6, .4, M.oak, 5);
    [[CX0 + 1.5, CZ0 + 1.5], [CX0 + 1.5, CZ1 - 1.5], [IN - 2, CZ0 + 1.5], [IN - 2, CZ1 - 1.5]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [.7, 0], [1, 6], [0, 6]], 8, M.oak); });
    for (var r = 0; r < 3; r++) for (var c = 0; c < 2; c++) {
      var z0 = CZ0 + 1 + c * CP, y0 = 7 + r * 8.7;
      rbox(CX0 - .5, y0 + .25, z0 + .25, CX0 + .5, y0 + 8.45, z0 + CP - .25, .35, M.oak, 6);
      lathe(CX0 - .9, z0 + CP / 2, [[0, y0 + 3.6], [.5, y0 + 3.7], [.5, y0 + 4.9], [0, y0 + 5]], 8, M.brass);
    }
    lathe(151, CZ0 + 7, [[0, 34.4], [1.6, 34.5], [1.6, 36], [0, 36]], 12, M.brass);
    K.ellipsoid(151, 40.4, CZ0 + 7, 4.6, 4.6, 4.6, M.glass, 18, 12);

    /* the wardrobes along the far wall: cane panels in oak frames, lofts over. The doors slide on a twin track (the walk-through
       is 720 clear): doors 1, 3, 5, 7 on the outer track with brass bar pulls, 2, 4, 6 on the inner track, 1 in back, with flush pulls */
    var WX = W - 24;
    box(WX, 0, 0, W, 2, L - 40, M.walnut, 8);
    for (var z = 2, n = 0; z + 18 <= L - 42; z += 18.5, n++) {
      var back = n % 2 ? 1 : 0, hz = n % 2 ? z + 2.4 : z + 15.6;
      box(WX - .6 + back, 2, z, WX + back, 92, z + 18, M.oak, 8, 'X');
      plane([WX - .65 + back, 7, z + 3], [0, 0, 12], [0, 80, 0], M.cane, 2);
      box(WX - .8, 92.5, z, WX, 112, z + 18, M.oak, 8, 'X');
      plane([WX - .85, 95.5, z + 3], [0, 0, 12], [0, 13.5, 0], M.cane, 2);
      if (back) box(WX - .66 + back, 44, hz - .35, WX - .5 + back, 52, hz + .35, M.black, 4, 'X');          // a flush finger pull
      else box(WX - 2, 40, hz - .3, WX - .6, 56, hz + .3, M.brass, 4);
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
    /* the ceiling fan, over the middle of the bed: a slim brushed-brass hub on a short brass rod, three pale-oak blades, a flush
       opal LED disc under the hub; sweep 1320 */
    var F = FAN, HUB = 110.6;
    lathe(F[0], F[1], [[0, H], [2.6, H - .05], [2.6, H - .5], [2.2, H - 1], [.45, H - 1.2], [0, H - 1.2]], 20, M.brass);
    lathe(F[0], F[1], [[.42, H - 1.2], [.42, HUB + 1.6]], 10, M.brass);
    lathe(F[0], F[1], [[0, HUB + 1.9], [.9, HUB + 1.9], [3.9, HUB + 1.2], [4.4, HUB + .2], [4.4, HUB - .5], [4, HUB - .8], [0, HUB - .8]], 28, M.brass);
    lathe(F[0], F[1], [[0, HUB - .85], [3.7, HUB - .85]], 28, M.shade);
    for (i = 0; i < 3; i++) (function (a) {
      var ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(.1), st = Math.sin(.1);   // one frame: turned by a, the blade pitched .1 about its length
      within(yawFrame(F[0], HUB, F[1], a), function () { box(3.6, -.25, -.7, 7.4, .2, .7, M.brass, 4); });
      within(frameOf([F[0], HUB, F[1]], [ca, 0, -sa], [st * sa, ct, st * ca], [ct * sa, -st, ct * ca]), function () {
        rbox(6.6, -.22, -1.9, 26, .22, 1.9, .2, M.oak, 4);   // a slim pale-oak blade, 97 wide
      });
    })(i / 3 * 2 * PI + .35);
  }

  /* ================= the shell the other themes share ================= */
  /* The same openings as the first theme: the window in wall D, the two doors in wall C, the opening in the inner wall (it
     goes down with wall B) and the wardrobes along wall B, x from WX to the wall, z from 2 to WZ. */
  var SH = { WIN: [50, 0, 140, 100], DOORS: [[20, 50], [72, 108]], WX: W - 24, WZ: L - 42 };
  /* a piece built in its own frame (x across 0..w, z from the back 0 to the front d), centred on (x, z), its front turned along yaw a */
  function placed(K, x, z, a, w, d, fn) {
    var X = [Math.cos(a), 0, -Math.sin(a)], Z = [Math.sin(a), 0, Math.cos(a)];
    K.within(K.frameOf([x - w / 2 * X[0] - d / 2 * Z[0], 0, z - w / 2 * X[2] - d / 2 * Z[2]], X, [0, 1, 0], Z), fn);
  }
  /* Helpers every theme uses: wall pieces (wall axes: u along, y up, d into the room), the openings, the wardrobe carcass,
     curtains, floors, small ceramics, plants and a globe sconce */
  function kit(K) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, range = K.range, lerp = K.lerp,
        within = K.within, frameOf = K.frameOf;
    var pic = ATLAS.uv;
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
    function reveal(h, depth, m) {                     // the sides and head of an opening, back to -depth
      plane([h[0], h[1], -depth], [0, h[3] - h[1], 0], [0, 0, depth], m, 4);
      plane([h[2], h[1], 0], [0, h[3] - h[1], 0], [0, 0, -depth], m, 4);
      plane([h[0], h[3], 0], [h[2] - h[0], 0, 0], [0, 0, -depth], m, 4);
      if (h[1] > 0) plane([h[0], h[1], -depth], [h[2] - h[0], 0, 0], [0, 0, depth], m, 4);
    }
    function skirting(u0, u1, m, hgt) { K.skirt(u0, u1, m, hgt); }
    /* vertical reeds across [u0, u1]: rounded ribs `pitch` apart, standing `amp` proud of d0 */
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
    function frame(u0, y0, u1, y1, w, depth, m) {      // a plain picture frame standing off the wall
      box(u0, y0, 0, u1, y0 + w, depth, m, 6, 'z'); box(u0, y1 - w, 0, u1, y1, depth, m, 6, 'z');
      box(u0, y0 + w, 0, u0 + w, y1 - w, depth, m, 6, 'z'); box(u1 - w, y0 + w, 0, u1, y1 - w, depth, m, 6, 'z');
    }
    function picture(name, u0, y0, u1, y1, fw, depth, fm, at) {      // at: how far the picture stands off the wall
      plane([u0 + fw, y0 + fw, at || .45], [u1 - u0 - 2 * fw, 0, 0], [0, y1 - y0 - 2 * fw, 0], M.tex, 6, pic(name));
      frame(u0, y0, u1, y1, fw, depth, fm);
    }
    function door(u0, u1, top, metal) {                // flush door in a slim frame (blackdoor, which a theme recolours), lever handle
      plane([u0 + 1.5, 0, .5], [u1 - u0 - 3, 0, 0], [0, top - 1.5, 0], M.blackdoor, 6);
      box(u0, 0, 0, u0 + 1.5, top, 1.1, M.blackdoor, 8, 'zy'); box(u1 - 1.5, 0, 0, u1, top, 1.1, M.blackdoor, 8, 'zy');
      box(u0, top - 1.5, 0, u1, top, 1.1, M.blackdoor, 8, 'z');
      var hx = u1 - 4.5;
      rbox(hx - .5, 38, .5, hx + .5, 42, 1.2, .3, metal, 2);
      tube(function (s) { return [hx - 4.5 * s, 40, 2.3]; }, .35, 6, 6, metal);
      tube(function (s) { return [hx, 40, 1.1 + 1.2 * s]; }, .3, 3, 6, metal);
    }
    /* wall D: the window with its glazing bars and reveal, skirting each side */
    function windowD(wall, bars, skirt, skirtH) {
      var WIN = SH.WIN;
      panes(L, [WIN], wall, 0);
      reveal(WIN, 5, wall);
      plane([WIN[0], 0, -5], [WIN[2] - WIN[0], 0, 0], [0, WIN[3], 0], M.daylight, 6);
      [WIN[0] + 1, WIN[0] + 44, WIN[2] - 3].forEach(function (u) { box(u, 0, -5, u + 2, WIN[3], -3.6, bars, 8, 'z'); });
      box(WIN[0], 70, -5, WIN[2], 71.6, -3.6, bars, 8, 'z');
      box(WIN[0], WIN[1], -5, WIN[2], WIN[1] + 2, -3.4, bars, 8, 'z'); box(WIN[0], WIN[3] - 2, -5, WIN[2], WIN[3], -3.4, bars, 8, 'z');
      if (skirt) { skirting(0, WIN[0], skirt, skirtH); skirting(WIN[2], L, skirt, skirtH); }
    }
    /* wall C: the bedroom door and the door from the passage, skirting between */
    function doorsC(wall, skirt, skirtH, metal) {
      var D = SH.DOORS;
      panes(W, D.map(function (d) { return [d[0], 0, d[1], 84]; }), wall, 0);
      D.forEach(function (d) { door(d[0], d[1], 84, metal); });
      if (skirt) { skirting(0, D[0][0], skirt, skirtH); skirting(D[0][1], D[1][0], skirt, skirtH); skirting(D[1][1], W, skirt, skirtH); }
    }
    /* The inner wall (world axes): both faces, the reveal of the opening in `lining`, the top. `corner` is the radius of the
       opening's top corners; 0 makes it square. Returns the edge of the opening as (z, y), from the foot of one jamb round to
       the other, for a casing. */
    function inner(m, top, corner, lining) {
      var A0 = ARCH[0], A1 = ARCH[1], AT = top, AR = corner;
      var archTop = function (u) {
        var d;
        if (AR > 0 && u < A0 + AR) { d = A0 + AR - u; return AT - AR + Math.sqrt(Math.max(0, AR * AR - d * d)); }
        if (AR > 0 && u > A1 - AR) { d = u - (A1 - AR); return AT - AR + Math.sqrt(Math.max(0, AR * AR - d * d)); }
        return AT;
      };
      var edge = function (s) {
        var a = AT - AR, arc = PI * AR / 2, straight = A1 - A0 - 2 * AR, total = 2 * a + 2 * arc + straight, d = s * total, th;
        if (d < a) return [A0, d];
        d -= a; if (d < arc) { th = PI - d / AR; return [A0 + AR + AR * Math.cos(th), a + AR * Math.sin(th)]; }
        d -= arc; if (d < straight) return [A0 + AR + d, AT];
        d -= straight; if (d < arc) { th = PI / 2 - d / AR; return [A1 - AR + AR * Math.cos(th), a + AR * Math.sin(th)]; }
        d -= arc; return [A1, a - d];
      };
      [[[IN, 0, 0], [0, 0, 1], [-1, 0, 0], false], [[IN1, 0, L], [0, 0, -1], [1, 0, 0], true]].forEach(function (f) {
        within(frameOf(f[0], f[1], [0, 1, 0], f[2]), function () {
          var u = function (v) { return f[3] ? L - v : v; };
          [[0, A0], [A1, L]].forEach(function (p) { var a = u(p[0]), b = u(p[1]); plane([Math.min(a, b), 0, 0], [Math.abs(b - a), 0, 0], [0, H, 0], m, 3); });
          surf(range(32), range(6), function (s, t) { var z = lerp(A0, A1, s); return [u(z), lerp(archTop(z), H, t), 0]; }, m, { n: function () { return [0, 0, 1]; } });
        });
      });
      if (AR > 0) surf(range(64), [0, 1], function (s, t) { var e = edge(s); return [lerp(IN, IN1, t), e[1], e[0]]; }, lining, { out: function (p) { return [0, 46 - p[1], (A0 + A1) / 2 - p[2]]; } });
      else {
        plane([IN, 0, A0], [IN1 - IN, 0, 0], [0, AT, 0], lining, 6);
        plane([IN, 0, A1], [0, AT, 0], [IN1 - IN, 0, 0], lining, 6);
        plane([IN, AT, A0], [IN1 - IN, 0, 0], [0, 0, A1 - A0], lining, 6);
      }
      plane([IN, H, 0], [0, 0, L], [IN1 - IN, 0, 0], m, 12);
      return edge;
    }
    /* the wardrobes' carcass: a dark recess at the foot, a filler at the bed wall, a band and a bulkhead over the doors,
       the end panel at the passage */
    function carcass(m, bulk) {
      box(SH.WX + 1.5, 0, 0, W, 3, SH.WZ, M.potdark, 8, 'y');
      box(SH.WX, 3, 0, W, 108, 2, m, 8, 'X');
      box(SH.WX, 108, 0, W, 112, SH.WZ, m, 8, 'X');
      box(SH.WX, 112, 0, W, H, SH.WZ, bulk, 8, 'X');
      box(SH.WX, 0, SH.WZ, W, H, SH.WZ + 1.6, m, 8, 'X');
    }
    /* a curtain hung down wall D from `top`, gathered in folds, and the sheer between (the caller sets the groups) */
    function drape(z0, z1, folds, seed, m, top) {
      surf(range(folds * 8), range(24), function (s, t) {
        var y = .4 + (top - .4) * t, f = Math.sin(s * 2 * PI * folds + seed) + .25 * Math.sin(s * 2 * PI * folds * 2.3 + y * .05);
        return [4 + f * 1.8, y, lerp(z0, z1, s)];
      }, m, { out: function () { return [1, 0, 0]; } });
    }
    function sheer(z0, z1, top) {
      surf(range(90), range(12), function (s, t) { return [3.4 + .5 * Math.sin(s * 2 * PI * 24), .4 + (top - .4) * t, lerp(z0, z1, s)]; }, M.sheer, { out: function () { return [1, 0, 0]; } });
    }
    /* timber boards along the room (x), `w` wide, in random lengths and three tones */
    function boards(w, seed) {
      var r = K.rng(seed), tones = [M.boardA, M.boardB, M.boardC];
      for (var z = 0; z < L - .01; z += w) {
        var z1 = Math.min(L, z + w), x = -r() * 60;
        while (x < W) {
          var x1 = Math.min(W, x + 40 + r() * 70), x0 = Math.max(0, x);
          plane([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z - z1], tones[Math.floor(r() * 3) % 3], 4);
          x = x1;
        }
      }
    }
    /* timber blocks a long and b wide laid in herringbone at 45 degrees, inside a border of boards `B` wide */
    function herringbone(a, b, seed, B) {
      var r = K.rng(seed), k = a / b, c = Math.SQRT1_2;
      var toW = function (u, v) { return [Math.max(B, Math.min(W - B, (u - v) * c * b + W / 2)), Math.max(B, Math.min(L - B, (u + v) * c * b))]; };
      var inside = function (u, v) { var x = (u - v) * c * b + W / 2, z = (u + v) * c * b; return x > B - 1 && x < W - B + 1 && z > B - 1 && z < L - B + 1; };
      function block(u0, v0, du, dv, m) {
        if (!inside(u0, v0) && !inside(u0 + du, v0) && !inside(u0, v0 + dv) && !inside(u0 + du, v0 + dv)) return;
        surf(range(Math.max(1, Math.round(du))), range(Math.max(1, Math.round(dv))), function (s, t) { var p = toW(u0 + du * s, v0 + dv * t); return [p[0], 0, p[1]]; }, m, { n: function () { return [0, 1, 0]; } });
      }
      var tone = function (m) { return r() < .2 ? M.boardC : m; };
      for (var m = -12; m <= 12; m++) for (var n = -30; n <= 70; n++) {
        block(n + m * k, n - m * k, k, 1, tone(M.boardA));
        block(n + m * k, n + 1 - m * k, 1, k, tone(M.boardB));
      }
      plane([0, 0, B], [W, 0, 0], [0, 0, -B], M.boardC, 4); plane([0, 0, L], [W, 0, 0], [0, 0, -B], M.boardC, 4);
      plane([0, 0, L - B], [B, 0, 0], [0, 0, 2 * B - L], M.boardC, 4); plane([W - B, 0, L - B], [B, 0, 0], [0, 0, 2 * B - L], M.boardC, 4);
    }
    /* small ceramics: an open bowl, a closed vase; a small round downlight in a ceiling at height y */
    function bowl(x, z, y, r, h, m) { lathe(x, z, [[0, y], [r * .55, y], [r * .9, y + h * .45], [r, y + h], [r - .3, y + h], [0, y + h * .35]], 18, m, { step: 1.5 }); }
    function vase(x, z, y, h, r, m) { lathe(x, z, [[0, y], [r * .75, y], [r, y + h * .3], [r * .9, y + h * .62], [r * .42, y + h * .86], [r * .4, y + h], [0, y + h]], 18, m, { step: 2 }); }
    function downlight(x, z, y, r) {
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, q = t ? r : 0; return [x + q * Math.cos(th), y - .1, z + q * Math.sin(th)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, q = t ? r * 1.6 : r; return [x + q * Math.cos(th), y - .15, z + q * Math.sin(th)]; }, M.black, { n: function () { return [0, -1, 0]; } });
    }
    /* a globe on a short brass arm from a round plate; the plate is on a wall at (x, y, z) whose face looks along (nx, nz) */
    function sconce(x, y, z, nx, nz) {
      var sx = -nz, sz = nx;
      surf(range(18), [0, 1], function (s, t) { var a = s * 2 * PI, r = 2.8 * t; return [x + nx * .6 + sx * r * Math.cos(a), y + r * Math.sin(a), z + nz * .6 + sz * r * Math.cos(a)]; }, M.brass, { n: function () { return [nx, 0, nz]; } });
      surf(range(18), [0, 1], function (s, t) { var a = s * 2 * PI; return [x + nx * .6 * t + sx * 2.8 * Math.cos(a), y + 2.8 * Math.sin(a), z + nz * .6 * t + sz * 2.8 * Math.cos(a)]; }, M.brass,
        { out: function (p) { return [p[0] - x - nx * .3, p[1] - y, p[2] - z - nz * .3]; } });
      tube(function (s) { return [x + nx * (.6 + 4 * s), y - 1 + 2 * s * s, z + nz * (.6 + 4 * s)]; }, .32, 6, 6, M.brass);
      var gx = x + nx * 4.6, gz = z + nz * 4.6;
      lathe(gx, gz, [[0, y + .2], [1.2, y + .4], [1.2, y + 1.4], [0, y + 1.4]], 12, M.brass);
      K.ellipsoid(gx, y + 4, gz, 3.1, 3.1, 3.1, M.alabaster, 18, 12);
    }
    /* an olive in a pot: three stems that fork, small grey-green leaves round their ends */
    function olive(x, z, h, seed, potM) {
      var r = K.rng(seed);
      lathe(x, z, [[0, 0], [8.5, 0], [9.6, 6], [9, 15], [8.4, 16], [7.8, 16], [7.8, 14.5], [0, 14.5]], 22, potM);
      var tips = [];
      for (var s = 0; s < 3; s++) (function (k) {
        var ph = r() * 6, lean = [r() * 8 - 4, r() * 8 - 4];
        var top = [x + lean[0], h * (.55 + .1 * k), z + lean[1]];
        tube(function (t) { return [x + lean[0] * t + 1.4 * Math.sin(t * 9 + ph), 14 + (top[1] - 14) * t, z + lean[1] * t + 1.4 * Math.cos(t * 7 + ph)]; }, function (t) { return 1.3 - .7 * t; }, 18, 7, M.trunk);
        tips.push(top);
      })(s);
      var ends = [];
      tips.forEach(function (t0) {
        [-1, 1].forEach(function () {
          var a = r() * 2 * PI, e = [t0[0] + Math.cos(a) * (5 + r() * 4), Math.min(h - 5, t0[1] + 7 + r() * (h - t0[1] - 8)), t0[2] + Math.sin(a) * (5 + r() * 4)];
          tube(function (s) { return [lerp(t0[0], e[0], s), lerp(t0[1] - 2, e[1], s) + 1.5 * Math.sin(s * PI), lerp(t0[2], e[2], s)]; }, function (s) { return .6 - .3 * s; }, 6, 6, M.trunk);
          ends.push(e);
        });
        ends.push([t0[0], t0[1] + 1, t0[2]]);
      });
      K.foliage(ends, 10.5, 46, seed + 100, M.olive, M.trunk);
    }
    /* a palm in a dark pot: arching fronds of paired blades */
    function palm(x, z, seed) {
      var r = K.rng(seed);
      lathe(x, z, [[0, 0], [7.5, 0], [8.5, 14], [8, 15], [0, 15]], 20, M.potdark);
      for (var f = 0; f < 12; f++) {
        var a = f / 12 * 2 * PI + r() * .4, rise = 24 + r() * 44, reach = 13 + r() * 11;
        var mid = (function (a, rise, reach) { return function (s) { return [x + Math.cos(a) * reach * s, 15 + rise * Math.sin(s * PI * .62) + 8 * s, z + Math.sin(a) * reach * s]; }; })(a, rise, reach);
        tube(mid, function (s) { return .4 * (1 - .7 * s); }, 14, 5, M.trunk);
        for (var l = 2; l < 14; l++) {
          var s = l / 14, p = mid(s), ang = a + PI / 2, w = 7 + 4 * Math.sin(PI * s);
          [-1, 1].forEach(function (side) {
            var tip = [p[0] + Math.cos(ang) * side * w + Math.cos(a) * 3, p[1] - 3 - 4 * s, p[2] + Math.sin(ang) * side * w + Math.sin(a) * 3];
            K.blade(p, tip, .75, 1.2, M.leaf, 5, .1);
          });
        }
      }
    }
    /* a tall fig-like tree in a dark pot: one leaning trunk, side shoots, large leaves */
    function fig(x, z, seed, h) {
      var r = K.rng(seed);
      lathe(x, z, [[0, 0], [7, 0], [8.6, 3], [9, 16], [8.4, 17.4], [0, 17.4]], 24, M.potdark);
      tube(function (t) { return [x + 2 * Math.sin(t * 3), 16 + (h - 24) * t, z + 1.5 * Math.cos(t * 4)]; }, function (t) { return 1.1 - .6 * t; }, 16, 7, M.trunk);
      var ends = [];
      for (var k = 0; k < 8; k++) {
        var a = r() * 2 * PI, y = h * .5 + r() * h * .42, rr = 6 + r() * 8, e = [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr];
        ends.push(e);
        tube((function (e, y) { return function (s) { return [lerp(x, e[0], s), lerp(y - 10, e[1], s), lerp(z, e[2], s)]; }; })(e, y), .35, 4, 5, M.trunk);
      }
      K.foliage(ends, 10, 44, seed + 50, M.leaf, M.trunk, 6.4);
    }
    return { panes: panes, reveal: reveal, skirting: skirting, reeded: reeded, frame: frame, picture: picture, door: door, windowD: windowD, doorsC: doorsC,
      inner: inner, carcass: carcass, drape: drape, sheer: sheer, boards: boards, herringbone: herringbone, bowl: bowl, vase: vase, downlight: downlight,
      sconce: sconce, olive: olive, palm: palm, fig: fig };
  }

  /* ================= Japandi calm: limewash and pale oak, a low platform bed under oak slats, shoji screens, paper lanterns ================= */
  var JA = { PLAT: [28, 132, 8, 98], NICHE: [26, 46, 134, 58], BEAMS: [40, 80, 120], TOP: 90,
    LANTERNS: [[35, 60, 16, 7.5, 9], [125, 70, 16, 6.5, 8]], LAMP: [13, 92],
    DOWN: [[20, 150], [140, 150], [60, 118], [100, 118], [181, 26], [181, 96], [181, 160]] };

  function makeJapandi(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval;
    var X = kit(K), N = JA.NICHE, P = JA.PLAT, WX = SH.WX, WZ = SH.WZ, A0 = ARCH[0], A1 = ARCH[1], i;

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {                                 // limewash; behind the bed full-height oak slats on a dark backing, a long niche lit from above
        var U0 = 8, U1 = 152, B = 5, S = 6.6;
        plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(0, U0, M.oak, 4.5); X.skirting(U1, IN, M.oak, 4.5); X.skirting(IN1, W, M.oak, 4.5);
        plane([U0, 0, B], [U1 - U0, 0, 0], [0, N[1] - 1.6, 0], M.walnut, 4);
        plane([U0, N[3] + 1.6, B], [U1 - U0, 0, 0], [0, H - N[3] - 1.6, 0], M.walnut, 4);
        plane([U0, N[1] - 1.6, B], [N[0] - 1.6 - U0, 0, 0], [0, N[3] - N[1] + 3.2, 0], M.walnut, 4);
        plane([N[2] + 1.6, N[1] - 1.6, B], [U1 - N[2] - 1.6, 0, 0], [0, N[3] - N[1] + 3.2, 0], M.walnut, 4);
        plane([U0, 0, 0], [0, 0, S], [0, H, 0], M.oak, 6); plane([U1, 0, S], [0, 0, -S], [0, H, 0], M.oak, 6);       // the ends of the panel
        for (var u = U0 + .6; u < U1 - 1.5; u += 2.75) {
          if (u + 1.5 > N[0] - 1.6 && u < N[2] + 1.6) { box(u, 0, B, u + 1.5, N[1] - 1.6, S, M.oak, 12, 'zyY'); box(u, N[3] + 1.6, B, u + 1.5, H, S, M.oak, 12, 'zyY'); }
          else box(u, 0, B, u + 1.5, H, S, M.oak, 12, 'zyY');
        }
        /* the niche: an oak frame round the plaster, a strip of light under its head, a few pots */
        box(N[0] - 1.6, N[1] - 1.6, 0, N[2] + 1.6, N[1], S, M.oak, 6, 'z');
        box(N[0] - 1.6, N[3], 0, N[2] + 1.6, N[3] + 1.6, S, M.oak, 6, 'z');
        box(N[0] - 1.6, N[1], 0, N[0], N[3], S, M.oak, 6, 'z'); box(N[2], N[1], 0, N[2] + 1.6, N[3], S, M.oak, 6, 'z');
        plane([N[0] + .5, N[3] - .05, .6], [N[2] - N[0] - 1, 0, 0], [0, 0, 2.4], M.strip, 6);
        X.vase(34, 3, N[1], 8.5, 2, M.ceramic); X.bowl(41, 3, N[1], 2.2, 1.4, M.potdark);
        lathe(108, 3, [[0, N[1]], [1.8, N[1]], [2.1, N[1] + 3], [1.2, N[1] + 5], [0, N[1] + 5.2]], 14, M.terracotta);
        X.vase(124, 3, N[1], 7, 1.8, M.ceramic); X.bowl(118, 3, N[1], 1.8, 1.2, M.ceramic);
      },
      B: function () {                                 // the far wall of the passage
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(WZ + 1.6, L, M.oak, 4.5);
      },
      C: function () { X.doorsC(M.paint, M.oak, 4.5, M.black); },
      D: function () { X.windowD(M.paint, M.black, M.oak, 4.5); }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: pale oak boards ---------------- */
    group('floor');
    X.boards(6.8, 71);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the flat-woven jute rug under the lower half of the bed */
    var RUG = [16, 56, 144, 158];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.tex, 4, ATLAS.uv('rugJ'));
    box(RUG[0], 0, RUG[1], RUG[2], .5, RUG[3], M.trunk, 8, 'yY');

    /* the platform bed: an oak platform wider than the mattress each side (the bedside ledges) on a dark recess, a low plain
       oak headboard, white sheets under an oat linen cover, two pillows and a bolster */
    box(P[0] + 8, 0, P[2] + 8, P[1] - 8, 4, P[3] - 6, M.walnut, 8, 'y');
    rbox(P[0], 4, P[2], P[1], 12, P[3], .6, M.oak, 6);
    rbox(36, 12, P[2], 124, 34, P[2] + 2.4, .8, M.oak, 6);
    rbox(42, 12, P[2] + 2.6, 118, 21.5, 90, 2.4, M.bedding, 5);
    rbox(41.2, 16.5, 38, 118.8, 23, 91, 2.6, M.linen, 5);
    rbox(40.8, 15.5, 74, 119.2, 23.6, 87, 1.6, M.throw, 4);
    [61, 99].forEach(function (x) { K.pillow(x, 28.5, P[2] + 11, 15, 9.5, 3.8, -1.2, M.bedding, 0); });
    tube(function (s) { return [lerp(54, 106, s), 25.1, P[2] + 22]; }, function (s) { return 3.6 * Math.pow(Math.sin(PI * Math.max(.004, Math.min(.996, s))), .16); }, 26, 14, M.accent);
    /* on the ledges: books and a cup on the left, a vase and a bowl on the right */
    box(30, 12, 20, 40, 13.4, 30, M.bookD, 6); box(30.5, 13.4, 20.5, 39.5, 14.4, 29.5, M.bookB, 6);
    lathe(35, 38, [[0, 12], [1.4, 12], [1.7, 14.8], [0, 14.6]], 12, M.ceramic);
    X.vase(125, 22, 12, 9, 2.4, M.ceramic); X.bowl(125, 34, 12, 2.6, 1.6, M.potdark);

    /* the paper lanterns each side of the bed, at two heights, on cords */
    function lantern(x, y, z, r, ry) {
      var pr = []; for (var k = 0; k <= 26; k++) { var t = k / 26, yy = y - ry + 2 * ry * t, q = Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))); pr.push([Math.max(.01, r * q * (1 - .018 * Math.abs(Math.sin(t * PI * 13)))), yy]); }
      pr[0][0] = 0; pr[pr.length - 1][0] = 0;
      lathe(x, z, pr, 32, M.shade, { step: 1.2 });
      lathe(x, z, [[0, y + ry + .8], [1.6, y + ry + .6], [1.6, y + ry - .3], [0, y + ry - .3]], 12, M.black);
      tube(function (s) { return [x, lerp(H, y + ry + .8, s), z]; }, .12, 6, 4, M.black);
      lathe(x, z, [[0, y - 1.5], [.9, y - 1.2], [.9, y + 1.5], [0, y + 1.8]], 8, M.bulb);
    }
    JA.LANTERNS.forEach(function (l) { lantern(l[0], l[1], l[2], l[3], l[4]); });
    if (F.hero === 'lantern') lantern(80, 86, 116, 17, 18);          // the hero: one oversized ribbed paper lantern over the foot of the bed

    /* a paper floor lamp by the window: a black foot and stem, a tall paper shade */
    (function (x, z) {
      lathe(x, z, [[0, 0], [6, 0], [6, .8], [1, 1.2], [0, 1.2]], 24, M.black);
      tube(function (s) { return [x, 1 + 40 * s, z]; }, .35, 10, 6, M.black);
      var sh = []; for (var k = 0; k <= 24; k++) { var t = k / 24; sh.push([6.4 * Math.pow(Math.sin(PI * (.06 + .88 * t)), .35) * (1 - .02 * Math.abs(Math.sin(t * PI * 11))), 40 + 20 * t]); }
      lathe(x, z, sh, 30, M.shade, { step: 1.5 });
      lathe(x, z, [[0, 47], [.8, 47.3], [.8, 52], [0, 52]], 8, M.bulb);
    })(JA.LAMP[0], JA.LAMP[1]);

    /* a pair of floor cushions by the window with a low round oak tray table, tea cups on it */
    K.soft(11, 0, 103, 33, 5.5, 125, 2, M.sofa, { crown: 1, seed: 21 });
    K.soft(13, 0, 129, 35, 5, 151, 2, M.cushBeige, { crown: 1, seed: 23 });
    oval(47, 127, 9, 9, 8, 9.2, M.oak, { round: .4 });
    for (i = 0; i < 3; i++) (function (a) { lathe(47 + Math.cos(a) * 6, 127 + Math.sin(a) * 6, [[0, 0], [.8, 0], [.8, 8], [0, 8]], 8, M.oak); })(i / 3 * 2 * PI + .5);
    [[44, 124], [50, 130]].forEach(function (p) { lathe(p[0], p[1], [[0, 9.2], [1.3, 9.2], [1.6, 11.6], [0, 11.4]], 12, M.ceramic); });
    K.ellipsoid(46, 11.2, 131, 2.2, 2, 2.2, M.potdark, 12, 8);

    /* one olive tree in a clay pot in the far corner */
    X.olive(16, 164, 80, 5, M.pot);

    /* ---------------- the inner wall: a square opening lined in oak; the screens of the wardrobes ---------------- */
    group('atB');
    X.inner(M.stone, JA.TOP, 0, M.oak);                // the one wall that takes its own colour (charcoal in Ash & charcoal)
    box(IN - 1, 0, A0 - 3, IN, JA.TOP + 3, A0, M.oak, 8, 'X'); box(IN - 1, 0, A1, IN, JA.TOP + 3, A1 + 3, M.oak, 8, 'X'); box(IN - 1, JA.TOP, A0, IN, JA.TOP + 3, A1, M.oak, 8, 'X');
    box(IN1, 0, A0 - 3, IN1 + 1, JA.TOP + 3, A0, M.oak, 8, 'x'); box(IN1, 0, A1, IN1 + 1, JA.TOP + 3, A1 + 3, M.oak, 8, 'x'); box(IN1, JA.TOP, A0, IN1 + 1, JA.TOP + 3, A1, M.oak, 8, 'x');
    within(frameOf([IN, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () {
      X.skirting(0, A0 - 3, M.oak, 4.5); X.skirting(A1 + 3, L, M.oak, 4.5);
      X.picture('enso', 98, 44, 142, 88, .8, 1.3, M.oak);           // one ink circle over the low cabinet
    });
    within(frameOf([IN1, 0, L], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { X.skirting(0, L - A1 - 3, M.oak, 4.5); X.skirting(L - A0 + 3, L, M.oak, 4.5); });

    /* a low oak cabinet under the ink circle: three sliding doors on a dark recess; a branch in a dark jar, stacked bowls */
    box(148, 0, 100, IN, 3, 140, M.walnut, 8, 'y');
    rbox(145, 3, 97, IN, 21, 143, .5, M.oak, 5);
    [112.3, 127.6].forEach(function (z) { box(144.9, 5, z - .12, 145.1, 19, z + .12, M.walnut, 8); });
    X.bowl(151.5, 106, 21, 4, 1.8, M.ceramic); X.bowl(151.5, 106, 22.8, 3.2, 1.4, M.ceramic);
    X.vase(152, 132, 21, 11, 2.8, M.potdark);
    (function () {
      var p0 = [152, 30, 132], p1 = [147, 64, 123], mid = function (s) { return [lerp(p0[0], p1[0], s) + 2 * Math.sin(s * PI), lerp(p0[1], p1[1], s), lerp(p0[2], p1[2], s)]; };
      tube(mid, function (s) { return .5 - .32 * s; }, 12, 6, M.trunk);
      var tips = [p1];
      [.4, .6, .8].forEach(function (k, n) {
        var b = mid(k), a = n * 2.3 + .6, e = [Math.min(IN - 2, b[0] + Math.cos(a) * 7), b[1] + 6, b[2] + Math.sin(a) * 8];
        tube(function (s) { return [lerp(b[0], e[0], s), lerp(b[1], e[1], s), lerp(b[2], e[2], s)]; }, .18, 4, 4, M.trunk);
        tips.push(e);
      });
      K.foliage(tips, 4, 12, 421, M.olive, M.trunk, 2.4);
    })();

    /* the wardrobes: sliding screens of slim oak bars over pale panels, two tracks, a lit strip under the oak lintel */
    X.carcass(M.oak, M.paint);
    box(WX - 3, 104, 2, WX, 108, WZ, M.oak, 8, 'X');
    plane([WX - 2.8, 103.9, 2.4], [2.4, 0, 0], [0, 0, WZ - 4.8], M.strip, 8);
    box(WX - 3, 2.4, 2, WX, 3, WZ, M.oak, 8, 'X');
    for (var k = 0; k < 4; k++) (function (k) {
      var bw = (WZ - 2) / 4, z0 = 2 + k * bw - (k ? .8 : 0), z1 = 2 + (k + 1) * bw + (k < 3 ? .8 : 0), x0 = WX - (k % 2 ? 1.4 : 2.8), y0 = 3, y1 = 103.6;
      plane([x0 + .7, y0, z0 + 1.4], [0, 0, z1 - z0 - 2.8], [0, y1 - y0, 0], M.pale, 8);
      box(x0, y0, z0, x0 + 1.2, y1, z0 + 1.4, M.oak, 12); box(x0, y0, z1 - 1.4, x0 + 1.2, y1, z1, M.oak, 12);
      box(x0, y0, z0 + 1.4, x0 + 1.2, y0 + 2.6, z1 - 1.4, M.oak, 8); box(x0, y1 - 2, z0 + 1.4, x0 + 1.2, y1, z1 - 1.4, M.oak, 8);
      for (var y = y0 + 2.6 + 9.4; y < y1 - 6; y += 9.4) box(x0 + .15, y - .25, z0 + 1.4, x0 + .7, y + .25, z1 - 1.4, M.oak, 12, 'X');
      [1, 2, 3].forEach(function (j) { var z = lerp(z0 + 1.4, z1 - 1.4, j / 4); box(x0 + .15, y0 + 2.6, z - .25, x0 + .7, y1 - 2, z + .25, M.oak, 12, 'X'); });
      box(x0 - .2, 46, (k % 2 ? z0 + 2.4 : z1 - 3.4), x0, 54, (k % 2 ? z0 + 3.4 : z1 - 2.4), M.black, 4, 'X');     // a recessed pull
    })(k);

    group('atA');
    box(.5, 0, .5, 1, .5, 1, M.oak, 4);
    group('atC');
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.oak, 4);

    /* ---------------- oat linen curtains on a black rod, a sheer between ---------------- */
    group('atD');
    X.drape(14, 48, 10, 0, M.curtain, 104); X.drape(122, 166, 13, 2, M.curtain, 104);
    tube(function (s) { return [4.5, 105.4, lerp(10, 170, s)]; }, .45, 12, 8, M.black);
    [10, 170].forEach(function (z) { K.ellipsoid(4.5, 105.4, z, .9, .9, .9, M.black, 10, 6); });
    group('sheer');
    X.sheer(48, 122, 104);
    group('atD');

    /* ---------------- ceiling: plain on three oak beams, small downlights ---------------- */
    group('ceil');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.ceilp, 6);
    JA.BEAMS.forEach(function (x) { box(x - 3, H - 7, 0, x + 3, H, L, M.oak, 6, 'zZY'); });
    JA.DOWN.forEach(function (p) { X.downlight(p[0], p[1], H, 1.1); });
  }

  /* ================= Walnut modern: greige and walnut, a floating bed against an upholstered wall, a tray ceiling ================= */
  var WN = { DROP: 110, TRAY: [16, 16, 144, 164], PEND: [18, 142], READ: [36, 124], ART: [78, 32, 122, 98], CHAIR: [42, 142, 2.68], SIDE: [16, 122],
    DOWN: [[181, 24], [181, 162]] };

  function makeWalnut(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval, run = K.run, rect = K.rect;
    var X = kit(K), D = WN.DROP, WX = SH.WX, WZ = SH.WZ, i;

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {                                 // a full-width wall of tall oatmeal panels with walnut reveals over a walnut ledge
        var LY = 24, LT = 2.4, LD = 15, TOP = 104;
        plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(IN1, W, M.trim, 4);
        box(0, 0, 0, IN, 3.5, LD - 1.5, M.potdark, 8, 'zy');
        box(0, 3.5, 0, IN, LY, LD - .5, M.walnut, 6, 'z');
        [[4, 36], [124, 156]].forEach(function (p) {       // a drawer each side under the ledge: a fine groove round it, a bronze pull
          box(p[0], 6, LD - .5, p[1], 6.3, LD - .4, M.potdark, 8); box(p[0], LY - 1.5, LD - .5, p[1], LY - 1.2, LD - .4, M.potdark, 8);
          box(p[0], 6, LD - .5, p[0] + .3, LY - 1.2, LD - .4, M.potdark, 8); box(p[1] - .3, 6, LD - .5, p[1], LY - 1.2, LD - .4, M.potdark, 8);
          box(p[0] + 6, LY - 4.2, LD - .5, p[1] - 6, LY - 3.6, LD + .2, M.brass, 8, 'z');
        });
        rbox(0, LY, 0, IN, LY + LT, LD + 1, .3, M.walnut, 5);
        plane([0, LY + LT, .4], [IN, 0, 0], [0, TOP - LY - LT, 0], M.walnut, 4);
        for (var k = 0; k < 10; k++) rbox(k * 16 + .6, LY + LT + .6, .4, (k + 1) * 16 - .6, TOP - .6, 3.8, 1.3, M.sofa, 6);
        box(0, TOP, 0, IN, TOP + 2.5, 4.6, M.walnut, 6, 'z');
        /* slim bronze reading lights from the panels, each side of the bed */
        WN.READ.forEach(function (u) {
          rbox(u - 1.2, 44.5, 3.8, u + 1.2, 47.5, 4.6, .3, M.brass, 2);
          tube(function (s) { return [u, 46 + 5 * s * s, 4.6 + 5.4 * s]; }, .28, 8, 6, M.brass);
          lathe(u, 10, [[0, 49.4], [1.4, 49.4], [1.4, 54.4], [0, 54.6]], 14, M.brass);
          lathe(u, 10, [[0, 49.3], [1.15, 49.3]], 14, M.glass);
        });
        /* on the ledge: books and a cup on the left; a dark vase and a small bowl on the right */
        box(8, LY + LT, 3, 20, LY + LT + 1.4, 11, M.bookD, 6); box(8.5, LY + LT + 1.4, 3.5, 19.5, LY + LT + 2.4, 10.5, M.bookC, 6);
        X.vase(28, 7, LY + LT, 7, 2.2, M.ceramic);
        X.vase(134, 6, LY + LT, 11, 3, M.potdark); X.bowl(148, 8, LY + LT, 3, 1.4, M.ceramic);
      },
      B: function () {
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(WZ + 1.6, L, M.trim, 4);
      },
      C: function () { X.doorsC(M.paint, M.trim, 4, M.brass); },
      D: function () {                                 // the window; walnut slats with a lit shelf between it and the bed wall
        X.windowD(M.paint, M.black, M.trim, 4);
        var U0 = 148, B = 2, S = 3.4;
        plane([U0, 0, B], [L - U0, 0, 0], [0, D, 0], M.walnut, 4);
        plane([U0, 0, 0], [0, 0, S], [0, D, 0], M.walnut, 6);
        for (var u = U0 + .4; u < L - 1.4; u += 2.4) box(u, 0, B, u + 1.4, D, S, M.walnut, 12, 'zyY');
        rbox(U0 + 1, 50, 0, L - 1, 51.6, 9.5, .3, M.walnut, 5);
        plane([U0 + 2, 49.95, 7], [L - U0 - 4, 0, 0], [0, 0, 1.6], M.strip, 6);
        X.vase(156, 5, 51.6, 10, 2.6, M.ceramic); X.bowl(165, 5, 51.6, 3.2, 1.6, M.potdark);
        box(170, 51.6, 2, 178, 53, 8.5, M.bookA, 6); box(170.5, 53, 2.5, 177.5, 54, 8, M.bookC, 6);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: wide boards of a pale greige oak ---------------- */
    group('floor');
    X.boards(8.4, 83);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* a large, quiet wool rug with a wide tonal border */
    var RUG = [22, 46, 138, 154];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.tex, 4, ATLAS.uv('rugW'));
    box(RUG[0], 0, RUG[1], RUG[2], .5, RUG[3], M.cushBeige, 8, 'yY');

    /* the floating bed: an upholstered base over a dark recessed plinth with a soft strip of light under its edge, against the ledge */
    box(52, 0, 28, 108, 6, 86, M.potdark, 8, 'y');
    [[42, 95, 118, 96.2], [42, 18, 43.2, 95], [116.8, 18, 118, 95]].forEach(function (b) { plane([b[0], 5.95, b[1]], [b[2] - b[0], 0, 0], [0, 0, b[3] - b[1]], M.strip, 6); });
    rbox(40, 6, 16, 120, 15, 98, 1.6, M.sofa, 5);
    rbox(41.5, 15, 17, 118.5, 25, 96, 2.4, M.bedding, 5);
    rbox(40.6, 12.5, 40, 119.4, 26.2, 98.6, 2.6, M.bedding, 5);
    rbox(40, 11.5, 76, 120, 26.8, 89, 2, M.accent, 4);                   // a rust throw across the foot
    [62, 98].forEach(function (x) { K.pillow(x, 33, 24, 15, 10, 4, -1.25, M.bedding, 0); K.pillow(x, 30, 31, 11.5, 8, 3.6, -1.05, M.cushBeige, 0); });
    K.pillow(80, 29, 36, 9, 5.2, 3, -1.1, M.accent, 0);

    /* two slim cylinder pendants over the ledge, on cords */
    WN.PEND.forEach(function (x) {
      tube(function (s) { return [x, lerp(H, 58, s), 9]; }, .16, 8, 4, M.black);
      lathe(x, 9, [[0, 44], [2.8, 44], [2.8, 58], [0, 58]], 24, M.brass);
      lathe(x, 9, [[0, 43.9], [2.4, 43.9]], 24, M.glass);
    });

    /* an upholstered bench on a walnut frame at the foot */
    var BE = [52, 104, 108, 120];
    [[BE[0] + 2, BE[1] + 2], [BE[2] - 2, BE[1] + 2], [BE[0] + 2, BE[3] - 2], [BE[2] - 2, BE[3] - 2]].forEach(function (p) { rbox(p[0] - .9, 0, p[1] - .9, p[0] + .9, 13, p[1] + .9, .3, M.walnut, 6); });
    rbox(BE[0] + .4, 11.6, BE[1] + .4, BE[2] - .4, 13.6, BE[3] - .4, .4, M.walnut, 5);
    K.soft(BE[0], 13.6, BE[1], BE[2], 19.4, BE[3], 2.2, M.sofa, { crown: .6, seed: 61 });

    /* a rust velvet armchair by the window, turned to the bed; a small round side table in bronze and stone */
    placed(K, WN.CHAIR[0], WN.CHAIR[1], WN.CHAIR[2], 32, 31, function () { K.tubChair(32, 31, M.accent, { legM: M.walnut, backH: 31, armH: 23 }); });
    (function (x, z) {
      lathe(x, z, [[0, 0], [5.5, 0], [5.5, .6], [.8, 1.2], [.8, 19], [0, 19]], 20, M.brass);
      oval(x, z, 8, 8, 19, 20.4, M.whitestone, { round: .4 });
      X.vase(x + 1.5, z - 2, 20.4, 7, 1.9, M.ceramic);
      box(x - 6, 20.4, z, x + 1, 21.6, z + 5.5, M.bookB, 6);
    })(WN.SIDE[0], WN.SIDE[1]);

    /* one tall fig-like tree in a dark pot in the corner */
    X.fig(16, 166, 37, 86);

    /* ---------------- the inner wall: the arch in plain plaster; the abstract over a floating walnut chest ---------------- */
    group('atB');
    X.inner(M.paint, ARCH[2], ARCH[3], M.paint);
    var A = WN.ART;
    within(frameOf([IN, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () {
      X.skirting(0, ARCH[0], M.trim, 4); X.skirting(ARCH[1], L, M.trim, 4);
      X.picture('abstractW', A[0], A[1], A[2], A[3], .9, 1.6, M.walnut, .5);
    });
    within(frameOf([IN1, 0, L], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { X.skirting(0, L - ARCH[1], M.trim, 4); X.skirting(L - ARCH[0], L, M.trim, 4); });
    /* the linear picture light over it */
    box(IN - 6.2, A[3] + 3.4, A[0] + 2, IN - 4.4, A[3] + 5, A[2] - 2, M.brass, 8);
    [A[0] + 8, A[2] - 8].forEach(function (z) { box(IN - 5, A[3] + 4, z - .4, IN, A[3] + 4.6, z + .4, M.brass, 4); });
    plane([IN - 6, A[3] + 3.35, A[0] + 2.4], [1.4, 0, 0], [0, 0, A[2] - A[0] - 4.8], M.strip, 8);
    /* the chest: walnut, floating, two drawers with a bronze pull line */
    rbox(145, 12, 82, IN, 30, 126, .5, M.walnut, 5);
    box(144.9, 20.8, 82.6, 145.05, 21.1, 125.4, M.potdark, 8);
    box(144.4, 27, 86, 145.1, 27.5, 122, M.brass, 8, 'X'); box(144.4, 18, 86, 145.1, 18.5, 122, M.brass, 8, 'X');
    X.vase(152, 90, 30, 14, 3.4, M.ceramic); X.bowl(152, 116, 30, 4.2, 1.6, M.potdark);
    box(148, 30, 100, 157, 31.4, 110, M.bookD, 6); box(148.5, 31.4, 100.5, 156.5, 32.4, 109.5, M.bookC, 6);

    /* the wardrobes: flat walnut doors with a slim bronze pull line; the last bay in fluted glass lit from inside */
    X.carcass(M.walnut, M.paint);
    var bw = (WZ - 2) / 4;
    for (var k = 0; k < 4; k++) {
      var z0 = 2 + k * bw, z1 = z0 + bw;
      if (k < 3) {
        box(WX - .8, 3, z0 + .15, WX, 108, z1 - .15, M.walnut, 8, 'X');
        box(WX - 1.3, 30, (k % 2 ? z0 + 1.2 : z1 - 1.7), WX - .8, 84, (k % 2 ? z0 + 1.7 : z1 - 1.2), M.brass, 6, 'X');
      } else {
        box(WX - 1.2, 3, z0 + .15, WX, 108, z0 + 2, M.walnut, 8, 'X'); box(WX - 1.2, 3, z1 - 2, WX, 108, z1 - .15, M.walnut, 8, 'X');
        box(WX - 1.2, 3, z0 + 2, WX, 5, z1 - 2, M.walnut, 8, 'X'); box(WX - 1.2, 106, z0 + 2, WX, 108, z1 - 2, M.walnut, 8, 'X');
        (function (z0) { within(frameOf([WX - .5, 0, z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { X.reeded(2, bw - 2, 5, 106, 1.4, .3, M.ribglow, 0, 8); }); })(z0);
        box(WX - 1.6, 40, z0 + 2.4, WX - 1.2, 70, z0 + 2.9, M.brass, 6, 'X');
      }
    }

    group('atA');
    box(.5, 0, .5, 1, .5, 1, M.walnut, 4);
    group('atC');
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.walnut, 4);

    /* ---------------- curtains to the ceiling from a track in the soffit, a sheer between ---------------- */
    group('atD');
    X.drape(34, 50, 7, 0, M.curtain, D - .6); X.drape(122, 148, 10, 2, M.curtain, D - .6);
    box(2, D - .8, 32, 6, D, 150, M.black, 8, 'Y');
    group('sheer');
    X.sheer(50, 122, D - .6);
    group('atD');

    /* ---------------- ceiling: a tray with a lit cove over the bedroom, slim linear lights in the soffit ---------------- */
    group('ceil');
    var T = WN.TRAY;
    var down = function (x0, z0, x1, z1, y, m, st) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, st || 4); };
    var up = function (x0, z0, x1, z1, y, m, st) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, st || 4); };
    down(T[0], T[1], T[2], T[3], H, M.ceilp, 6);
    down(IN, 0, W, L, H, M.ceilp, 6);
    down(0, 0, IN, T[1], D, M.ceilp); down(0, T[3], IN, L, D, M.ceilp); down(0, T[1], T[0], T[3], D, M.ceilp); down(T[2], T[1], IN, T[3], D, M.ceilp);
    plane([T[0], D, T[1]], [T[2] - T[0], 0, 0], [0, H - D, 0], M.ceilp, 4);
    plane([T[2], D, T[3]], [T[0] - T[2], 0, 0], [0, H - D, 0], M.ceilp, 4);
    plane([T[0], D, T[3]], [0, 0, T[1] - T[3]], [0, H - D, 0], M.ceilp, 4);
    plane([T[2], D, T[1]], [0, 0, T[3] - T[1]], [0, H - D, 0], M.ceilp, 4);
    within(frameOf([0, D, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { run(rect(T[0] + 2.5, T[1] + 2.5, T[2] - 2.5, T[3] - 2.5), [[0, 0], [0, 3.2], [1.2, 3.2], [1.2, 0]], M.ceilp, 0); });
    down(T[0], T[1], T[0] + 2.5, T[3], D, M.ceilp); down(T[2] - 2.5, T[1], T[2], T[3], D, M.ceilp);
    down(T[0] + 2.5, T[1], T[2] - 2.5, T[1] + 2.5, D, M.ceilp); down(T[0] + 2.5, T[3] - 2.5, T[2] - 2.5, T[3], D, M.ceilp);
    up(T[0], T[1], T[2], T[1] + 2.4, D + .1, M.cove, 6); up(T[0], T[3] - 2.4, T[2], T[3], D + .1, M.cove, 6);
    up(T[0], T[1] + 2.4, T[0] + 2.4, T[3] - 2.4, D + .1, M.cove, 6); up(T[2] - 2.4, T[1] + 2.4, T[2], T[3] - 2.4, D + .1, M.cove, 6);
    /* slim linear lights: in the soffit by the window and by the doors, and down the passage */
    function linear(x0, z0, x1, z1, y) {
      box(x0 - .9, y - .7, z0 - .9, x1 + .9, y, z1 + .9, M.black, 12, 'Y');
      down(x0 - .5, z0 - .5, x1 + .5, z1 + .5, y - .75, M.strip, 8);
    }
    linear(9, 24, 9, 156, D); linear(24, 171, 136, 171, D); linear(181, 8, 181, 172, H);
    WN.DOWN.forEach(function (p) { X.downlight(p[0], p[1], H, 1.1); });
  }

  /* ================= Deco suite: deep plaster, a scalloped velvet headboard under a brass arch, a round lit tray, opal globes ================= */
  var DE = { DROP: 110, TRAY: [80, 60, 46, 42, 30], DRUMS: [[20, 18], [140, 18]], RUG: [80, 104, 50], ARCH: [80, 52, 56],
    PIL_D: [28, 162], PIL_C: [136, 200], MIRROR: [168, 58], STOOL: [52, 164], SCONCES: [6, 66], ART: [86, 46, 118, 94],
    DOWN: [[14, 150], [146, 150], [181, 26], [181, 96], [181, 160]] };

  function makeDeco(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval;
    var X = kit(K), D = DE.DROP, WX = SH.WX, WZ = SH.WZ, i;
    /* a ribbed half-round pilaster on a square base with a brass band near the top (wall axes) */
    function pilaster(pc) {
      var r = 5.2;
      surf(range(44), range(14), function (s, t) { var a = PI * s, rr = r * (1 - .07 * (1 - Math.pow(Math.abs(Math.sin(a * 11)), .6))); return [pc + rr * Math.cos(a), lerp(6, 100, t), rr * Math.sin(a)]; }, M.paint,
        { out: function (p) { return [p[0] - pc, 0, p[2]]; } });
      rbox(pc - 6.4, 0, 0, pc + 6.4, 6, 6.6, .3, M.paint, 5);
      rbox(pc - 6.2, 100, 0, pc + 6.2, 103, 6.4, .4, M.paint, 5);
      tube(function (s) { var a = PI * s; return [pc + 5.9 * Math.cos(a), 99.4, 5.9 * Math.sin(a)]; }, .3, 16, 6, M.brass);
    }

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {                                 // a wide arched panel of plaster behind the bed, outlined in brass
        var c = DE.ARCH[0], R = DE.ARCH[1], SP = DE.ARCH[2];
        plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(0, c - R, M.walnut, 5); X.skirting(c + R, IN, M.walnut, 5); X.skirting(IN1, W, M.walnut, 5);
        var top = function (u) { var x = u - c; return SP + Math.sqrt(Math.max(0, R * R - x * x)); };
        surf(range(52), range(16), function (s, t) { var u = lerp(c - R, c + R, s); return [u, lerp(0, top(u), t), 1.2]; }, M.paint, { n: function () { return [0, 0, 1]; } });
        surf(range(80), [0, 1], function (s, t) { var a = PI * s; return [c + R * Math.cos(a), SP + R * Math.sin(a), 1.2 * t]; }, M.paint, { n: function (s) { var a = PI * s; return [Math.cos(a), Math.sin(a), 0]; } });
        plane([c - R, 0, 1.2], [0, SP, 0], [0, 0, -1.2], M.paint, 6); plane([c + R, 0, 0], [0, SP, 0], [0, 0, 1.2], M.paint, 6);
        tube(function (s) { var d = s * (2 * SP + PI * R); if (d < SP) return [c + R + .2, d, 1.5]; if (d < SP + PI * R) { var a = (d - SP) / R; return [c + (R + .2) * Math.cos(a), SP + (R + .2) * Math.sin(a), 1.5]; } return [c - R - .2, SP - (d - SP - PI * R), 1.5]; }, .4, 110, 6, M.brass);
      },
      B: function () {
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(WZ + 1.6, L, M.walnut, 5);
      },
      C: function () {                                 // the doors; between ribbed pilasters a curved dressing shelf under a round mirror
        X.doorsC(M.paint, M.walnut, 5, M.brass);
        DE.PIL_C.forEach(pilaster);
        var m = DE.MIRROR;
        oval(m[0], 0, 18, 10, 28.4, 30, M.walnut, { round: .5 });
        tube(function (s) { var a = PI * s; return [m[0] + 18.2 * Math.cos(a), 29.2, 10.2 * Math.sin(a)]; }, .35, 40, 6, M.brass);
        surf(range(40), [0, 1], function (s, t) { var a = s * 2 * PI; return [m[0] + 13 * t * Math.cos(a), m[1] + 13 * t * Math.sin(a), 1.2]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
        tube(function (s) { var a = s * 2 * PI; return [m[0] + 13.8 * Math.cos(a), m[1] + 13.8 * Math.sin(a), 1.2]; }, 1, 64, 10, M.brass);
        X.vase(m[0] - 10, 4, 30, 8, 2.2, M.ceramic); X.bowl(m[0] + 9, 4.5, 30, 3.4, 1.4, M.brass);
      },
      D: function () {                                 // the window between ribbed pilasters
        X.windowD(M.paint, M.black, M.walnut, 5);
        DE.PIL_D.forEach(pilaster);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: pale oak in herringbone inside a border ---------------- */
    group('floor');
    X.herringbone(18, 4.5, 29, 7);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the round rug in concentric bands, at the foot of the bed */
    var RG = DE.RUG;
    surf(range(72), range(10), function (s, t) { var a = s * 2 * PI; return [RG[0] + RG[2] * t * Math.cos(a), .5, RG[1] + RG[2] * t * Math.sin(a)]; }, M.tex,
      { n: function () { return [0, 1, 0]; }, uv: function (s, t) { var a = s * 2 * PI; return ATLAS.uv(F.rug === 'plum' ? 'rugRP' : 'rugR')(.5 + .5 * t * Math.cos(a), .5 + .5 * t * Math.sin(a)); } });
    lathe(RG[0], RG[1], [[RG[2], 0], [RG[2], .5]], 72, M.potdark);

    /* the bed: a tall scalloped headboard of upright velvet channels rising to an arc in the middle, on a brass toe; a
       velvet-wrapped base on short brass feet */
    box(32, 0, 4.5, 128, 2, 13, M.brass, 8, 'y');
    for (var k = 0; k < 8; k++) (function (k) {
      var x0 = 32 + k * 12 + .3, x1 = x0 + 11.4, dx = (x0 + 5.7 - 80) / 48, top = 56 + 16 * (1 - dx * dx);
      rbox(x0, 2, 3, x1, top, 14, 5.6, M.sofa, 4);
    })(k);
    [[43, 17], [117, 17], [43, 93], [117, 93]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [1.1, 0], [1.5, 4.2], [0, 4.2]], 12, M.brass); });
    rbox(40, 4, 14, 120, 15, 96, 3, M.sofa, 5);
    rbox(41.5, 15, 15, 118.5, 25, 94.5, 2.4, M.bedding, 5);
    rbox(40.8, 13, 40, 119.2, 26.2, 97, 2.6, M.bedding, 5);
    rbox(39.8, 12, 76, 120.2, 26.8, 88, 2, M.accent, 4);                   // a folded runner across the foot
    [62, 98].forEach(function (x) { K.pillow(x, 33, 22, 15, 10, 4, -1.25, M.bedding, 0); K.pillow(x, 30, 29.5, 11, 8, 3.6, -1.05, M.sofa, 0); });
    K.pillow(80, 29, 34, 8, 5.4, 3, -1.1, M.accent, 0);

    /* a round-ended velvet bench on brass legs at the foot */
    oval(80, 108, 27, 8.5, 12, 18, M.sofa, { round: 2.6, n: 2.4 });
    oval(80, 108, 25.5, 7.2, 10.6, 12, M.brass, { round: .3, n: 2.4 });
    [[60, 108], [100, 108]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [2.2, 0], [1, 1.4], [.8, 10.6], [0, 10.6]], 14, M.brass); });

    /* fluted walnut drum tables each side, marble tops, a brass ring; opal globe pendants over them on brass rods */
    DE.DRUMS.forEach(function (p, n) {
      lathe(p[0], p[1], [[9.4, 0], [9.4, 22]], 120, M.walnut, { step: 4, wave: function (th) { return 1 - .06 * (1 - Math.pow(Math.abs(Math.sin(th * 14)), .6)); } });
      tube(function (s) { var a = s * 2 * PI; return [p[0] + 9.6 * Math.cos(a), 22.1, p[1] + 9.6 * Math.sin(a)]; }, .3, 48, 5, M.brass);
      oval(p[0], p[1], 10.2, 10.2, 22.2, 23.6, M.whitestone, { round: .5 });
      tube(function (s) { return [p[0], lerp(D, 62.4, s), p[1]]; }, .3, 10, 6, M.brass);
      lathe(p[0], p[1], [[0, 61], [2.2, 61], [2.2, 62.6], [0, 62.6]], 14, M.brass);
      K.ellipsoid(p[0], 55.6, p[1], 6, 6, 6, M.alabaster, 22, 14);
      if (n === 0) { box(p[0] - 5, 23.6, p[1] - 2, p[0] + 3, 25, p[1] + 5, M.bookInk, 6); X.bowl(p[0] + 4, p[1] - 4, 23.6, 2.6, 1.4, M.brass); }
      else { X.vase(p[0] + 3, p[1] - 2, 23.6, 9, 2.4, M.ceramic); lathe(p[0] - 4, p[1] + 3, [[0, 23.6], [1.4, 23.6], [.2, 24], [.2, 27.4], [2.2, 28.2], [2.4, 29], [0, 28.4]], 14, M.glass); }
    });

    /* a round velvet stool at the dressing shelf */
    (function (x, z) {
      lathe(x, z, [[0, 0], [8, 0], [8, .6], [7.4, .9], [0, .9]], 28, M.brass);
      [0, 1, 2, 3].forEach(function (j) { var a = j * PI / 2 + PI / 4; tube(function (s) { return [x + 6.4 * Math.cos(a), lerp(.8, 9.6, s), z + 6.4 * Math.sin(a)]; }, .4, 4, 6, M.brass); });
      lathe(x, z, [[0, 9.4], [8.6, 9.4], [9.4, 11], [9.4, 15.6], [8.4, 17.6], [0, 18]], 32, M.sofa, { step: 1.4 });
    })(DE.STOOL[0], DE.STOOL[1]);

    /* one palm in the corner by the window */
    X.palm(18, 160, 12);

    /* ---------------- the inner wall: the arch trimmed in brass, globe sconces, the fan print over a fluted credenza ---------------- */
    group('atB');
    var edge = X.inner(M.paint, ARCH[2], ARCH[3], M.paint);
    [[IN - .5, -1], [IN1 + .5, 1]].forEach(function (f) {
      tube(function (s) { var e = edge(s), q = edge(Math.min(1, s + .004)), o = edge(Math.max(0, s - .004)), tz = q[0] - o[0], ty = q[1] - o[1], l = Math.hypot(tz, ty) || 1;
        return [f[0], e[1] + tz / l * .7, e[0] - ty / l * .7]; }, .55, 140, 8, M.brass);
    });
    DE.SCONCES.forEach(function (z) { X.sconce(IN, 66, z, -1, 0); });
    X.sconce(IN1, 66, 96, 1, 0);
    var A = DE.ART;
    within(frameOf([IN, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () {
      X.skirting(0, ARCH[0], M.walnut, 5); X.skirting(ARCH[1], L, M.walnut, 5);
      X.picture('fan', A[0], A[1], A[2], A[3], 1, 1.4, M.brass);
    });
    within(frameOf([IN1, 0, L], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { X.skirting(0, L - ARCH[1], M.walnut, 5); X.skirting(L - ARCH[0], L, M.walnut, 5); });
    (function (z0, z1) {
      box(146, 0, z0 + 1, IN, 3, z1 - 1, M.brass, 8, 'y');
      rbox(144, 3, z0, IN, 28, z1, .5, M.walnut, 5);
      within(frameOf([143.95, 0, z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { X.reeded(1, z1 - z0 - 1, 5, 26, 1.6, .4, M.walnut, 0, 6); });
      lathe(152, z1 - 8, [[0, 28], [3.2, 28], [3.2, 29], [1, 30], [.9, 38], [0, 38]], 16, M.brass);
      lathe(152, z1 - 8, [[0, 38], [7, 38.4], [6.6, 40.6], [5, 43], [2.6, 44.4], [0, 44.8]], 32, M.alabaster, { step: 1.2 });
      oval(152, z0 + 12, 4.6, 8, 28, 28.5, M.brass, { round: .2 });
      lathe(151, z0 + 9, [[0, 28.5], [1.5, 28.5], [.2, 28.8], [.2, 32], [2.4, 32.8], [2.6, 33.6], [0, 33]], 14, M.glass);
      box(148, 28, z0 + 20, 157, 29.4, z0 + 28, M.bookInk, 6);
    })(80, 124);

    /* the wardrobes: walnut doors with arched mirror panels in a brass bead, brass knobs, a strip of light under the band */
    X.carcass(M.walnut, M.paint);
    plane([WX - 2, 107.9, 2.4], [1.8, 0, 0], [0, 0, WZ - 4.8], M.strip, 8);
    box(WX - 2.2, 108, 0, WX, 109.2, WZ, M.walnut, 8, 'X');
    var bw = (WZ - 2) / 4;
    for (k = 0; k < 4; k++) (function (z0) {
      box(WX - .8, 3, z0 + .15, WX, 108, z0 + bw - .15, M.walnut, 8, 'X');
      within(frameOf([WX - .8, 0, z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () {
        var c = bw / 2, r = bw / 2 - 5, sp = 84, y0 = 12;
        surf(range(16), range(12), function (s, t) { var u = lerp(c - r, c + r, s), dx = u - c; return [u, lerp(y0, sp + Math.sqrt(Math.max(0, r * r - dx * dx)), t), .2]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
        var len = 2 * (sp - y0) + PI * r + 2 * r;
        tube(function (s) {
          var d = s * len, a;
          if (d < sp - y0) return [c + r + .3, y0 + d, .4];
          d -= sp - y0; if (d < PI * r) { a = d / r; return [c + (r + .3) * Math.cos(a), sp + (r + .3) * Math.sin(a), .4]; }
          d -= PI * r; if (d < sp - y0) return [c - r - .3, sp - d, .4];
          d -= sp - y0; return [c - r - .3 + d * (2 * r + .6) / (2 * r), y0 - .3, .4];
        }, .3, 120, 6, M.brass);
        K.ellipsoid(c, 56, 1.4, 1, 1, 1, M.brass, 10, 6);
      });
    })(2 + k * bw);

    group('atA');
    box(.5, 0, .5, 1, .5, 1, M.walnut, 4);
    group('atC');
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.walnut, 4);

    /* ---------------- velvet curtains from the ceiling, a sheer between ---------------- */
    group('atD');
    X.drape(26, 44, 8, 0, M.curtain, D - .6); X.drape(128, 146, 8, 2, M.curtain, D - .6);
    tube(function (s) { return [4.5, D - 2, lerp(22, 150, s)]; }, .5, 12, 8, M.brass);
    group('sheer');
    X.sheer(44, 128, D - .6);
    group('atD');

    /* ---------------- ceiling: a round stepped tray with a lit cove over the bed, a small cluster of opal globes ---------------- */
    group('ceil');
    var T = DE.TRAY, cx = T[0], cz = T[1], S = T[2], R1 = T[3], R2 = T[4], Y2 = D + 4.5;
    var fd = function (x0, z0, x1, z1, y) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], M.ceilp, 4); };
    fd(0, 0, cx - S, L, D); fd(cx + S, 0, IN, L, D); fd(cx - S, 0, cx + S, cz - S, D); fd(cx - S, cz + S, cx + S, L, D);
    fd(IN, 0, W, L, H);
    surf(range(96), range(4), function (s, v) {
      var a = s * 2 * PI, c = Math.cos(a), si = Math.sin(a), q = S / Math.max(Math.abs(c), Math.abs(si)), r = lerp(R1 - 3, q, v);
      return [cx + r * c, D, cz + r * si];
    }, M.ceilp, { n: function () { return [0, -1, 0]; } });
    [[R1, D, Y2], [R2, Y2, H]].forEach(function (st, n) {
      var R = st[0], y0 = st[1], y1 = st[2];
      lathe(cx, cz, [[R - 3, y0], [R - 3, y0 - 2.4], [R - 1.8, y0 - 2.4], [R - 1.8, y0]], 96, M.ceilp, { step: 1.5 });
      lathe(cx, cz, [[R, y0 + .1], [R - 1.8, y0 + .1]], 96, M.cove);
      lathe(cx, cz, [[R, y1], [R, y0]], 96, M.ceilp, { step: 2 });
      if (n === 0) lathe(cx, cz, [[R2 - 3, Y2], [R1, Y2]], 96, M.ceilp, { step: 4 });
      else lathe(cx, cz, [[0, H], [R2, H]], 96, M.ceilp, { step: 4 });
    });
    DE.DOWN.forEach(function (p) { X.downlight(p[0], p[1], p[0] < IN ? D : H, 1.2); });
    (function (x, z, y) {
      tube(function (s) { return [x, lerp(H, y + 2, s), z]; }, .4, 10, 6, M.brass);
      lathe(x, z, [[0, H - .6], [3, H - .6], [3, H], [0, H]], 18, M.brass);
      K.ellipsoid(x, y, z, 2.2, 2.2, 2.2, M.brass, 14, 10);
      for (var k = 0; k < 7; k++) {
        var a = k * 2.39996, up = k ? -.35 + (k % 3) * .3 : -1.5, len = k ? 8 + (k % 2) * 4 : 6, d = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)];
        var e = [x + d[0] * len, y + d[1] * len, z + d[2] * len];
        tube((function (e) { return function (s) { return [lerp(x, e[0], s), lerp(y, e[1], s), lerp(z, e[2], s)]; }; })(e), .24, 3, 6, M.brass);
        K.ellipsoid(e[0] + d[0] * 2.6, e[1] + d[1] * 2.6, e[2] + d[2] * 2.6, 2.7, 2.7, 2.7, M.alabaster, 16, 10);
      }
    })(cx, cz, 100);
  }

  /* the halos and wall pools of the other themes' fittings: [x, y, z, size, strength, wall it is on]; spots [x, y, z, aim x, y, z, strength] */
  var THEMEVIEW = {
    japandi: function () {
      return { spots: [], glows: JA.DOWN.map(function (p) { return [p[0], H - 1, p[1], 5, .3]; }).concat(JA.LANTERNS.map(function (l) { return [l[0], l[1], l[2], l[3] * 1.5, .1]; }),
        [[JA.LAMP[0], 50, JA.LAMP[1], 11, .12]]) };
    },
    walnut: function () {
      var A = WN.ART;
      return { spots: [[IN - 6, A[3] + 3, (A[0] + A[2]) / 2, IN, (A[1] + A[3]) / 2, (A[0] + A[2]) / 2, .6]],
        glows: WN.DOWN.map(function (p) { return [p[0], H - 1, p[1], 5, .3]; }).concat(WN.PEND.map(function (x) { return [x, 44, 9, 8, .12]; }),
          WN.READ.map(function (x) { return [x, 49, 10, 4, .1, 0]; }), [[IN - 5.4, A[3] + 3.2, (A[0] + A[2]) / 2, 10, .06, 1]]) };
    },
    deco: function () {
      var sc = DE.SCONCES.map(function (z) { return [IN - 4.6, 70, z]; }).concat([[IN1 + 4.6, 70, 96]]);
      return { spots: sc.map(function (p) { return [p[0], p[1], p[2], p[0] < IN ? IN : IN1, 24, p[2], .5]; }),
        glows: sc.map(function (p) { return [p[0], p[1], p[2], 7, .12, 1]; }).concat(DE.DOWN.map(function (p) { return [p[0], (p[0] < IN ? DE.DROP : H) - 1, p[1], 5, .3]; }),
          DE.DRUMS.map(function (p) { return [p[0], 55.6, p[1], 11, .12]; }), [[152, 41, 116, 9, .12, 1], [DE.TRAY[0], 98, DE.TRAY[1], 16, .08]]) };
    }
  };

  var room = {
    id: 'bedroom', name: 'bedroom', size: [W, L], H: H, WALLS: WALLS, make: make,
    /* the halos and wall pools of the other themes' fittings (the first theme keeps view.glows below) */
    viewFor: function (F) { return THEMEVIEW[F.theme] ? THEMEVIEW[F.theme]() : null; },
    attach: { atA: 0, atB: 1, atC: 2, atD: 3 }, sheer: 3,
    albedo: {
      sagewall: [.82, .84, .79], trim: [.85, .86, .82], ceilp: [.88, .88, .85], marbleC: [.82, .74, .60], oak: [.66, .52, .36],
      bedding: [.86, .85, .82], mint: [.46, .58, .48], cane: [.72, .58, .38], cushBeige: [.70, .64, .54], oat: [.72, .68, .58]
    },
    nightAlbedo: { ribglow: [.30, .28, .24] }, nightKind: { ribglow: 'matte' },                                     // the lit fluted-glass bay of Walnut modern: not a white slab after dark
    emit: { downlight: [22, 19, 14], strip: [11, 8.6, 5.0], shade: [1.6, 1.15, .6], glass: [2.4, 1.9, 1.2] },
    nightGrade: { lamps: 4.0, soft: { strip: 2.0, downlight: 1.2 }, fill: [.13, .12, .105], exposure: 1.05 },      // by day its soft fill carries it and its cove is `strip`: the shared night grade leaves it far too dark
    softboxes: [[[.30, .29, .26], [10, H - 2, 30], [140, 0, 0], [0, 0, 130], [0, -1, 0]], [[.40, .37, .32], [IN1 + 2, H - 2, 4], [W - IN1 - 30, 0, 0], [0, 0, L - 8], [0, -1, 0]]],
    view: {
      exposure: 2.0, balance: [1.0, .99, .97], fill: 1.12,
      /* the finishing pipeline, in preview: only with ?hdr=1 until it is reviewed (models/view.js) */
      hdr: {
        preview: true,
        layers: [],          // look keys whose layered light is baked (tools/work/bake-bedroom.sh adds each as it lands)
        flags: { japandi: { hero: 'lantern' } },          // pieces the pipeline's model adds (its layered light is baked with them)
        tone: { exposure: 1.8, balance: [.95, .99, 1.06], saturation: 1.1 },
        night: { tone: { exposure: 2, knee: .36, grade: .9, vignette: .3, balance: [1, .97, .96] }, pool: 2.2 },
        kinds: { '*': { boucle: 'boucle' }, panelled: { marbleC: 'stonefloorQ', sagewall: 'limewash', mint: 'velvet', rugTex: 'texTint', benchTex: 'texTint' },
          japandi: { boardA: 'boardsX', boardB: 'boardsX', boardC: 'boardsX' }, walnut: { boardA: 'boardsX', boardB: 'boardsX', boardC: 'boardsX' },
          deco: { boardA: 'boardsU', boardB: 'boardsV', boardC: 'boardsU' } },
        /* the panelled default, deepened: a deep sage limewash, a cognac velvet throw and bench in place of the mint */
        albedo: { 'sage-oak': { sagewall: [.19, .25, .19], mint: [.30, .11, .04], cushBeige: [.42, .30, .19], trim: [.74, .70, .62],
          rugTex: [.46, .36, .27], benchTex: [.62, .27, .11] },
          /* walnut: the greige boards smoked to a deep oak */
          walnut: { boardA: [.30, .20, .12], boardB: [.25, .165, .10], boardC: [.34, .23, .14] },
          'walnut-stone-bronze': { boardA: [.30, .20, .12], boardB: [.25, .165, .10], boardC: [.34, .23, .14] } }
      },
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
