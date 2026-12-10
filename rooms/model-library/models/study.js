/* Study: sizes are taken from a standard desk, chairs, books and ceiling height (see NOTES.md). Same rules as geo.js,
   whose kit it uses. After any change here run:  node tools/bake.js study
   World: x from the bookcase wall (west, 0) to the window wall (east, 132); z from the desk wall (north, 0) to the door
   wall (south, 144). Walls: A north (shelves each side of a panelled middle), B east (window, linen roman blind),
   C south (door), D west (the tall bookcase). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var node = typeof module !== 'undefined' && module.exports;
  var ATLAS = node ? require('./atlas.js') : host.LibAtlas;

  var W = 132, L = 144, H = 120, DROP = 110, BAND = 15;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }
  };
  var TOWERS = [[15, 37], [95, 117]], TD = 15, CROWN = 94;   // the shelf towers each side of the desk: x0, x1; their depth
  var DESK = [66, 43];
  var DOWN = [[8, 8], [124, 8], [8, 136], [124, 136]];

  function make(K, F) {
    F = F || {};                                       // a look's furniture choices (models/looks.js): pend
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, run = K.run,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval, rect = K.rect;
    var pic = ATLAS.uv, rnd = K.rng(33);
    var yawFrame = function (x, y, z, a) { return frameOf([x, y, z], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]); };
    var BOOKS = [M.bookD, M.bookD, M.bookA, M.bookD, M.bookB, M.bookA, M.bookC];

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
    function skirting(u0, u1, m, hgt) { K.skirt(u0, u1, m, hgt ? hgt + 1.2 : 0); }
    var OGEE = [[0, 0], [0, .35], [.35, .7], [.9, .85], [1.3, .5], [1.6, 0]];
    function panel(u0, y0, u1, y1, m) { run(rect(u0, y0, u1, y1), OGEE, m || M.greige, 0, false, 6); }
    function door(u0, u1, top) {
      plane([u0 + 1.5, 0, .5], [u1 - u0 - 3, 0, 0], [0, top - 1.5, 0], M.blackdoor, 6);
      box(u0, 0, 0, u0 + 1.5, top, 1.1, M.blackdoor, 8, 'zy'); box(u1 - 1.5, 0, 0, u1, top, 1.1, M.blackdoor, 8, 'zy');
      box(u0, top - 1.5, 0, u1, top, 1.1, M.blackdoor, 8, 'z');
      var hx = u1 - 4.5;
      rbox(hx - .5, 38, .5, hx + .5, 42, 1.2, .3, M.chrome, 2);
      tube(function (s) { return [hx - 4.5 * s, 40, 2.3]; }, .35, 6, 6, M.chrome);
      tube(function (s) { return [hx, 40, 1.1 + 1.2 * s]; }, .3, 3, 6, M.chrome);
    }
    /* a cornice: a stack of steps, each standing out a little further, along u at height y, out from d0 */
    function cornice(u0, u1, y, d0, m) {
      [[0, 1.6, 0], [1.6, 3.2, .7], [3.2, 4.6, 1.5], [4.6, 5.8, 2.6], [5.8, 7, 3.2]].forEach(function (s) {
        box(u0 - s[2], y + s[0], 0, u1 + s[2], y + s[1], d0 + s[2], m, 6, 'z');
      });
    }

    /* ---------------- walls ---------------- */
    var WIN = [26, 30, 86, 100];
    var DETAIL = {
      A: function () {                                 // the panelled middle, between the two towers
        plane([0, 0, 0], [W, 0, 0], [0, CROWN + 7, 0], M.greige, 3);           // greige up to the cornice, paint above: one surface each, so they never fight
        var c0 = TOWERS[0][1], c1 = TOWERS[1][0];
        skirting(c0, c1, M.greige, 6);
        panel(c0 + 3, 8, 52, 88); panel(80, 8, c1 - 3, 88); panel(54, 8, 78, 88);
        /* the artwork of stacked arcs in a slim walnut frame, a brass picture light over it */
        plane([56.8, 30, .9], [18.4, 0, 0], [0, 46, 0], M.tex, 4, pic('arcs'));
        [[56, 29.2, 57, 76.8], [75, 29.2, 76, 76.8], [56, 29.2, 76, 30.2], [56, 75.8, 76, 76.8]].forEach(function (f) { box(f[0], f[1], .3, f[2], f[3], 1.8, M.walnut, 6); });
        rbox(63, 80, .3, 69, 81.6, 1.6, .4, M.brass, 3);
        tube(function (s) { return [66, 80.8 + 1.4 * Math.sin(s * 2.2), 1.2 + 4.6 * s]; }, .25, 8, 6, M.brass);
        within(frameOf([66, 81.2, 6.2], [1, 0, 0], [0, .8, .6], [0, -.6, .8]), function () { rbox(-6, -1, -1, 6, 1, 1, .9, M.brass, 3); plane([-5.4, -1.05, .7], [10.8, 0, 0], [0, 0, -1.4], M.strip, 4); });
        cornice(c0, c1, CROWN, .6, M.greige);
        plane([0, CROWN + 7, 0], [W, 0, 0], [0, H - CROWN - 7, 0], M.paint, 4);
      },
      B: function () {                                 // the window behind a linen roman blind
        panes(L, [WIN], M.paint, 0);
        reveal(WIN, 5, M.paint);
        plane([WIN[0], WIN[1], -5], [WIN[2] - WIN[0], 0, 0], [0, WIN[3] - WIN[1], 0], M.daylight, 6);
        skirting(0, L, M.paint, 4);
      },
      C: function () {                                 // the door in
        panes(W, [[8, 0, 44, 84]], M.paint, 0);
        door(8, 44, 84);
        skirting(0, 8, M.paint); skirting(44, W, M.paint);
      },
      D: function () {                                 // behind the tall bookcase
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        skirting(0, L, M.paint);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor ---------------- */
    group('floor');
    plane([0, 0, L], [W, 0, 0], [0, 0, -L], M.marble, 4);

    /* ---------------- the desk and chairs ---------------- */
    group('furn');
    var dx = DESK[0], dz = DESK[1];
    rbox(dx - 30, 28.6, dz - 15, dx + 30, 30.2, dz + 15, .5, M.deskTop, 5);
    rbox(dx + 14, 0, dz - 14, dx + 29, 28.6, dz + 14, .4, M.pale, 5);
    plane([dx + 13.95, 14, dz + 13.5], [0, 0, -27], [0, .25, 0], M.greige, 6);
    rbox(dx - 29, 0, dz - 14, dx - 27, 28.6, dz + 14, .3, M.pale, 5);
    rbox(dx - 27, 22, dz - 13, dx + 14, 28.6, dz - 12, .2, M.pale, 5);
    /* the screen, seen from behind: a white back, a white stand */
    within(frameOf([dx, 30.2, dz - 4], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
      rbox(-11.5, 6, -.9, 11.5, 22, .9, .5, M.pale, 4);
      plane([11, 6.6, -.95], [-22, 0, 0], [0, 14.8, 0], M.screen, 6);
      rbox(-4, 0, -3, 4, .5, 4, .3, M.pale, 4);
      box(-2.6, .5, 1.5, 2.6, 12, 2.3, M.pale, 4);
    });
    box(dx - 8, 30.2, dz - 12, dx + 8, 30.8, dz - 7, M.pale, 6);
    rbox(dx + 10, 30.2, dz - 10, dx + 12.4, 31, dz - 6, .4, M.pale, 3);
    /* things on the desk: a pen pot, a vase of dried hydrangea, a book, a notebook, a little tray */
    box(dx - 25, 30.2, dz + 4, dx - 21, 34, dz + 8, M.potdark, 4);
    for (var i = 0; i < 4; i++) tube(function (s) { return [dx - 23 + (i - 1.5) * .6 + s * .4, 33 + s * 3.4, dz + 6 + (i % 2) * .6]; }, .18, 3, 5, i % 2 ? M.chrome : M.pale);
    lathe(dx - 16, dz - 2, [[0, 30.2], [2.4, 30.3], [3, 33], [2.2, 36], [1.2, 37.6], [1.4, 38.4], [0, 38.4]], 16, M.ceramic);
    var hr = K.rng(7);
    for (i = 0; i < 14; i++) K.ellipsoid(dx - 16 + (hr() - .5) * 11, 42 + hr() * 7, dz - 2 + (hr() - .5) * 8, 2.4, 2, 2.4, M.dry, 9, 6, [i + 70, .35]);
    for (i = 0; i < 6; i++) (function (a) { tube(function (s) { return [dx - 16 + Math.cos(a) * 4 * s, 37.6 + 6 * s, dz - 2 + Math.sin(a) * 3 * s]; }, .14, 5, 4, M.trunk); })(i * 1.05);
    box(dx - 10, 30.2, dz + 3, dx - 1, 31.1, dz + 10, M.bookD, 6);
    box(dx + 9, 30.2, dz + 4, dx + 16, 30.6, dz + 10, M.pale, 6);
    box(dx + 18, 30.2, dz - 2, dx + 25, 32, dz + 4, M.pale, 6);

    /* chairs: a cream high-backed one at the desk, two brown leather tub chairs in front, all on chrome stars */
    function star(r, h) {
      for (var b = 0; b < 5; b++) (function (a) {
        tube(function (s) { return [Math.cos(a) * r * s, 2.6 + .8 * (1 - s), Math.sin(a) * r * s]; }, .7, 6, 8, M.chrome);
        K.ellipsoid(Math.cos(a) * r, 1.1, Math.sin(a) * r, 1.1, 1.1, 1.1, M.black, 8, 6);
      })(b / 5 * 2 * PI + .3);
      lathe(0, 0, [[0, 2.2], [2, 2.3], [2.2, 4], [.9, 5], [.9, h], [0, h]], 14, M.chrome);
    }
    function tub(x, z, yaw) {
      within(yawFrame(x, 0, z, yaw), function () {
        K.leg(-8.2, -7.4, 15, -1.6, -1.8, M.walnut); K.leg(8.2, -7.4, 15, 1.6, -1.8, M.walnut); K.leg(-8.4, 8.2, 15, -1.6, 1.6, M.walnut); K.leg(8.4, 8.2, 15, 1.6, 1.6, M.walnut);
        rbox(-9.4, 13.4, -8.6, 9.4, 15.2, 9.4, .7, M.walnut, 5);
        rbox(-11, 15, -10, 11, 19.6, 11, 3, M.leather, 4);
        var back = function (off) {
          return function (s, t) {
            var th = (s - .5) * 3.6, r = 11.5 + off + 1.4 * t, top = 38 - 11 * Math.pow(Math.abs(s - .5) * 2, 2);
            return [r * Math.sin(th), lerp(16, top, t), 1 - r * Math.cos(th) * .9];
          };
        };
        surf(range(26), range(6), back(0), M.leather, { out: function (p) { return [p[0], 0, p[2] - 1]; } });
        surf(range(26), range(6), back(-2.4), M.leather, { out: function (p) { return [-p[0], 0, 1 - p[2]]; } });
        tube(function (s) { return back(-1.2)(s, 1); }, 1.25, 30, 8, M.leather);
        within(frameOf([0, 26, -5.6], [1, 0, 0], [0, Math.cos(.2), Math.sin(.2)], [0, -Math.sin(.2), Math.cos(.2)]), function () { rbox(-8, -6, -1.6, 8, 8, 1.6, 1.5, M.leather, 4); });
      });
    }
    var RUG = [26, 62, 106, 118];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.tex, 4, function (s, t) { return pic('rugS')(s, t); });
    box(RUG[0], 0, RUG[1], RUG[2], .5, RUG[3], M.bookA, 8, 'yY');
    tub(dx - 17, dz + 33, PI); tub(dx + 17, dz + 33, PI);
    within(yawFrame(dx, 0, dz - 26, 0), function () {
      star(12, 17);
      rbox(-10, 17, -9, 10, 21, 10, 3, M.linen, 4);
      rbox(-10, 19, -12.5, 10, 44, -8.5, 3.4, M.linen, 4);
      [-1, 1].forEach(function (k) { rbox(k * 10.5 - 1.2, 21, -7, k * 10.5 + 1.2, 27, 6, .9, M.linen, 4); });
    });

    /* ---------------- the joinery: towers against the desk wall, the tall bookcase along the west wall ---------------- */
    group('atA');
    function bay(x0, x1, z0, z1, ys, lit, seed, alongX) {
      /* an open bay between x0..x1 (along the wall) at depth z0 (back) to z1 (front); shelves at ys */
      var r = K.rng(seed);
      ys.forEach(function (y, k) {
        box(x0, y - 1.1, z0, x1, y, z1, M.greige, 6);
        if (lit) plane([x0 + 1, y - 1.15, z1 - 2.6], [x1 - x0 - 2, 0, 0], [0, 0, 1.4], M.strip, 6);
        var top = ys[k + 1] ? ys[k + 1] - 1.1 : null;
        if (!top) return;
        var room = top - y, pick = r();
        if (pick < .62) {
          var used = K.books(x0 + 1 + r() * 2, y, z0 + 1.5, 'x', (x1 - x0) * (.55 + r() * .35), 30, 7.5, seed * 7 + k, BOOKS, Math.min(room - 2.2, 8), Math.min(room - 1.2, 11));
          if (x1 - x0 - used > 8) lathe(x1 - 5, z0 + 5, [[0, y], [2, y + .1], [2.4, y + 3], [1.6, y + 6.5], [.6, y + 7.5], [0, y + 7.5]], 12, r() < .5 ? M.ceramic : M.pale);
        } else if (pick < .82) {
          for (var j = 0; j < 4; j++) box(x0 + 2, y + j * 1.2, z0 + 1.5, x1 - 4 - j, y + j * 1.2 + 1.15, z0 + 9 - j * .4, j % 2 ? M.bookA : M.bookD, 8);
          lathe(x1 - 6, z0 + 5, [[0, y], [2.6, y + .1], [3, y + 4], [2, y + 8], [.8, y + 9], [0, y + 9]], 14, M.ceramic);
        } else {
          [-3, 3].forEach(function (o) { lathe((x0 + x1) / 2 + o, z0 + 6, [[0, y], [1.2, y + .1], [1.2, y + .7], [.4, y + 1], [.4, y + 2], [.6, y + 2.2], [.6, y + 8], [0, y + 8]], 10, M.brass); });
          lathe((x0 + x1) / 2 - 3, z0 + 6, [[.5, y + 8], [.5, y + 9.5]], 8, M.pale); lathe((x0 + x1) / 2 + 3, z0 + 6, [[.5, y + 8], [.5, y + 9.5]], 8, M.pale);
        }
      });
    }
    TOWERS.forEach(function (T, k) {
      var x0 = T[0], x1 = T[1];
      box(x0, 0, 0, x0 + 3, CROWN, TD, M.greige, 6); box(x1 - 3, 0, 0, x1, CROWN, TD, M.greige, 6);
      box(x0 + 3, 0, 0, x1 - 3, 6, TD, M.greige, 6);
      box(x0 + 3, CROWN - 8, 0, x1 - 3, CROWN, TD, M.greige, 6);
      plane([x0 + 3, 6, .3], [x1 - x0 - 6, 0, 0], [0, CROWN - 14, 0], M.cream, 4);
      bay(x0 + 3, x1 - 3, .3, TD - .4, [6, 22, 37, 52, 67, CROWN - 8], true, 3 + k * 5);
      /* the pilasters' faces, with a fine moulded panel */
      within(frameOf([0, 0, TD], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { panel(x0 + .4, 8, x0 + 2.6, CROWN - 10); panel(x1 - 2.6, 8, x1 - .4, CROWN - 10); });
      within(frameOf([0, 0, TD], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { cornice(x0, x1, CROWN, 0, M.greige); });
    });
    group('atD');
    /* the tall bookcase down the west wall: three bays, a deep crown, closed boxes low down */
    var BZ = [16, 46, 76, 106], BD = 15;
    box(0, 0, BZ[0] - 1, BD, CROWN + 7, BZ[0], M.greige, 6);
    BZ.forEach(function (z, k) {
      box(0, 0, z - 1.5, BD, CROWN, z + 1.5, M.greige, 6);
      if (k === BZ.length - 1) return;
      within(frameOf([0, 0, BZ[k + 1] - 1.5], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () {
        box(0, 0, 0, BZ[k + 1] - z - 3, 6, BD, M.greige, 6);
        bay(0, BZ[k + 1] - z - 3, .3, BD - .4, [6, 24, 42, 58, 74, CROWN - 6], false, 21 + k * 4);
        /* boxes on the lowest shelf */
        box(2, 6, 2, 12, 16, 12.6, k === 1 ? M.potdark : M.bookA, 6);
      });
    });
    box(0, CROWN - 6, BZ[0], BD, CROWN, BZ[3], M.greige, 6);
    within(frameOf([BD, 0, BZ[3] + 1.5], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { cornice(0, BZ[3] - BZ[0] + 3, CROWN, 0, M.greige); });
    box(0, CROWN + 7, BZ[0] - 1, BD + 3.2, DROP, BZ[3] + 2, M.greige, 6, 'x');

    group('atB');
    /* a linen roman blind in front of the window, drawn a third of the way up into soft folds under its cassette */
    var BL = WIN[1] + 1, BT = WIN[3] - 3, FOLD = BT - 22;
    plane([W - 3, BL, WIN[0] - 1], [0, 0, WIN[2] - WIN[0] + 2], [0, FOLD - BL, 0], M.blind, 3);
    for (var f = 0; f < 4; f++) (function (y0, y1) {
      surf([0, .25, .5, .75, 1], range(10), function (s, t) { return [W - 3 - 2.6 * Math.sin(PI * t) * (.7 + .3 * f / 3), lerp(y0, y1, t), lerp(WIN[0] - 1, WIN[2] + 1, s)]; }, M.blind, { out: function () { return [-1, 0, 0]; } });
    })(FOLD + f * 5.5, FOLD + (f + 1) * 5.5);
    rbox(W - 3.4, BL - .8, WIN[0] - 1.4, W - 2.4, BL + .4, WIN[2] + 1.4, .4, M.oak, 6);
    rbox(W - 4.4, WIN[3] - 3, WIN[0] - 2, W, WIN[3] + 1, WIN[2] + 2, .8, M.pale, 6);
    box(W - 1.2, 44, WIN[2] + 3, W - .6, 52, WIN[2] + 5.4, M.pale, 4);

    group('atC');
    box(.5, 0, L - 1, 1, .5, L - .5, M.paint, 4);

    /* ---------------- ceiling: a band round the edge, a moulded tray with a lit cove ---------------- */
    group('ceil');
    var down = function (y) { return frameOf([0, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); };
    var facingDown = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
    var facingUp = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    var R = [BAND, BAND, W - BAND, L - BAND];
    facingDown(0, 0, W, R[1], DROP, M.ceilp, 4); facingDown(0, R[3], W, L, DROP, M.ceilp, 4);
    facingDown(0, R[1], R[0], R[3], DROP, M.ceilp, 4); facingDown(R[2], R[1], W, R[3], DROP, M.ceilp, 4);
    plane([R[0], DROP, R[1]], [R[2] - R[0], 0, 0], [0, H - DROP, 0], M.ceilp, 4);
    plane([R[2], DROP, R[3]], [R[0] - R[2], 0, 0], [0, H - DROP, 0], M.ceilp, 4);
    plane([R[0], DROP, R[3]], [0, 0, R[1] - R[3]], [0, H - DROP, 0], M.ceilp, 4);
    plane([R[2], DROP, R[1]], [0, 0, R[3] - R[1]], [0, H - DROP, 0], M.ceilp, 4);
    within(down(DROP), function () { run(rect(R[0] + 2.4, R[1] + 2.4, R[2] - 2.4, R[3] - 2.4), [[0, 0], [0, 2.6], [1.2, 2.6], [1.2, 0]], M.ceilp, 0); });
    facingUp(R[0], R[1], R[2], R[1] + 2.4, DROP + .1, M.cove, 6); facingUp(R[0], R[3] - 2.4, R[2], R[3], DROP + .1, M.cove, 6);
    facingUp(R[0], R[1] + 2.4, R[0] + 2.4, R[3] - 2.4, DROP + .1, M.cove, 6); facingUp(R[2] - 2.4, R[1] + 2.4, R[2], R[3] - 2.4, DROP + .1, M.cove, 6);
    facingDown(R[0], R[1], R[2], R[3], H, M.ceilp, 6);
    /* two moulded frames on the tray's flat */
    within(down(H), function () {
      run(rect(R[0] + 8, R[1] + 8, R[2] - 8, R[3] - 8), OGEE, M.ceilp, 0, false, 6);
      run(rect(R[0] + 14, R[1] + 14, R[2] - 14, R[3] - 14), OGEE, M.ceilp, 0, false, 6);
    });
    DOWN.forEach(function (p) {
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? 1.4 : 0; return [p[0] + r * Math.cos(th), DROP - .1, p[1] + r * Math.sin(th)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? 2.2 : 1.4; return [p[0] + r * Math.cos(th), DROP - .15, p[1] + r * Math.sin(th)]; }, M.black, { n: function () { return [0, -1, 0]; } });
    });
    /* the pendant: a black rod on two wires, a ring at one end, a spot, three opal globes */
    var PY = 88, PZ = dz - 2;
    if (F.pend === 'dome') {                           // one broad black dome over the desk, an opal lamp inside it
      tube(function (s) { return [70, lerp(H, PY + 9, s), PZ]; }, .2, 6, 5, M.black);
      lathe(70, PZ, [[0, PY + 9.4], [2, PY + 9], [7.4, PY + 6.4], [12.2, PY + 1.6], [13.4, PY - 1.2], [13.0, PY - 1.2], [11.7, PY + 1.3], [6.8, PY + 5.6], [0, PY + 6.6]], 44, M.black);
      K.ellipsoid(70, PY + 2.6, PZ, 2.8, 2.8, 2.8, M.shade, 16, 10);
      return;
    }
    [38, 92].forEach(function (x) { tube(function (s) { return [x, lerp(H, PY, s), PZ]; }, .08, 6, 4, M.black); });
    tube(function (s) { return [lerp(36, 104, s), PY, PZ]; }, .35, 20, 6, M.black);
    tube(function (s) { var th = s * 2 * PI; return [30 + 6.4 * Math.cos(th), PY + 6.4 * Math.sin(th), PZ]; }, .5, 40, 6, M.black);
    tube(function (s) { return [lerp(36.4, 36, s), PY, PZ]; }, .5, 2, 6, M.black);
    tube(function (s) { return [46, PY - 4 * s, PZ]; }, .25, 3, 5, M.black);
    lathe(46, PZ, [[0, PY - 4], [1.4, PY - 4.2], [1.4, PY - 8.6], [0, PY - 8.6]], 12, M.black);
    lathe(46, PZ, [[0, PY - 8.65], [1.1, PY - 8.65]], 12, M.bulb);
    [[70, 3.4], [80, 3.0], [100, 4.6]].forEach(function (g, k) {
      K.ellipsoid(g[0], PY, PZ, g[1], g[1], g[1], M.shade, 18, 12);
      K.ellipsoid(g[0] - g[1] * .7, PY, PZ, 1.2, 1.4, 1.4, M.black, 10, 6);
    });
    K.ellipsoid(75, PY, PZ, 1.8, 1, 1, M.black, 10, 6);
  }

  var room = {
    id: 'study', name: 'study', size: [W, L], H: H, WALLS: WALLS, make: make,
    attach: { atA: 0, atB: 1, atC: 2, atD: 3 },
    /* the halos follow the pendant a look hangs */
    viewFor: function (F) { return F.pend === 'dome' ? { glows: DOWN.map(function (p) { return [p[0], DROP - 1, p[1], 5, .3]; }).concat([[70, 90, 41, 11, .28]]) } : null; },
    albedo: {
      greige: [.50, .46, .40], paint: [.82, .78, .70], ceilp: [.84, .81, .74], cream: [.60, .50, .38], marble: [.76, .63, .47],
      deskTop: [.84, .82, .78], pale: [.80, .78, .74], leather: [.20, .12, .085], linen: [.76, .70, .62]
    },
    emit: { strip: [20, 13, 6.0], cove: [7.6, 5.6, 3.0], shade: [3.4, 2.7, 1.8], downlight: [18, 14, 9], daylight: [2.2, 2.2, 2.1], blind: [1.2, 1.1, .9] },
    p: { marble: [.64, .52, .38] },
    softboxes: [[[.22, .20, .17], [20, DROP - 2, 40], [92, 0, 0], [0, 0, 90], [0, -1, 0]]],
    view: {
      exposure: 1.9, balance: [1.0, .99, .97], fill: 1.15,
      start: { yaw: 34 * PI / 180, pitch: 40 * PI / 180 },
      centre: [W / 2, 30, L / 2],
      entry: [66, 120], look: [66, 46, 0],
      env: [66, 60, 90],
      skirtEnds: {},
      glows: DOWN.map(function (p) { return [p[0], DROP - 1, p[1], 5, .3]; }).concat([[70, 88, 41, 9, .25], [80, 88, 41, 8, .25], [100, 88, 41, 12, .3], [46, 79, 41, 5, .2]])
    }
  };

  if (node) module.exports = room; else { host.LibRooms = host.LibRooms || {}; host.LibRooms.study = room; }
})(this);
