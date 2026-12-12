/* Living & dining: a living room, dining area and bar as one open space. Sizes are taken from standard furniture and
   ceiling heights (see NOTES.md). Same rules as geo.js, whose kit it uses. After any change here run:  node tools/bake.js living
   World: x from the sofa wall (west, 0) to the bar wall (east, 340); z from the window wall (north, 0) to the door wall
   (south, 176). Walls: A north (windows, doors to the bedrooms), B east (bar, sideboard, kitchen), C south (grasscloth,
   doors, the console and its pair of prints), D west (stone and fluted panels behind the sofa). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var node = typeof module !== 'undefined' && module.exports;
  var ATLAS = node ? require('./atlas.js') : host.LibAtlas;

  var W = 340, L = 176, H = 120, DROP = 111;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }
  };
  /* trays in the ceiling: [x0, z0, x1, z1] */
  var TRAY = [[30, 24, 152, 152], [222, 24, 318, 152]];
  var CHANDELIER = [92, 84, 104];               // centre of the ring
  var TABLE = [266, 92];                        // centre of the dining table
  var DOWN = [[190, 14], [190, 62], [190, 118], [190, 162], [12, 12], [12, 164], [330, 12], [330, 164]];
  /* track spots: where each hangs [x, z] and the point on the floor line it is turned towards [x, z] */
  var SPOTS = [[22, 52, 0, 60], [22, 100, 0, 100], [22, 136, 0, 120], [60, 16, 60, -20], [140, 160, 120, 190], [80, 160, 80, 190], [250, 16, 250, -20], [326, 60, 360, 70], [326, 110, 360, 98], [290, 160, 300, 190], [262, 160, 262, 190]];

  /* Helpers every theme uses: wall pieces (wall axes: u along, y up, d into the room), the doors, curtains, olive and palm */
  function kit(K) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, range = K.range, lerp = K.lerp;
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
    function picture(name, u0, y0, u1, y1, fw, depth, fm, mat, at) {      // at: how far the picture stands off the wall
      if (mat) plane([u0 + fw - .3, y0 + fw - .3, .25], [u1 - u0 - 2 * fw + .6, 0, 0], [0, y1 - y0 - 2 * fw + .6, 0], mat, 4);
      var p = mat ? 2.6 : 0;
      plane([u0 + fw + p, y0 + fw + p, at || .45], [u1 - u0 - 2 * (fw + p), 0, 0], [0, y1 - y0 - 2 * (fw + p), 0], M.tex, 6, pic(name));
      frame(u0, y0, u1, y1, fw, depth, fm);
    }
    function door(u0, u1, top) {                       // flush black door in a slim black frame, lever handle
      plane([u0 + 1.5, 0, .5], [u1 - u0 - 3, 0, 0], [0, top - 1.5, 0], M.blackdoor, 6);
      box(u0, 0, 0, u0 + 1.5, top, 1.1, M.blackdoor, 8, 'zy'); box(u1 - 1.5, 0, 0, u1, top, 1.1, M.blackdoor, 8, 'zy');
      box(u0, top - 1.5, 0, u1, top, 1.1, M.blackdoor, 8, 'z');
      var hx = u1 - 4.5;
      rbox(hx - .5, 38, .5, hx + .5, 42, 1.2, .3, M.chrome, 2);
      tube(function (s) { return [hx - 4.5 * s, 40, 2.3]; }, .35, 6, 6, M.chrome);
      tube(function (s) { return [hx, 40, 1.1 + 1.2 * s]; }, .3, 3, 6, M.chrome);
    }
    function drape(x0, x1, z0, folds, seed, top) {          // heavy curtain hung from `top` (default: the drop)
      top = top || DROP;
      var Y = []; for (var j = 0; j <= 24; j++) Y.push(j / 24);
      surf(range(folds * 8), Y, function (s, t) {
        var y = .4 + (top - 1) * t, f = Math.sin(s * 2 * PI * folds + seed) + .25 * Math.sin(s * 2 * PI * folds * 2.3 + y * .05);
        return [lerp(x0, x1, s), y, z0 + 1.8 + f * 1.8];
      }, M.curtain, { out: function () { return [0, 0, 1]; } });
    }
    /* olive trees in white pots, a plinth or two, and a palm in the far corner */
    var OLIVE_POT = [[0, 0], [8, 0], [9, 4], [9, 15], [8.2, 16], [7.6, 16], [7.6, 14.5], [0, 14.5]];
    function olive(x, z, h, seed, pot) {
      var r = K.rng(seed);
      if (pot !== false) lathe(x, z, pot || OLIVE_POT, 22, M.pot);          // pot false: the tree alone (its pot drawn by the caller)
      var tips = [];
      for (var s = 0; s < 3; s++) (function (k) {
        var ph = r() * 6, lean = [r() * 8 - 4, r() * 8 - 4];
        var top = [x + lean[0], h * (.55 + .1 * k), z + lean[1]];
        tube(function (t) { return [x + lean[0] * t + 1.4 * Math.sin(t * 9 + ph), 14 + (top[1] - 14) * t, z + lean[1] * t + 1.4 * Math.cos(t * 7 + ph)]; }, function (t) { return 1.3 - .7 * t; }, 18, 7, M.trunk);
        tips.push(top);
      })(s);
      /* each stem forks into two short boughs; the leaves gather round their ends */
      var ends = [];
      tips.forEach(function (t0, k) {
        [-1, 1].forEach(function (sd) {
          var a = r() * 2 * PI, e = [t0[0] + Math.cos(a) * (5 + r() * 4), Math.min(h - 5, t0[1] + 7 + r() * (h - t0[1] - 8)), t0[2] + Math.sin(a) * (5 + r() * 4)];
          tube(function (s) { return [lerp(t0[0], e[0], s), lerp(t0[1] - 2, e[1], s) + 1.5 * Math.sin(s * PI), lerp(t0[2], e[2], s)]; }, function (s) { return .6 - .3 * s; }, 6, 6, M.trunk);
          ends.push(e);
        });
        ends.push([t0[0], t0[1] + 1, t0[2]]);
      });
      K.foliage(ends, 10.5, 46, seed + 100, M.olive, M.trunk);
    }
    function palm(x, z, seed, fan) {                  // fan [a0, a1]: the fronds spread over that arc only (a palm in a corner, fanned into the room)
      var r = K.rng(seed);
      lathe(x, z, [[0, 0], [7.5, 0], [8.5, 14], [8, 15], [0, 15]], 20, M.potdark);
      for (var f = 0; f < 13; f++) {
        var a = fan ? fan[0] + (fan[1] - fan[0]) * (f + r()) / 13 : f / 13 * 2 * PI + r() * .4, rise = 24 + r() * 46, reach = 14 + r() * 12, base = [x, 15, z];
        var mid = function (s) { return [x + Math.cos(a) * reach * s, 15 + rise * Math.sin(s * PI * .62) + 8 * s, z + Math.sin(a) * reach * s]; };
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
    /* small ceramics: an open bowl, a closed vase */
    function bowl(x, z, y, r, h, m) { lathe(x, z, [[0, y], [r * .55, y], [r * .9, y + h * .45], [r, y + h], [r - .3, y + h], [0, y + h * .35]], 18, m, { step: 1.5 }); }
    function vase(x, z, y, h, r, m) { lathe(x, z, [[0, y], [r * .75, y], [r, y + h * .3], [r * .9, y + h * .62], [r * .42, y + h * .86], [r * .4, y + h], [0, y + h]], 18, m, { step: 2 }); }
    /* a small round downlight in a ceiling at height y */
    function downlight(x, z, y, r) {
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, q = t ? r : 0; return [x + q * Math.cos(th), y - .1, z + q * Math.sin(th)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, q = t ? r * 1.6 : r; return [x + q * Math.cos(th), y - .15, z + q * Math.sin(th)]; }, M.black, { n: function () { return [0, -1, 0]; } });
    }
    /* a cushion stood up against a back: it faces 'E' (+x), 'W', 'S' (+z) or 'N' and leans back a little */
    function cush(x, y, z, face, a, b, c, m, roll, lean) {
      var Z = face === 'E' ? [1, 0, 0] : face === 'W' ? [-1, 0, 0] : face === 'N' ? [0, 0, -1] : [0, 0, 1];
      K.within(K.frameOf([x, y, z], [Z[2], 0, -Z[0]], [0, 1, 0], Z), function () { K.pillow(0, 0, 0, a, b, c, lean === undefined ? .26 : lean, m, roll || 0); });
    }
    return { panes: panes, reveal: reveal, skirting: skirting, reeded: reeded, frame: frame, picture: picture, door: door, drape: drape, olive: olive, palm: palm,
      bowl: bowl, vase: vase, downlight: downlight, cush: cush };
  }

  function make(K, F) {
    F = F || {};                                       // a look's furniture choices (models/looks.js): table, pendant
    if (F.theme === 'japandi') return makeJapandi(K, F);   // the other themes are built in full below; this is the first, 'fluted'
    if (F.theme === 'classic') return makeClassic(K, F);
    if (F.theme === 'deco') return makeDeco(K, F);
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, run = K.run,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval, rect = K.rect;
    var pic = ATLAS.uv, rnd = K.rng(29);
    var yawFrame = function (x, y, z, a) { return frameOf([x, y, z], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]); };

    /* ---------------- wall helpers (wall axes: u along, y up, d into the room): shared with the other themes ---------------- */
    var X = kit(K), panes = X.panes, reveal = X.reveal, skirting = X.skirting, reeded = X.reeded, frame = X.frame, picture = X.picture, door = X.door,
        olive = X.olive, palm = X.palm, drape = X.drape;

    /* ---------------- walls ---------------- */
    var WIN = [30, 0, 140, 104], WIN_DEPTH = 4;
    var KITCHEN = [146, 0, 172, 90];
    var DETAIL = {
      A: function () {                                 // windows at the living end, doors and the passage further on
        panes(W, [WIN], M.paint, 0);
        reveal(WIN, WIN_DEPTH, M.paint);
        plane([WIN[0], 0, -WIN_DEPTH], [WIN[2] - WIN[0], 0, 0], [0, WIN[3], 0], M.daylight, 6);
        [WIN[0] + 1, WIN[0] + 37, WIN[0] + 73, WIN[2] - 3].forEach(function (u) { box(u, 0, -WIN_DEPTH, u + 2, WIN[3], -WIN_DEPTH + 1.4, M.black, 8, 'z'); });
        box(WIN[0], 0, -WIN_DEPTH, WIN[2], 2, -WIN_DEPTH + 1.6, M.black, 8, 'z');
        box(WIN[0], WIN[3] - 2, -WIN_DEPTH, WIN[2], WIN[3], -WIN_DEPTH + 1.6, M.black, 8, 'z');
        box(WIN[0], 80, -WIN_DEPTH, WIN[2], 81.4, -WIN_DEPTH + 1.4, M.black, 8, 'z');
        skirting(0, WIN[0], M.walnut); skirting(WIN[2], W, M.walnut);
        door(208, 244, 84); door(296, 332, 84);
        /* between the doors, behind the dining table: a full-height panel of walnut battens with a lit shelf */
        plane([248, 0, .2], [44, 0, 0], [0, DROP, 0], M.walnut, 4);
        for (var b = 0; b < 15; b++) box(249 + b * 2.86, 4, .2, 250.4 + b * 2.86, DROP, 1.4, M.walnut, 12, 'y');
        box(248, 0, 0, 292, 4, 1.6, M.walnut, 6, 'y');
        box(252, 54, 1.4, 288, 55.4, 9, M.walnut, 6);
        plane([252.6, 53.95, 8.4], [34.8, 0, 0], [0, 0, -1.2], M.strip, 4);
        lathe(262, 5, [[0, 55.4], [2.4, 55.5], [3, 59], [2, 63], [.9, 64], [0, 64]], 14, M.terracotta);
        box(270, 55.4, 2.4, 280, 57, 8, M.bookA, 6); box(271, 57, 2.8, 279, 58, 7.6, M.bookC, 6);
        lathe(284, 5, [[0, 55.4], [2.6, 55.5], [3.4, 57.6], [0, 58]], 16, M.ceramic);
      },
      B: function () {                                 // the bar wall: the painting over the sideboard, the kitchen opening
        panes(L, [KITCHEN], M.paint, 0);
        reveal(KITCHEN, 6, M.paint);
        plane([KITCHEN[0], 0, -5.9], [KITCHEN[2] - KITCHEN[0], 0, 0], [0, KITCHEN[3], 0], M.tex, 6, pic('kitchen'));
        skirting(0, KITCHEN[0], M.walnut); skirting(KITCHEN[2], L, M.walnut);
        if (F.art === 'enso') picture('enso', 62, 44, 100, 82, 1, 1.6, M.oak);                  // one ink circle, square
        else if (F.art === 'hills') picture('hills', 62, 40, 100, 90, 1.1, 1.6, M.oak);          // a tall landscape
        else picture('fields', 56, 48, 106, 84, 1.1, 1.6, M.walnut);
      },
      C: function () {                                 // grasscloth with a walnut line, the black doors, a pair of ink studies over the console
        var DOORS = [[204, 240], [284, 320]], cuts = [0].concat(DOORS[0], DOORS[1], [W]);
        panes(W, DOORS.map(function (d) { return [d[0], 0, d[1], 84]; }), M.weave, 0);
        for (var c = 0; c < cuts.length; c += 2) { box(cuts[c], 51.4, 0, cuts[c + 1], 52.6, .35, M.walnut, 6, 'z'); skirting(cuts[c], cuts[c + 1], M.walnut); }
        DOORS.forEach(function (d) { door(d[0], d[1], 84); });
        if (F.prints === 'bot') { picture('botA', 142, 46, 169, 73, 1, 1.3, M.oak); picture('botB', 172, 46, 199, 73, 1, 1.3, M.oak); }      // a pair of botanical prints, square
        else {
          picture('ink', 143, 44, 168, 78, 1, 1.3, M.oak);
          frame(173, 44, 198, 78, 1, 1.3, M.oak);
          plane([174, 45, .45], [23, 0, 0], [0, 32, 0], M.tex, 6, function (s, t) { return pic('ink')(1 - s, t); });
        }
      },
      D: function () {                                 // honed stone, a lit fluted panel with a plaster relief
        var F0 = 52, F1 = 112;                         // the fluted panel, centred on the sofa
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        [[0, 17], [17.4, 34.6], [35, F0 - 1.2]].forEach(function (p) { rbox(p[0], 0, 0, p[1], DROP, 1.6, .3, M.stone, 6); });
        [[F1 + 1.2, 144], [144.4, L]].forEach(function (p) { rbox(p[0], 0, 0, p[1], DROP, 1.6, .3, M.stone, 6); });
        plane([F0 - 1.2, 0, .4], [1.2, 0, 0], [0, DROP, 0], M.strip, 4);
        plane([F1, 0, .4], [1.2, 0, 0], [0, DROP, 0], M.strip, 4);
        plane([F0, 0, .2], [F1 - F0, 0, 0], [0, DROP, 0], M.cream, 4);
        reeded(F0, F1, 0, DROP, 1.25, .55, M.cream, .3, 8);
        picture('relief', 63, 44, 101, 98, 1.1, 2.1, M.oak, null, 1.5);          // clear of the flutes, which stand .85 off the wall
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor ---------------- */
    group('floor');
    plane([0, 0, L], [W, 0, 0], [0, 0, -L], M.marble, 4);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* rug under the seating */
    var RUG = [26, 38, 164, 172];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.tex, 4, function (s, t) { return pic('rugL')(s, t); });
    box(RUG[0], 0, RUG[1], RUG[2], .5, RUG[3], M.cushBeige, 8, 'yY');
    /* and under the dining table */
    var RUGD = [TABLE[0] - 56, TABLE[1] - 46, TABLE[0] + 56, TABLE[1] + 46];
    plane([RUGD[0], .5, RUGD[3]], [RUGD[2] - RUGD[0], 0, 0], [0, 0, RUGD[1] - RUGD[3]], M.tex, 4, function (s, t) { return pic('rugD')(s, t); });
    box(RUGD[0], 0, RUGD[1], RUGD[2], .5, RUGD[3], M.walnut, 8, 'yY');

    /* the fluted dividing wall: rounded at the north end, the television let into its west face, drawers floating on a ball */
    var PX0 = 184, PX1 = 196, PZ0 = 40, PZ1 = 90, PR = (PX1 - PX0) / 2, PC = [(PX0 + PX1) / 2, PZ0 + PR];
    var TV = [48, 90, 34, 60];                               // z0, z1, y0, y1 of the niche
    /* a point along the dividing wall's outline: west face north from z1, round the end, east face south to z1 */
    function around(zw, ze) {
      var a = zw - PC[1], b = PI * PR, c = ze - PC[1], total = a + b + c;
      return {
        total: total, at: function (s) {
          var d = s * total;
          if (d <= a) return [PX0, zw - d, -1, 0];
          if (d <= a + b) { var th = PI + (d - a) / PR; return [PC[0] + PR * Math.cos(th), PC[1] + PR * Math.sin(th), Math.cos(th), Math.sin(th)]; }
          return [PX1, PC[1] + (d - a - b), 1, 0];
        }
      };
    }
    function fluteRound(zw, ze, y0, y1) {
      var path = around(zw, ze), nf = Math.round(path.total / 1.25), U = [], Y = [], i;
      for (i = 0; i <= nf * 4; i++) U.push(i / (nf * 4));
      var ny = Math.ceil((y1 - y0) / 8); for (i = 0; i <= ny; i++) Y.push(i / ny);
      surf(U, Y, function (s, t) {
        var p = path.at(s), f = (s * nf) % 1, d = .55 * Math.pow(Math.abs(Math.sin(PI * f)), .7);
        return [p[0] + p[2] * d, lerp(y0, y1, t), p[1] + p[3] * d];
      }, M.cream, { out: function (p) { return [p[0] - PC[0], 0, p[2] > PC[1] ? 0 : p[2] - PC[1]]; } });
    }
    fluteRound(PZ1, PZ1, TV[3], DROP);
    fluteRound(TV[0], PZ1, TV[2], TV[3]);
    plane([PX1, TV[2], PZ1], [-(PX1 - PX0), 0, 0], [0, DROP - TV[2], 0], M.cream, 4);          // south end, against the shelves
    plane([PX0, TV[2], PZ0 + PR], [0, 0, PZ1 - PZ0 - PR], [PX1 - PX0, 0, 0], M.cream, 6);      // underside, over the drawers
    /* the niche: back, head, north side; the television */
    plane([189, TV[2], TV[1]], [0, 0, TV[0] - TV[1]], [0, TV[3] - TV[2], 0], M.cream, 4);
    plane([PX0, TV[3], TV[0]], [189 - PX0, 0, 0], [0, 0, TV[1] - TV[0]], M.cream, 4);
    plane([PX0, TV[2], TV[0]], [0, TV[3] - TV[2], 0], [189 - PX0, 0, 0], M.cream, 4);
    rbox(185.6, TV[2] + 1.2, TV[0] + 2, 188.8, TV[3] - 1.4, TV[1] - .6, .4, M.black, 6);
    plane([185.55, TV[2] + 1.9, TV[1] - 1.2], [0, 0, -(TV[1] - TV[0] - 3.8)], [0, TV[3] - TV[2] - 4, 0], M.screen, 8);
    /* drawers under it, two rows of reeded fronts, on a pale ball */
    rbox(182.6, 16, 41, 197.4, 33.2, 90, 1.2, M.cream, 4);
    within(frameOf([182.55, 0, 89.5], [0, 0, -1], [0, 1, 0], [-1, 0, 0]), function () {
      reeded(.5, 47.5, 16.8, 24.4, 1.25, .45, M.cream, 0, 8);
      reeded(.5, 47.5, 25, 32.6, 1.25, .45, M.cream, 0, 8);
    });
    K.ellipsoid(190, 8, 66, 8, 8, 8, M.pale, 24, 14);

    /* the oak shelf piece beside it: open shelves above, an arch cut low down, white ledges */
    var SZ0 = 90, SZ1 = 112, SX0 = 185, SX1 = 196;
    box(SX0, 0, SZ0, SX1, 2, SZ1, M.oak, 6);
    box(SX0, 2, SZ0, SX1, DROP, SZ0 + 1.6, M.oak, 6); box(SX0, 2, SZ1 - 1.6, SX1, DROP, SZ1, M.oak, 6);
    box(SX1 - 1.6, 2, SZ0 + 1.6, SX1, DROP, SZ1 - 1.6, M.oak, 6);
    box(SX0, DROP - 3, SZ0 + 1.6, SX1 - 1.6, DROP, SZ1 - 1.6, M.oak, 6);
    /* the low part with its arch: solid oak below 46 in, a round-bottomed opening through it */
    var AC = (SZ0 + SZ1) / 2, AR = 7, AY = 18;
    surf(range(16), range(4), function (s, t) { var z = lerp(SZ0 + 1.6, SZ1 - 1.6, s), dz = z - AC, low = Math.abs(dz) < AR ? AY - Math.sqrt(AR * AR - dz * dz) : 46; return [SX0, lerp(2, Math.min(46, low), t), z]; }, M.oak, { n: function () { return [-1, 0, 0]; } });
    surf(range(16), range(4), function (s, t) { var z = lerp(SZ0 + 1.6, SZ1 - 1.6, s), dz = z - AC, low = Math.abs(dz) < AR ? AY - Math.sqrt(AR * AR - dz * dz) : 46; return [SX1 - 1.6, lerp(2, Math.min(46, low), t), z]; }, M.oak, { n: function () { return [1, 0, 0]; } });
    surf(range(24), [0, 1], function (s, t) { var th = PI * s; return [lerp(SX0, SX1 - 1.6, t), AY - AR * Math.sin(th), AC - AR * Math.cos(th)]; }, M.pale, { out: function (p) { return [0, AY - p[1], AC - p[2]]; } });
    [[SZ0 + 1.6, AC - AR], [AC + AR, SZ1 - 1.6]].forEach(function (z) {
      box(SX0, AY, z[0], SX1 - 1.6, 46, z[1], M.oak, 6);
    });
    plane([SX0, 46, SZ0 + 1.6], [0, 0, SZ1 - SZ0 - 3.2], [SX1 - 1.6 - SX0, 0, 0], M.oak, 6);
    /* white ledges, a little proud of the oak, each with its strip of light under it */
    [52, 80].forEach(function (y) {
      rbox(181.6, y, SZ0 + 1.6, SX1 - 1.6, y + 2.4, SZ1 - 1.6, .4, M.trim, 4);
      plane([182.4, y - .05, SZ0 + 3], [0, 0, SZ1 - SZ0 - 6], [1, 0, 0], M.strip, 6);
    });
    /* things on the ledges */
    lathe(188, 98, [[0, 54.4], [2.4, 54.5], [2.8, 58], [1.6, 63], [1.1, 64], [0, 64]], 16, M.ceramic);
    lathe(189, 104, [[0, 54.4], [1.8, 54.5], [1.8, 58.5], [0, 58.5]], 14, M.ceramic);
    box(186, 54.4, 102, 193, 56.8, 109, M.bookD, 6); box(186.5, 56.8, 102.5, 192.5, 58.4, 108.5, M.bookB, 6);
    lathe(189, 96, [[0, 82.4], [2.6, 82.5], [3, 86], [2, 90], [.8, 91], [0, 91]], 16, M.potdark);
    K.ellipsoid(189, 85.4, 105, 2.6, 3, 2.6, M.trunk, 12, 8);
    lathe(188.5, 100.5, [[0, 2], [3.2, 2.1], [3.6, 8], [1.8, 15], [1.3, 17], [0, 17]], 16, M.ceramic);
    for (var i = 0; i < 6; i++) { var a = i / 6 * 2 * PI; tube(function (s) { return [188.5 + Math.cos(a) * 3.5 * s, 16 + 22 * s, 100.5 + Math.sin(a) * 2.5 * s]; }, .18, 6, 4, M.dry); K.ellipsoid(188.5 + Math.cos(a) * 3.5, 38.5 + i % 2 * 2, 100.5 + Math.sin(a) * 2.5, 1.2, 5.5, 1.2, M.dry, 8, 6); }

    /* ---------------- the L-shaped sofa ---------------- */
    function sofaRun(f, len, depth, arms) {
      within(f, function () {
        rbox(0, 3, 0, len, 15, depth, 2.4, M.sofa, 6);
        rbox(0, 14, 0, len, 31, 10, 3.6, M.sofa, 6);
        var n = Math.max(1, Math.round(len / 34)), w = len / n;
        for (var i = 0; i < n; i++) {
          K.soft(i * w + .4, 14.6, 9, (i + 1) * w - .4, 21.5, depth - .2, 3.2, M.sofa, { crown: 1.2, seed: i * 7 + len });
          K.soft(i * w + .6, 20.5, 6.5, (i + 1) * w - .6, 33.5, 14, 4.2, M.sofa, { crown: .7, belly: 1.4, shear: -.12, seed: i * 5 + 3 });
        }
        if (arms[0]) rbox(-1, 3, 0, 6, 25, depth, 3, M.sofa, 5);
        if (arms[1]) rbox(len - 6, 3, 0, len + 1, 25, depth, 3, M.sofa, 5);
      });
    }
    sofaRun(frameOf([0, 0, 140], [0, 0, -1], [0, 1, 0], [1, 0, 0]), 96, 38, [true, false]);          // ends at z 141, clear of door C2's swing (hinged at x 56)
    sofaRun(frameOf([38, 0, 44], [1, 0, 0], [0, 1, 0], [0, 0, 1]), 80, 38, [false, true]);
    /* cushions: knotted brown, olive and oatmeal */
    X.cush(20.6, 30.6, 136, 'E', 9, 8, 3.6, M.cushBrown, .05);                // stood up against the back cushions
    X.cush(20.8, 31.4, 117, 'E', 9.5, 9, 3.8, M.cushOlive, -.08, .3);
    X.cush(20.6, 31, 84, 'E', 9.5, 8.6, 3.6, M.cushBrown, .06);
    X.cush(21, 31.4, 63, 'E', 10, 9, 3.8, M.cushBeige, -.05, .32);
    X.cush(62, 31.4, 64.6, 'S', 10, 9, 3.8, M.cushBrown, .05);
    X.cush(85, 31.4, 64.8, 'S', 10, 9, 3.8, M.cushOlive, -.07, .3);
    X.cush(106, 30.9, 64.4, 'S', 9.5, 8.5, 3.6, M.cushBeige, .08);
    /* a throw, folded on the seat by the arm and falling over the front */
    rbox(97, 21.2, 62, 110, 23.2, 80.5, 1, M.throw, 4);
    rbox(97.4, 11, 80.6, 109.6, 22.6, 82.6, .9, M.throw, 4);

    /* coffee table: a soft-cornered white stone top on a walnut block; a round stone side table */
    oval(88, 104, 15, 23, 15.4, 17.2, M.whitestone, { n: 2.6, round: .6 });
    if (F.table === 'drums') [[88, 93], [88, 115]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [7.4, 0], [7.9, .7], [7.9, 15.4], [0, 15.4]], 32, M.stone); });   // two stone drums carry the top
    else rbox(80, 0, 92, 96, 15.4, 116, 1.2, M.walnut, 5);
    oval(124, 92, 11, 11, 21, 22.2, M.whitestone, { round: .5 });
    lathe(124, 92, [[0, 0], [5, 0], [5, .6], [.8, 1], [.8, 21], [0, 21]], 16, M.chrome);
    /* on the tables: a vase of pampas, cups, books, a dark vase */
    lathe(86, 100, [[0, 17.2], [2.6, 17.3], [3.2, 21], [2.4, 25], [1.2, 27], [1, 28.5], [0, 28.5]], 18, M.ceramic);
    for (i = 0; i < 7; i++) (function (a, h) {
      var tip = [86 + Math.cos(a) * 3.4, 28 + h, 100 + Math.sin(a) * 3];
      tube(function (s) { return [lerp(86, tip[0], s), lerp(27, tip[1] - 6, s), lerp(100, tip[2], s)]; }, .15, 6, 4, M.dry);
      K.ellipsoid(tip[0], tip[1], tip[2], 1.1, 6, 1.1, M.dry, 8, 6);
    })(i / 7 * 2 * PI + .3, 9 + rnd() * 5);
    box(90, 17.2, 112, 99, 18.4, 124, M.bookD, 6); box(91, 18.4, 113, 98, 19.2, 122, M.bookC, 6);
    [[83, 118], [94, 94]].forEach(function (c) {
      lathe(c[0], c[1], [[0, 17.2], [2.6, 17.3], [2.6, 17.6], [0, 17.6]], 16, M.ceramic);
      lathe(c[0], c[1], [[0, 17.6], [1.3, 17.7], [1.5, 20], [0, 20]], 14, M.ceramic);
    });
    lathe(80, 112, [[0, 17.2], [1.8, 17.3], [2.2, 19], [1.4, 21], [.5, 23], [.5, 25], [0, 25]], 14, M.bottleD);
    lathe(124, 92, [[0, 22.2], [3.5, 22.3], [4.2, 25], [3.4, 28], [1.6, 29], [0, 29]], 16, M.ceramic);
    for (i = 0; i < 9; i++) K.ellipsoid(124 + Math.cos(i * 2.4) * 2.6, 30 + (i % 3) * 1.2, 92 + Math.sin(i * 2.4) * 2.6, 2.4, 1.8, 2.4, M.bedding, 10, 6);

    /* a rust velvet tub chair angled to the sofa and a boucle pouf */
    (function (x, z, a) {                              // centred on (x, z), its front turned to face along yaw a
      var X = [Math.cos(a), 0, -Math.sin(a)], Z = [Math.sin(a), 0, Math.cos(a)];
      within(frameOf([x - 16 * X[0] - 15.5 * Z[0], 0, z - 16 * X[2] - 15.5 * Z[2]], X, [0, 1, 0], Z), function () {
        K.tubChair(32, 31, M.rust, { legM: M.walnut, backH: 30, armH: 23 });
        /* a piped seam along the top of the shell, and a small cushion against the back */
        var pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
        tube(function (s) {
          var u = .04 + .92 * s, an = PI * u, k = Math.max(0, Math.min(1, (Math.sin(an) - .52) / .44));
          return [16 - 13.4 * pw(Math.cos(an), .62), 23 + 7 * k * k * (3 - 2 * k) + .05, 28.2 - 25.6 * pw(Math.sin(an), .62)];
        }, .3, 44, 6, M.cushBrown);
        K.pillow(16, 24.3, 14.6, 7, 6.2, 2.6, .3, M.cushBeige, .06);
      });
    })(76, 150, -2.62);
    lathe(60, 128, [[0, 0], [9.5, 0], [10.5, 3], [11, 8], [10.2, 13], [7, 15.2], [0, 15.6]], 28, M.boucle);

    /* one tree, tight in the corner, kept narrow: its crown is squashed about the trunk, across x (CK) and z (CKZ), so no leaf
       passes x 19 and door C2 (x 20 to 56) swings clear; the pot stays round. The palm looks keep their palm in the far corner. */
    var CT = [10, 162], CK = .45, CKZ = .6;          // and along z, so it stays off wall C (z 176)
    lathe(CT[0], CT[1], [[0, 0], [8, 0], [9, 4], [9, 15], [8.2, 16], [7.6, 16], [7.6, 14.5], [0, 14.5]], 22, M.pot);      // the olive's own pot
    K.within(K.frameOf([CT[0], 0, CT[1]], [CK, 0, 0], [0, 1, 0], [0, 0, CKZ]), function () {
      if (F.plants === 'grove') olive(0, 0, 82, 31, false);
      else if (F.plants === 'tall') olive(0, 0, 88, 17, false);
      else if (F.plants === 'palm') olive(0, 0, 78, 11, false);
      else olive(0, 0, 74, 5, false);
    });
    palm(14, 18, F.plants === 'palm' ? 11 : 3, [0, PI / 2]);           // fanned into the room: no frond crosses wall A or D

    /* ---------------- dining ---------------- */
    /* table: pale oak top, two broad rounded legs */
    rbox(TABLE[0] - 44, 28.2, TABLE[1] - 20, TABLE[0] + 44, 30, TABLE[1] + 20, .8, M.deskTop, 4);
    [-1, 1].forEach(function (k) { oval(TABLE[0] + k * 24, TABLE[1], 4, 11, 0, 28.2, M.deskTop, { round: .3, n: 2.6 }); });
    function diningChair(x, z, yaw) {
      within(yawFrame(x, 0, z, yaw), function () {
        K.leg(-7.3, -7.1, 15.4, -.9, -1.1, M.oak); K.leg(7.3, -7.1, 15.4, .9, -1.1, M.oak);
        [-1, 1].forEach(function (k) { tube(function (s) { return [k * (8.3 - 1.6 * s), 22 * s, 8.8 - 2.5 * s]; }, function (s) { return .6 + .34 * Math.sin(Math.min(1, s * 1.25) * PI); }, 10, 8, M.oak); });
        rbox(-8.9, 14.3, -8.5, 8.9, 16.1, 8, .8, M.oak, 4);
        K.soft(-8.7, 15.9, -8.4, 8.7, 19.1, 7.4, 1.7, M.chairGrey, { crown: .9, seed: x + z });
        var R = 9.5, SP = 2.1, pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
        var side = function (s) { var th = (s - .5) * SP, nx = .62 * Math.sin(th), nz = Math.cos(th), l = Math.sqrt(nx * nx + nz * nz); return [nx / l, nz / l]; };
        surf(range(26), range(14), function (s, v) {
          var th = (s - .5) * SP, n = side(s), an = v * 2 * PI, end = Math.min(1, Math.min(s, 1 - s) / .09), cap = Math.sqrt(1 - (1 - end) * (1 - end));
          var ex = pw(Math.cos(an), .7) * 1.25 * cap, ey = pw(Math.sin(an), .5) * 6.6 * (.86 + .14 * cap);
          return [R * Math.sin(th) + n[0] * ex, 27.2 + ey, 1.5 + R * Math.cos(th) * .62 + n[1] * ex];
        }, M.chairGrey, { n: function (s, v) { var n = side(s), an = v * 2 * PI, c = Math.cos(an) / 1.25, q = Math.sin(an) / 6.6; return [n[0] * c, q, n[1] * c]; } });
      });
    }
    [-30, 0, 30].forEach(function (dx) { diningChair(TABLE[0] + dx, TABLE[1] - 27, PI); diningChair(TABLE[0] + dx, TABLE[1] + 27, 0); });
    /* the table laid: dark plates on mats, gold bowls, glasses, a lamp and a glass vase */
    [-30, 0, 30].forEach(function (dx) {
      [-1, 1].forEach(function (k) {
        var x = TABLE[0] + dx, z = TABLE[1] + k * 12;
        box(x - 9, 30, z - 7, x + 9, 30.15, z + 7, M.linen, 8);
        lathe(x, z, [[0, 30.15], [5.4, 30.2], [5.8, 30.9], [0, 30.9]], 20, M.potdark);
        lathe(x, z, [[0, 30.9], [2.4, 31], [3, 32.4], [0, 32.4]], 16, M.gold);
        lathe(x + 7, z - k * 5, [[0, 30.15], [1.3, 30.2], [.25, 30.6], [.25, 33], [1.4, 34], [1.6, 36.5], [0, 36.5]], 10, M.glass);
      });
    });
    lathe(TABLE[0] - 4, TABLE[1] - 4, [[0, 30], [3.6, 30.1], [3.6, 40], [0, 40]], 4, M.glass);
    for (i = 0; i < 8; i++) (function (a) { tube(function (s) { return [TABLE[0] - 4 + Math.cos(a) * 4 * s, 40 + 14 * s, TABLE[1] - 4 + Math.sin(a) * 4 * s]; }, .16, 5, 4, M.dry); K.ellipsoid(TABLE[0] - 4 + Math.cos(a) * 4, 55, TABLE[1] - 4 + Math.sin(a) * 4, 1, 4, 1, M.dry, 6, 5); })(i * .8);

    /* a long low walnut console under the pair of ink studies: a ceramic lamp, books, a bowl and a branch */
    rbox(140, 5, 161, 202, 28, 175.4, .6, M.walnut, 5);
    [144, 198].forEach(function (x) { box(x - 1, 0, 163, x + 1, 5, 174, M.black, 4); });
    box(140.5, 16, 160.8, 201.5, 16.4, 161.2, M.black, 8);
    lathe(194, 168, [[0, 28], [3.6, 28.1], [4.4, 33], [3.8, 39], [1.4, 42], [.6, 44], [0, 44]], 18, M.terracotta);
    lathe(194, 168, [[7.4, 41.5], [5.6, 50]], 40, M.shade, { step: 2 });
    lathe(194, 168, [[0, 42], [.8, 42.4], [.8, 46], [0, 46]], 8, M.bulb);
    box(160, 28, 164, 172, 29.4, 172, M.bookC, 6); box(161, 29.4, 164.5, 171, 30.4, 171.5, M.bookA, 6);
    lathe(166, 168, [[0, 30.4], [3.2, 30.5], [4.2, 33], [0, 33.4]], 18, M.ceramic);
    lathe(150, 168, [[0, 28], [2.2, 28.1], [3, 32], [2.2, 37], [1, 39], [1.1, 40], [0, 40]], 16, M.potdark);
    for (i = 0; i < 5; i++) (function (a) { tube(function (s) { return [150 + Math.cos(a) * 5 * s, 39 + 22 * s - 4 * s * s, 168 + Math.sin(a) * 3 * s]; }, .14, 8, 4, M.trunk);
      for (var l = 0; l < 6; l++) K.ellipsoid(150 + Math.cos(a) * 5 * (.4 + l * .1), 39 + 22 * (.4 + l * .1) - 4 * Math.pow(.4 + l * .1, 2), 168 + Math.sin(a) * 3 * (.4 + l * .1) + (l % 2 ? .8 : -.8), .9, .5, .9, M.olive, 6, 4); })(i * 1.3 + .4);

    /* along the south wall beyond the table: an oak bench with a boucle pad and two cushions, a tall jar of branches, an arched floor lamp */
    (function (x0, x1, z0, z1) {
      rbox(x0, 13.2, z0, x1, 15, z1, .5, M.oak, 5);
      [x0 + 3, (x0 + x1) / 2, x1 - 3].forEach(function (x) { rbox(x - 1.1, 0, z0 + 1.2, x + 1.1, 13.2, z0 + 3.4, .4, M.oak, 6); rbox(x - 1.1, 0, z1 - 3.4, x + 1.1, 13.2, z1 - 1.2, .4, M.oak, 6); });
      rbox(x0 + 1.5, 4.4, z0 + 1.8, x1 - 1.5, 5.6, z0 + 2.8, .3, M.oak, 6);
      K.soft(x0 + .6, 14.8, z0 + .5, x1 - .6, 18.6, z1 - .5, 1.7, M.boucle, { crown: .5, seed: 31 });
      K.pillow(x0 + 11, 25.5, z1 - 3.4, 8.5, 8, 3.2, -.26, M.rust, .06);
      K.pillow(x0 + 25, 24.6, z1 - 3.8, 7.5, 7, 3, -.3, M.cushOlive, -.1);
      rbox(x1 - 17, 18.5, z0 + 3, x1 - 5, 19.6, z0 + 12, .3, M.bookD, 6); rbox(x1 - 16, 19.6, z0 + 3.6, x1 - 6, 20.5, z0 + 11.4, .3, M.bookC, 6);
    })(238, 298, 160, 175.2);
    lathe(222, 166, ({                                // the tall vase of branches: a jar, a slim bottle, a broad urn or a straight column
      bottle: [[0, 0], [4.2, 0], [5, 2], [5.2, 12], [3.4, 18], [2.2, 22], [2.2, 27.2], [2.9, 28], [0, 28]],
      urn: [[0, 0], [3.6, 0], [4.2, 1.2], [9, 12], [9.6, 17], [7, 23], [3.4, 26.4], [3.2, 27.4], [4.2, 28], [0, 28]],
      column: [[0, 0], [6, 0], [6.4, .8], [6.4, 26.6], [5.6, 27.4], [5.2, 28], [0, 28]]
    })[F.vase] || [[0, 0], [5.2, 0], [7.4, 5], [8, 13], [6.4, 21], [3.6, 25], [3.2, 27.4], [3.8, 28], [0, 28]], 26, M.terracotta);
    for (i = 0; i < 6; i++) (function (a, hh) {
      var tip = [222 + Math.cos(a) * (7 + i), 27 + hh, 166 + Math.sin(a) * (4 + i * .6)];
      tube(function (s) { return [lerp(222, tip[0], s * s), lerp(24, tip[1], s), lerp(166, tip[2], s * s)]; }, function (s) { return .32 - .2 * s; }, 10, 5, M.trunk);
      K.foliage([[lerp(222, tip[0], .6), lerp(24, tip[1], .78), lerp(166, tip[2], .6)], tip], 5.5, 5, 300 + i, M.olive, M.trunk, 3.2);
    })(i * 1.05 + .2, 26 + rnd() * 16);
    /* the lamp: a round stone foot, a brass stem that leans out over the bench end, a linen drum */
    lathe(314, 166, [[0, 0], [6.5, 0], [6.5, 1.3], [1, 1.8], [0, 1.8]], 26, M.whitestone);
    var ARC = F.lamp ? function (s) { return [314, 1.8 + 60 * s, 166]; }                 // a straight stem (a drum or a globe on top), or the arch
      : function (s) { return [314 - 16 * s * s, 1.8 + 62 * Math.sin(s * PI * .56), 166 - 3 * s * s]; };
    tube(ARC, .42, 26, 8, F.lamp === 'globe' ? M.black : M.brass);
    if (F.lamp === 'globe') K.ellipsoid(314, 68, 166, 6, 6, 6, M.shade, 22, 14);
    else {
    lathe(ARC(1)[0], ARC(1)[2], [[6.2, ARC(1)[1] - 9], [7, ARC(1)[1] + 1]], 36, M.shade, { step: 2 });
    lathe(ARC(1)[0], ARC(1)[2], [[0, ARC(1)[1] - 5], [.9, ARC(1)[1] - 4.6], [.9, ARC(1)[1] - 1.4], [0, ARC(1)[1] - 1]], 8, M.bulb);
    }

    /* the plant between the window and the first corridor door, clear of its doorway */
    olive(176, 14, 70, 21);

    /* ---------------- against the walls (they go down with their wall) ---------------- */
    group('atA');
    /* heavy oatmeal curtains each side of the window, a sheer between */
    drape(18, 48, 1.5, 9, 0); drape(122, 152, 1.5, 9, 1);
    var SH = range(90);
    group('sheer');
    surf(SH, range(12), function (s, t) { return [lerp(58, 124, s), .4 + (DROP - 1) * t, 3 + .5 * Math.sin(s * 2 * PI * 26)]; }, M.sheer, { out: function () { return [0, 0, 1]; } });
    group('atA');
    box(14, DROP - 1.6, 0, 156, DROP, 7, M.ceilp, 6, 'zY');

    group('atB');
    /* the bar: walnut cupboard below, a black steel frame above with walnut shelves, bottles, light under each shelf */
    function cabinet(z0, z1, top, low, shelves, fill) {
      var x0 = 322, x1 = W;
      box(x0 + .5, 2, z0 + .5, x1, low, z1 - .5, M.walnut, 6);
      plane([x0 + .45, 2.5, z1 - 1], [0, 0, -(z1 - z0 - 2)], [0, low - 3, 0], M.walnut, 6);
      box(x0, 0, z0, x1, 2, z1, M.black, 8);
      box(x0, low - .6, z0, x1, low + .6, z1, M.black, 8);
      box(x0 - .1, low - 9, z0 + 1, x0 + .4, low - 8.4, z1 - 1, M.black, 8);
      box(x0 - .1, 2, (z0 + z1) / 2 - .3, x0 + .4, low - 9, (z0 + z1) / 2 + .3, M.black, 8);
      [[z0, z0 + 1.1], [z1 - 1.1, z1]].forEach(function (z) {
        box(x0, 0, z[0], x0 + 1.1, top, z[1], M.black, 8); box(x1 - 1.1, low, z[0], x1, top, z[1], M.black, 8);
      });
      box(x0 + .2, low, (z0 + z1) / 2 - .4, x0 + 1, top, (z0 + z1) / 2 + .4, M.black, 8);
      box(x0, top - 1.2, z0, x1, top, z1, M.black, 8);
      plane([x1 - .8, low, z0 + 1.1], [0, 0, z1 - z0 - 2.2], [0, top - low, 0], M.walnut, 6);
      plane([x1 - .7, low, z1 - 1.1], [0, 0, -(z1 - z0 - 2.2)], [0, top - low, 0], M.black, 12);
      shelves.forEach(function (y) {
        box(x0 + 1, y - 1, z0 + 1.1, x1 - .8, y, z1 - 1.1, M.walnut, 6);
        plane([x0 + 2, y - 1.05, z0 + 1.5], [0, 0, z1 - z0 - 3], [1.2, 0, 0], M.strip, 8);
      });
      plane([x0 + 2, top - 1.25, z0 + 1.5], [0, 0, z1 - z0 - 3], [1.2, 0, 0], M.strip, 8);
      [low + .6].concat(shelves).forEach(function (y, n) { fill(y, n); });
    }
    var BOTTLES = [M.bottleD, M.bottleA, M.bottleG, M.bottleD, M.bottleC, M.bottleA];
    cabinet(8, 46, 92, 32, [48, 63, 78], function (y, n) {
      var r = K.rng(40 + n), z = 11;
      while (z < 43) {
        var rad = 1.3 + r() * .5, h = 9 + r() * 4.4;
        if (z + rad > 43) break;
        K.bottle(331 + (r() - .5) * 3, y, z + rad, Math.min(h, (n === 3 ? 92 : [48, 63, 78][n]) - y - 2.2), rad, BOTTLES[Math.floor(r() * BOTTLES.length)], r() < .8);
        z += rad * 2 + .5 + r() * .8;
      }
    });
    cabinet(113, 141, 88, 30, [46, 61, 75], function (y, n) {
      var r = K.rng(60 + n);
      if (n === 0) { lathe(330, 120, [[0, y], [2.6, y + .1], [3.4, y + 5], [2, y + 10], [1.2, y + 11], [0, y + 11]], 16, M.ceramic); lathe(331, 133, [[0, y], [3, y + .1], [3.4, y + 3], [2.2, y + 9], [0, y + 9]], 16, M.ceramic); return; }
      for (var k = 0; k < 4; k++) {
        var z = 117 + k * 6.6;
        if (n % 2) lathe(331, z, [[0, y], [1.05, y + .05], [1.2, y + 3.4], [0, y + 3.4]], 10, M.glass);          // tumblers
        else within(frameOf([336, y, z], [0, 0, 1], [-.25, .97, 0], [-.97, -.25, 0]), function () { lathe(0, 0, [[0, -.2], [4.6, -.1], [5, .5], [0, .5]], 22, r() < .5 ? M.ceramic : M.gold); });
      }
    });
    /* the sideboard under the painting, with vases and a lamp */
    rbox(324, 4, 50, W, 29, 110, .6, M.walnut, 5);
    [[324, 50], [324, 109]].forEach(function (p) { box(p[0] + .5, 0, p[1], p[0] + 1.5, 4, p[1] + 1, M.black, 4); });
    box(323.8, 14, 50.5, 324.2, 14.4, 109.5, M.black, 8);
    [57, 64, 70].forEach(function (z, k) { lathe(331, z, [[0, 29], [2.4 - k * .3, 29.1], [3 - k * .4, 33], [1.3, 39 - k * 2], [.9, 42 - k * 3], [0, 42 - k * 3]], 16, M.ceramic); });
    lathe(331, 102, [[0, 29], [3.4, 29.1], [3.6, 30.5], [2.6, 36], [3.4, 40], [1, 43], [.4, 45], [0, 45]], 16, M.potdark);
    lathe(331, 102, [[7, 44], [5.4, 52]], 40, M.shade, { step: 2 });
    lathe(331, 102, [[0, 45], [.8, 45.4], [.8, 49], [0, 49]], 8, M.bulb);
    [[328, 82], [334, 86]].forEach(function (c) { lathe(c[0], c[1], [[0, 29], [.9, 29.1], [.25, 29.5], [.25, 32], [1.6, 33.6], [1.8, 36], [0, 36]], 10, M.glass); });

    group('atC');
    /* nothing free-standing against the door wall */
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.walnut, 4);

    group('atD');
    box(.5, 0, .5, 1, .5, 1, M.walnut, 4);

    /* ---------------- ceiling ---------------- */
    group('ceil');
    var facingDown = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
    var facingUp = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    facingDown(0, 0, W, L, H, M.ceilp, 6);
    /* the dropped ceiling round the two trays */
    var xs = [0, TRAY[0][0], TRAY[0][2], TRAY[1][0], TRAY[1][2], W];
    for (var c = 0; c < 5; c++) {
      if (c % 2) { facingDown(xs[c], 0, xs[c + 1], TRAY[0][1], DROP, M.ceilp, 4); facingDown(xs[c], TRAY[0][3], xs[c + 1], L, DROP, M.ceilp, 4); }
      else facingDown(xs[c], 0, xs[c + 1], L, DROP, M.ceilp, 4);
    }
    var down = function (y) { return frameOf([0, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); };
    TRAY.forEach(function (R) {
      /* inner sides of the tray, the lip, and the hidden strip of light on the drop behind it */
      plane([R[0], DROP, R[1]], [R[2] - R[0], 0, 0], [0, H - DROP, 0], M.ceilp, 4);
      plane([R[2], DROP, R[3]], [R[0] - R[2], 0, 0], [0, H - DROP, 0], M.ceilp, 4);
      plane([R[0], DROP, R[3]], [0, 0, R[1] - R[3]], [0, H - DROP, 0], M.ceilp, 4);
      plane([R[2], DROP, R[1]], [0, 0, R[3] - R[1]], [0, H - DROP, 0], M.ceilp, 4);
      within(down(DROP), function () { run(rect(R[0] + 2.5, R[1] + 2.5, R[2] - 2.5, R[3] - 2.5), [[0, 0], [0, 3.2], [1.2, 3.2], [1.2, 0]], M.ceilp, 0); });
      facingDown(R[0], R[1], R[0] + 2.5, R[3], DROP, M.ceilp, 4); facingDown(R[2] - 2.5, R[1], R[2], R[3], DROP, M.ceilp, 4);
      facingDown(R[0] + 2.5, R[1], R[2] - 2.5, R[1] + 2.5, DROP, M.ceilp, 4); facingDown(R[0] + 2.5, R[3] - 2.5, R[2] - 2.5, R[3], DROP, M.ceilp, 4);
      facingUp(R[0], R[1], R[2], R[1] + 2.4, DROP + .1, M.cove, 6); facingUp(R[0], R[3] - 2.4, R[2], R[3], DROP + .1, M.cove, 6);
      facingUp(R[0], R[1] + 2.4, R[0] + 2.4, R[3] - 2.4, DROP + .1, M.cove, 6); facingUp(R[2] - 2.4, R[1] + 2.4, R[2], R[3] - 2.4, DROP + .1, M.cove, 6);
    });
    /* black track rails with a lit slit, and spot heads hanging off them */
    function rail(x0, z0, x1, z1) {
      var y = DROP - 1.4;
      box(Math.min(x0, x1) - .7, y, Math.min(z0, z1) - .7, Math.max(x0, x1) + .7, DROP, Math.max(z0, z1) + .7, M.black, 12, 'Y');
      if (x0 === x1) facingDown(x0 - .3, Math.min(z0, z1), x0 + .3, Math.max(z0, z1), y - .03, M.track, 12);
      else facingDown(Math.min(x0, x1), z0 - .3, Math.max(x0, x1), z0 + .3, y - .03, M.track, 12);
    }
    function spot(x, z, tx, tz) {
      var d = K.norm([tx - x, -50, tz - z]);
      lathe(x, z, [[0, DROP - 1.4], [.9, DROP - 1.5], [.9, DROP - 2.6], [0, DROP - 2.6]], 8, M.black);
      tube(function (s) { return [x + d[0] * 4 * s, DROP - 3.4 + d[1] * 4 * s, z + d[2] * 4 * s]; }, 1.25, 4, 10, M.black);
    }
    [[22, 16, 160, 16], [22, 160, 160, 160], [22, 16, 22, 160], [214, 16, 326, 16], [214, 160, 326, 160], [326, 16, 326, 160]].forEach(function (r) { rail(r[0], r[1], r[2], r[3]); });
    SPOTS.forEach(function (s) { spot(s[0], s[1], s[2], s[3]); });
    /* round downlights in the drop */
    DOWN.forEach(function (p) {
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? 1.5 : 0; return [p[0] + r * Math.cos(th), DROP - .1, p[1] + r * Math.sin(th)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
      surf(range(16), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? 2.4 : 1.5; return [p[0] + r * Math.cos(th), DROP - .15, p[1] + r * Math.sin(th)]; }, M.black, { n: function () { return [0, -1, 0]; } });
    });

    /* the chandelier: three tiers of lit alabaster bowls on a brass stem */
    var C = CHANDELIER, TIERS = [[15, C[1] + 4], [11, C[1] + 11], [7, C[1] + 17]];
    lathe(C[0], C[2], [[0, H], [3.4, H - .1], [3.4, H - 1], [0, H - 1]], 18, M.brass);
    tube(function (s) { return [C[0], lerp(H - 1, C[1] - 3, s), C[2]]; }, .45, 16, 8, M.brass);
    TIERS.forEach(function (t) {
      var r = t[0], y = t[1];
      lathe(C[0], C[2], [[.6, y - 1.6], [r * .55, y - 1.2], [r * .9, y - .2], [r, y + 1.4], [r - .6, y + 1.6], [r * .86, y + .4], [r * .5, y - .4], [.6, y - .6]], 48, M.alabaster, { step: 2 });
      lathe(C[0], C[2], [[r + .05, y + 1.3], [r + .45, y + 1.5], [r + .05, y + 1.75]], 48, M.brass);
      for (var k = 0; k < 3; k++) (function (a) { tube(function (s) { return [C[0] + Math.cos(a) * r * .9 * s, y + 1.4 + (TIERS[2][1] + 6 - y - 1.4) * s * s, C[2] + Math.sin(a) * r * .9 * s]; }, .16, 8, 4, M.brass); })(k / 3 * 2 * PI + y);
    });
    lathe(C[0], C[2], [[0, C[1] - 3], [1.6, C[1] - 2.8], [1.2, C[1] - 4.6], [0, C[1] - 5]], 12, M.brass);
    room.view.glows = TIERS.map(function (t) { return [C[0], t[1] + .6, C[2], t[0] * .8, .1]; }).concat(BASEGLOWS);

    /* the dining pendant: two overlapping ovals of walnut slats on a black bar */
    var PY = 74;
    box(TABLE[0] - 32, H - 1.2, TABLE[1] - 2.5, TABLE[0] + 32, H, TABLE[1] + 2.5, M.black, 8);
    if (F.pendant !== 'globes') [-14, 14].forEach(function (dx) { tube(function (s) { return [TABLE[0] + dx, lerp(H - 1, PY + 15, s), TABLE[1]]; }, .22, 6, 5, M.black); });
    function slats(cx, cy, cz, a, b, h, count) {
      for (var k = 0; k < count; k++) {
        var t = k / count * 2 * PI, x = cx + a * Math.cos(t), z = cz + b * Math.sin(t);
        var tx = -a * Math.sin(t), tz = b * Math.cos(t), tl = Math.sqrt(tx * tx + tz * tz); tx /= tl; tz /= tl;
        within(frameOf([x, cy, z], [tx, 0, tz], [0, 1, 0], [tz, 0, -tx]), function () { box(-.45, 0, -1.2, .45, h, 1.2, M.walnut, 20); });
      }
      box(cx - a, cy + h - .5, cz - .2, cx + a, cy + h, cz + .2, M.walnut, 12);
    }
    if (F.pendant === 'globes') {                      // five opal globes at stepped heights, each on its own cord with a brass cap
      [-24, -12, 0, 12, 24].forEach(function (dx, k) {
        var gx = TABLE[0] + dx, gy = PY + [10, 3, 13, 5, 9][k];
        tube(function (s) { return [gx, lerp(H - 1, gy + 5, s), TABLE[1]]; }, .12, 6, 4, M.black);
        K.ellipsoid(gx, gy, TABLE[1], 4.4, 4.4, 4.4, M.shade, 20, 12);
        lathe(gx, TABLE[1], [[0, gy + 5.4], [1.2, gy + 5.4], [1.5, gy + 4.0], [0, gy + 4.0]], 12, M.brass);
      });
    } else if (F.pendant === 'drum') {                 // one long linen drum over the table
      oval(TABLE[0], TABLE[1], 25, 8.5, PY + 3, PY + 15, M.shade, { round: 1, bottom: false, step: 4 });
    } else {
      slats(TABLE[0] + 6, PY + 4, TABLE[1], 15, 7, 13, 64);
      oval(TABLE[0] + 6, TABLE[1], 11, 4.5, PY + 6, PY + 16, M.shade, { round: 1, bottom: false, step: 4 });
    }
  }

  /* ================= the shell the other themes share ================= */
  /* The same openings as the first theme: the window and two doors in wall A, the kitchen in B, two doors in C. */
  var SH = { WIN: [30, 0, 140, 104], KITCHEN: [146, 0, 172, 90], DOORS_A: [[208, 244], [296, 332]], DOORS_C: [[204, 240], [284, 320]] };
  var yawAt = function (K, x, y, z, a) { return K.frameOf([x, y, z], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]); };
  /* a piece built in its own frame (x across 0..w, z from the back 0 to the front d), centred on (x, z), its front turned along yaw a */
  function placed(K, x, z, a, w, d, fn) {
    var X = [Math.cos(a), 0, -Math.sin(a)], Z = [Math.sin(a), 0, Math.cos(a)];
    K.within(K.frameOf([x - w / 2 * X[0] - d / 2 * Z[0], 0, z - w / 2 * X[2] - d / 2 * Z[2]], X, [0, 1, 0], Z), fn);
  }
  /* wall A: the window with its glazing bars, skirting each side of it, the two doors */
  function shellA(K, X, wall, skirt, skirtH, doorSkip, wall2, split) {
    var M = K.M, plane = K.plane, box = K.box, WIN = SH.WIN;
    if (wall2) { X.panes(split, [WIN], wall, 0); plane([split, 0, 0], [W - split, 0, 0], [0, H, 0], wall2, 3); }
    else X.panes(W, [WIN], wall, 0);
    X.reveal(WIN, 4, wall);
    plane([WIN[0], 0, -4], [WIN[2] - WIN[0], 0, 0], [0, WIN[3], 0], M.daylight, 6);
    [WIN[0] + 1, WIN[0] + 37, WIN[0] + 73, WIN[2] - 3].forEach(function (u) { box(u, 0, -4, u + 2, WIN[3], -2.6, M.black, 8, 'z'); });
    box(WIN[0], 0, -4, WIN[2], 2, -2.4, M.black, 8, 'z');
    box(WIN[0], WIN[3] - 2, -4, WIN[2], WIN[3], -2.4, M.black, 8, 'z');
    box(WIN[0], 80, -4, WIN[2], 81.4, -2.6, M.black, 8, 'z');
    var cuts = [0, WIN[0], WIN[2]].concat(SH.DOORS_A[0], SH.DOORS_A[1], [W]);
    for (var c = 0; c < cuts.length; c += 2) if (skirt) X.skirting(cuts[c], cuts[c + 1], skirt, skirtH);
    if (!doorSkip) SH.DOORS_A.forEach(function (d) { X.door(d[0], d[1], 84); });
  }
  /* wall B: the kitchen through its opening */
  function shellB(K, X, wall, skirt, skirtH) {
    var K0 = SH.KITCHEN;
    X.panes(L, [K0], wall, 0);
    X.reveal(K0, 6, wall);
    K.plane([K0[0], 0, -5.9], [K0[2] - K0[0], 0, 0], [0, K0[3], 0], K.M.tex, 6, ATLAS.uv('kitchen'));
    if (skirt) { X.skirting(0, K0[0], skirt, skirtH); X.skirting(K0[2], L, skirt, skirtH); }
  }
  /* wall C: the two doors */
  function shellC(K, X, wall, skirt, skirtH, doorSkip) {
    var D = SH.DOORS_C, cuts = [0].concat(D[0], D[1], [W]);
    X.panes(W, D.map(function (d) { return [d[0], 0, d[1], 84]; }), wall, 0);
    for (var c = 0; c < cuts.length; c += 2) if (skirt) X.skirting(cuts[c], cuts[c + 1], skirt, skirtH);
    if (!doorSkip) D.forEach(function (d) { X.door(d[0], d[1], 84); });
  }
  /* the curtains each side of the window and the sheer between, hung from `top` (they go down with wall A);
     the sheer stops 10 in short of the west curtain, so a strip of the window itself shows from the sofa */
  function curtains(K, X, top) {
    K.group('atA');
    X.drape(18, 48, 1.5, 9, 0, top); X.drape(122, 152, 1.5, 9, 1, top);
    K.group('sheer');
    K.surf(K.range(90), K.range(12), function (s, t) { return [K.lerp(58, 124, s), .4 + (top - 1) * t, 3 + .5 * Math.sin(s * 2 * PI * 26)]; }, K.M.sheer, { out: function () { return [0, 0, 1]; } });
    K.group('atA');
  }
  /* timber boards along the room (x), `w` wide, in random lengths and three tones; their vertices sit on one 4 in grid */
  function boards(K, w, seed, y) {
    var r = K.rng(seed), M = K.M, tones = [M.boardA, M.boardB, M.boardC];
    for (var z = 0; z < L - .01; z += w) {
      var z1 = Math.min(L, z + w), x = -r() * 60;
      while (x < W) {
        var x1 = Math.min(W, x + 40 + r() * 70), x0 = Math.max(0, x), S = [0];
        for (var g = Math.ceil((x0 + .6) / 4) * 4; g < x1 - .6; g += 4) S.push((g - x0) / (x1 - x0));
        S.push(1);
        (function (x0, x1, z, z1) {
          K.surf(S, [0, .5, 1], function (s, t) { return [x0 + (x1 - x0) * s, y || 0, z1 + (z - z1) * t]; }, tones[Math.floor(r() * 3) % 3], { n: function () { return [0, 1, 0]; } });
        })(x0, x1, z, z1);
        x = x1;
      }
    }
  }
  /* a solid swept round an arc in plan: centre (cx, cz), radii r0..r1, angles a0..a1 (radians, x = cos, z = sin), from y0 to y1,
     its section a rounded rectangle (p: 1 is an ellipse, smaller is squarer), with rounded ends */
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

  /* ================= Japandi calm: limewash plaster and oak, low pieces, paper lanterns, a plain ceiling on four beams ================= */
  var JA = { TABLE: [266, 92], NICHE: [24, 46, 140, 59], BEAMS: [68, 136, 204, 272],
    DOWN: [[12, 166], [150, 12], [150, 164], [236, 164], [330, 12], [330, 164]],
    LANTERNS: [[240, 70, 8, 7.5], [266, 63, 9.5, 8.5], [292, 72, 8, 7.5]], BIG: [80, 86, 100, 15, 12], LAMP: [128, 54] };

  function makeJapandi(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval;
    var X = kit(K), T = JA.TABLE, N = JA.NICHE, i;

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {                                 // the window, the two doors, a low floating oak shelf between them
        shellA(K, X, M.paint, M.oak, 4.5, false, M.stone, 191);      // the dining end can take its own limewash (M.stone)
        rbox(250, 36, 0, 290, 37.6, 9, .3, M.oak, 5);
        X.bowl(258, 5, 37.6, 4.2, 2.6, M.ceramic); X.bowl(266.5, 4.6, 37.6, 3, 2, M.potdark);
        X.vase(281, 4.4, 37.6, 9, 2.6, M.ceramic);
        lathe(286, 5.6, [[0, 37.6], [1.4, 37.7], [1.6, 39.6], [0, 39.8]], 12, M.potdark);
      },
      B: function () {                                 // the kitchen opening, a large ink circle over the sideboard
        shellB(K, X, M.paint, M.oak, 4.5);
        X.picture('enso', 56, 40, 106, 90, .8, 1.3, M.oak);
      },
      C: function () {                                 // plaster and the two doors; over the sideboard an ink study and a paper wall light
        shellC(K, X, M.paint, M.oak, 4.5);
        X.picture('ink', 153, 40, 176, 70, .8, 1.3, M.oak);
        tube(function (s) { return [190, 63.5, 5.4 * s]; }, .28, 4, 6, M.black);
        lathe(190, 5.4, [[0, 64.6], [1.5, 64.4], [1.5, 63.6], [0, 63.6]], 12, M.black);
        K.ellipsoid(190, 58, 5.4, 4.2, 5.8, 4.2, M.shade, 20, 14);
        K.ellipsoid(190, 58, 5.4, .9, 1.6, .9, M.bulb, 8, 6);
      },
      D: function () {                                 // full-height oak slats behind the sofa on a dark backing, a long recessed niche lit from above
        var B = 3, S = 4.6;
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        plane([0, 0, B], [L, 0, 0], [0, N[1] - 1.6, 0], M.walnut, 4);
        plane([0, N[3] + 1.6, B], [L, 0, 0], [0, H - N[3] - 1.6, 0], M.walnut, 4);
        plane([0, N[1] - 1.6, B], [N[0] - 1.6, 0, 0], [0, N[3] - N[1] + 3.2, 0], M.walnut, 4);
        plane([N[2] + 1.6, N[1] - 1.6, B], [L - N[2] - 1.6, 0, 0], [0, N[3] - N[1] + 3.2, 0], M.walnut, 4);
        for (var u = 1; u < L - 1.5; u += 2.75) {
          if (u + 1.5 > N[0] - 1.6 && u < N[2] + 1.6) { box(u, 0, B, u + 1.5, N[1] - 1.6, S, M.oak, 12, 'zyY'); box(u, N[3] + 1.6, B, u + 1.5, H, S, M.oak, 12, 'zyY'); }
          else box(u, 0, B, u + 1.5, H, S, M.oak, 12, 'zyY');
        }
        /* the niche: an oak frame round a plaster back, a strip of light under its head, a few pots */
        box(N[0] - 1.6, N[1] - 1.6, 0, N[2] + 1.6, N[1], S, M.oak, 6, 'z');
        box(N[0] - 1.6, N[3], 0, N[2] + 1.6, N[3] + 1.6, S, M.oak, 6, 'z');
        box(N[0] - 1.6, N[1], 0, N[0], N[3], S, M.oak, 6, 'z'); box(N[2], N[1], 0, N[2] + 1.6, N[3], S, M.oak, 6, 'z');
        plane([N[0] + .5, N[3] - .05, .6], [N[2] - N[0] - 1, 0, 0], [0, 0, 2.4], M.strip, 6);
        X.vase(36, 2.3, N[1], 9.5, 1.9, M.ceramic); X.vase(41, 2.2, N[1], 6, 1.6, M.potdark);
        X.bowl(62, 2.3, N[1], 2.1, 1.5, M.ceramic);
        lathe(96, 2.3, [[0, N[1]], [1.8, N[1]], [2.1, N[1] + 3], [1.2, N[1] + 5], [0, N[1] + 5.2]], 14, M.terracotta);
        X.vase(124, 2.3, N[1], 8, 1.9, M.ceramic); X.bowl(130, 2.3, N[1], 1.8, 1.2, M.potdark);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: pale oak boards ---------------- */
    group('floor');
    boards(K, 6.8, 71);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the jute rug under the seating */
    var RUG = [28, 54, 152, 160];
    plane([RUG[0], .5, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.tex, 4, ATLAS.uv('rugJ'));
    box(RUG[0], 0, RUG[1], RUG[2], .5, RUG[3], M.trunk, 8, 'yY');

    /* the low platform sofa: an L on an oak plinth that stands proud of the seat as a ledge, square loose cushions in oat linen */
    box(9, 0, 47, 40, 3.2, 143, M.walnut, 8, 'y'); box(40, 0, 47, 113, 3.2, 75, M.walnut, 8, 'y');          // the dark recess under it
    rbox(6, 3.2, 44, 43.5, 7, 146, .5, M.oak, 6); rbox(43.5, 3.2, 44, 116, 7, 81.5, .5, M.oak, 6);         // the plinth
    function platformRun(f, len, depth, ends, seed) {
      within(f, function () {
        rbox(0, 7, 0, len, 13.5, depth, 1.4, M.sofa, 6);
        rbox(0, 12.5, 0, len, 24, 6.5, 2.4, M.sofa, 6);
        var n = Math.max(1, Math.round(len / 30)), w = len / n;
        for (var k = 0; k < n; k++) {
          K.soft(k * w + .4, 13.2, 6.2, (k + 1) * w - .4, 18.6, depth - .3, 2, M.sofa, { crown: .7, seed: seed + k * 7 });
          K.soft(k * w + 1.2, 17.6, 4.6, (k + 1) * w - 1.2, 30, 10.6, 2.6, M.sofa, { crown: .4, belly: .6, shear: -.16, seed: seed + k * 5 + 3 });
        }
        if (ends[0]) rbox(0, 7, 0, 5, 19.5, depth, 2, M.sofa, 5);
        if (ends[1]) rbox(len - 5, 7, 0, len, 19.5, depth, 2, M.sofa, 5);
      });
    }
    platformRun(frameOf([6, 0, 146], [0, 0, -1], [0, 1, 0], [1, 0, 0]), 102, 34, [true, false], 3);
    platformRun(frameOf([40, 0, 44], [1, 0, 0], [0, 1, 0], [0, 0, 1]), 76, 34, [false, true], 11);
    X.cush(21.8, 27.5, 128, 'E', 8.4, 8, 3.2, M.accent, .05);
    X.cush(22, 27.9, 110, 'E', 8.8, 8.4, 3.2, M.cushBeige, -.07, .3);
    X.cush(58, 27.9, 60, 'S', 8.8, 8.4, 3.2, M.cushBeige, .05);
    X.cush(98, 27.5, 59.8, 'S', 8.4, 8, 3.2, M.accent, -.06, .3);
    box(8, 19.5, 132, 30, 20.6, 144, M.throw, 6);                                       // a folded throw on the end
    box(8, 20.6, 133, 30, 21.4, 143.5, M.throw, 6);

    /* a pair of round nesting oak tables, the smaller one tucked under the larger */
    function roundTable(cx, cz, r, h, legR) {
      oval(cx, cz, r, r, h - 1.6, h, M.oak, { round: .5 });
      for (var k = 0; k < 4; k++) { var a = PI / 4 + k * PI / 2; lathe(cx + Math.cos(a) * legR, cz + Math.sin(a) * legR, [[0, 0], [.85, 0], [.95, h - 1.6], [0, h - 1.6]], 10, M.oak); }
    }
    roundTable(82, 106, 16, 15, 11.5); roundTable(102, 124, 11, 11.5, 7.6);
    X.bowl(78, 102, 15, 5.2, 2.2, M.ceramic); X.bowl(87, 112, 15, 2.6, 1.8, M.potdark);
    box(80, 15, 110, 89, 16.2, 118, M.bookD, 6); box(80.5, 16.2, 110.5, 88, 17, 117, M.bookB, 6);
    K.ellipsoid(103, 12.8, 123, 2.2, 1.3, 1.8, M.potdark, 12, 8);

    /* one low lounge chair in an oak frame with a linen seat and a leaning back cushion */
    placed(K, 72, 150, -2.6, 28, 30, function () {
      [1.2, 26.8].forEach(function (x) {
        rbox(x - 1, 0, 25, x + 1, 20, 27, .4, M.oak, 6);
        rbox(x - 1, 0, 4, x + 1, 9, 6, .4, M.oak, 6);
        rbox(x - 1.2, 19.4, 3, x + 1.2, 21, 29.4, .6, M.oak, 6);
        rbox(x - .9, 6.2, 5, x + .9, 8, 26, .3, M.oak, 6);
        tube(function (s) { return [x, 8 + 22 * s, 5 - 6.5 * s]; }, .9, 6, 8, M.oak);
      });
      tube(function (s) { return [lerp(1.2, 26.8, s), 30, -1.5]; }, .9, 8, 8, M.oak);
      rbox(2.2, 7, 5, 25.8, 8.4, 26, .4, M.oak, 6);
      K.soft(2.4, 8.4, 5, 25.6, 13.4, 27.4, 2.2, M.sofa, { crown: .8, seed: 77 });
      K.soft(2.6, 11.8, 1.4, 25.4, 29, 7.2, 2.4, M.sofa, { crown: .3, belly: .8, shear: -.25, seed: 79 });
      K.pillow(14, 20.9, 11.4, 7, 6.6, 2.6, .34, M.cushBeige, .05);
    });

    /* a paper floor lamp at the end of the sofa: a black foot and stem, a tall paper shade */
    (function (x, z) {
      lathe(x, z, [[0, 0], [6, 0], [6, .8], [1, 1.2], [0, 1.2]], 24, M.black);
      tube(function (s) { return [x, 1 + 44 * s, z]; }, .35, 10, 6, M.black);
      var sh = []; for (var k = 0; k <= 24; k++) { var t = k / 24, y = 44 + 22 * t; sh.push([7 * Math.pow(Math.sin(PI * (.06 + .88 * t)), .35) * (1 - .02 * Math.abs(Math.sin(t * PI * 11))), y]); }
      lathe(x, z, sh, 30, M.shade, { step: 1.5 });
      lathe(x, z, [[0, 52], [.8, 52.3], [.8, 57], [0, 57]], 8, M.bulb);
    })(JA.LAMP[0], JA.LAMP[1]);

    /* one olive tree in a clay pot by the window */
    X.olive(16, 22, 80, 5, [[0, 0], [8.5, 0], [9.6, 6], [9, 15], [8.4, 16], [7.8, 16], [7.8, 14.5], [0, 14.5]]);

    /* the low oak console that carries the television, and the open screen of slim oak posts standing on it */
    box(183, 0, 36, 197, 3.5, 110, M.walnut, 8, 'y');
    rbox(181, 3.5, 34, 199, 18, 112, .5, M.oak, 5);
    [60, 86].forEach(function (z) { box(180.9, 5, z - .15, 181.1, 16.5, z + .15, M.walnut, 8); box(198.9, 5, z - .15, 199.1, 16.5, z + .15, M.walnut, 8); });
    rbox(186.2, 18, 66, 190.2, 19, 78, .3, M.black, 4); box(187.7, 19, 70, 188.7, 23.5, 74, M.black, 6);
    rbox(186.4, 23, 50, 188.6, 51, 94, .3, M.black, 6);
    plane([186.35, 24, 51.2], [0, 0, 41.6], [0, 26, 0], M.screen, 8);
    for (var z = 35.6; z < 111; z += 4) box(190.3, 18, z - .7, 191.7, H - 3, z + .7, M.oak, 12, 'yY');
    box(189.4, H - 3, 34, 192.6, H, 112, M.oak, 8, 'Y');
    X.bowl(184.5, 104, 18, 3.6, 2.2, M.ceramic); X.vase(184.6, 40, 18, 7, 1.9, M.potdark);

    /* a long low oak sideboard on the south wall: three sliding doors, two jars, a tray of cups, books and a bowl */
    box(142, 0, 163.5, 194, 4, 174, M.walnut, 8, 'y');
    rbox(140, 4, 161.5, 196, 22, 175.6, .5, M.oak, 5);
    [158.6, 177.3].forEach(function (x) { box(x - .12, 6, 161.4, x + .12, 20, 161.6, M.walnut, 8); });
    X.vase(149, 169, 22, 16, 3.8, M.potdark); X.vase(156, 167.6, 22, 7, 2.3, M.terracotta);
    rbox(160, 22, 164.5, 174, 22.6, 173.5, .3, M.oak, 6);
    [163, 167, 171].forEach(function (x) { lathe(x, 169, [[0, 22.6], [1.3, 22.6], [1.5, 24.8], [0, 24.6]], 12, M.ceramic); });
    box(177, 22, 165, 187, 23.4, 172.5, M.bookD, 6); box(177.6, 23.4, 165.5, 186, 24.3, 172, M.bookB, 6);
    X.bowl(182, 168.6, 24.3, 3.4, 1.8, M.potdark);
    X.vase(191, 170, 22, 9, 2.7, M.ceramic);
    /* a second, smaller olive in a clay pot where the two rooms meet */
    X.olive(210, 166, 66, 23, [[0, 0], [7.4, 0], [8.4, 5], [8, 13], [7.4, 14], [6.8, 14], [6.8, 12.6], [0, 12.6]]);

    /* ---------------- dining ---------------- */
    /* a plank-top oak table on two trestles with a stretcher */
    for (i = 0; i < 4; i++) rbox(T[0] - 44, 28.4, T[1] - 19 + i * 9.5 + .08, T[0] + 44, 30, T[1] - 19 + (i + 1) * 9.5 - .08, .35, M.oak, 6);
    [-30, 30].forEach(function (dx) {
      var x = T[0] + dx;
      rbox(x - 1.6, 25, T[1] - 15, x + 1.6, 28.4, T[1] + 15, .5, M.oak, 6);
      rbox(x - 1.6, 2.6, T[1] - 3, x + 1.6, 25, T[1] + 3, .5, M.oak, 6);
      rbox(x - 1.8, 0, T[1] - 15, x + 1.8, 2.8, T[1] + 15, .6, M.oak, 6);
    });
    rbox(T[0] - 30, 11, T[1] - 1.4, T[0] + 30, 14, T[1] + 1.4, .4, M.oak, 6);
    /* a long bench on the south side */
    rbox(T[0] - 34, 16, 106, T[0] + 34, 17.8, 119, .5, M.oak, 5);
    [-29, 29].forEach(function (dx) { rbox(T[0] + dx - 1.2, 0, 107, T[0] + dx + 1.2, 16, 118, .4, M.oak, 6); });
    rbox(T[0] - 28, 6, 111.8, T[0] + 28, 8, 113.2, .3, M.oak, 6);
    /* spindle-back oak chairs on the north side */
    function spindleChair(x, z, yaw) {
      within(yawAt(K, x, 0, z, yaw), function () {
        K.leg(-7.2, -7, 16.4, -.5, -.7, M.oak); K.leg(7.2, -7, 16.4, .5, -.7, M.oak);
        K.leg(-7.2, 7, 16.4, -.5, .9, M.oak); K.leg(7.2, 7, 16.4, .5, .9, M.oak);
        rbox(-8.6, 15.8, -8.4, 8.6, 17.6, 8.6, .7, M.oak, 4);
        K.soft(-7.4, 17.6, -7.2, 7.4, 18.7, 6.6, .7, M.linen, { crown: .4, seed: x + z });
        tube(function (s) { return [lerp(-7.4, 7.4, s), 6, -6.8]; }, .35, 4, 6, M.oak);
        [-1, 1].forEach(function (k) { tube(function (s) { return [k * 7.5, 6.5, lerp(-6.8, 7.2, s)]; }, .35, 4, 6, M.oak); });
        var top = function (x) { return 9.7 + 1.3 * (1 - (x / 8.4) * (x / 8.4)); };
        [-1, 1].forEach(function (k) { tube(function (s) { return [k * (7.6 + .5 * s), 17.4 + 16.4 * s, 7.4 + 2.2 * s]; }, .55, 6, 8, M.oak); });
        tube(function (s) { var x = lerp(-8.4, 8.4, s); return [x, 33.6, top(x)]; }, .85, 12, 8, M.oak);
        for (var k = 0; k < 5; k++) (function (x) { tube(function (s) { return [x, 17.6 + 15.4 * s, lerp(7.6, top(x), s)]; }, .3, 4, 6, M.oak); })(-5 + 2.5 * k);
      });
    }
    [-30, 0, 30].forEach(function (dx) { spindleChair(T[0] + dx, T[1] - 26, PI); });
    /* the table laid simply: a linen runner, low bowls, a jug of branches */
    box(T[0] - 36, 30, T[1] - 6, T[0] + 36, 30.15, T[1] + 6, M.linen, 8);
    [-30, 0, 30].forEach(function (dx) { X.bowl(T[0] + dx, T[1] - 12, 30, 4.6, 1.6, M.ceramic); X.bowl(T[0] + dx + 6, T[1] - 10, 30, 1.8, 2.2, M.potdark); X.bowl(T[0] + dx, T[1] + 13, 30, 4.6, 1.6, M.ceramic); });
    X.vase(T[0] - 8, T[1], 30.15, 9, 2.6, M.ceramic);
    for (i = 0; i < 4; i++) (function (a) { tube(function (s) { return [T[0] - 8 + Math.cos(a) * 6 * s, 38 + 18 * s, T[1] + Math.sin(a) * 4 * s]; }, .14, 6, 4, M.trunk); })(i * 1.6 + .3);
    K.foliage([[T[0] - 12, 54, T[1] - 2], [T[0] - 4, 56, T[1] + 3]], 4.5, 8, 404, M.olive, M.trunk, 2.6);

    /* ---------------- against the walls ---------------- */
    curtains(K, X, H - 3);
    tube(function (s) { return [lerp(14, 156, s), H - 2.4, 4]; }, .5, 12, 8, M.black);                        // the curtain rod
    [14, 156].forEach(function (x) { K.ellipsoid(x, H - 2.4, 4, 1, 1, 1, M.black, 10, 6); });

    group('atB');
    /* open oak shelving with tea things where the bar was */
    [[8, 9.4], [42.6, 44]].forEach(function (z) { box(326, 0, z[0], 340, 74, z[1], M.oak, 6); });
    [1.5, 18, 34, 50, 66, 72.6].forEach(function (y) { box(326, y, 9.4, 340, y + 1.4, 42.6, M.oak, 6); });
    (function () {
      var r = K.rng(83), Y = [2.9, 19.4, 35.4, 51.4, 67.4];
      Y.forEach(function (y, n) {
        if (n === 2) { K.books(332, y, 11, 'z', 18, 30, 8, 85, [M.bookA, M.bookD, M.bookB], 7, 10); X.vase(333, 36, y, 9, 2.6, M.ceramic); return; }
        for (var z = 13; z < 40; z += 7 + r() * 2) {
          var kind = Math.floor(r() * 4);
          if (kind === 0) X.vase(333, z, y, 6 + r() * 5, 2 + r() * .6, r() < .5 ? M.ceramic : M.potdark);
          else if (kind === 1) { X.bowl(333, z, y, 3, 1.5, M.ceramic); X.bowl(333, z, y + 1.5, 2.8, 1.4, M.ceramic); }
          else if (kind === 2) { lathe(332, z, [[0, y], [1.5, y], [1.6, y + 2.6], [0, y + 2.4]], 12, M.ceramic); lathe(334.5, z + 2, [[0, y], [1.5, y], [1.6, y + 2.6], [0, y + 2.4]], 12, M.potdark); }
          else { K.ellipsoid(333, y + 3, z, 3.2, 3, 3.2, M.potdark, 16, 10); tube(function (s) { return [333 - 3 - 2 * s, y + 3 + 2 * s, z]; }, .35, 4, 6, M.potdark); tube(function (s) { var a = PI * s; return [333 + 3 + 1.4 * Math.sin(a), y + 3 + 2.2 * Math.cos(a) - .2, z]; }, .25, 8, 6, M.potdark); }
        }
      });
    })();
    /* the low oak sideboard under the ink circle: three sliding doors, a tray of cups, a jar with a sprig.
       It and the tall vase are `furn`, not `atB`: they stay when wall B is cut away, so their shadows are not left bare */
    group('furn');
    box(324, 0, 54, 338, 4, 106, M.walnut, 8, 'y');
    rbox(322, 4, 52, 340, 24, 108, .5, M.oak, 5);
    [70.6, 89.3].forEach(function (z) { box(321.9, 6, z - .12, 322.1, 22, z + .12, M.walnut, 8); });
    rbox(326, 24, 60, 336, 24.6, 76, .3, M.oak, 6);
    [64, 68, 72].forEach(function (z) { lathe(331, z, [[0, 24.6], [1.3, 24.6], [1.5, 26.8], [0, 26.6]], 12, M.ceramic); });
    X.vase(331, 98, 24, 12, 3, M.potdark);
    K.foliage([[331, 41, 98], [329, 44, 100]], 4, 6, 408, M.olive, M.trunk, 2.4);
    /* a tall vase with a single branch by the kitchen opening */
    X.vase(330, 132, 0, 30, 5.2, M.potdark);
    (function () {
      var p0 = [330, 28, 132], p1 = [322, 74, 125], mid = function (s) { return [lerp(p0[0], p1[0], s) + 3 * Math.sin(s * PI), lerp(p0[1], p1[1], s), lerp(p0[2], p1[2], s)]; };
      tube(mid, function (s) { return .55 - .35 * s; }, 12, 6, M.trunk);
      var tips = [];
      [.35, .55, .75, .9].forEach(function (k, n) {
        var b = mid(k), a = n * 2.1 + .4, e = [b[0] + Math.cos(a) * 9, b[1] + 6, b[2] + Math.sin(a) * 9];
        tube(function (s) { return [lerp(b[0], e[0], s), lerp(b[1], e[1], s), lerp(b[2], e[2], s)]; }, .2, 4, 4, M.trunk);
        tips.push(e);
      });
      tips.push(p1);
      K.foliage(tips, 5, 14, 412, M.olive, M.trunk, 2.8);
    })();

    /* a long low oak ledge on the south wall of the dining end: stacked bowls, two jars (they stay when wall C is cut away) */
    rbox(232, 13, 163, 304, 15, 175, .4, M.oak, 5);
    [236, 268, 300].forEach(function (x) { rbox(x - 1.4, 0, 164, x + 1.4, 13, 174, .3, M.oak, 6); });
    X.vase(246, 169, 15, 16, 3.6, M.potdark); X.vase(254, 169.5, 15, 10, 2.8, M.ceramic);
    X.bowl(284, 169, 15, 4.6, 1.8, M.ceramic); X.bowl(284, 169, 16.8, 3.8, 1.6, M.ceramic); X.bowl(294, 169, 15, 2.6, 2, M.potdark);
    group('atC');
    K.soft(222, 0, 160, 238, 4.5, 174, 1.8, M.cushBeige, { crown: .8, seed: 91 });   // the floor cushion goes with the wall

    group('atD');
    box(.5, 0, .5, 1, .5, 1, M.oak, 4);

    /* ---------------- ceiling: flat and plain on four oak beams, a few small downlights, paper lanterns ---------------- */
    group('ceil');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.ceilp, 6);
    JA.BEAMS.forEach(function (x) { box(x - 3, H - 8, 0, x + 3, H, L, M.oak, 6, 'zZY'); });
    JA.DOWN.forEach(function (p) { X.downlight(p[0], p[1], H, 1.1); });
    /* a paper lantern: a soft ellipsoid with faint ribs, a black cap, on a cord */
    function lantern(x, y, z, r, ry) {
      var pr = []; for (var k = 0; k <= 26; k++) { var t = k / 26, yy = y - ry + 2 * ry * t, q = Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))); pr.push([Math.max(.01, r * q * (1 - .018 * Math.abs(Math.sin(t * PI * 13)))), yy]); }
      pr[0][0] = 0; pr[pr.length - 1][0] = 0;
      lathe(x, z, pr, 32, M.shade, { step: 1.2 });
      lathe(x, z, [[0, y + ry + .8], [1.6, y + ry + .6], [1.6, y + ry - .3], [0, y + ry - .3]], 12, M.black);
      tube(function (s) { return [x, lerp(H, y + ry + .8, s), z]; }, .12, 6, 4, M.black);
      lathe(x, z, [[0, y - 1.5], [.9, y - 1.2], [.9, y + 1.5], [0, y + 1.8]], 8, M.bulb);
    }
    JA.LANTERNS.forEach(function (l) { lantern(T[0] + (l[0] - 266), l[1], T[1], l[2], l[3]); });
    lantern(JA.BIG[0], JA.BIG[1], JA.BIG[2], JA.BIG[3], JA.BIG[4]);
  }

  /* ================= Panelled classic: painted panelling, a marble fireplace, a coffered ceiling, brass chandeliers ================= */
  var CL = { TABLE: [264, 88], CHAND: [[72, 88, 82], [264, 88, 76]], FIRE: 88, PORTAL: [[26, 38], [100, 112]],
    LAMPS: [[21, 45], [21, 135]], PIC_B: [58, 42, 98, 95], GALLERY: [[47, 46], [75, 46], [47, 74], [75, 74]] };
  /* timber blocks a long and b wide laid in herringbone at 45 degrees, inside a border of boards `B` wide */
  function herringbone(K, a, b, seed, B) {
    var r = K.rng(seed), M = K.M, k = a / b, c = Math.SQRT1_2;
    var toW = function (u, v) { return [Math.max(B, Math.min(W - B, (u - v) * c * b + W / 2)), Math.max(B, Math.min(L - B, (u + v) * c * b))]; };
    var inside = function (u, v) { var x = (u - v) * c * b + W / 2, z = (u + v) * c * b; return x > B - 1 && x < W - B + 1 && z > B - 1 && z < L - B + 1; };
    function block(u0, v0, du, dv, m) {
      if (!inside(u0, v0) && !inside(u0 + du, v0) && !inside(u0, v0 + dv) && !inside(u0 + du, v0 + dv)) return;
      K.surf(K.range(Math.max(1, Math.round(du))), K.range(Math.max(1, Math.round(dv))), function (s, t) { var p = toW(u0 + du * s, v0 + dv * t); return [p[0], 0, p[1]]; }, m, { n: function () { return [0, 1, 0]; } });
    }
    var tone = function (a) { return r() < .2 ? M.boardC : a; };      // one way of the weave a shade lighter than the other, the odd darker block
    for (var m = -9; m <= 9; m++) for (var n = -30; n <= 60; n++) {
      block(n + m * k, n - m * k, k, 1, tone(M.boardA));
      block(n + m * k, n + 1 - m * k, 1, k, tone(M.boardB));
    }
    K.plane([0, 0, B], [W, 0, 0], [0, 0, -B], M.boardC, 4); K.plane([0, 0, L], [W, 0, 0], [0, 0, -B], M.boardC, 4);
    K.plane([0, 0, L - B], [B, 0, 0], [0, 0, 2 * B - L], M.boardC, 4); K.plane([W - B, 0, L - B], [B, 0, 0], [0, 0, 2 * B - L], M.boardC, 4);
  }

  function makeClassic(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, run = K.run, along = K.along,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval, rect = K.rect;
    var X = kit(K), T = CL.TABLE, FC = CL.FIRE, i;
    var OGEE = [[0, 0], [0, .35], [.35, .7], [.9, .85], [1.3, .5], [1.6, 0]];
    var ARCH = [[0, 0], [0, .9], [.5, 1.2], [1.2, 1.2], [1.6, .8], [3.4, .6], [3.8, 0]];               // an architrave, from the opening outwards
    var CORNICE = [[106.4, 0], [107, 1.1], [108.4, 1.3], [108.4, 2.2], [111, 2.4], [112.4, 3.6], [114.6, 4.8], [115.6, 4.8], [116, 6], [120, 6.2]];
    var DADO = [[31, 0], [31.4, .9], [32.6, 1.1], [33.6, .7], [34, 0]];
    var TURNED = function (h) { return [[0, 0], [.9, 0], [1.1, h * .1], [.8, h * .27], [1.25, h * .5], [1.1, h * .73], [1.5, h * .9], [1.5, h], [0, h]]; };
    var face = function (o, Xd, Zd, fn) { within(frameOf(o, Xd, [0, 1, 0], Zd), fn); };

    /* ---------------- walls: panels in two tiers under a dado rail and a stepped cornice ---------------- */
    function panels(spans, top) {
      spans.forEach(function (sp) { run(rect(sp[0], 9, sp[1], 26), OGEE, M.trim, 0, false, 6); run(rect(sp[0], 38, sp[1], top || 100), OGEE, M.trim, 0, false, 6); });
    }
    function rails(len, gaps) {                        // dado and cornice along a wall, broken where an opening comes up through the dado
      var u = 0;
      gaps.forEach(function (g) { if (g[0] > u) along(u, g[0], DADO, M.trim, 4); u = g[1]; });
      if (u < len) along(u, len, DADO, M.trim, 4);
      along(0, len, CORNICE, M.trim, 4);
    }
    function architrave(u0, u1, top) { run([[u0, 0], [u0, top], [u1, top], [u1, 0]], ARCH, M.trim, 0, true, 6); }
    function doorPanels(u0, u1) { run(rect(u0 + 5, 8, u1 - 5, 38), OGEE, M.trim, .55, false, 6); run(rect(u0 + 5, 44, u1 - 5, 78), OGEE, M.trim, .55, false, 6); }
    function picLight(u0, u1, y, d) {                  // a brass picture light: a bar on a short arm, lit underneath
      tube(function (s) { return [lerp(u0, u1, s), y, d]; }, .9, 8, 10, M.brass);
      tube(function (s) { return [(u0 + u1) / 2, y + 1 - 2.6 * s, d * (1 - s)]; }, .35, 4, 6, M.brass);
      rbox((u0 + u1) / 2 - 1.4, y - 2.6, 0, (u0 + u1) / 2 + 1.4, y - 1, .8, .3, M.brass, 4);
      plane([u0 + .5, y - .85, d + .4], [u1 - u0 - 1, 0, 0], [0, 0, -1.2], M.strip, 6);
    }
    var DETAIL = {
      A: function () {
        shellA(K, X, M.paint, M.trim, 7);
        SH.DOORS_A.forEach(function (d) { architrave(d[0], d[1], 84); doorPanels(d[0], d[1]); });
        architrave(SH.WIN[0], SH.WIN[2], SH.WIN[3]);
        rails(W, [[SH.WIN[0] - 4, SH.WIN[2] + 4], [204, 248], [292, 336]]);
        panels([[4, 24], [148, 174], [178, 202], [251, 289]]);
      },
      B: function () {                                 // the landscape over the console, between the two glazed cabinets
        shellB(K, X, M.paint, M.trim, 7);
        architrave(SH.KITCHEN[0], SH.KITCHEN[2], SH.KITCHEN[3]);
        rails(L, [[142, 176]]);
        panels([[50, 106]], 102);
        var P = CL.PIC_B; X.picture('hills', P[0], P[1], P[2], P[3], 1.6, 2.2, M.brass, M.linen);
        picLight(P[0] + 8, P[2] - 8, P[3] + 3.5, 5);
      },
      C: function () {                                 // a gallery of four botanical prints over the dining end
        shellC(K, X, M.paint, M.trim, 7);
        SH.DOORS_C.forEach(function (d) { architrave(d[0], d[1], 84); doorPanels(d[0], d[1]); });
        rails(W, [[200, 244], [280, 324]]);
        panels([[4, 38], [42, 102], [106, 150], [154, 196], [248, 276]], 102);
        ['botA', 'botB', 'botC', 'botD'].forEach(function (n, k) { var g = CL.GALLERY[k]; X.picture(n, g[0], g[1], g[0] + 22, g[1] + 22, .9, 1.4, M.brass, M.linen); });
        picLight(56, 88, 99.5, 5);
      },
      D: function () {                                 // the marble fireplace with an arched mirror over it
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(0, FC - 28, M.trim, 7); X.skirting(FC + 28, L, M.trim, 7);
        rails(L, [[FC - 31, FC + 31]]);
        panels([[4, 54], [122, 172]]);
        /* the surround: two pilasters, a frieze, a moulded shelf; the firebox, its basket and logs */
        rbox(FC - 28, 0, 0, FC - 20, 40, 7, .4, M.stone, 5); rbox(FC + 20, 0, 0, FC + 28, 40, 7, .4, M.stone, 5);
        rbox(FC - 28, 32.5, 0, FC + 28, 41, 6.6, .4, M.stone, 5);
        rbox(FC - 31, 42.2, 0, FC + 31, 44.6, 9.6, .6, M.stone, 5);
        along(FC - 29.5, FC + 29.5, [[41, 6.6], [41.3, 7.6], [41.9, 8.4], [42.2, 8.4]], M.stone, 4);
        run(rect(FC - 15, 34.4, FC + 15, 39.4), OGEE, M.stone, 6.6, false, 6);
        plane([FC - 20, 0, .3], [40, 0, 0], [0, 32.5, 0], M.potdark, 4);
        plane([FC - 20, 32.5, .3], [40, 0, 0], [0, 0, 6.3], M.potdark, 4);
        box(FC - 12, 0, 2, FC + 12, 3, 6, M.black, 6); [-10, 10].forEach(function (k) { tube(function (s) { return [FC + k, 3 + 6 * s, 6.5]; }, .5, 3, 6, M.black); K.ellipsoid(FC + k, 9.6, 6.5, 1, 1, 1, M.brass, 10, 6); });
        [[-6, 4.2], [3, 4.6], [-1, 5.2]].forEach(function (l, n) { tube(function (s) { return [FC - 9 + 18 * s, l[1] + n * 1.4, 3.6 + n * .4]; }, 1.5, 6, 8, M.trunk); });
        /* the arched mirror in a slim brass frame */
        var R = 16.4, SP = 83;
        var top = function (u) { var d = u - FC; return SP + Math.sqrt(Math.max(0, R * R - d * d)); };
        surf(range(24), range(10), function (s, t) { var u = FC - R + 2 * R * s; return [u, lerp(52.6, top(u), t), 1]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
        tube(function (s) {
          var L1 = SP - 52, L2 = PI * R, tot = 2 * L1 + L2 + 2 * R, d = s * tot;
          if (d < L1) return [FC - R, 52 + d, 1.2];
          if (d < L1 + L2) { var a = PI - (d - L1) / R; return [FC + R * Math.cos(a), SP + R * Math.sin(a), 1.2]; }
          if (d < 2 * L1 + L2) return [FC + R, SP - (d - L1 - L2), 1.2];
          return [FC + R - (d - 2 * L1 - L2), 52, 1.2];
        }, .7, 96, 8, M.brass);
        /* on the mantel: a clock between a pair of urns and candlesticks */
        rbox(FC - 4.5, 44.6, 3, FC + 4.5, 54, 6.6, 1, M.brass, 4);
        surf(range(20), [0, 1], function (s, t) { var a = s * 2 * PI; return [FC + 2.9 * t * Math.cos(a), 49.6 + 2.9 * t * Math.sin(a), 6.65]; }, M.pale, { n: function () { return [0, 0, 1]; } });
        [-1, 1].forEach(function (k) {
          lathe(FC + k * 22, 5, [[0, 44.6], [1.8, 44.6], [1.8, 45.4], [.9, 46.2], [1, 47.4], [3, 50], [3.4, 53], [2.4, 55.4], [1.6, 56], [2.2, 56.6], [0, 57]], 18, M.ceramic);
          lathe(FC + k * 13, 5, [[0, 44.6], [1.5, 44.6], [1.5, 45.2], [.5, 46], [.45, 52], [1, 53], [.6, 53.4], [0, 53.4]], 12, M.brass);
          lathe(FC + k * 13, 5, [[0, 53.4], [.45, 53.4], [.45, 58], [0, 58]], 8, M.pale);
        });
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: walnut herringbone inside a border ---------------- */
    group('floor');
    herringbone(K, 18, 4.5, 23, 7);

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* rugs: a faded traditional rug with a small all-over repeat under the seating, a plainer bordered one under the table */
    function rug(name, r, edge) {
      plane([r[0], .5, r[3]], [r[2] - r[0], 0, 0], [0, 0, r[1] - r[3]], M.tex, 4, ATLAS.uv(name));
      box(r[0], 0, r[1], r[2], .5, r[3], edge, 8, 'yY');
    }
    rug('rugP', [24, 46, 124, 134], M.bookInk);
    rug('rugCD', [212, 48, 316, 128], M.walnut);

    /* two roll-arm sofas facing each other across the table, on turned legs */
    function rollSofa(f, len, depth, seed) {
      within(f, function () {
        [[4, 4], [len - 4, 4], [4, depth - 4], [len - 4, depth - 4]].forEach(function (p) { lathe(p[0], p[1], TURNED(6), 12, M.walnut); });
        rbox(0, 6, 0, len, 15, depth, 1.4, M.sofa, 6);
        rbox(6, 14, 0, len - 6, 31, 8, 2.6, M.sofa, 6);
        [0, 1].forEach(function (e) {
          var x0 = e ? len - 7 : 0, xc = e ? len - 2.6 : 2.6;
          rbox(x0, 6, 0, x0 + 7, 21, depth, 1.8, M.sofa, 5);
          tube(function (s) { return [xc, 22, lerp(.8, depth - .4, s)]; }, 3.8, 10, 16, M.sofa);
          K.ellipsoid(xc, 22, depth - .4, 3.8, 3.8, 1, M.sofa, 16, 8);
        });
        var w = (len - 14) / 2;
        for (var k = 0; k < 2; k++) {
          K.soft(7 + k * w + .3, 14.2, 7.6, 7 + (k + 1) * w - .3, 19.6, depth - .3, 2.2, M.sofa, { crown: 1, seed: seed + k });
          K.soft(7 + k * w + .6, 18.4, 5.6, 7 + (k + 1) * w - .6, 31.6, 12, 3, M.sofa, { crown: .6, belly: 1, shear: -.12, seed: seed + k + 5 });
        }
      });
    }
    rollSofa(frameOf([30, 0, 28], [1, 0, 0], [0, 1, 0], [0, 0, 1]), 76, 34, 41);
    rollSofa(frameOf([106, 0, 152], [-1, 0, 0], [0, 1, 0], [0, 0, -1]), 76, 34, 51);
    X.cush(46, 28.6, 45.6, 'S', 8.4, 8, 3.2, M.accent, .06); X.cush(90, 28.6, 45.6, 'S', 8.4, 8, 3.2, M.cushBeige, -.06);
    X.cush(90, 28.6, 134.4, 'N', 8.4, 8, 3.2, M.accent, .06); X.cush(46, 28.6, 134.4, 'N', 8.4, 8, 3.2, M.cushBeige, -.06);

    /* the coffee table: a stone top on a brass frame with a walnut shelf, books and a bowl on it, books on its shelf */
    (function (x0, z0, x1, z1, h) {
      [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (p) { tube(function (s) { return [p[0], h * (1 - s), p[1]]; }, .5, 4, 8, M.brass); });
      [[h - .4, 1], [4, .8]].forEach(function (y) {
        tube(function (s) { return [lerp(x0, x1, s), y[0], z0]; }, .45 * y[1], 6, 8, M.brass); tube(function (s) { return [lerp(x0, x1, s), y[0], z1]; }, .45 * y[1], 6, 8, M.brass);
        tube(function (s) { return [x0, y[0], lerp(z0, z1, s)]; }, .45 * y[1], 4, 8, M.brass); tube(function (s) { return [x1, y[0], lerp(z0, z1, s)]; }, .45 * y[1], 4, 8, M.brass);
      });
      rbox(x0 - 1.2, h - .6, z0 - 1.2, x1 + 1.2, h + .6, z1 + 1.2, .4, M.stone, 5);
      box(x0, 4.2, z0, x1, 4.8, z1, M.walnut, 8);
      box(x0 + 4, 4.8, z0 + 3, x0 + 14, 6.4, z0 + 11, M.bookC, 6); box(x0 + 4.5, 6.4, z0 + 3.5, x0 + 13.5, 7.4, z0 + 10.5, M.bookA, 6);
      box(x0 + 22, h + .6, z0 + 6, x0 + 31, h + 1.8, z0 + 14, M.bookInk, 6); box(x0 + 22.5, h + 1.8, z0 + 6.5, x0 + 30, h + 2.6, z0 + 13.5, M.bookD, 6);
      lathe(x0 + 10, z0 + 10, [[0, h + .6], [2, h + .6], [4.6, h + 2.6], [4.8, h + 3.2], [4.4, h + 3.2], [0, h + 1.2]], 20, M.brass);
    })(50, 80, 92, 100, 16.6);

    /* two wing chairs at the open end, turned in to the fireplace */
    function wingChair() {
      var w = 31, d = 32;
      [[4, d - 4], [w - 4, d - 4]].forEach(function (p) { lathe(p[0], p[1], TURNED(7), 12, M.walnut); });
      [[4, 4], [w - 4, 4]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [.8, 0], [1.1, 7], [0, 7]], 10, M.walnut); });
      rbox(1, 7, 1, w - 1, 16, d - 1, 1.4, M.accent, 5);
      [0, 1].forEach(function (e) {
        var x0 = e ? w - 5 : 0, xc = e ? w - 2.2 : 2.2;
        rbox(x0, 7, 6, x0 + 5, 24, d - .5, 1.8, M.accent, 5);
        tube(function (s) { return [xc, 24.4, lerp(7, d - .4, s)]; }, 2.6, 8, 12, M.accent);
        K.ellipsoid(xc, 24.4, d - .4, 2.6, 2.6, .8, M.accent, 12, 6);
        K.soft(x0, 22, 0, x0 + 5, 41, 13, 2, M.accent, { crown: 1.6, seed: 61 + e });
      });
      K.soft(3, 13, 0, w - 3, 44, 6.6, 2.4, M.accent, { crown: 2, seed: 63 });
      K.soft(5, 15.6, 6.4, w - 5, 20.4, d - .2, 2, M.accent, { crown: .9, seed: 64 });
      K.soft(5.4, 19, 5, w - 5.4, 34, 10, 2.6, M.accent, { crown: .5, belly: .8, shear: -.1, seed: 65 });
    }
    placed(K, 148, 60, -1.2, 31, 32, wingChair);
    placed(K, 148, 106, -1.78, 31, 32, wingChair);

    /* side tables at the sofa ends, each with a lamp: a ceramic urn under a pleated shade */
    CL.LAMPS.forEach(function (p) {
      oval(p[0], p[1], 9, 9, 23, 24.4, M.walnut, { round: .5 });
      lathe(p[0], p[1], [[0, 0], [6, 0], [6, 1.2], [2, 2.4], [1.4, 4], [1.1, 18], [2, 21], [2.4, 23], [0, 23]], 16, M.walnut);
      lathe(p[0], p[1], [[0, 24.4], [2.4, 24.4], [2.6, 25.4], [4.2, 29], [4.4, 33], [2.4, 37], [1, 38], [0, 38.4]], 20, M.ceramic);
      lathe(p[0], p[1], [[0, 38.4], [.4, 38.4], [.4, 43], [0, 43]], 6, M.brass);
      lathe(p[0], p[1], [[8, 39.5], [5.4, 49]], 48, M.shade, { step: 1.5, wave: function (th) { return 1 + .035 * Math.abs(Math.cos(th * 18)); } });
      lathe(p[0], p[1], [[0, 41], [1, 41.4], [1, 45], [0, 45]], 8, M.bulbLow);          // kept low at night
    });

    /* the portal between the two rooms: two slim panelled piers on plinth blocks, each with a moulded capital, under a panelled
       header; a low bookcase each side */
    var PX0 = 186.5, PX1 = 195.5, PTOP = 96;
    [[27, 36], [102, 111]].forEach(function (z) {
      rbox(PX0 - 1.2, 0, z[0] - 1.2, PX1 + 1.2, 9, z[1] + 1.2, .4, M.trim, 5);
      rbox(PX0 - .6, 9, z[0] - .6, PX1 + .6, 10.4, z[1] + .6, .5, M.trim, 5);
      box(PX0, 10.4, z[0], PX1, PTOP - 4.6, z[1], M.trim, 8, 'yY');
      rbox(PX0 - .5, PTOP - 7.4, z[0] - .5, PX1 + .5, PTOP - 6.2, z[1] + .5, .5, M.trim, 5);       // the necking
      rbox(PX0 - 1, PTOP - 4.6, z[0] - 1, PX1 + 1, PTOP - 2.6, z[1] + 1, .8, M.trim, 5);           // the capital, in two steps
      rbox(PX0 - 1.8, PTOP - 2.6, z[0] - 1.8, PX1 + 1.8, PTOP, z[1] + 1.8, .4, M.trim, 5);
      face([PX0, 0, 0], [0, 0, 1], [-1, 0, 0], function () { run(rect(z[0] + 1.8, 14, z[1] - 1.8, PTOP - 11), OGEE, M.trim, 0, false, 6); });
      face([PX1, 0, 0], [0, 0, -1], [1, 0, 0], function () { run(rect(-z[1] + 1.8, 14, -z[0] - 1.8, PTOP - 11), OGEE, M.trim, 0, false, 6); });
      face([0, 0, z[0]], [-1, 0, 0], [0, 0, -1], function () { run(rect(-PX1 + 1.8, 14, -PX0 - 1.8, PTOP - 11), OGEE, M.trim, 0, false, 6); });
      face([0, 0, z[1]], [1, 0, 0], [0, 0, 1], function () { run(rect(PX0 + 1.8, 14, PX1 - 1.8, PTOP - 11), OGEE, M.trim, 0, false, 6); });
    });
    box(PX0, PTOP, 25.2, PX1, H, 112.8, M.trim, 8, 'Y');
    face([PX0, 0, 0], [0, 0, 1], [-1, 0, 0], function () { run(rect(40, PTOP + 3, 98, PTOP + 10), OGEE, M.trim, 0, false, 6); });
    face([PX1, 0, 0], [0, 0, -1], [1, 0, 0], function () { run(rect(-98, PTOP + 3, -40, PTOP + 10), OGEE, M.trim, 0, false, 6); });
    function bookcase(z0, z1, seed) {
      box(184, 0, z0, 198, 3, z1, M.trim, 8, 'y');
      box(184, 3, z0, 198, 40, z0 + 1.4, M.trim, 8); box(184, 3, z1 - 1.4, 198, 40, z1, M.trim, 8);
      rbox(183.4, 39, z0 - .6, 198.6, 41, z1 + .6, .4, M.trim, 5);
      box(190.6, 3, z0 + 1.4, 191.4, 39, z1 - 1.4, M.trim, 8);
      box(184, 20, z0 + 1.4, 198, 21.2, z1 - 1.4, M.trim, 8);
      [3, 21.2].forEach(function (y, n) {
        within(frameOf([190.6, 0, z1 - 1.4], [-1, 0, 0], [0, 1, 0], [0, 0, -1]), function () { K.books(0, y, 0, 'z', z1 - z0 - 3, 40, 6.4, seed + n, [M.bookA, M.bookB, M.bookC, M.bookD], 10, 14); });
        K.books(191.4, y, z0 + 1.4, 'z', z1 - z0 - 3, 40, 6.4, seed + 7 + n, [M.bookA, M.bookB, M.bookC, M.bookD], 10, 14);
      });
      lathe(191, (z0 + z1) / 2, [[0, 41], [2, 41], [2.2, 42], [1.2, 43], [1.4, 44.4], [3.6, 47.4], [4, 51], [2.8, 54], [1.8, 54.6], [2.4, 55.2], [0, 55.6]], 18, M.ceramic);
    }
    bookcase(10, 24, 141); bookcase(128, 164, 151);

    /* two palms in dark pots */
    X.palm(14, 16, 3); X.palm(14, 162, 8);

    /* ---------------- dining ---------------- */
    /* an oval table on two turned pedestals with splayed feet */
    oval(T[0], T[1], 40, 22, 28.8, 30.2, M.walnut, { round: .6 });
    oval(T[0], T[1], 37, 19.6, 25.8, 28.8, M.walnut, { round: .3, bottom: false });
    [-14, 14].forEach(function (dx) {
      var x = T[0] + dx;
      lathe(x, T[1], [[0, 4], [3.2, 4], [3.6, 6], [2.2, 9], [2.4, 14], [3.2, 18], [2.2, 22], [2.8, 25.8], [0, 25.8]], 18, M.walnut);
      for (var k = 0; k < 4; k++) (function (a) {
        tube(function (s) { return [x + Math.cos(a) * (2.6 + 10 * s), 6 - 5 * Math.sin(s * PI * .5), T[1] + Math.sin(a) * (2.6 + 10 * s)]; }, function (s) { return 1.3 - .6 * s; }, 8, 8, M.walnut);
        lathe(x + Math.cos(a) * 12.6, T[1] + Math.sin(a) * 12.6, [[0, 0], [.9, 0], [.9, 1.4], [0, 1.4]], 8, M.brass);
      })(PI / 4 + k * PI / 2);
    });
    /* six upholstered high-back chairs */
    function highChair(x, z, yaw, seed) {
      within(yawAt(K, x, 0, z, yaw), function () {
        lathe(-7.8, -7.2, TURNED(16), 12, M.walnut); lathe(7.8, -7.2, TURNED(16), 12, M.walnut);
        K.leg(-7.8, 7.2, 16, -.3, 1.4, M.walnut); K.leg(7.8, 7.2, 16, .3, 1.4, M.walnut);
        K.soft(-9.4, 15.6, -9, 9.4, 20, 8.8, 2, M.linen, { crown: 1.1, seed: seed });
        K.soft(-9, 18.6, 6.8, 9, 42, 9.8, 2.2, M.linen, { crown: 1.6, shear: .08, seed: seed + 3 });
      });
    }
    [-24, 0, 24].forEach(function (dx, n) { highChair(T[0] + dx, T[1] - 29, PI, 70 + n); highChair(T[0] + dx, T[1] + 29, 0, 74 + n); });
    /* the table: a pair of candlesticks and a low bowl */
    [-10, 10].forEach(function (dx) { lathe(T[0] + dx, T[1], [[0, 30.2], [1.8, 30.2], [1.8, 31], [.6, 32], [.5, 38], [1.2, 39], [.7, 39.4], [0, 39.4]], 12, M.brass); lathe(T[0] + dx, T[1], [[0, 39.4], [.5, 39.4], [.5, 45], [0, 45]], 8, M.pale); });
    lathe(T[0], T[1], [[0, 30.2], [2.2, 30.2], [5.6, 32.6], [6, 34], [5.4, 34], [0, 31.4]], 22, M.ceramic);

    /* ---------------- against the walls ---------------- */
    curtains(K, X, 104);
    tube(function (s) { return [lerp(12, 158, s), 105.6, 4.4]; }, .7, 16, 8, M.brass);
    [12, 158].forEach(function (x) { K.ellipsoid(x, 105.6, 4.4, 1.6, 1.6, 1.6, M.brass, 12, 8); });

    group('atB');
    /* two glazed display cabinets where the bar was, with brass handles and lit shelves of china */
    function vitrine(z0, z1, seed) {
      var x0 = 324, top = 86, zm = (z0 + z1) / 2, r = K.rng(seed);
      box(x0 + 1, 0, z0 + 1, W, 4, z1 - 1, M.trim, 8, 'y');
      rbox(x0, 4, z0, W, 31, z1, .4, M.trim, 5);
      face([x0, 0, 0], [0, 0, 1], [-1, 0, 0], function () { run(rect(z0 + 2.4, 7, zm - 1.2, 28), OGEE, M.trim, 0, false, 6); run(rect(zm + 1.2, 7, z1 - 2.4, 28), OGEE, M.trim, 0, false, 6); });
      box(x0, 31, z0, W, top, z0 + 1.6, M.trim, 8); box(x0, 31, z1 - 1.6, W, top, z1, M.trim, 8);
      plane([W - .5, 31, z0], [0, top - 31, 0], [0, 0, z1 - z0], M.trim, 6);
      box(x0, top - 1.6, z0, W, top, z1, M.trim, 8);
      rbox(x0 - 1.4, top, z0 - 1.4, W, top + 2, z1 + 1.4, .5, M.trim, 5); rbox(x0 - .7, top + 2, z0 - .7, W, top + 3.6, z1 + .7, .4, M.trim, 5);
      /* the glazing bars of the two doors, no glass to hide what is inside */
      [[z0 + 1.6, z0 + 2.6], [zm - .6, zm + .6], [z1 - 2.6, z1 - 1.6]].forEach(function (z) { box(x0, 31, z[0], x0 + 1, top - 1.6, z[1], M.trim, 8); });
      [(z0 + zm) / 2, (zm + z1) / 2].forEach(function (z) { box(x0, 31, z - .2, x0 + .7, top - 1.6, z + .2, M.trim, 8); });
      [31.6, 49, 67].forEach(function (y) { box(x0, y, z0 + 1.6, x0 + 1, y + .9, z1 - 1.6, M.trim, 8); });
      [zm - 3, zm + 3].forEach(function (z) { tube(function (s) { return [x0 - .8, 42 + 6 * s, z]; }, .3, 4, 6, M.brass); });
      [[zm - 3, 20], [zm + 3, 20]].forEach(function (p) { K.ellipsoid(x0 - .6, p[1], p[0], .7, .7, .7, M.brass, 8, 6); });
      [48, 66].forEach(function (y) { box(x0 + 2, y, z0 + 1.6, W - .5, y + .8, z1 - 1.6, M.trim, 8); });
      plane([x0 + 2.5, top - 1.65, z0 + 2.5], [0, 0, z1 - z0 - 5], [6, 0, 0], M.strip, 6);
      [31, 48.8, 66.8].forEach(function (y, n) {
        for (var z = z0 + 5; z < z1 - 4; z += 6 + r() * 3) {
          if (r() < .4) within(frameOf([337, y, z], [0, 0, 1], [-.22, .97, 0], [-.97, -.22, 0]), function () { lathe(0, 0, [[0, -.2], [4.4, -.1], [4.8, .5], [0, .5]], 22, M.ceramic); });
          else X.vase(333, z, y, 6 + r() * 7, 2 + r() * .8, r() < .7 ? M.ceramic : M.brass);
        }
      });
    }
    vitrine(8, 46, 91); vitrine(110, 142, 92);
    /* the console under the landscape: a stone top on a painted apron and tapered brass legs */
    (function (z0, z1) {
      rbox(325, 31, z0, W, 32.6, z1, .4, M.stone, 5);
      box(327, 27, z0 + 1.2, W, 31, z1 - 1.2, M.trim, 8);
      face([327, 0, 0], [0, 0, 1], [-1, 0, 0], function () { run(rect(z0 + 4, 27.6, z1 - 4, 30.4), [[0, 0], [0, .3], [.4, .4], [.8, 0]], M.brass, 0, false, 6); });
      [[328.5, z0 + 2.6], [328.5, z1 - 2.6], [338, z0 + 2.6], [338, z1 - 2.6]].forEach(function (p) { lathe(p[0], p[1], [[0, 0], [.6, 0], [1.1, 27], [0, 27]], 10, M.brass); });
      [z0 + 6, z1 - 6].forEach(function (z) { lathe(333, z, [[0, 32.6], [1.8, 32.6], [1.8, 33.4], [.6, 34.4], [.5, 42], [1.2, 43], [.7, 43.4], [0, 43.4]], 12, M.brass); lathe(333, z, [[0, 43.4], [.5, 43.4], [.5, 49], [0, 49]], 8, M.pale); });
      X.bowl(333, (z0 + z1) / 2 - 6, 32.6, 5, 2.6, M.ceramic);
      box(330, 32.6, (z0 + z1) / 2 + 4, 338, 34, (z0 + z1) / 2 + 14, M.bookInk, 6); box(330.5, 34, (z0 + z1) / 2 + 4.5, 337.5, 34.8, (z0 + z1) / 2 + 13, M.bookA, 6);
    })(54, 102);

    group('atC');
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.trim, 4);
    group('atD');
    /* the stone hearth in front of the fireplace */
    rbox(0, 0, 176 - FC - 32, 18, .8, 176 - FC + 32, .3, M.stone, 5);

    /* ---------------- ceiling: a coffered grid over each room, a rose at each chandelier ---------------- */
    group('ceil');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.ceilp, 6);
    var down = function (y) { return frameOf([0, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); };
    var COVE = [[0, 2.2], [.25, 1.3], [.7, .7], [1.3, .3], [2.2, 0]];
    function coffers(xs, zs) {                         // beams on the x lines run the full depth; those on the z lines run between them
      var bw = 5, half = function (v, lo, hi) { return [Math.max(lo, v - bw / 2), Math.min(hi, v + bw / 2)]; };
      xs.forEach(function (x) { var b = half(x, xs[0], xs[xs.length - 1]); box(b[0], H - 6, 0, b[1], H, L, M.ceilp, 6, 'Y'); });
      for (var a = 0; a < xs.length - 1; a++) {
        var x0 = half(xs[a], xs[0], xs[xs.length - 1])[1], x1 = half(xs[a + 1], xs[0], xs[xs.length - 1])[0];
        zs.forEach(function (z) { var b = half(z, 0, L); box(x0, H - 6, b[0], x1, H, b[1], M.ceilp, 6, 'xXY'); });
        for (var c = 0; c < zs.length - 1; c++) {
          var z0 = half(zs[c], 0, L)[1], z1 = half(zs[c + 1], 0, L)[0];
          within(down(H), function () { run(rect(x0, z0, x1, z1), COVE, M.ceilp, 0, false, 6); });
          within(down(H - 6), function () { run(rect(x0, z0, x1, z1), [[-.9, 0], [-.9, .4], [-.4, .9], [0, .9], [0, 0]], M.ceilp, 0, false, 6); });
        }
      }
    }
    coffers([0, 48, 96, 144, 185], [0, 58, 118, L]);
    coffers([197, 244, 292, W], [0, 58, 118, L]);
    box(185, H - 8, 0, 197, H, L, M.ceilp, 8, 'Y');
    /* the chandeliers: a rose, a chain, a turned brass stem, six curled arms, each with a candle and a small pleated shade */
    CL.CHAND.forEach(function (c) {
      var x = c[0], z = c[1], y = c[2];
      lathe(x, z, [[0, H - 3], [2, H - 3], [4, H - 2.2], [7.5, H - 1.4], [9, H - .6], [9, H]], 32, M.ceilp);
      tube(function (s) { return [x, lerp(H - 3, y + 17, s), z]; }, .32, 10, 6, M.brass);
      lathe(x, z, [[0, y + 17], [.7, y + 17], [.7, y + 13], [1.8, y + 11], [2.4, y + 9], [1.8, y + 7], [.9, y + 5.6], [1.2, y + 4], [4.4, y + 3], [4, y + 1.4], [1.6, y], [.8, y - 1.4], [0, y - 2]], 20, M.brass);
      for (var k = 0; k < 6; k++) (function (a) {
        var ca = Math.cos(a), sa = Math.sin(a), arm = function (s) { var r = 3.4 + 11 * s; return [x + ca * r, y + 2 - 4.2 * Math.sin(PI * s) + 5.6 * s * s, z + sa * r]; };
        tube(arm, .38, 14, 6, M.brass);
        var e = arm(1);
        lathe(e[0], e[2], [[0, e[1] - .6], [1.3, e[1] - .4], [1.5, e[1] + .8], [0, e[1] + .8]], 12, M.brass);
        lathe(e[0], e[2], [[0, e[1] + .8], [.5, e[1] + .8], [.5, e[1] + 4.6], [0, e[1] + 4.6]], 8, M.pale);
        lathe(e[0], e[2], [[0, e[1] + 4.2], [.7, e[1] + 4.6], [.7, e[1] + 6], [0, e[1] + 6.2]], 8, c === CL.CHAND[1] ? M.bulbDine : M.bulb);   // the dining one has its own night level
        lathe(e[0], e[2], [[3.4, e[1] + 3.6], [2.2, e[1] + 8.4]], 30, M.shade, { step: 1.2, wave: function (th) { return 1 + .04 * Math.abs(Math.cos(th * 10)); } });
      })(k / 6 * 2 * PI + PI / 6);
    });
  }

  /* ================= Deco lounge: deep plaster, arches and ribs, a curved velvet sofa, round trays in the ceiling, a bar ================= */
  var DE = { LC: [100, 94], DC: [244, 94], TRAYS: [[100, 94, 54, 38, 56], [244, 94, 42, 28, 44]], BAR: [340, 66, 34, 22],
    NICHES: [32.5, 77.5, 122.5], PILASTERS: [10, 55, 100, 145], ARCH_D: [82, 38, 66],
    DOWN: [[20, 20], [20, 156], [172, 20], [172, 156], [316, 20], [322, 150]], CHAIRS: [[146, 60], [146, 104]], LAMP: [80, 160] };

  function makeDeco(K, F) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, along = K.along,
        range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group, oval = K.oval;
    var X = kit(K), LC = DE.LC, DC = DE.DC, i;
    var ribs = function (x, pitch, amp) { return amp * Math.pow(Math.abs(Math.sin(PI * x / pitch)), .7); };
    /* a globe on a short brass arm from a round plate, standing off a wall (wall axes) */
    function sconce(u, y, d0) {
      within(frameOf([u, y, d0], [1, 0, 0], [0, 0, -1], [0, 1, 0]), function () { lathe(0, 0, [[0, -.6], [2.8, -.6], [2.8, 0]], 18, M.brass); });
      tube(function (s) { return [u, y - 1 + 2 * s * s, d0 + 4.6 * s]; }, .32, 6, 6, M.brass);
      lathe(u, d0 + 4.6, [[0, y + .2], [1.2, y + .4], [1.2, y + 1.4], [0, y + 1.4]], 12, M.brass);
      K.ellipsoid(u, y + 4, d0 + 4.6, 3.1, 3.1, 3.1, M.alabaster, 18, 12);
    }

    /* a tall brass plate behind each door's lever (wall axes) */
    function plate(d) { var hx = d[1] - 4.5; rbox(hx - 1.5, 31, .5, hx + 1.5, 49, .8, .3, M.brass, 4); }

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {                                 // the window, the doors, the print of stacked arcs between them
        shellA(K, X, M.paint, M.walnut, 5);
        SH.DOORS_A.forEach(plate);
        X.picture('arcs', 257, 38, 283, 86, 1, 1.4, M.brass);
      },
      B: function () {                                 // the kitchen opening, the fan print over the credenza
        shellB(K, X, M.paint, M.walnut, 5);
        X.picture('fan', 104, 42, 136, 90, 1, 1.4, M.brass);
      },
      C: function () {                                 // three tall arched niches, softly lit, between half-round ribbed pilasters
        shellC(K, X, M.paint, M.walnut, 5);
        SH.DOORS_C.forEach(plate);
        var D = 8, U0 = 4, U1 = 150, HW = 13, SP = 79, NB = 6, top = DROP;
        var holes = DE.NICHES.map(function (c) { return [c - HW, c + HW]; }), u = U0;
        holes.forEach(function (h, n) {
          plane([u, 0, D], [h[0] - u, 0, 0], [0, top, 0], M.paint, 4);
          plane([h[0], 0, D], [h[1] - h[0], 0, 0], [0, NB, 0], M.paint, 4);
          var c = DE.NICHES[n], arch = function (s) { var x = (s - .5) * 2 * HW; return SP + Math.sqrt(Math.max(0, HW * HW - x * x)); };
          surf(range(16), range(8), function (s, t) { return [lerp(h[0], h[1], s), lerp(arch(s), top, t), D]; }, M.paint, { n: function () { return [0, 0, 1]; } });
          /* inside: two sides, the arched head, the floor, a shelf; a strip of light up each side at the front */
          plane([h[0], NB, 0], [0, SP - NB, 0], [0, 0, D], M.paint, 4);
          plane([h[1], NB, D], [0, SP - NB, 0], [0, 0, -D], M.paint, 4);
          surf(range(16), [0, 1], function (s, t) { var a = PI * (1 - s); return [c + HW * Math.cos(a), SP + HW * Math.sin(a), t * D]; }, M.paint, { n: function (s) { var a = PI * (1 - s); return [-Math.cos(a), -Math.sin(a), 0]; } });
          plane([h[0], NB, D], [h[1] - h[0], 0, 0], [0, 0, -D], M.paint, 4);
          rbox(h[0], 44, 0, h[1], 45.2, D - .6, .3, M.walnut, 6);
          tube(function (s) { return [lerp(h[0], h[1], s), 45.2, D - .7]; }, .18, 8, 4, M.brass);
          plane([h[0] + .05, NB + 2, D - 1.4], [0, SP - NB - 4, 0], [0, 0, 1], M.strip, 6);
          plane([h[1] - .05, NB + 2, D - .4], [0, SP - NB - 4, 0], [0, 0, -1], M.strip, 6);
          /* lit from inside as well: a strip under the shelf, and one at the back of the niche floor that grazes up the back */
          plane([h[0] + 1.5, 43.95, 1], [h[1] - h[0] - 3, 0, 0], [0, 0, 1.6], M.strip, 6);
          plane([h[0] + 2, NB + .06, 2.4], [h[1] - h[0] - 4, 0, 0], [0, 0, -1.6], M.strip, 6);
          /* what stands in them: brass and glass */
          if (n === 1) { X.vase(c, 3.6, NB, 22, 5, M.ceramic); X.bowl(c, 3.8, 45.2, 5, 2.4, M.brass); coupe(c - 8, 4, 45.2); coupe(c + 8, 3.6, 45.2); }
          else {
            X.vase(c - 3, 3.6, NB, 14 - n, 3.4, n ? M.brass : M.ceramic); K.ellipsoid(c + 5, NB + 3.2, 3.8, 3.2, 3.2, 3.2, M.brass, 16, 10);
            lathe(c - 5, 3.8, [[0, 45.2], [2.2, 45.2], [2.2, 46.6], [.6, 47.4], [.6, 49]], 12, M.brass); K.ellipsoid(c - 5, 52.4, 3.8, 3.4, 3.4, 3.4, M.alabaster, 18, 12);
            K.bottle(c + 4, 45.2, 3.8, 11, 1.6, n ? M.bottleA : M.bottleG, true); coupe(c + 8.6, 4.4, 45.2);
          }
          u = h[1];
        });
        plane([u, 0, D], [U1 - u, 0, 0], [0, top, 0], M.paint, 4);
        plane([U0, top, D], [U1 - U0, 0, 0], [0, 0, -D], M.paint, 6);
        plane([U0, 0, D], [0, top, 0], [0, 0, -D], M.paint, 6); plane([U1, 0, 0], [0, top, 0], [0, 0, D], M.paint, 6);
        within(frameOf([0, 0, D], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { holes.forEach(function (h, n) { X.skirting(n ? holes[n - 1][1] : U0, h[0], M.walnut, 5); }); X.skirting(holes[2][1], U1, M.walnut, 5); });
        /* the pilasters: half-round, ribbed, on a square base with a band at the top; a globe sconce on the inner two */
        DE.PILASTERS.forEach(function (pc, n) {
          var r = 5.2;
          surf(range(44), range(14), function (s, t) { var a = PI * s, rr = r * (1 - .07 * (1 - Math.pow(Math.abs(Math.sin(a * 11)), .6))); return [pc + rr * Math.cos(a), lerp(6, 100, t), D + rr * Math.sin(a)]; }, M.paint,
            { out: function (p) { return [p[0] - pc, 0, p[2] - D]; } });
          rbox(pc - 6.4, 0, D, pc + 6.4, 6, D + 6.6, .3, M.paint, 5);
          rbox(pc - 6.2, 100, D, pc + 6.2, 103, D + 6.4, .4, M.paint, 5);
          tube(function (s) { var a = PI * s; return [pc + 5.9 * Math.cos(a), 99.4, D + 5.9 * Math.sin(a)]; }, .3, 16, 6, M.brass);
          if (n === 1 || n === 2) sconce(pc, 66, D + r);
        });
      },
      D: function () {                                 // a large arched panel of ribbed plaster behind the sofa, a round brass-framed mirror, two sconces
        var A = DE.ARCH_D, c = A[0], R = A[1], SP = A[2];
        plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
        X.skirting(0, c - R, M.walnut, 5); X.skirting(c + R, L, M.walnut, 5);
        var top = function (u) { var x = u - c; return SP + Math.sqrt(Math.max(0, R * R - x * x)); };
        surf(range(Math.round(2 * R / 2.2) * 6), range(16), function (s, t) { var u = lerp(c - R, c + R, s); return [u, lerp(0, top(u), t), 1 + ribs(u - c + R, 2.2, .6)]; }, M.paint,
          { out: function () { return [0, 0, 1]; } });
        surf(range(80), [0, 1], function (s, t) { var a = PI * s, x = c + R * Math.cos(a); return [x, SP + R * Math.sin(a), t]; }, M.paint, { n: function (s) { var a = PI * s; return [Math.cos(a), Math.sin(a), 0]; } });
        plane([c - R, 0, 1], [0, SP, 0], [0, 0, -1], M.paint, 6); plane([c + R, 0, 0], [0, SP, 0], [0, 0, 1], M.paint, 6);
        tube(function (s) { var d = s * (2 * SP + PI * R); if (d < SP) return [c + R, d, 1.4]; if (d < SP + PI * R) { var a = (d - SP) / R; return [c + R * Math.cos(a), SP + R * Math.sin(a), 1.4]; } return [c - R, SP - (d - SP - PI * R), 1.4]; }, .35, 90, 6, M.brass);
        /* the mirror */
        surf(range(40), [0, 1], function (s, t) { var a = s * 2 * PI; return [c + 14.6 * t * Math.cos(a), 66 + 14.6 * t * Math.sin(a), 2.6]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
        tube(function (s) { var a = s * 2 * PI; return [c + 15.4 * Math.cos(a), 66 + 15.4 * Math.sin(a), 2.6]; }, 1.1, 64, 10, M.brass);
        sconce(c - R - 12, 64, 0); sconce(c + R + 12, 64, 0);
      }
    };
    Object.keys(WALLS).forEach(function (k) { group('wall' + k); DETAIL[k](); });

    /* ---------------- floor: dark marble with a brass inlay line round the room ---------------- */
    group('floor');
    plane([0, 0, L], [W, 0, 0], [0, 0, -L], M.marble, 4);
    [[10, 10, 330, 10.7], [10, 165.3, 330, 166], [10, 10.7, 10.7, 165.3], [329.3, 10.7, 330, 165.3]].forEach(function (b) { plane([b[0], .03, b[3]], [b[2] - b[0], 0, 0], [0, 0, b[1] - b[3]], M.brass, 12); });

    /* ---------------- free-standing things ---------------- */
    group('furn');
    /* the round rug in concentric bands */
    var RR = 52;
    surf(range(72), range(10), function (s, t) { var a = s * 2 * PI; return [LC[0] + RR * t * Math.cos(a), .5, LC[1] + RR * t * Math.sin(a)]; }, M.tex,
      { n: function () { return [0, 1, 0]; }, uv: function (s, t) { var a = s * 2 * PI; return ATLAS.uv(F.rug === 'plum' ? 'rugRP' : 'rugR')(.5 + .5 * t * Math.cos(a), .5 + .5 * t * Math.sin(a)); } });
    lathe(LC[0], LC[1], [[RR, 0], [RR, .5]], 72, M.potdark);

    /* the curved sofa in velvet: an arc round the table on a recessed plinth, three seat cushions, a tight back */
    var a0 = PI - 1.05, a1 = PI + 1.05;
    arcSolid(K, LC[0], LC[1], 34, 60, a0 + .05, a1 - .05, 0, 4.5, M.walnut, .2, 64);
    arcSolid(K, LC[0], LC[1], 30, 64, a0, a1, 4, 15, M.sofa, .35, 72);
    arcSolid(K, LC[0], LC[1], 55, 65, a0 - .01, a1 + .01, 12, 31, M.sofa, .4, 72);
    for (i = 0; i < 3; i++) arcSolid(K, LC[0], LC[1], 30.6, 56.5, a0 + .1 + i * (a1 - a0 - .2) / 3 + .012, a0 + .1 + (i + 1) * (a1 - a0 - .2) / 3 - .012, 14, 19.6, M.sofa, .3, 32);
    [[a0 + .42, M.accent], [PI - .24, M.cushBeige], [PI + .24, M.accent], [a1 - .42, M.cushBeige]].forEach(function (p, n) {      // cushions leaning on the back
      var a = p[0], r = 51.5;
      within(yawAt(K, LC[0] + r * Math.cos(a), 19, LC[1] + r * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a))), function () { K.soft(-7.5, 0, -1.8, 7.5, 15, 1.8, 2.4, p[1], { crown: .8, belly: 1.4, shear: -.32, seed: 120 + n }); });
    });

    /* the round marble coffee table on a brass ring base, a brass tray with two coupes */
    oval(LC[0], LC[1], 15, 15, 15, 16.8, M.whitestone, { round: .6 });
    tube(function (s) { var a = s * 2 * PI; return [LC[0] + 12 * Math.cos(a), .8, LC[1] + 12 * Math.sin(a)]; }, .8, 48, 8, M.brass);
    tube(function (s) { var a = s * 2 * PI; return [LC[0] + 13 * Math.cos(a), 14.4, LC[1] + 13 * Math.sin(a)]; }, .6, 48, 8, M.brass);
    for (i = 0; i < 8; i++) (function (a) { tube(function (s) { var r = lerp(12, 13, s); return [LC[0] + r * Math.cos(a), lerp(.8, 14.4, s), LC[1] + r * Math.sin(a)]; }, .35, 4, 6, M.brass); })(i / 8 * 2 * PI);
    oval(LC[0] + 3, LC[1] - 2, 6.4, 6.4, 16.8, 17.3, M.brass, { round: .2 });
    function coupe(x, z, y) { lathe(x, z, [[0, y], [1.5, y], [.2, y + .3], [.2, y + 3.6], [2.4, y + 4.4], [2.6, y + 5.2], [0, y + 4.6]], 14, M.glass); }
    coupe(LC[0] + 1, LC[1] - 4, 17.3); coupe(LC[0] + 5.5, LC[1] - .5, 17.3);
    box(LC[0] - 9, 16.8, LC[1] + 2, LC[0] - 1, 18.2, LC[1] + 9, M.bookInk, 6); box(LC[0] - 8.5, 18.2, LC[1] + 2.5, LC[0] - 1.5, 19, LC[1] + 8.4, M.bookD, 6);

    /* two round swivel tub chairs facing the sofa */
    function tubChair(x, z, face, m) {
      lathe(x, z, [[0, 0], [9, 0], [9, .8], [2, 1.6], [1.8, 7], [0, 7]], 24, M.brass);
      lathe(x, z, [[0, 7], [12.6, 7], [14, 8.4], [14.2, 14], [13.4, 16], [0, 16]], 36, m);
      arcSolid(K, x, z, 10.2, 14.4, face + PI - 2.2, face + PI + 2.2, 14, 28, m, .5, 48);
      lathe(x, z, [[0, 15.6], [11, 15.6], [11.6, 17], [10.6, 18.8], [0, 19.4]], 32, m, { step: 2 });
    }
    DE.CHAIRS.forEach(function (c) { tubChair(c[0], c[1], Math.atan2(LC[1] - c[1], LC[0] - c[0]), M.accent); });

    /* a drum side table with a mushroom lamp at the south end of the sofa */
    (function (x, z) {
      lathe(x, z, [[0, 0], [8, 0], [8, 21], [7.4, 22], [0, 22]], 28, M.walnut);
      tube(function (s) { var a = s * 2 * PI; return [x + 8.05 * Math.cos(a), 21.2, z + 8.05 * Math.sin(a)]; }, .25, 32, 4, M.brass);
      lathe(x, z, [[0, 22], [3.6, 22], [3.6, 23], [1, 24], [.9, 33], [0, 33]], 16, M.brass);
      lathe(x, z, [[0, 33], [7, 33.4], [6.6, 35.6], [5, 38], [2.6, 39.4], [0, 39.8]], 32, M.alabaster, { step: 1.2 });
    })(DE.LAMP[0], DE.LAMP[1]);

    /* one tall palm by the window and one fig-like tree in the far corner */
    X.palm(16, 16, 12);
    (function (x, z, seed) {
      var r = K.rng(seed);
      lathe(x, z, [[0, 0], [7, 0], [8.6, 3], [9, 14], [8.4, 15.4], [0, 15.4]], 24, M.potdark);
      tube(function (t) { return [x + 2 * Math.sin(t * 3), 14 + 50 * t, z + 1.5 * Math.cos(t * 4)]; }, function (t) { return 1.1 - .6 * t; }, 16, 7, M.trunk);
      var ends = [];
      for (var k = 0; k < 7; k++) { var a = r() * 2 * PI, y = 40 + r() * 34, rr = 6 + r() * 7; ends.push([x + Math.cos(a) * rr, y, z + Math.sin(a) * rr]); tube((function (e) { return function (s) { return [lerp(x, e[0], s), lerp(y - 10, e[1], s), lerp(z, e[2], s)]; }; })(ends[k]), .35, 4, 5, M.trunk); }
      K.foliage(ends, 9, 40, seed + 50, M.leaf, M.trunk, 6.2);
    })(16, 160, 37);

    /* the screen between the rooms: ribbed glass in a curved run, in a slim black steel frame */
    (function () {
      var P = function (s) { return [186 + 11 * Math.sin(PI * s), 40 + 72 * s]; }, Y0 = 2, Y1 = 100, N = 160;
      var len = 0, prev = P(0); for (var k = 1; k <= 40; k++) { var q = P(k / 40); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
      surf(range(N), range(10), function (s, t) {
        var p = P(s), e = 1e-3, p1 = P(Math.min(1, s + e)), p0 = P(Math.max(0, s - e)), tx = p1[0] - p0[0], tz = p1[1] - p0[1], l = Math.hypot(tx, tz), nx = -tz / l, nz = tx / l, d = ribs(s * len, 1.4, .3);
        return [p[0] + nx * d, lerp(Y0, Y1, t), p[1] + nz * d];
      }, M.ribglass, { out: function (p) { return [-1, 0, 0]; } });
      [Y0 - 1, Y1 + .8].forEach(function (y) { tube(function (s) { var p = P(s); return [p[0], y, p[1]]; }, .9, 40, 8, M.black); });
      for (var m = 0; m <= 5; m++) (function (s) { var p = P(s); tube(function (t) { return [p[0], lerp(0, Y1 + 1.6, t), p[1]]; }, .7, 4, 8, M.black); })(m / 5);
    })();

    /* ---------------- dining ---------------- */
    /* a round marble table for six on a fluted walnut drum */
    oval(DC[0], DC[1], 27, 27, 28.6, 30, M.whitestone, { round: .6 });
    lathe(DC[0], DC[1], [[0, 0], [12.4, 0], [12.4, 1.4], [11, 1.6]], 40, M.black);
    lathe(DC[0], DC[1], [[11, 1.6], [11, 28.6]], 96, M.walnut, { step: 4, wave: function (th) { return 1 - .05 * (1 - Math.pow(Math.abs(Math.sin(th * 18)), .6)); } });
    /* six chairs with curved upholstered backs on tapered walnut legs, brass shoes */
    for (i = 0; i < 6; i++) (function (a) {
      var x = DC[0] + 34 * Math.cos(a), z = DC[1] + 34 * Math.sin(a), face = a + PI, back = a;
      for (var k = 0; k < 4; k++) { var b = face + PI / 4 + k * PI / 2; K.leg(x + 6.4 * Math.cos(b), z + 6.4 * Math.sin(b), 15.6, .8 * Math.cos(b), .8 * Math.sin(b), M.walnut); lathe(x + 7.2 * Math.cos(b), z + 7.2 * Math.sin(b), [[0, 0], [.75, 0], [.75, 1.3], [0, 1.3]], 8, M.brass); }
      lathe(x, z, [[0, 15.6], [9.4, 15.6], [10, 17], [9.6, 19.2], [8, 20], [0, 20.2]], 32, M.chairGrey, { step: 1.5 });
      arcSolid(K, x, z, 7.4, 10, back - 1.35, back + 1.35, 18, 33, M.chairGrey, .45, 40);
    })(PI / 6 + i * PI / 3);
    /* the table: a brass bowl, two coupes, candles */
    X.bowl(DC[0], DC[1], 30, 5.6, 2.2, M.brass);
    coupe(DC[0] + 10, DC[1] + 4, 30); coupe(DC[0] - 9, DC[1] - 6, 30);
    [[-6, 8], [7, -8]].forEach(function (p) { lathe(DC[0] + p[0], DC[1] + p[1], [[0, 30], [1.4, 30], [1.4, 31], [.5, 31.6], [.5, 33], [0, 33]], 10, M.brass); lathe(DC[0] + p[0], DC[1] + p[1], [[0, 33], [.45, 33], [.45, 40], [0, 40]], 8, M.pale); });

    /* the bar: a curved counter with a fluted walnut front, a marble top and a brass foot rail; three stools */
    var B = DE.BAR, ba0 = PI / 2, ba1 = 3 * PI / 2;
    surf(range(120), range(10), function (s, t) { var a = lerp(ba0, ba1, s), r = B[2] + ribs(s * (ba1 - ba0) * B[2], 2.2, .5); return [B[0] + r * Math.cos(a), lerp(3, 40, t), B[1] + r * Math.sin(a)]; }, M.walnut,
      { out: function (p) { return [p[0] - B[0], 0, p[2] - B[1]]; } });
    surf(range(64), [0, 1], function (s, t) { var a = lerp(ba0, ba1, s), r = B[2] - 1.6; return [B[0] + r * Math.cos(a), 3 * t, B[1] + r * Math.sin(a)]; }, M.black, { out: function (p) { return [p[0] - B[0], 0, p[2] - B[1]]; } });
    surf(range(64), range(8), function (s, t) { var a = lerp(ba0, ba1, s); return [B[0] + B[3] * Math.cos(a), lerp(0, 40, t), B[1] + B[3] * Math.sin(a)]; }, M.walnut, { out: function (p) { return [B[0] - p[0], 0, B[1] - p[2]]; } });
    surf(range(80), range(3), function (s, t) { var a = lerp(ba0, ba1, s), r = lerp(B[3] - 1, B[2] + 2, t); return [B[0] + r * Math.cos(a), 41.6, B[1] + r * Math.sin(a)]; }, M.whitestone, { n: function () { return [0, 1, 0]; } });
    surf(range(80), [0, 1], function (s, t) { var a = lerp(ba0, ba1, s), r = B[2] + 2; return [B[0] + r * Math.cos(a), lerp(40, 41.6, t), B[1] + r * Math.sin(a)]; }, M.whitestone, { out: function (p) { return [p[0] - B[0], 0, p[2] - B[1]]; } });
    surf(range(80), [0, 1], function (s, t) { var a = lerp(ba0, ba1, s), r = lerp(B[3] - 1, B[2] + 2, t); return [B[0] + r * Math.cos(a), 40, B[1] + r * Math.sin(a)]; }, M.whitestone, { n: function () { return [0, -1, 0]; } });
    tube(function (s) { var a = lerp(ba0 + .12, ba1 - .12, s); return [B[0] + (B[2] + 3.4) * Math.cos(a), 7, B[1] + (B[2] + 3.4) * Math.sin(a)]; }, .7, 64, 8, M.brass);
    [PI * .72, PI, PI * 1.28].forEach(function (a) { tube(function (s) { var r = B[2] + .4 + 3 * s; return [B[0] + r * Math.cos(a), 7 - 1.5 * Math.sin(PI * s) * 0, B[1] + r * Math.sin(a)]; }, .4, 4, 6, M.brass); });
    coupe(B[0] - 28, B[1] - 6, 41.6); coupe(B[0] - 29, B[1] + 2, 41.6);
    X.bowl(B[0] - 25, B[1] + 14, 41.6, 4, 2, M.brass);
    [2.4, PI, 3.88].forEach(function (a) {
      var x = B[0] + 45 * Math.cos(a), z = B[1] + 45 * Math.sin(a);
      lathe(x, z, [[0, 0], [7, 0], [7, .8], [1.4, 1.4], [0, 1.4]], 24, M.brass);
      tube(function (s) { return [x, lerp(1.4, 24, s), z]; }, .8, 6, 8, M.brass);
      tube(function (s) { var t = s * 2 * PI; return [x + 6.4 * Math.cos(t), 9, z + 6.4 * Math.sin(t)]; }, .4, 32, 6, M.brass);
      for (var k = 0; k < 3; k++) (function (b) { tube(function (s) { return [x + 6.4 * s * Math.cos(b), 9, z + 6.4 * s * Math.sin(b)]; }, .3, 3, 4, M.brass); })(k * 2 * PI / 3);
      lathe(x, z, [[0, 24], [8, 24], [8.8, 25.4], [8.6, 28], [7, 29.2], [0, 29.4]], 28, M.accent, { step: 1.2 });
    });

    /* ---------------- against the walls ---------------- */
    curtains(K, X, DROP);
    box(14, DROP - 1.6, 0, 156, DROP, 7, M.ceilp, 6, 'zY');

    group('atB');
    /* behind the bar: a low cupboard, a mirrored back and lit walnut shelves of bottles */
    (function (z0, z1) {
      var x0 = 331;
      rbox(x0, 0, z0, W, 34, z1, .4, M.walnut, 5);
      box(x0 - .1, 2, z0 + 1, x0 + .3, 32, z1 - 1, M.black, 12);
      plane([W - .4, 34, z0], [0, 58, 0], [0, 0, z1 - z0], M.mirror, 6);
      [z0, z1 - 1].forEach(function (z) { box(x0 + 1, 34, z, W, 92, z + 1, M.walnut, 8); });
      box(x0, 92, z0 - .5, W, 94, z1 + .5, M.walnut, 8);
      [48, 62, 76].forEach(function (y, n) {
        box(x0 + 1, y - 1.2, z0 + 1, W - .4, y, z1 - 1, M.walnut, 8);
        tube(function (s) { return [x0 + 1, y - .6, lerp(z0 + 1, z1 - 1, s)]; }, .3, 8, 4, M.brass);
        plane([x0 + 2, y - 1.25, z0 + 2], [6, 0, 0], [0, 0, z1 - z0 - 4], M.strip, 8);
      });
      plane([x0 + 2, 91.95, z0 + 2], [6, 0, 0], [0, 0, z1 - z0 - 4], M.strip, 8);
      var BOT = [M.bottleD, M.bottleA, M.bottleG, M.bottleC, M.bottleA];
      [34, 48, 62, 76].forEach(function (y, n) {
        var r = K.rng(140 + n), z = z0 + 4;
        while (z < z1 - 4) {
          var rad = 1.2 + r() * .5;
          if (n === 0 || r() < .7) K.bottle(336 + (r() - .5) * 2, y, z + rad, 9 + r() * 3.6, rad, BOT[Math.floor(r() * BOT.length) % BOT.length], r() < .8);
          else coupe(336, z + 2, y);
          z += rad * 2 + 1 + r() * 1.4;
        }
      });
    })(40, 92);
    /* the credenza under the fan print: a fluted walnut front on a brass plinth, a mushroom lamp, a brass tray */
    (function (z0, z1) {
      box(323, 0, z0 + 1, W, 3, z1 - 1, M.brass, 8, 'y');
      rbox(322, 3, z0, W, 27, z1, .5, M.walnut, 5);
      within(frameOf([321.95, 0, z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { X.reeded(1, z1 - z0 - 1, 5, 25, 1.6, .4, M.walnut, 0, 6); });
      lathe(331, z1 - 8, [[0, 27], [3.4, 27], [3.4, 28], [1, 29], [.9, 38], [0, 38]], 16, M.brass);
      lathe(331, z1 - 8, [[0, 38], [7.4, 38.4], [7, 40.8], [5.2, 43.4], [2.6, 44.8], [0, 45.2]], 32, M.alabaster, { step: 1.2 });
      oval(331, z0 + 12, 5, 9, 27, 27.5, M.brass, { round: .2 });
      coupe(330, z0 + 8, 27.5); coupe(332, z0 + 15, 27.5);
      box(328, 27, z0 + 22, 338, 28.4, z0 + 30, M.bookInk, 6);
    })(100, 140);

    group('atC');
    box(W - 1, 0, L - 1, W - .5, .5, L - .5, M.walnut, 4);
    group('atD');
    box(.5, 0, .5, 1, .5, 1, M.walnut, 4);

    /* ---------------- ceiling: round stepped trays with lit coves over the sofa and the table ---------------- */
    group('ceil');
    var fd = function (x0, z0, x1, z1) { plane([x0, DROP, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], M.ceilp, 4); };
    var T0 = DE.TRAYS[0], T1 = DE.TRAYS[1];
    var sq = function (t) { return [t[0] - t[4], t[1] - t[4], t[0] + t[4], t[1] + t[4]]; }, s0 = sq(T0), s1 = sq(T1);
    fd(0, 0, s0[0], L); fd(s0[2], 0, s1[0], L); fd(s1[2], 0, W, L);
    fd(s0[0], 0, s0[2], s0[1]); fd(s0[0], s0[3], s0[2], L); fd(s1[0], 0, s1[2], s1[1]); fd(s1[0], s1[3], s1[2], L);
    DE.TRAYS.forEach(function (t) {
      var cx = t[0], cz = t[1], R1 = t[2], R2 = t[3], S = t[4], Y2 = DROP + 4.5;
      /* the drop round the tray, from its square to the circle */
      surf(range(96), range(4), function (s, v) {
        var a = s * 2 * PI, c = Math.cos(a), si = Math.sin(a), q = S / Math.max(Math.abs(c), Math.abs(si)), r = lerp(R1 - 3, q, v);
        return [cx + r * c, DROP, cz + r * si];
      }, M.ceilp, { n: function () { return [0, -1, 0]; } });
      [[R1, DROP, Y2], [R2, Y2, H]].forEach(function (st, n) {
        var R = st[0], y0 = st[1], y1 = st[2];
        lathe(cx, cz, [[R - 3, y0], [R - 3, y0 - 2.4], [R - 1.8, y0 - 2.4], [R - 1.8, y0]], 96, M.ceilp, { step: 1.5 });       // the lip that hides the light
        lathe(cx, cz, [[R, y0 + .1], [R - 1.8, y0 + .1]], 96, M.cove);                                                         // the light, facing up
        lathe(cx, cz, [[R, y1], [R, y0]], 96, M.ceilp, { step: 2 });                                                          // the step
        if (n === 0) lathe(cx, cz, [[R2 - 3, Y2], [R1, Y2]], 96, M.ceilp, { step: 4 });
        else lathe(cx, cz, [[0, H], [R2, H]], 96, M.ceilp, { step: 4 });
      });
    });
    DE.DOWN.forEach(function (p) { X.downlight(p[0], p[1], DROP, 1.2); });
    /* over the sofa: a brass cluster of opal globes on rods */
    (function (x, z, y) {
      tube(function (s) { return [x, lerp(H, y + 2, s), z]; }, .4, 10, 6, M.brass);
      lathe(x, z, [[0, H - .6], [3, H - .6], [3, H], [0, H]], 18, M.brass);
      K.ellipsoid(x, y, z, 2.4, 2.4, 2.4, M.brass, 14, 10);
      var r = K.rng(77);
      for (var k = 0; k < 14; k++) {
        var a = k * 2.39996, up = (r() - .35) * 1.1, len = 9 + r() * 9, d = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)];
        var e = [x + d[0] * len, y + d[1] * len, z + d[2] * len];
        tube((function (e) { return function (s) { return [lerp(x, e[0], s), lerp(y, e[1], s), lerp(z, e[2], s)]; }; })(e), .26, 3, 6, M.brass);
        K.ellipsoid(e[0] + d[0] * 2.8, e[1] + d[1] * 2.8, e[2] + d[2] * 2.8, 2.9, 2.9, 2.9, M.alabaster, 16, 10);
      }
    })(LC[0], LC[1], 92);
    /* over the table: a brass ring of small globes on three rods */
    (function (x, z, y) {
      tube(function (s) { var a = s * 2 * PI; return [x + 19 * Math.cos(a), y, z + 19 * Math.sin(a)]; }, .55, 64, 8, M.brass);
      for (var k = 0; k < 3; k++) (function (a) { tube(function (s) { return [x + 19 * Math.cos(a), lerp(y, H, s), z + 19 * Math.sin(a)]; }, .22, 10, 5, M.brass); })(k * 2 * PI / 3 + .3);
      for (k = 0; k < 10; k++) (function (a) {
        var gx = x + 19 * Math.cos(a), gz = z + 19 * Math.sin(a);
        lathe(gx, gz, [[0, y - .4], [.8, y - .4], [.8, y - 2.2], [0, y - 2.2]], 10, M.brass);
        K.ellipsoid(gx, y - 4.6, gz, 2.5, 2.5, 2.5, M.alabaster, 14, 10);
      })(k * 2 * PI / 10);
    })(DC[0], DC[1], 80);
  }


  var BASEGLOWS = DOWN.map(function (p) { return [p[0], DROP - 1, p[1], 6, .3]; }).concat([[266, 62, 92, 26, .08], [331, 48, 102, 12, .12, 1], [194, 46, 168, 12, .12, 1], [298, 58, 163, 12, .12]]);

  var THEMEVIEW = {
    japandi: function () {
      return { spots: [], glows: JA.DOWN.map(function (p) { return [p[0], H - 1, p[1], 5, .3]; }).concat([[JA.LAMP[0], 56, JA.LAMP[1], 13, .12], [150, 58, L - 5.4, 9, .12, 2]]) };
    },
    classic: function () {                             // the picture lights throw pools on the landscape and the gallery
      return { spots: [[334, 97, 78, 340, 60, 78, .8], [268, 98, 170, 268, 60, 176, .8]],
        glows: CL.LAMPS.map(function (p) { return [p[0], 44, p[1], 12, .12]; }).concat([[333, 49, 60, 4, .1, 1], [333, 49, 96, 4, .1, 1]]) };
    },
    deco: function () {                                // the globe sconces wash the wall under them; the cluster and the lamps glow
      var sc = [[W - 55, 70, L - 17.8, 2], [W - 100, 70, L - 17.8, 2], [6.8, 68, L - (DE.ARCH_D[0] - DE.ARCH_D[1] - 12), 3], [6.8, 68, L - (DE.ARCH_D[0] + DE.ARCH_D[1] + 12), 3]];
      return { spots: sc.map(function (p) { return p[3] === 2 ? [p[0], p[1], p[2], p[0], 20, L, .32] : [p[0], p[1], p[2], 0, 20, p[2], .32]; }),
        glows: sc.map(function (p) { return [p[0], p[1], p[2], 7, .12, p[3]]; }).concat(DE.DOWN.map(function (p) { return [p[0], DROP - 1, p[1], 5, .3]; }),
          [[DE.LC[0], 92, DE.LC[1], 24, .08], [DE.LAMP[0], 37, DE.LAMP[1], 10, .12], [331, 42, 132, 10, .12, 1]]) };
    }
  };

  var room = {
    id: 'living', name: 'living room', size: [W, L], H: H, WALLS: WALLS, make: make,
    /* the halos and wall pools of the other themes' fittings (the first theme keeps view.spots and the glows its make() sets) */
    viewFor: function (F) { return THEMEVIEW[F.theme] ? THEMEVIEW[F.theme]() : null; },
    attach: { atA: 0, atB: 1, atC: 2, atD: 3 }, sheer: 0,
    albedo: {
      paint: [.85, .83, .78], ceilp: [.88, .86, .82], trim: [.86, .84, .80], weave: [.80, .75, .66], cream: [.86, .82, .74],
      marble: [.70, .58, .45], deskTop: [.74, .65, .54], stone: [.47, .39, .31], oak: [.70, .56, .40], pale: [.80, .74, .64], sofa: [.82, .78, .70], curtain: [.68, .60, .50]
    },
    emit: { downlight: [24, 21, 16], track: [20, 17, 12], cove: [6.2, 4.9, 3.0], strip: [9.5, 6.8, 3.4] },
    /* soft fill nobody sees, as a photographer would light it */
    softboxes: [[[.30, .27, .23], [40, DROP - 2, 30], [260, 0, 0], [0, 0, 116], [0, -1, 0]]],
    /* by day only: a soft fill over the dining end, which the window does not reach */
    softboxesDay: [[[.24, .25, .28], [196, DROP - 2, 22], [132, 0, 0], [0, 0, 132], [0, -1, 0]]],
    view: {
      exposure: 1.9, balance: [.98, .98, 1.0], fill: 1.22,
      hdr: {
        layers: ['stone-walnut', 'japandi', 'classic', 'deco', 'ink-oak', 'sage-linen', 'charcoal-cognac', 'japandi-ash-charcoal', 'classic-sage-brass', 'deco-plum-ivory'],          // looks with layered light baked (tools/bake.js living 700 <look> layers)
        tone: { exposure: 1.8, balance: [.95, .99, 1.06], saturation: 1.1 },
        night: { tone: { exposure: 2, knee: .36, grade: .9, vignette: .3, balance: [1, .97, .96] }, pool: 2.2, layers: [.004, .004, .006, 1, 1.7],
          looks: { classic: { exposure: 2.4, layp: 1.35 }, deco: { exposure: 2.4, layp: 1.35 } } },          // the dark panelled and green rooms keep more bounce          // after dark: the window out, warm pools on dark walls
        /* surfaces each look takes with the pipeline (models/view.js): fluted lays wide oak and veins its table, its panels limewashed */
        kinds: { '*': { boucle: 'boucle' }, fluted: { marble: 'oakfloor', deskTop: 'marble', stone: 'limewash', sofa: 'boucle' },
          japandi: { boardA: 'boardsX', boardB: 'boardsX', boardC: 'boardsX' }, classic: { boardA: 'boardsU', boardB: 'boardsV', boardC: 'boardsU' }, deco: { marble: 'stonefloor' } }
      },             // the finishing pipeline (models/upgrade.js)
      start: { yaw: 34 * PI / 180, pitch: 40 * PI / 180 },
      centre: [W / 2, 30, L / 2],
      entry: [150, 132], look: [20, 44, 96],
      env: [150, 60, 100],
      skirtEnds: {},
      spots: SPOTS.concat([[170, 160, 170, 190], [200, 160, 200, 190], [118, 160, 118, 190], [38, 160, 38, 190]]).map(function (s) { return [s[0], DROP - 3.4, s[1], s[2], DROP - 53.4, s[3]]; }),
      glows: []
    }
  };

  if (node) module.exports = room; else { host.LibRooms = host.LibRooms || {}; host.LibRooms.living = room; }
})(this);
