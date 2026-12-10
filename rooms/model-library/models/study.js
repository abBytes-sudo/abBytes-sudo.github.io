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
    if (F.theme === 'japandi') return makeJapandi(K, F);   // the other themes are built in full below; this is the first, 'library'
    if (F.theme === 'walnut') return makeWalnut(K, F);
    if (F.theme === 'deco') return makeDeco(K, F);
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

  /* ================= the shell the other themes share ================= */
  /* The first theme's openings: the window in wall B (z 26 to 86, sill 30, head 100) and the door in wall C (u 8 to 44, so
     x 88 to 124). Wall pieces are in wall axes (u along, y up, d into the room); everything else is in world axes. */
  var SH = { WIN: [26, 30, 86, 100], DOOR: [8, 44] };
  /* a piece built round its own origin at (x, z): local x across, z forward, the front turned along yaw a (0 faces +z) */
  function yawed(K, x, z, a, fn) { K.within(K.frameOf([x, 0, z], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]), fn); }
  /* the same for a piece drawn from its back corner (x across 0..w, z from the back 0 to the front d), as K.tubChair is */
  function placed(K, x, z, a, w, d, fn) {
    var X = [Math.cos(a), 0, -Math.sin(a)], Z = [Math.sin(a), 0, Math.cos(a)];
    K.within(K.frameOf([x - w / 2 * X[0] - d / 2 * Z[0], 0, z - w / 2 * X[2] - d / 2 * Z[2]], X, [0, 1, 0], Z), fn);
  }
  /* a solid swept round an arc in plan: centre (cx, cz), radii r0..r1, angles a0..a1 (x = cos, z = sin), from y0 to y1, its
     section a rounded rectangle (p: 1 is an ellipse, smaller is squarer), with rounded ends (as in living.js) */
  function arcSolid(K, cx, cz, r0, r1, a0, a1, y0, y1, m, p, seg) {
    var rm = (r0 + r1) / 2, hw = (r1 - r0) / 2, ym = (y0 + y1) / 2, hh = (y1 - y0) / 2, PW = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
    var sec = function (an, cap) { return [PW(Math.cos(an), p) * hw * cap, PW(Math.sin(an), p) * hh * (.9 + .1 * cap)]; };
    var at = function (a, dr, dy) { return [cx + (rm + dr) * Math.cos(a), ym + dy, cz + (rm + dr) * Math.sin(a)]; };
    var span = a1 - a0, endF = Math.min(.5, hw / (rm * Math.abs(span) || 1));
    K.surf(K.range(seg || 48), K.range(14), function (s, v) {
      var e = Math.max(0, Math.min(1, Math.min(s, 1 - s) / endF)), cap = Math.sqrt(1 - (1 - e) * (1 - e)), q = sec(v * 2 * PI, cap);
      return at(a0 + span * s, q[0], q[1]);
    }, m, { out: function (P) { var a = Math.atan2(P[2] - cz, P[0] - cx), c = at(a, 0, 0); return [P[0] - c[0], P[1] - c[1], P[2] - c[2]]; } });
  }
  var ribs = function (x, pitch, amp) { return amp * Math.pow(Math.abs(Math.sin(PI * x / pitch)), .7); };

  /* Helpers every theme uses: wall pieces, the window and the door, curtains, floors, small ceramics, lamps and plants */
  function kit(K) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, lathe = K.lathe, tube = K.tube, range = K.range, lerp = K.lerp,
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
    function reveal(h, depth, m) {                     // the sides, head and sill of an opening, back to -depth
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
      K.rbox(hx - .5, 38, .5, hx + .5, 42, 1.2, .3, metal, 2);
      tube(function (s) { return [hx - 4.5 * s, 40, 2.3]; }, .35, 6, 6, metal);
      tube(function (s) { return [hx, 40, 1.1 + 1.2 * s]; }, .3, 3, 6, metal);
    }
    /* wall B: the window with its reveal, a slim frame, a mullion and a transom; skirting along the wall */
    function windowB(wall, bars, skirt, skirtH) {
      var WIN = SH.WIN;
      panes(L, [WIN], wall, 0);
      reveal(WIN, 5, wall);
      plane([WIN[0], WIN[1], -5], [WIN[2] - WIN[0], 0, 0], [0, WIN[3] - WIN[1], 0], M.daylight, 6);
      box(55, WIN[1], -5, 57, WIN[3], -3.6, bars, 8, 'z'); box(WIN[0], 72, -5, WIN[2], 73.6, -3.6, bars, 8, 'z');
      box(WIN[0], WIN[1], -5, WIN[2], WIN[1] + 2, -3.4, bars, 8, 'z'); box(WIN[0], WIN[3] - 2, -5, WIN[2], WIN[3], -3.4, bars, 8, 'z');
      box(WIN[0], WIN[1] + 2, -5, WIN[0] + 2, WIN[3] - 2, -3.4, bars, 8, 'z'); box(WIN[2] - 2, WIN[1] + 2, -5, WIN[2], WIN[3] - 2, -3.4, bars, 8, 'z');
      if (skirt) skirting(0, L, skirt, skirtH);
    }
    /* wall C: the door, skirting each side */
    function doorC(wall, skirt, skirtH, metal) {
      var D = SH.DOOR;
      panes(W, [[D[0], 0, D[1], 84]], wall, 0);
      door(D[0], D[1], 84, metal);
      if (skirt) { skirting(0, D[0], skirt, skirtH); skirting(D[1], W, skirt, skirtH); }
    }
    /* a curtain hung down wall B (world axes, just off the wall) from `top`, gathered in folds */
    function drape(z0, z1, folds, seed, m, top) {
      surf(range(folds * 8), range(24), function (s, t) {
        var y = .4 + (top - .4) * t, f = Math.sin(s * 2 * PI * folds + seed) + .25 * Math.sin(s * 2 * PI * folds * 2.3 + y * .05);
        return [W - 4 - f * 1.8, y, lerp(z0, z1, s)];
      }, m, { out: function () { return [-1, 0, 0]; } });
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
    /* a square-section member from p0 to p1, w across and d deep (not inside another frame: frames do not nest) */
    function bar(p0, p1, w, d, m) {
      var v = K.sub(p1, p0), l = K.len(v), Y = K.norm(v), X = Math.abs(Y[1]) > .99 ? [1, 0, 0] : K.norm(K.cross(Y, [0, 1, 0])), Z = K.cross(X, Y);
      within(frameOf(p0, X, Y, Z), function () { box(-w / 2, 0, -d / 2, w / 2, l, d / 2, m, 8); });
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
    /* a round paper lantern on a cord from the ceiling, its bulb inside */
    function lantern(x, y, z, r, ry, m) {
      var pr = []; for (var k = 0; k <= 26; k++) { var t = k / 26, yy = y - ry + 2 * ry * t, q = Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))); pr.push([Math.max(.01, r * q * (1 - .018 * Math.abs(Math.sin(t * PI * 13)))), yy]); }
      pr[0][0] = 0; pr[pr.length - 1][0] = 0;
      lathe(x, z, pr, 32, m, { step: 1.2 });
      lathe(x, z, [[0, y + ry + .8], [1.6, y + ry + .6], [1.6, y + ry - .3], [0, y + ry - .3]], 12, M.black);
      tube(function (s) { return [x, lerp(H, y + ry + .8, s), z]; }, .12, 6, 4, M.black);
      lathe(x, z, [[0, y - 1.5], [.9, y - 1.2], [.9, y + 1.5], [0, y + 1.8]], 8, M.bulb);
    }
    /* a paper floor lamp: a black foot and stem, a tall paper shade */
    function paperLamp(x, z, m) {
      lathe(x, z, [[0, 0], [6, 0], [6, .8], [1, 1.2], [0, 1.2]], 24, M.black);
      tube(function (s) { return [x, 1 + 40 * s, z]; }, .35, 10, 6, M.black);
      var sh = []; for (var k = 0; k <= 24; k++) { var t = k / 24; sh.push([6.4 * Math.pow(Math.sin(PI * (.06 + .88 * t)), .35) * (1 - .02 * Math.abs(Math.sin(t * PI * 11))), 40 + 20 * t]); }
      lathe(x, z, sh, 30, m, { step: 1.5 });
      lathe(x, z, [[0, 47], [.8, 47.3], [.8, 52], [0, 52]], 8, M.bulb);
    }
    /* an olive in a pot pr round: three stems that fork, small grey-green leaves round their ends */
    function olive(x, z, h, seed, potM, pr) {
      var r = K.rng(seed), k = (pr || 9.6) / 9.6;
      lathe(x, z, [[0, 0], [8.5 * k, 0], [9.6 * k, 6], [9 * k, 15], [8.4 * k, 16], [7.8 * k, 16], [7.8 * k, 14.5], [0, 14.5]], 22, potM);
      var tips = [];
      for (var s = 0; s < 3; s++) (function (j) {
        var ph = r() * 6, lean = [(r() * 8 - 4) * k, (r() * 8 - 4) * k];
        var top = [x + lean[0], h * (.55 + .1 * j), z + lean[1]];
        tube(function (t) { return [x + lean[0] * t + 1.4 * k * Math.sin(t * 9 + ph), 14 + (top[1] - 14) * t, z + lean[1] * t + 1.4 * k * Math.cos(t * 7 + ph)]; }, function (t) { return (1.3 - .7 * t) * (.6 + .4 * k); }, 18, 7, M.trunk);
        tips.push(top);
      })(s);
      var ends = [];
      tips.forEach(function (t0) {
        [-1, 1].forEach(function () {
          var a = r() * 2 * PI, e = [t0[0] + Math.cos(a) * (5 + r() * 4) * k, Math.min(h - 5, t0[1] + 7 + r() * (h - t0[1] - 8)), t0[2] + Math.sin(a) * (5 + r() * 4) * k];
          tube(function (s) { return [lerp(t0[0], e[0], s), lerp(t0[1] - 2, e[1], s) + 1.5 * Math.sin(s * PI), lerp(t0[2], e[2], s)]; }, function (s) { return .6 - .3 * s; }, 6, 6, M.trunk);
          ends.push(e);
        });
        ends.push([t0[0], t0[1] + 1, t0[2]]);
      });
      K.foliage(ends, 10.5 * k, 46, seed + 100, M.olive, M.trunk);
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
    /* one bare branch with a few small leaves rising from a jar's mouth at p0 */
    function branch(p0, p1, seed) {
      var mid = function (s) { return [lerp(p0[0], p1[0], s) + 2 * Math.sin(s * PI), lerp(p0[1], p1[1], s), lerp(p0[2], p1[2], s)]; };
      tube(mid, function (s) { return .5 - .32 * s; }, 12, 6, M.trunk);
      var tips = [p1];
      [.4, .6, .8].forEach(function (k, n) {
        var b = mid(k), a = n * 2.3 + .6, e = [b[0] + Math.cos(a) * 7, b[1] + 6, b[2] + Math.sin(a) * 6];
        tube(function (s) { return [lerp(b[0], e[0], s), lerp(b[1], e[1], s), lerp(b[2], e[2], s)]; }, .18, 4, 4, M.trunk);
        tips.push(e);
      });
      K.foliage(tips, 4, 12, seed, M.olive, M.trunk, 2.4);
    }
    return { panes: panes, reveal: reveal, skirting: skirting, reeded: reeded, frame: frame, picture: picture, door: door, windowB: windowB, doorC: doorC,
      drape: drape, boards: boards, herringbone: herringbone, bar: bar, bowl: bowl, vase: vase, downlight: downlight, sconce: sconce, lantern: lantern,
      paperLamp: paperLamp, olive: olive, palm: palm, fig: fig, branch: branch };
  }
  /* a small marker so that a wall's attached group exists even when nothing else hangs on that wall */
  function marker(K, k, m) { var w = WALLS[k], p = [w.o[0] + w.U[0] * 1 + w.N[0] * .5, 0, w.o[2] + w.U[2] * 1 + w.N[2] * .5]; K.box(p[0] - .25, 0, p[2] - .25, p[0] + .25, .5, p[2] + .25, m, 4); }

  /* ================= Japandi calm: limewash and pale oak, a plank desk at the window, an oak grid with shoji panels ================= */
  var JS = { DESK: [103, 129, 28, 98], TRESTLES: [36, 90], CHAIRS: [[93, 46], [93, 80]], BEAMS: [48, 96], NICHE: [58, 44, 98, 62],
    GRID: [52, 132], LANTERN: [116, 64, 63, 9, 8.5], LAMP: [12, 12], LOUNGE: [37, 35, .62], TRAY: [63, 20], OLIVE: [119, 16],
    BENCH: [20, 72], ART: [66, 36, 108, 78], DOWN: [[22, 24], [80, 24], [22, 72], [66, 72], [22, 120], [70, 120], [112, 120]] };

  function makeJapandi(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval;
    var X = kit(K), N = JS.NICHE, i;
    var BOOKS = [M.bookD, M.bookD, M.bookA, M.bookD, M.bookB, M.bookA, M.bookC];

    /* ---------------- walls ---------------- */
    /* full-height oak slats on a dark backing across wall A, a small niche lit from above. Wall A's axes are the world's, so
       this is drawn in the group attached to the wall (it goes when the wall is cut, leaving no stubs) */
    function slatsA() {
        var U0 = 1, U1 = W - 1, B = 4, S = 5.6;
        plane([U0, 0, B], [U1 - U0, 0, 0], [0, N[1] - 1.6, 0], M.walnut, 4);
        plane([U0, N[3] + 1.6, B], [U1 - U0, 0, 0], [0, H - N[3] - 1.6, 0], M.walnut, 4);
        plane([U0, N[1] - 1.6, B], [N[0] - 1.6 - U0, 0, 0], [0, N[3] - N[1] + 3.2, 0], M.walnut, 4);
        plane([N[2] + 1.6, N[1] - 1.6, B], [U1 - N[2] - 1.6, 0, 0], [0, N[3] - N[1] + 3.2, 0], M.walnut, 4);
        plane([U0, 0, 0], [0, 0, S], [0, H, 0], M.oak, 6); plane([U1, 0, S], [0, 0, -S], [0, H, 0], M.oak, 6);       // the ends of the panel
        for (var u = U0 + .6; u < U1 - 1.5; u += 2.75) {
          if (u + 1.5 > N[0] - 1.6 && u < N[2] + 1.6) { box(u, 0, B, u + 1.5, N[1] - 1.6, S, M.oak, 12, 'zyY'); box(u, N[3] + 1.6, B, u + 1.5, H, S, M.oak, 12, 'zyY'); }
          else box(u, 0, B, u + 1.5, H, S, M.oak, 12, 'zyY');
        }
        /* the niche: an oak frame round the plaster, a strip of light under its head, three pots */
        box(N[0] - 1.6, N[1] - 1.6, 0, N[2] + 1.6, N[1], S, M.oak, 6, 'z');
        box(N[0] - 1.6, N[3], 0, N[2] + 1.6, N[3] + 1.6, S, M.oak, 6, 'z');
        box(N[0] - 1.6, N[1], 0, N[0], N[3], S, M.oak, 6, 'z'); box(N[2], N[1], 0, N[2] + 1.6, N[3], S, M.oak, 6, 'z');
        plane([N[0] + .5, N[3] - .05, .6], [N[2] - N[0] - 1, 0, 0], [0, 0, 2.4], M.strip, 6);
        X.vase(67, 2.6, N[1], 10, 2.2, M.ceramic); X.bowl(76, 2.8, N[1], 2.6, 1.4, M.potdark);
        lathe(89, 2.8, [[0, N[1]], [1.8, N[1]], [2.1, N[1] + 3], [1.2, N[1] + 5], [0, N[1] + 5.2]], 14, M.terracotta);
    }
    var DETAIL = {
      A: function () { plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.paint, 3); },      // limewash behind the slats
      B: function () { X.windowB(M.paint, M.black, M.oak, 4.5); },
      C: function () {                                 // the door; one ink circle over the low oak bench
        X.doorC(M.paint, M.oak, 4.5, M.black);
        X.picture('enso', JS.ART[0], JS.ART[1], JS.ART[2], JS.ART[3], .8, 1.3, M.oak);
      },
      D: function () {                                 // limewash behind the oak grid: the one wall that takes its own colour (charcoal in Ash & charcoal)
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.stone, 3);
        X.skirting(0, L - JS.GRID[1], M.oak, 4.5); X.skirting(L - JS.GRID[0], L, M.oak, 4.5);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: pale oak boards ---------------- */
    group('floor');
    X.boards(6.8, 71);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the flat-woven jute rug in the middle */
    plane([24, .5, 122], [64, 0, 0], [0, 0, -84], M.tex, 4, function (s, t) { return ATLAS.uv('rugJ')(t, s); });
    box(24, 0, 38, 88, .5, 122, M.trunk, 8, 'yY');

    /* the desk: a long oak plank on two splayed trestles along the window, room for two side by side */
    var D = JS.DESK;
    rbox(D[0], 28.4, D[2], D[1], 30, D[3], .5, M.oak, 6);
    JS.TRESTLES.forEach(function (z) {
      X.bar([D[0] + 3, 0, z], [D[0] + 7, 28.4, z], 2.2, 2.4, M.oak); X.bar([D[1] - 2.5, 0, z], [D[1] - 6.5, 28.4, z], 2.2, 2.4, M.oak);
      box(D[0] + 4, 25.8, z - 1.2, D[1] - 3.5, 28.4, z + 1.2, M.oak, 8);
      box(D[0] + 4.2, 7, z - .8, D[1] - 3.6, 8.6, z + .8, M.oak, 8);
    });
    box(D[1] - 9, 20.5, JS.TRESTLES[0] + 1.2, D[1] - 7, 22.5, JS.TRESTLES[1] - 1.2, M.oak, 8);       // a rail between the trestles, at the back
    /* on the desk: an open laptop, a notebook and pen, a cup; a pile of books and a small pot at the far end */
    box(110, 30, 37, 120, 30.5, 50, M.pale, 6);
    plane([120, 30.5, 50], [0, 0, -13], [2.6, 9.4, 0], M.pale, 6);
    plane([119.9, 30.55, 37], [0, 0, 13], [2.6, 9.4, 0], M.screen, 6);
    box(107, 30, 72, 116, 30.4, 84, M.bookD, 6);
    tube(function (s) { return [109 + 5 * s, 30.6, 86 - 1.5 * s]; }, .2, 3, 5, M.black);
    lathe(106, 64, [[0, 30], [1.6, 30], [1.8, 33.2], [1.6, 33.4], [0, 31]], 14, M.ceramic);
    box(118, 30, 88, 127, 31.2, 96, M.bookB, 6); box(118.5, 31.2, 88.6, 126.4, 32.2, 95.4, M.bookD, 6);
    X.bowl(122, 92, 32.2, 2.4, 1.6, M.potdark);
    /* two light oak chairs with woven paper-cord seats and slim open backs, facing the window */
    function chair(x, z, a) {
      yawed(K, x, z, a, function () {
        [-7.4, 7.4].forEach(function (u) {
          tube(function (s) { return [u, 17 * (1 - s), 7]; }, function (s) { return .62 - .12 * s; }, 4, 8, M.oak);
          tube(function (s) { return [u, 31 * s, -7.2 - 2.4 * s]; }, function (s) { return .62 - .08 * s; }, 8, 8, M.oak);
          box(u - .45, 5.6, -7.3, u + .45, 6.6, 7, M.oak, 8);
        });
        box(-7, 4.6, 6.6, 7, 5.6, 7.4, M.oak, 8);
        rbox(-8.6, 15.4, -8.2, 8.6, 17, 8.4, .4, M.oak, 5);
        box(-7.6, 17, -7.2, 7.6, 17.5, 7.6, M.cane, 6);
        tube(function (s) { return [lerp(-7.6, 7.6, s), 29, -9.45 - 1.2 * Math.sin(PI * s)]; }, .9, 16, 8, M.oak);
        tube(function (s) { return [lerp(-7.5, 7.5, s), 22.5, -8.95 - .9 * Math.sin(PI * s)]; }, .45, 14, 6, M.oak);
      });
    }
    JS.CHAIRS.forEach(function (c) { chair(c[0], c[1], PI / 2); });

    /* the reading corner: a low lounge chair (an oak frame, oat linen cushions, an olive cushion), a low round tray table,
       a paper floor lamp */
    yawed(K, JS.LOUNGE[0], JS.LOUNGE[1], JS.LOUNGE[2], function () {
      [-15, 13].forEach(function (u) {
        box(u, 0, 10.5, u + 2, 22, 12.5, M.oak, 8); box(u, 0, -13.5, u + 2, 22, -11.5, M.oak, 8);
        rbox(u - .3, 22, -14.5, u + 2.3, 23.6, 14, .5, M.oak, 5);
        box(u + .3, 5, -11.5, u + 1.7, 6.6, 10.5, M.oak, 8);
      });
      box(-13, 8.4, -12, 13, 10, 12, M.oak, 8);
      [-14, 14].forEach(function (u) { tube(function (s) { return [u, lerp(10, 33, s), lerp(-12.5, -18.5, s)]; }, .8, 6, 8, M.oak); });
      tube(function (s) { return [lerp(-14.6, 14.6, s), 33, -18.5]; }, .9, 10, 8, M.oak);
      K.soft(-13, 10, -12, 13, 15.6, 13.4, 2.4, M.sofa, { crown: 1.1, seed: 5 });
      K.soft(-12.4, 14.6, -13.4, 12.4, 32, -8.6, 2.4, M.sofa, { crown: .4, belly: .6, seed: 9 });
      K.pillow(3, 23, -7.4, 7.5, 6, 2.6, .3, M.accent, .1);
    });
    (function (x, z) {
      oval(x, z, 9, 9, 11, 12.2, M.oak, { round: .4 });
      for (var k = 0; k < 3; k++) (function (a) { lathe(x + Math.cos(a) * 6, z + Math.sin(a) * 6, [[0, 0], [.8, 0], [.8, 11], [0, 11]], 8, M.oak); })(k / 3 * 2 * PI + .5);
      [[x - 3, z - 2], [x + 3, z + 3]].forEach(function (p) { lathe(p[0], p[1], [[0, 12.2], [1.3, 12.2], [1.6, 14.6], [0, 14.4]], 12, M.ceramic); });
      K.ellipsoid(x + 2, 14.2, z - 4, 2.2, 2, 2.2, M.potdark, 12, 8);
    })(JS.TRAY[0], JS.TRAY[1]);
    X.paperLamp(JS.LAMP[0], JS.LAMP[1], M.alabaster);

    /* one small olive in a clay pot in the corner by the window */
    X.olive(JS.OLIVE[0], JS.OLIVE[1], 62, 5, M.pot, 7.2);

    /* ---------------- the oak grid down the west wall: square bays, some closed by sliding shoji panels ---------------- */
    group('atD');
    within(frameOf([0, 0, JS.GRID[1]], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () {
      var n = 5, w = 16, y0 = 4, DP = 13, T = 1.2, rows = 6, top = y0 + rows * w;
      var LAY = ['SSBSS', 'BFSCB', 'CBBSF', 'FSCBB', 'BCFBS', 'CBSFC'];
      box(1.5, 0, 0, n * w - 1.5, y0, DP - 1.6, M.walnut, 8, 'z');                     // a dark recessed plinth
      plane([0, y0, .2], [n * w, 0, 0], [0, rows * w, 0], M.stone, 6);                 // limewash at the back of the bays
      for (var c = 0; c <= n; c++) { var x = Math.min(n * w - T, Math.max(0, c * w - T / 2)); box(x, y0, 0, x + T, top + .6, DP, M.oak, 8, 'z'); }
      for (var r = 0; r <= rows; r++) { var y = r ? y0 + r * w - T / 2 : y0; box(0, y, 0, n * w, y + T, DP, M.oak, 8, 'z'); }
      plane([T, top - .65, DP - 2.6], [n * w - 2 * T, 0, 0], [0, 0, 1.4], M.strip, 6);   // the lit strip under the top
      for (r = 0; r < rows; r++) for (c = 0; c < n; c++) (function (r, c, kind) {
        var bx0 = c * w + T / 2 + (c ? 0 : T / 2), bx1 = (c + 1) * w - T / 2 - (c < n - 1 ? 0 : T / 2), by = y0 + r * w + (r ? T / 2 : T), by1 = y0 + (r + 1) * w - T / 2, bw = bx1 - bx0;
        if (kind === 'S') {                            // two shoji panels, one in front of the other: pale panels behind slim oak bars
          [0, 1].forEach(function (k) {
            var p0 = bx0 + k * (bw / 2 - .3), p1 = p0 + bw / 2 + .3, pz = DP - .7 - k * 1.1;
            plane([p0, by, pz - .3], [p1 - p0, 0, 0], [0, by1 - by, 0], M.pale, 6);
            box(p0, by, pz - .45, p0 + .8, by1, pz + .45, M.oak, 8); box(p1 - .8, by, pz - .45, p1, by1, pz + .45, M.oak, 8);
            box(p0 + .8, by, pz - .45, p1 - .8, by + .8, pz + .45, M.oak, 8); box(p0 + .8, by1 - .8, pz - .45, p1 - .8, by1, pz + .45, M.oak, 8);
            var mx = (p0 + p1) / 2; box(mx - .2, by + .8, pz - .25, mx + .2, by1 - .8, pz + .25, M.oak, 8);
            [1, 2].forEach(function (j) { var yy = lerp(by, by1, j / 3); box(p0 + .8, yy - .2, pz - .25, p1 - .8, yy + .2, pz + .25, M.oak, 8); });
          });
          box(bx0 + bw / 2 - 3, by + 6, DP - .1, bx0 + bw / 2 - 2.4, by + 9, DP + .05, M.oak, 4);
        } else if (kind === 'B') K.books(bx0 + .6, by, 1.2, 'x', bw - 1.4, 24, 10, 40 + r * 7 + c, BOOKS, Math.min(9, by1 - by - 4), Math.min(12.4, by1 - by - 1.6));
        else if (kind === 'F') {                       // books lying flat, a bowl on them
          for (var j = 0; j < 4; j++) box(bx0 + 1.2, by + j * 1.25, 1.5, bx1 - 2.6 - j * .6, by + j * 1.25 + 1.15, 10.5 - j * .5, BOOKS[(c + r + j) % BOOKS.length], 8);
          X.bowl(bx0 + 6, 6, by + 5, 2.6, 1.5, (r + c) % 2 ? M.ceramic : M.potdark);
        } else {                                       // ceramics
          X.vase(bx0 + 4.6, 6, by, 9.5, 2.5, (r + c) % 2 ? M.potdark : M.ceramic);
          X.bowl(bx0 + 10.6, 7, by, 2.6, 1.5, M.ceramic);
        }
      })(r, c, LAY[r][c]);
    });

    /* ---------------- a low oak bench along the south wall under the ink circle: a branch in a dark jar, books, a bowl ---------------- */
    group('atC');
    var BX = JS.BENCH;
    box(BX[0] + 3, 0, 131, BX[1] - 3, 3, 141, M.walnut, 8, 'y');
    rbox(BX[0], 3, 128.4, BX[1], 16, 143.6, .5, M.oak, 5);
    box((BX[0] + BX[1]) / 2 - .12, 5, 128.3, (BX[0] + BX[1]) / 2 + .12, 14, 128.45, M.walnut, 8);
    X.vase(62, 137, 16, 12, 3.2, M.potdark);
    X.branch([62, 28, 137], [57, 70, 131], 421);
    box(26, 16, 132, 37, 17.4, 141, M.bookD, 6); box(26.6, 17.4, 132.6, 36.4, 18.4, 140.4, M.bookB, 6);
    X.bowl(46, 137, 16, 3.4, 1.6, M.ceramic);

    /* ---------------- a paper blind half down at the window, on an oak head rail ---------------- */
    group('atB');
    var WIN = SH.WIN, FOLD = 64;
    plane([W - 3, FOLD, WIN[0] - 1], [0, 0, WIN[2] - WIN[0] + 2], [0, WIN[3] - 2 - FOLD, 0], M.blind, 3);
    for (var y = FOLD + 8; y < WIN[3] - 4; y += 8) box(W - 3.5, y, WIN[0] - 1, W - 3, y + .5, WIN[2] + 1, M.oak, 8, 'X');
    rbox(W - 3.6, FOLD - .8, WIN[0] - 1.4, W - 2.4, FOLD + .4, WIN[2] + 1.4, .4, M.oak, 6);
    rbox(W - 4.4, WIN[3] - 2, WIN[0] - 2, W, WIN[3] + 1.6, WIN[2] + 2, .6, M.oak, 6);

    group('atA');
    slatsA();

    /* ---------------- ceiling: plain on two oak beams, a paper lantern over the desk, small downlights ---------------- */
    group('ceil');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.ceilp, 6);
    JS.BEAMS.forEach(function (z) { box(0, H - 7, z - 3, W, H, z + 3, M.oak, 6, 'xXY'); });
    JS.DOWN.forEach(function (p) { X.downlight(p[0], p[1], H, 1.1); });
    X.lantern(JS.LANTERN[0], JS.LANTERN[1], JS.LANTERN[2], JS.LANTERN[3], JS.LANTERN[4], M.alabaster);
  }

  /* ================= Walnut modern: greige and walnut, a floating desk before a wall of walnut joinery, a tray ceiling ================= */
  var WS = { DROP: 110, BAND: 15, JD: 12, BAYS: 'pnppng', DESK: [30, 102, 40, 70], CHAIR: [66, 28], GUEST: [66, 94], ART: [68, 40, 100, 88],
    CRED: [32, 88], LOUNGE: [37, 120, 2.36], SIDE: [12, 101], LAMP: [10, 136], FIG: [14, 21], PEND: [42, 90, 84, 55],
    DOWN: [[8, 128], [124, 128], [124, 24]] };

  function makeWalnut(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval, run = K.run, rect = K.rect;
    var X = kit(K), DR = WS.DROP, i;

    /* ---------------- walls ---------------- */
    /* a full-width wall of walnut joinery on wall A: panels with bronze shadow gaps, two lit niches, a lit bay of fluted glass.
       Wall A's axes are the world's: it is drawn in the group attached to the wall, so it goes cleanly when the wall is cut */
    function joineryA() {
        var JD = WS.JD, TOP = DR, bw = W / 6;
        box(0, 0, 0, W, 4, JD - 1.6, M.potdark, 8, 'zy');
        for (var k = 0; k < 6; k++) (function (k, kind) {
          var u0 = k * bw + .25, u1 = (k + 1) * bw - .25;
          if (kind === 'p') {
            box(u0, 4, 0, u1, TOP, JD, M.walnut, 8, 'z');
            box(u0, 35.8, JD, u1, 36.2, JD + .15, M.brass, 8, 'z');
          } else if (kind === 'n') {                   // an open niche lined in oatmeal, a walnut shelf, light under its head and under the shelf
            var y0 = 40, y1 = 84;
            box(u0, 4, 0, u1, y0, JD, M.walnut, 8, 'z'); box(u0, y1, 0, u1, TOP, JD, M.walnut, 8, 'z');
            box(u0, y0, 0, u0 + 1.4, y1, JD, M.walnut, 8, 'z'); box(u1 - 1.4, y0, 0, u1, y1, JD, M.walnut, 8, 'z');
            box(u0, 35.8, JD, u1, 36.2, JD + .15, M.brass, 8, 'z');
            plane([u0 + 1.4, y0, .6], [u1 - u0 - 2.8, 0, 0], [0, y1 - y0, 0], M.cushBeige, 4);
            rbox(u0 + 1.4, 61, .6, u1 - 1.4, 62.2, JD - 1, .2, M.walnut, 5);
            plane([u0 + 2, y1 - .05, JD - 2.6], [u1 - u0 - 4, 0, 0], [0, 0, 1.4], M.strip, 6);
            plane([u0 + 2, 60.95, JD - 3.2], [u1 - u0 - 4, 0, 0], [0, 0, 1.4], M.strip, 6);
            var c = (u0 + u1) / 2;
            if (k === 1) {
              X.vase(c - 4, 5, y0, 15, 3.4, M.ceramic); box(c + 1, y0, 2, c + 9, y0 + 1.3, 9, M.bookD, 6); box(c + 1.4, y0 + 1.3, 2.4, c + 8.6, y0 + 2.4, 8.6, M.bookC, 6);
              K.ellipsoid(c + 5, y0 + 4.8, 5.4, 2.4, 2.4, 2.4, M.brass, 14, 10);
              X.bowl(c - 3, 5, 62.2, 4, 2, M.potdark); K.books(c + 1, 62.2, 1.4, 'x', 8, 8, 8, 77, [M.bookD, M.bookA, M.bookB], 8, 10);
            } else {
              K.books(u0 + 2, y0, 1.4, 'x', 10, 10, 8, 81, [M.bookD, M.bookA, M.bookC], 9, 11); X.bowl(c + 5, 5, y0, 3.2, 1.6, M.ceramic);
              X.vase(c, 5, 62.2, 12, 2.8, M.potdark);
            }
          } else {                                     // fluted glass lit from inside, in a walnut frame, a bronze pull
            box(u0, 4, 0, u1, 8, JD, M.walnut, 8, 'z'); box(u0, TOP - 4, 0, u1, TOP, JD, M.walnut, 8, 'z');
            box(u0, 8, 0, u0 + 2, TOP - 4, JD, M.walnut, 8, 'z'); box(u1 - 2, 8, 0, u1, TOP - 4, JD, M.walnut, 8, 'z');
            plane([u0 + 2, 8, 1], [u1 - u0 - 4, 0, 0], [0, TOP - 12, 0], M.potdark, 6);
            X.reeded(u0 + 2, u1 - 2, 8, TOP - 4, 1.4, .3, M.ribglow, JD - 1.2, 8);
            box(u0 + 2.6, 44, JD - .9, u0 + 3.1, 76, JD + .3, M.brass, 6, 'z');
          }
          if (k) box(k * bw - .25, 4, JD - 1.4, k * bw + .25, TOP, JD - 1, M.brass, 8, 'z');     // the bronze shadow gap between bays
        })(k, WS.BAYS[k]);
    }
    var DETAIL = {
      A: function () { plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.paint, 3); },
      B: function () { X.windowB(M.paint, M.black, M.trim, 4); },
      C: function () { X.doorC(M.paint, M.trim, 4, M.brass); },
      D: function () {                                 // the abstract over the credenza
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(0, L, M.trim, 4);
        var A = WS.ART;
        X.picture('abstractW', A[0], A[1], A[2], A[3], .9, 1.6, M.walnut, .5);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: wide boards of a pale greige oak ---------------- */
    group('floor');
    X.boards(8.4, 83);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* a large, quiet wool rug with a wide tonal border */
    plane([26, .5, 124], [84, 0, 0], [0, 0, -70], M.tex, 4, ATLAS.uv('rugW'));
    box(26, 0, 54, 110, .5, 124, M.cushBeige, 8, 'yY');

    /* the desk: a floating walnut top on a walnut slab at one end and a bronze blade at the other, a slim drawer under it, a
       leather inset */
    var DK = WS.DESK;
    rbox(DK[0], 28.6, DK[2], DK[1], 30.2, DK[3], .4, M.walnut, 6);
    rbox(DK[0], 0, DK[2], DK[0] + 2, 28.6, DK[3], .3, M.walnut, 6);
    box(DK[1] - 6.4, 0, DK[2] + 3, DK[1] - 5.6, 28.6, DK[3] - 3, M.brass, 8);
    box(DK[1] - 8, 0, DK[2] + 3, DK[1] - 4, .4, DK[3] - 3, M.brass, 8);
    rbox(46, 25.6, DK[2] + 1, 86, 28.6, DK[3] - 2, .2, M.walnut, 5);
    box(56, 26.8, DK[2] + .7, 76, 27.2, DK[2] + 1, M.brass, 6);
    plane([42, 30.22, DK[3] - 6], [48, 0, 0], [0, 0, -18], M.leather, 6);
    /* on it: a laptop open to the chair, a pile of books with a brass bowl, a dark vase */
    box(59, 30.2, 44, 73, 30.7, 54, M.pale, 6);
    plane([59, 30.7, 54], [14, 0, 0], [0, 9.5, 2.5], M.pale, 6);
    plane([73, 30.75, 53.9], [-14, 0, 0], [0, 9.5, 2.5], M.screen, 6);
    box(34, 30.2, 54, 44, 31.6, 66, M.bookD, 6); box(34.6, 31.6, 54.6, 43.4, 32.8, 65, M.bookC, 6); X.bowl(39, 60, 32.8, 2.6, 1.2, M.brass);
    X.vase(93, 62, 30.2, 11, 2.6, M.potdark);
    box(80, 30.2, 46, 88, 30.6, 56, M.bookA, 6);

    /* a high-backed upholstered desk chair on a five-arm bronze swivel base */
    yawed(K, WS.CHAIR[0], WS.CHAIR[1], 0, function () {
      for (var b = 0; b < 5; b++) (function (a) {
        tube(function (s) { return [Math.cos(a) * 12 * s, 2.4 + .8 * (1 - s), Math.sin(a) * 12 * s]; }, .7, 6, 8, M.brass);
        K.ellipsoid(Math.cos(a) * 12, 1.1, Math.sin(a) * 12, 1.1, 1.1, 1.1, M.black, 8, 6);
      })(b / 5 * 2 * PI + .3);
      lathe(0, 0, [[0, 2.2], [2, 2.3], [2.2, 4], [1, 5], [1, 15.6], [2.8, 16], [0, 16.2]], 14, M.brass);
      K.soft(-10.5, 15.8, -9.5, 10.5, 19.8, 10.5, 2.6, M.sofa, { crown: .8, seed: 31 });
      K.soft(-10.5, 17.6, -12.4, 10.5, 45, -8, 3, M.sofa, { crown: .4, belly: 1.2, shear: -.06, seed: 33 });
      [-1, 1].forEach(function (k) {
        [-4.5, 6].forEach(function (z) { tube(function (s) { return [k * 11.2, lerp(18, 25.4, s), z]; }, .4, 3, 6, M.brass); });
        rbox(k * 11.2 - 1.2, 25.2, -7, k * 11.2 + 1.2, 26.8, 8, .6, M.sofa, 4);
      });
    });
    /* a visitor's chair across the desk: a walnut frame with flat arms, a leather seat and a leather back that leans a little */
    yawed(K, WS.GUEST[0], WS.GUEST[1], PI, function () {
      [-11, 11].forEach(function (u) {
        [[-9, 9.6], [8.2, 10.2]].forEach(function (z) { rbox(u - .9, 0, z[0] - .9, u + .9, z[0] < 0 ? 30 : 23, z[0] + .9, .3, M.walnut, 6); });
        rbox(u - 1.4, 23, -10.2, u + 1.4, 24.4, 10.4, .5, M.walnut, 5);
        box(u - .6, 6, -8.2, u + .6, 7.2, 7.4, M.walnut, 8);
      });
      box(-10.2, 13.6, -8.6, 10.2, 15, 8.6, M.walnut, 8);
      K.soft(-10.2, 15, -8.8, 10.2, 18.6, 9.6, 1.8, M.leather, { crown: .6, seed: 51 });
      K.soft(-10, 17.4, -10, 10, 31, -7, 1.6, M.leather, { crown: .3, belly: .8, shear: -.12, seed: 53 });
    });

    /* the reading corner: an oatmeal lounge chair with a rust cushion, a round bronze and stone side table, a slim floor lamp */
    placed(K, WS.LOUNGE[0], WS.LOUNGE[1], WS.LOUNGE[2], 32, 31, function () {
      K.tubChair(32, 31, M.sofa, { legM: M.walnut, backH: 31, armH: 23 });
      K.pillow(16, 24.5, 13.8, 8, 7, 2.8, .3, M.accent, .12);
    });
    (function (x, z) {
      lathe(x, z, [[0, 0], [5.5, 0], [5.5, .6], [.8, 1.2], [.8, 19], [0, 19]], 20, M.brass);
      oval(x, z, 8, 8, 19, 20.4, M.whitestone, { round: .4 });
      X.vase(x + 1.5, z - 2, 20.4, 7, 1.9, M.ceramic);
      box(x - 6, 20.4, z, x + 1, 21.6, z + 5.5, M.bookB, 6);
    })(WS.SIDE[0], WS.SIDE[1]);
    (function (x, z) {
      lathe(x, z, [[0, 0], [5.4, 0], [5.4, .7], [.5, 1.1], [0, 1.1]], 24, M.brass);
      tube(function (s) { return [x, 1 + 52 * s, z]; }, .32, 10, 6, M.brass);
      lathe(x, z, [[5.2, 52], [5.2, 62]], 28, M.shade); lathe(x, z, [[5, 62], [5, 52]], 28, M.shade);
      lathe(x, z, [[0, 55], [.9, 55.3], [.9, 59], [0, 59]], 8, M.bulb);
    })(WS.LAMP[0], WS.LAMP[1]);

    /* one tall fig-like tree in a dark pot in the corner by the joinery */
    X.fig(WS.FIG[0], WS.FIG[1], 37, 84);

    /* ---------------- the floating walnut credenza under the abstract, a linear picture light ---------------- */
    group('atD');
    var C = WS.CRED, A = WS.ART, az0 = L - A[2], az1 = L - A[0];
    rbox(0, 10, C[0], 16, 28, C[1], .5, M.walnut, 5);
    [C[0] + 14, C[0] + 28, C[0] + 42].forEach(function (z) { box(15.95, 11, z - .12, 16.1, 27, z + .12, M.potdark, 8); });
    box(16, 25.4, C[0] + 3, 16.5, 25.9, C[1] - 3, M.brass, 8, 'x');
    X.vase(8, C[0] + 6, 28, 15, 3.4, M.ceramic); X.bowl(8, C[1] - 8, 28, 4.2, 1.6, M.potdark);
    box(4, 28, C[0] + 30, 13, 29.4, C[0] + 40, M.bookD, 6); box(4.5, 29.4, C[0] + 30.5, 12.5, 30.4, C[0] + 39.5, M.bookC, 6);
    box(4.4, A[3] + 3.4, az0 + 2, 6.2, A[3] + 5, az1 - 2, M.brass, 8);
    [az0 + 8, az1 - 8].forEach(function (z) { box(0, A[3] + 4, z - .4, 5, A[3] + 4.6, z + .4, M.brass, 4); });
    plane([4.6, A[3] + 3.35, az0 + 2.4], [1.4, 0, 0], [0, 0, az1 - az0 - 4.8], M.strip, 8);

    /* ---------------- linen curtains to the ceiling band from a slim track ---------------- */
    group('atB');
    X.drape(14, 30, 6, 0, M.curtain, DR - .6); X.drape(82, 98, 6, 2, M.curtain, DR - .6);
    box(W - 6, DR - .8, 13, W - 2, DR, 100, M.black, 8, 'Y');

    group('atA');
    joineryA();
    group('atC');
    marker(K, 'C', M.walnut);

    /* ---------------- ceiling: a band round the edge, a tray with a lit cove, a linear bronze pendant over the desk ---------------- */
    group('ceil');
    var BD = WS.BAND, R = [BD, BD, W - BD, L - BD];
    var facingDown = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
    var facingUp = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    facingDown(0, 0, W, R[1], DR, M.ceilp, 4); facingDown(0, R[3], W, L, DR, M.ceilp, 4);
    facingDown(0, R[1], R[0], R[3], DR, M.ceilp, 4); facingDown(R[2], R[1], W, R[3], DR, M.ceilp, 4);
    plane([R[0], DR, R[1]], [R[2] - R[0], 0, 0], [0, H - DR, 0], M.ceilp, 4);
    plane([R[2], DR, R[3]], [R[0] - R[2], 0, 0], [0, H - DR, 0], M.ceilp, 4);
    plane([R[0], DR, R[3]], [0, 0, R[1] - R[3]], [0, H - DR, 0], M.ceilp, 4);
    plane([R[2], DR, R[1]], [0, 0, R[3] - R[1]], [0, H - DR, 0], M.ceilp, 4);
    within(frameOf([0, DR, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { run(rect(R[0] + 2.4, R[1] + 2.4, R[2] - 2.4, R[3] - 2.4), [[0, 0], [0, 2.8], [1.2, 2.8], [1.2, 0]], M.ceilp, 0); });
    facingUp(R[0], R[1], R[2], R[1] + 2.4, DR + .1, M.cove, 6); facingUp(R[0], R[3] - 2.4, R[2], R[3], DR + .1, M.cove, 6);
    facingUp(R[0], R[1] + 2.4, R[0] + 2.4, R[3] - 2.4, DR + .1, M.cove, 6); facingUp(R[2] - 2.4, R[1] + 2.4, R[2], R[3] - 2.4, DR + .1, M.cove, 6);
    facingDown(R[0], R[1], R[2], R[3], H, M.ceilp, 6);
    WS.DOWN.forEach(function (p) { X.downlight(p[0], p[1], DR, 1.1); });
    var P = WS.PEND;
    [P[0] + 4, P[1] - 4].forEach(function (x) { tube(function (s) { return [x, lerp(H, P[2] + 1.6, s), P[3]]; }, .07, 6, 4, M.black); });
    rbox(P[0], P[2], P[3] - 1.3, P[1], P[2] + 1.6, P[3] + 1.3, .3, M.brass, 6);
    plane([P[0] + .6, P[2] - .05, P[3] - .9], [P[1] - P[0] - 1.2, 0, 0], [0, 0, 1.8], M.strip, 6);
  }

  /* ================= Deco study: deep plaster, three lit arched niches, a curved fluted desk, a round lit tray, opal globes ================= */
  var DS = { DROP: 110, DEEP: 14, NICHES: [26, 66, 106], HW: 13, SP: 76, PIL: [46, 86], TRAY: [66, 74, 44, 40, 28],
    DESK: [66, 46, 36, 25], CHAIR: [66, 33], LAMP: [41, 53], RUG: [66, 100, 38], ART: [32, 44, 64, 92], SCONCES: [74, 122],
    TROLLEY: [3, 21, 84, 108], ARMCHAIR: [40, 120], PALM: [117, 104], DOWN: [[8, 136], [124, 136], [124, 22], [8, 70]] };

  function makeDeco(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval;
    var X = kit(K), DR = DS.DROP, i;
    var BOOKS = [M.bookD, M.bookInk, M.bookA, M.bookD, M.bookClay, M.bookB, M.bookD];

    /* ---------------- walls ---------------- */
    /* the deep plaster of wall A: three arched niches outlined in brass, lit up each side, ribbed half-round pilasters between.
       Wall A's axes are the world's: it is drawn in the group attached to the wall, so it goes cleanly when the wall is cut */
    function nichesA() {
        var D = DS.DEEP, HW = DS.HW, SP = DS.SP, NB = 6, top = DR;
        var holes = DS.NICHES.map(function (c) { return [c - HW, c + HW]; }), u = 0;
        holes.forEach(function (h, n) {
          plane([u, 0, D], [h[0] - u, 0, 0], [0, top, 0], M.paint, 4);
          plane([h[0], 0, D], [h[1] - h[0], 0, 0], [0, NB, 0], M.paint, 4);
          var c = DS.NICHES[n], arch = function (s) { var x = (s - .5) * 2 * HW; return SP + Math.sqrt(Math.max(0, HW * HW - x * x)); };
          surf(range(16), range(8), function (s, t) { return [lerp(h[0], h[1], s), lerp(arch(s), top, t), D]; }, M.paint, { n: function () { return [0, 0, 1]; } });
          plane([h[0], NB, 0], [0, SP - NB, 0], [0, 0, D], M.paint, 4);
          plane([h[1], NB, D], [0, SP - NB, 0], [0, 0, -D], M.paint, 4);
          surf(range(16), [0, 1], function (s, t) { var a = PI * (1 - s); return [c + HW * Math.cos(a), SP + HW * Math.sin(a), t * D]; }, M.paint, { n: function (s) { var a = PI * (1 - s); return [-Math.cos(a), -Math.sin(a), 0]; } });
          plane([h[0], NB, D], [h[1] - h[0], 0, 0], [0, 0, -D], M.paint, 4);
          /* the brass outline round the opening */
          tube(function (s) {
            var d = s * (2 * (SP - NB) + PI * HW), a;
            if (d < SP - NB) return [h[0] - .3, NB + d, D + .2];
            d -= SP - NB; if (d < PI * HW) { a = PI - d / HW; return [c + (HW + .3) * Math.cos(a), SP + (HW + .3) * Math.sin(a), D + .2]; }
            d -= PI * HW; return [h[1] + .3, SP - d, D + .2];
          }, .4, 96, 6, M.brass);
          /* two walnut shelves with brass edges; a strip of light up each side at the front */
          [30, 52].forEach(function (y) { rbox(h[0], y, 0, h[1], y + 1.2, D - .6, .3, M.walnut, 6); tube(function (s) { return [lerp(h[0], h[1], s), y + .6, D - .5]; }, .2, 8, 4, M.brass); });
          plane([h[0] + .05, NB + 2, D - 1.4], [0, SP - NB - 4, 0], [0, 0, 1], M.strip, 6);
          plane([h[1] - .05, NB + 2, D - .4], [0, SP - NB - 4, 0], [0, 0, -1], M.strip, 6);
          /* what stands in them: books below, books and objects above, a vase or a bowl under the arch */
          K.books(h[0] + 1, NB, 1.2, 'x', 2 * HW - 2, 24, 10, 60 + n * 5, BOOKS, 9, 12.5);
          if (n === 1) {
            X.vase(c - 5, 6, 31.2, 14, 3.4, M.ceramic); K.books(c + .5, 31.2, 1.2, 'x', 11, 10, 9, 71, BOOKS, 8.5, 11);
            X.vase(c, 6, 53.2, 20, 4.4, M.potdark);
          } else {
            K.books(h[0] + 1, 31.2, 1.2, 'x', 14, 12, 9, 73 + n, BOOKS, 8.5, 11); K.ellipsoid(h[1] - 5, 34.4, 6, 3.2, 3.2, 3.2, M.brass, 16, 10);
            for (var j = 0; j < 3; j++) box(h[0] + 2, 53.2 + j * 1.3, 2, h[0] + 12 - j * .6, 54.4 + j * 1.3, 10 - j * .5, BOOKS[(j + n) % BOOKS.length], 8);
            X.bowl(h[0] + 7, 6, 57.1, 3, 1.4, M.brass); X.vase(h[1] - 6, 6, 53.2, 12, 2.8, n ? M.ceramic : M.potdark);
          }
          u = h[1];
        });
        plane([u, 0, D], [W - u, 0, 0], [0, top, 0], M.paint, 4);
        plane([0, top, D], [W, 0, 0], [0, 0, -D], M.paint, 6);
        within(frameOf([0, 0, D], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { holes.forEach(function (h, n) { X.skirting(n ? holes[n - 1][1] : 0, h[0], M.walnut, 5); }); X.skirting(holes[2][1], W, M.walnut, 5); });
        /* the pilasters: half-round, ribbed, on a square base with a brass band near the top; a globe sconce on each */
        DS.PIL.forEach(function (pc) {
          var r = 5.2;
          surf(range(44), range(14), function (s, t) { var a = PI * s, rr = r * (1 - .07 * (1 - Math.pow(Math.abs(Math.sin(a * 11)), .6))); return [pc + rr * Math.cos(a), lerp(6, 100, t), D + rr * Math.sin(a)]; }, M.paint,
            { out: function (p) { return [p[0] - pc, 0, p[2] - D]; } });
          rbox(pc - 6.4, 0, D, pc + 6.4, 6, D + 6.6, .3, M.paint, 5);
          rbox(pc - 6.2, 100, D, pc + 6.2, 103, D + 6.4, .4, M.paint, 5);
          tube(function (s) { var a = PI * s; return [pc + 5.9 * Math.cos(a), 99.4, D + 5.9 * Math.sin(a)]; }, .3, 16, 6, M.brass);
          X.sconce(pc, 66, D + r, 0, 1);
        });
    }
    var DETAIL = {
      A: function () { plane([0, 0, 0], [W, 0, 0], [0, H, 0], M.paint, 3); },
      B: function () { X.windowB(M.paint, M.black, M.walnut, 5); },
      C: function () { X.doorC(M.paint, M.walnut, 5, M.brass); },
      D: function () {                                 // the fan print between two globe sconces, over the drinks trolley
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(0, L - DS.DEEP, M.walnut, 5);
        var A = DS.ART;
        X.picture('fan', A[0], A[1], A[2], A[3], 1, 1.4, M.brass);
        DS.SCONCES.forEach(function (z) { X.sconce(L - z, 64, 0, 0, 1); });
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: pale oak in herringbone inside a border ---------------- */
    group('floor');
    X.herringbone(18, 4.5, 29, 7);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the round rug in concentric bands */
    var RG = DS.RUG;
    surf(range(72), range(10), function (s, t) { var a = s * 2 * PI; return [RG[0] + RG[2] * t * Math.cos(a), .5, RG[1] + RG[2] * t * Math.sin(a)]; }, M.tex,
      { n: function () { return [0, 1, 0]; }, uv: function (s, t) { var a = s * 2 * PI; return ATLAS.uv(F.rug === 'plum' ? 'rugRP' : 'rugR')(.5 + .5 * t * Math.cos(a), .5 + .5 * t * Math.sin(a)); } });
    lathe(RG[0], RG[1], [[RG[2], 0], [RG[2], .5]], 72, M.potdark);

    /* the desk: a half-ellipse, flat on the sitter's side; a fluted walnut front on a brass toe, a leather top in a brass edge */
    var DK = DS.DESK, cx = DK[0], cz = DK[1], EA = DK[2], EB = DK[3];
    var rim = function (th, d) { return [cx + (EA + d) * Math.cos(th), cz + (EB + d) * Math.sin(th)]; };
    var outward = function (p) { return [(p[0] - cx) / (EA * EA), 0, (p[2] - cz) / (EB * EB)]; };
    var inward = function (p) { var o = outward(p); return [-o[0], 0, -o[2]]; };
    var arc = PI * (EA + EB) / 2;
    surf(range(176), range(8), function (s, t) { var q = rim(PI * s, -1 + ribs(s * arc, 2.2, .5)); return [q[0], lerp(3, 28.6, t), q[1]]; }, M.walnut, { out: outward });
    surf(range(48), [0, 1], function (s, t) { var q = rim(PI * s, -2.6); return [q[0], lerp(3, 28.6, t), q[1]]; }, M.walnut, { out: inward });
    plane([cx + EA - 2.6, 3, cz], [0, 25.6, 0], [2.1, 0, 0], M.walnut, 6); plane([cx - EA + .5, 3, cz], [0, 25.6, 0], [2.1, 0, 0], M.walnut, 6);
    surf(range(48), [0, 1], function (s, t) { var q = rim(PI * s, -2); return [q[0], lerp(0, 3, t), q[1]]; }, M.brass, { out: outward });
    surf(range(48), [0, 1], function (s, t) { var q = rim(PI * s, -2.6 + 1.6 * t); return [q[0], 3, q[1]]; }, M.walnut, { n: function () { return [0, -1, 0]; } });
    surf(range(64), range(6), function (s, t) { var q = rim(PI * s, 0); return [lerp(cx, q[0], t), 30, lerp(cz, q[1], t)]; }, M.leather, { n: function () { return [0, 1, 0]; } });
    surf(range(64), range(3), function (s, t) { var q = rim(PI * s, .5); return [lerp(cx, q[0], t), 28.6, lerp(cz, q[1], t)]; }, M.walnut, { n: function () { return [0, -1, 0]; } });
    surf(range(64), [0, 1], function (s, t) { var q = rim(PI * s, .5); return [q[0], lerp(28.6, 30.02, t), q[1]]; }, M.brass, { out: outward });
    surf(range(64), [0, 1], function (s, t) { var q = rim(PI * s, t * .5); return [q[0], 30.02, q[1]]; }, M.brass, { n: function () { return [0, 1, 0]; } });
    plane([cx - EA - .5, 28.6, cz], [0, 1.42, 0], [2 * EA + 1, 0, 0], M.brass, 8);
    /* on it: a mushroom lamp in brass and opal glass, a pile of books, a brass tray with a pen, a small vase */
    (function (x, z) {
      lathe(x, z, [[0, 30], [3.4, 30], [3.4, 30.8], [1, 31.8], [.8, 40], [0, 40]], 16, M.brass);
      lathe(x, z, [[0, 40], [6.6, 40.4], [6.2, 42.4], [4.8, 44.6], [2.4, 45.9], [0, 46.3]], 32, M.alabaster, { step: 1.2 });
    })(DS.LAMP[0], DS.LAMP[1]);
    box(78, 30, 52, 88, 31.4, 60, M.bookInk, 6); box(78.5, 31.4, 52.5, 87.5, 32.4, 59.5, M.bookD, 6);
    oval(64, 54, 6, 3.4, 30, 30.5, M.brass, { round: .2 }); tube(function (s) { return [60 + 8 * s, 30.8, 54]; }, .22, 3, 5, M.black);
    X.vase(94, 52, 30, 8, 2.2, M.ceramic);
    /* a velvet desk chair with a rounded back on tapered brass legs */
    (function (x, z) {
      for (var k = 0; k < 4; k++) { var b = k * PI / 2 + PI / 4; K.leg(x + 6.6 * Math.cos(b), z + 6.6 * Math.sin(b), 14.2, .9 * Math.cos(b), .9 * Math.sin(b), M.brass); }
      lathe(x, z, [[0, 14.2], [9.6, 14.2], [10.2, 15.6], [9.8, 17.8], [8.2, 18.6], [0, 18.8]], 32, M.sofa, { step: 1.5 });
      arcSolid(K, x, z, 7.6, 10.2, -PI / 2 - 1.4, -PI / 2 + 1.4, 16.6, 31, M.sofa, .45, 40);
    })(DS.CHAIR[0], DS.CHAIR[1]);

    /* the corner: a curved armchair in ivory on a brass swivel, turned to the room */
    (function (x, z) {
      var face = Math.atan2(80 - z, 72 - x);
      lathe(x, z, [[0, 0], [9, 0], [9, .8], [2, 1.6], [1.8, 7], [0, 7]], 24, M.brass);
      lathe(x, z, [[0, 7], [12.6, 7], [14, 8.4], [14.2, 14], [13.4, 16], [0, 16]], 36, M.accent);
      arcSolid(K, x, z, 10.2, 14.4, face + PI - 2.2, face + PI + 2.2, 14, 28, M.accent, .5, 48);
      lathe(x, z, [[0, 15.6], [11, 15.6], [11.6, 17], [10.6, 18.8], [0, 19.4]], 32, M.accent, { step: 2 });
    })(DS.ARMCHAIR[0], DS.ARMCHAIR[1]);

    /* one palm by the window, past the end of the desk */
    X.palm(DS.PALM[0], DS.PALM[1], 12);

    /* ---------------- a brass drinks trolley under the fan print: two mirrored trays, a decanter and two glasses ---------------- */
    group('atD');
    (function (x0, x1, z0, z1) {
      [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]].forEach(function (p) {
        tube(function (s) { return [p[0], lerp(2.2, 31, s), p[1]]; }, .45, 6, 6, M.brass);
        K.ellipsoid(p[0], 1.1, p[1], 1.1, 1.1, 1.1, M.black, 8, 6);
      });
      [11, 30].forEach(function (y) {
        box(x0 + .6, y - .4, z0 + .6, x1 - .6, y, z1 - .6, M.mirror, 6);
        rbox(x0, y - .6, z0, x1, y + 1.2, z0 + .6, .2, M.brass, 6); rbox(x0, y - .6, z1 - .6, x1, y + 1.2, z1, .2, M.brass, 6);
        rbox(x0, y - .6, z0 + .6, x0 + .6, y + 1.2, z1 - .6, .2, M.brass, 6); rbox(x1 - .6, y - .6, z0 + .6, x1, y + 1.2, z1 - .6, .2, M.brass, 6);
      });
      tube(function (s) { var a = PI * s; return [lerp(x0 + 1, x1 - 1, s), 33 + 1.4 * Math.sin(a), z1 + .8]; }, .4, 12, 6, M.brass);
      var dx = (x0 + x1) / 2, dz = z0 + 7;
      lathe(dx, dz, [[0, 30], [2.6, 30], [3.6, 33], [3.6, 37], [2.4, 39.4], [.9, 40.6], [.9, 43], [0, 43]], 18, M.bottleA, { step: 1.2 });
      K.ellipsoid(dx, 44.4, dz, 1.6, 1.6, 1.6, M.bottleC, 10, 8);
      [[dx - 3, z0 + 15], [dx + 3, z0 + 16.5]].forEach(function (p) { lathe(p[0], p[1], [[0, 30], [1.5, 30], [1.6, 33.6], [1.3, 33.6], [0, 30.6]], 12, M.glass); });
      K.bottle(dx - 3, 11, z1 - 6, 13, 1.6, M.bottleG, true); K.bottle(dx + 3.5, 11, z1 - 5, 11, 1.8, M.bottleD, true);
      lathe(dx, z0 + 6, [[0, 11], [3, 11], [3.4, 16], [0, 16]], 18, M.brass);
    })(DS.TROLLEY[0], DS.TROLLEY[1], L - DS.ART[2] + 4, L - DS.ART[0] - 4);

    /* ---------------- velvet curtains from a brass rod ---------------- */
    group('atB');
    X.drape(16, 30, 6, 0, M.curtain, DR - .6); X.drape(82, 96, 6, 2, M.curtain, DR - .6);
    tube(function (s) { return [W - 4.5, DR - 2, lerp(15, 100, s)]; }, .5, 12, 8, M.brass);
    [15, 100].forEach(function (z) { K.ellipsoid(W - 4.5, DR - 2, z, 1.1, 1.1, 1.1, M.brass, 10, 6); });

    group('atA');
    nichesA();
    group('atC');
    marker(K, 'C', M.walnut);

    /* ---------------- ceiling: a round stepped tray with lit coves, a brass cluster of opal globes ---------------- */
    group('ceil');
    var T = DS.TRAY, tx = T[0], tz = T[1], S = T[2], R1 = T[3], R2 = T[4], Y2 = DR + 4.5;
    var fd = function (x0, z0, x1, z1, y) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], M.ceilp, 4); };
    fd(0, 0, tx - S, L, DR); fd(tx + S, 0, W, L, DR); fd(tx - S, 0, tx + S, tz - S, DR); fd(tx - S, tz + S, tx + S, L, DR);
    surf(range(96), range(4), function (s, v) {
      var a = s * 2 * PI, c = Math.cos(a), si = Math.sin(a), q = S / Math.max(Math.abs(c), Math.abs(si)), r = lerp(R1 - 3, q, v);
      return [tx + r * c, DR, tz + r * si];
    }, M.ceilp, { n: function () { return [0, -1, 0]; } });
    [[R1, DR, Y2], [R2, Y2, H]].forEach(function (st, n) {
      var R = st[0], y0 = st[1], y1 = st[2];
      lathe(tx, tz, [[R - 3, y0], [R - 3, y0 - 2.4], [R - 1.8, y0 - 2.4], [R - 1.8, y0]], 96, M.ceilp, { step: 1.5 });
      lathe(tx, tz, [[R, y0 + .1], [R - 1.8, y0 + .1]], 96, M.cove);
      lathe(tx, tz, [[R, y1], [R, y0]], 96, M.ceilp, { step: 2 });
      if (n === 0) lathe(tx, tz, [[R2 - 3, Y2], [R1, Y2]], 96, M.ceilp, { step: 4 });
      else lathe(tx, tz, [[0, H], [R2, H]], 96, M.ceilp, { step: 4 });
    });
    DS.DOWN.forEach(function (p) { X.downlight(p[0], p[1], DR, 1.2); });
    (function (x, z, y) {
      tube(function (s) { return [x, lerp(H, y + 2, s), z]; }, .4, 10, 6, M.brass);
      lathe(x, z, [[0, H - .6], [3, H - .6], [3, H], [0, H]], 18, M.brass);
      K.ellipsoid(x, y, z, 2.4, 2.4, 2.4, M.brass, 14, 10);
      for (var k = 0; k < 9; k++) {
        var a = k * 2.39996, up = k ? -.4 + (k % 3) * .3 : -1.5, len = k ? 9 + (k % 2) * 4 : 6, d = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)];
        var e = [x + d[0] * len, y + d[1] * len, z + d[2] * len];
        tube((function (e) { return function (s) { return [lerp(x, e[0], s), lerp(y, e[1], s), lerp(z, e[2], s)]; }; })(e), .24, 3, 6, M.brass);
        K.ellipsoid(e[0] + d[0] * 2.8, e[1] + d[1] * 2.8, e[2] + d[2] * 2.8, 2.9, 2.9, 2.9, M.alabaster, 16, 10);
      }
    })(tx, tz, 96);
  }

  /* the halos and wall pools of the other themes' fittings: [x, y, z, size, strength, wall it is on]; spots [x, y, z, aim x, y, z, strength] */
  var THEMEVIEW = {
    japandi: function () {
      var l = JS.LANTERN;
      return { spots: [], glows: JS.DOWN.map(function (p) { return [p[0], H - 1, p[1], 5, .3]; }).concat([[l[0], l[1], l[2], l[3] * 1.5, .1], [JS.LAMP[0], 50, JS.LAMP[1], 11, .12]]) };
    },
    walnut: function () {
      var A = WS.ART, z = L - (A[0] + A[2]) / 2, P = WS.PEND;
      return { spots: [[5, A[3] + 3, z, 0, (A[1] + A[3]) / 2, z, .6]],
        glows: WS.DOWN.map(function (p) { return [p[0], WS.DROP - 1, p[1], 5, .3]; }).concat([[(P[0] + P[1]) / 2, P[2] - 1, P[3], 14, .06], [5.4, A[3] + 3.2, z, 10, .06, 3], [WS.LAMP[0], 57, WS.LAMP[1], 9, .12]]) };
    },
    deco: function () {
      var a = DS.PIL.map(function (pc) { return [pc, 70, DS.DEEP + 9.8]; }), d = DS.SCONCES.map(function (z) { return [4.6, 68, z]; });
      return { spots: a.map(function (p) { return [p[0], p[1], p[2], p[0], 24, DS.DEEP, .5]; }).concat(d.map(function (p) { return [p[0], p[1], p[2], 0, 24, p[2], .5]; })),
        glows: a.map(function (p) { return [p[0], p[1], p[2], 7, .12, 0]; }).concat(d.map(function (p) { return [p[0], p[1], p[2], 7, .12, 3]; }),
          DS.DOWN.map(function (p) { return [p[0], DS.DROP - 1, p[1], 5, .3]; }), [[DS.LAMP[0], 43, DS.LAMP[1], 9, .12], [DS.TRAY[0], 92, DS.TRAY[1], 16, .08]]) };
    }
  };

  var room = {
    id: 'study', name: 'study', size: [W, L], H: H, WALLS: WALLS, make: make,
    attach: { atA: 0, atB: 1, atC: 2, atD: 3 },
    /* the halos follow the pendant a look hangs */
    viewFor: function (F) { if (THEMEVIEW[F.theme]) return THEMEVIEW[F.theme](); return F.pend === 'dome' ? { glows: DOWN.map(function (p) { return [p[0], DROP - 1, p[1], 5, .3]; }).concat([[70, 90, 41, 11, .28]]) } : null; },
    albedo: {
      greige: [.50, .46, .40], paint: [.82, .78, .70], ceilp: [.84, .81, .74], cream: [.60, .50, .38], marble: [.76, .63, .47],
      deskTop: [.84, .82, .78], pale: [.80, .78, .74], leather: [.20, .12, .085], linen: [.76, .70, .62]
    },
    nightAlbedo: { ribglow: [.30, .28, .24] }, nightKind: { ribglow: 'matte' },                                     // the lit fluted-glass bay of Walnut modern: not a white slab after dark
    emit: { strip: [20, 13, 6.0], cove: [7.6, 5.6, 3.0], shade: [3.4, 2.7, 1.8], downlight: [18, 14, 9], daylight: [2.2, 2.2, 2.1], blind: [1.2, 1.1, .9] },
    nightGrade: { lamps: 3.0 },                                                     // lit mostly by its lamps and shelf strips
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
