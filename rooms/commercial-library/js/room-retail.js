/* The retail store (22 ft by 40 ft, 12 ft ceiling): a fashion and lifestyle boutique, one design.
   The shopfront on the south wall, 22 ft of glass with a 6 ft double door in the middle and a display window
   with a 4 ft deep platform each side; display bays of 4 ft on both long walls, broken by one feature niche on
   each; three centre fixtures down the middle; at the north end two trial rooms on the left with a three-way
   mirror and a bench outside, the stock room door, and the cash counter on the right.
   Walnut atelier (look id 'gallery'): walnut-lined bays on taupe limewash, travertine plinths at three heights,
   single garments on brass rails, a curved fluted oxblood screen behind the camel coat, a travertine cash block
   under brass pendants, a frameless full-height mirror, brass sconces and a floor lamp, smoked oak, track spots.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js; the garments,
   folded cloth, plinths, counters, lamps and seats are this file's own. After any change here run
   node tools/overlap.js retail   and bake.
   World: x west to east, z from the north wall (0) to the shopfront (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var STYLES = ['gallery'];
  var W = 264, L = 480, H = 144;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the north wall: trial rooms, stock door, behind the counter
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the east wall (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the west wall (u = L - z)
  };
  var DOOR = [96, 168], SHOP = [3, 261];
  var PLAT = [[4, 90], [174, 260]], PZ = [429, 476];                  // the window platforms: x runs, z run (4 ft deep)
  var TRIAL = { front: 60, east: 100, rooms: [[2, 48.5], [50.5, 98]], gaps: [[9, 41], [58, 90]] };
  var STOCK = [124, 160];                                              // the stock room door on the north wall
  var CASH = [168, 262, 52, 80];                                       // the cash counter: x0, x1, z0, z1 (staff to the north)
  var BD = 22;                                                         // the depth of a display bay
  /* the modules of the long walls, by z: 4 ft bays and one niche each */
  var WEST = [[118, 166, 'bay'], [166, 214, 'bay'], [214, 262, 'bay'], [262, 316, 'niche'], [316, 364, 'bay'], [364, 412, 'bay']];
  var EAST = [[86, 134, 'bay'], [134, 182, 'bay'], [182, 230, 'bay'], [230, 280, 'niche'], [280, 328, 'bay'], [328, 376, 'bay'], [376, 424, 'bay']];
  var CX = W / 2, ZP = [178, 266, 352];                                // the centre fixtures, by z
  var TRIP = [66, 106];                                                // the three-way mirror on the west wall, by z
  var MIRRORS = {
    gallery: { p: [.7, 60, 289], n: [1, 0, 0], gap: 6, wall: 'D', pts: [[.7, 1, 268], [.7, 1, 310], [.7, 117, 268], [.7, 117, 310], [.7, 60, 289]] },
  };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group,
        put = K.put, nest = K.nest, inGroup = K.inGroup, lerp = K.lerp, range = K.range, rnd = K.rnd, reseed = K.reseed;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    /* a glow given in a wall's own axes */
    var wglow = function (k, u, y, d, r, s) { var w = WALLS[k]; glow(w.o[0] + w.U[0] * u + w.N[0] * d, y, w.o[2] + w.U[2] * u + w.N[2] * d, r, s, k); };
    var def = function (v, d) { return v === undefined ? d : v; };
    var T;
    K.finer();                                            // chamfered edges, round things at 32 sides
    /* the finish (js/view.js): each lamp a spot, each strip a line, contact shade under what stands on the
       floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var wp = function (k, u, y, d) { var w = WALLS[k]; return [w.o[0] + w.U[0] * u + w.N[0] * d, y, w.o[2] + w.U[2] * u + w.N[2] * d]; };
    var fspot = function (p, k, co, ci) { SP.push([p[0], p[1], p[2], k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    var block = function (x0, y0, z0, x1, y1, z1) { BX.push([[x0, y0, z0], [x1, y1, z1]]); };

    /* ================= small parts of this store ================= */
    /* a flat quad from p along a and b, turned so its face looks along `want` */
    function quad(p, a, b, m, want, step, uv) {
      var n = K.cross(a, b);
      if (K.dot(n, want) < 0) { p = [p[0] + a[0], p[1] + a[1], p[2] + a[2]]; a = [-a[0], -a[1], -a[2]]; }
      plane(p, a, b, m, step || 12, uv);
    }
    /* a folded cloth: a thin box showing its top, front (+z) and two ends; c = { m, uv } */
    function cloth(x0, y0, z0, x1, y1, z1, c) {
      var uv = c.uv ? function () { return c.uv; } : undefined, m = c.m;
      plane([x0, y1, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], m, 30, uv);
      plane([x0, y0, z1], [x1 - x0, 0, 0], [0, y1 - y0, 0], m, 30, uv);
      plane([x0, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], m, 30, uv);
      plane([x1, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], m, 30, uv);
    }
    /* a stack of folded cloth on y (front to +z): cols(i) gives each fold's colour; zari: a gold edge on some */
    function stack(cx, z0, y, w, d, n, cols, o) {
      o = o || {};
      for (var i = 0; i < n; i++) {
        var t = (o.th || 1.05) * (.86 + rnd() * .28), j = (rnd() - .5) * .7, k = (rnd() - .5) * .5, c = cols(i);
        cloth(cx - w / 2 + j, y, z0 + k, cx + w / 2 + j, y + t, z0 + d + k, c);
        if (o.zari) plane([cx - w / 2 + j + .6, y + t * .35, z0 + d + k + .03], [w - 1.2, 0, 0], [0, t * .3, 0], M.brushed, 40);
        y += t;
      }
      return y;
    }
    /* A garment on a hanger in its own frame: the rail at the origin, the width along x, the thickness along z.
       kind dress | shirt | coat | kurta | knit; h its length, w its width; o.face: the rail runs along x (a garment
       shown face on), otherwise along z (hung side on). About 70 to 150 vertices. */
    var GSHAPE = {
      dress: [[0, .3], [.06, .8], [.14, .86], [.36, .62], [.55, .76], [1, 1.14]],
      shirt: [[0, .32], [.07, .92], [.16, .96], [.7, .9], [1, .9]],
      coat: [[0, .34], [.06, .98], [.14, 1.02], [.6, .98], [1, 1.06]],
      kurta: [[0, .3], [.07, .86], [.16, .9], [.45, .84], [1, 1.12]],
      knit: [[0, .34], [.08, .96], [.18, 1], [.85, .95], [1, .84]]
    };
    function garment(kind, h, w, m, o) {
      o = o || {};
      var P = GSHAPE[kind] || GSHAPE.shirt, th = o.th || 1.5, hm = def(o.hangM, M.black), top = -2.6, ph = o.ph || 0;
      var fine = kind === 'coat' && o.fine !== false;
      if (fine) P = [[0, .32], [.05, .9], [.1, 1], [.3, .95], [.5, .9], [.7, .98], [1, 1.13]];
      var hw = function (t) { for (var i = 1; i < P.length; i++) if (t <= P[i][0] + 1e-6) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) * w / 2; return P[P.length - 1][1] * w / 2; };
      /* the body: an oval tube down the garment, the shoulders falling off the neck, soft vertical folds that
         deepen towards the hem, the radius a little irregular */
      var fold = function (a, t) { return t * t * (Math.sin(a * 5 + ph + 1.3) * .6 + Math.sin(a * 9 + ph * 2.1) * .3); };
      var depth = function (t) { return th * (fine ? (.85 + .25 * t) : (.5 + .5 * t)); };
      var body = function (s, t) {
        var a = s * 2 * PI, r = hw(t) * (1 + .025 * fold(a, t)), dz = depth(t) + .5 * fold(a + .7, t);
        return [r * Math.cos(a), top - t * h, dz * Math.sin(a)];
      };
      var rows = P.map(function (q) { return q[0]; });
      for (var q = .1; q < 1; q += fine ? .07 : .15) rows.push(q);
      rows = rows.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      surf(range(fine ? 32 : 14), rows, body, m, { out: function (p) { return [p[0], 0, p[2]]; }, uv: o.uv ? function () { return o.uv; } : undefined });
      /* the sleeves: set in at the shoulder, hanging at the sides with a little bend at the elbow */
      if (kind === 'coat' || kind === 'shirt') [-1, 1].forEach(function (sd) {
        var sh = hw(.1), L1 = h * (kind === 'coat' ? .6 : .48), p0 = [sd * (sh - .9), top - h * .07, 0], p1 = [sd * (sh + 1.6), top - h * .07 - L1 * .52, -.5], p2 = [sd * (sh + .9), top - h * .07 - L1, 1.3];
        var bz = function (s) { var u = 1 - s; return [u * u * p0[0] + 2 * u * s * p1[0] + s * s * p2[0], u * u * p0[1] + 2 * u * s * p1[1] + s * s * p2[1], u * u * p0[2] + 2 * u * s * p1[2] + s * s * p2[2]]; };
        var R = kind === 'coat' ? (fine ? 2.1 : 1.7) : 1.4;
        tube(bz, function (s) { return R * (1 - .2 * s + .14 * Math.pow(s, 6)) * (s < .08 ? .72 + 3.5 * s : 1); }, fine ? 10 : 4, fine ? 10 : 6, m);
      });
      if (fine) {
        /* the front: a fold of the overlap down the middle, three buttons, a collar round the back of the neck and
           two lapels turned out across the chest */
        var fz = function (x, t) { var r = hw(t), dz = depth(t); return dz * Math.sqrt(Math.max(0, 1 - (x * x) / (r * r))); };
        tube(function (s) { var t = lerp(.3, 1, s); return [.8, top - t * h, fz(.8, t) + .18]; }, .24, 10, 5, m);
        [.38, .5, .62].forEach(function (t) { K.orb(-.9, top - t * h, fz(.9, t) + .35, .55, M.black, 6); });
        var r0 = hw(0);
        tube(function (s) { var a = PI / 2 + .55 + s * (2 * PI - 1.1); return [(r0 + .5) * Math.cos(a), top - .9 + .5 * Math.abs(Math.sin(a)), (depth(0) + .5) * Math.sin(a)]; }, 1, 14, 6, m);
        [-1, 1].forEach(function (sd) {
          var A = [sd * r0 * .85, top - .8], B = [sd * hw(.14) * .62, top - h * .14], C = [sd * .6, top - h * .3], D = [sd * .3, top - h * .06];
          var at = function (u, v) {
            var x = lerp(lerp(A[0], B[0], u), lerp(D[0], C[0], u), v), y = lerp(lerp(A[1], B[1], u), lerp(D[1], C[1], u), v), t = (top - y) / h;
            return [x, y, fz(x, t) + .3 + .5 * u * (1 - v)];
          };
          surf([0, .5, 1], [0, .5, 1], at, m, { out: function () { return [0, 0, 1]; } });
        });
      }
      if (o.belt) { var bt = o.belt, br = hw(bt) + .25, bzz = depth(bt) + .25; tube(function (s) { var a = s * 2 * PI; return [br * Math.cos(a), top - bt * h, bzz * Math.sin(a)]; }, .45, 20, 4, m); }
      /* the hanger: a bar across the shoulders, a hook over the rail */
      var sw = w * .4;
      tube(function (s) { return [lerp(-sw, 0, s), top + .4 + 1.6 * s, 0]; }, .24, 1, 4, hm);
      tube(function (s) { return [lerp(0, sw, s), top + 2 - 1.6 * s, 0]; }, .24, 1, 4, hm);
      var hk = function (a) { return o.face ? [0, .85 * Math.sin(a), .85 * Math.cos(a)] : [.85 * Math.cos(a), .85 * Math.sin(a), 0]; };
      tube(function (s) { return hk(lerp(-.2, PI + .9, s)); }, .13, 6, 4, M.brushed);
      var e = hk(PI + .9);
      tube(function (s) { return [lerp(e[0], 0, s), lerp(e[1], top + 2, s), lerp(e[2], 0, s)]; }, .13, 1, 4, M.brushed);
    }
    /* garments hung side on along a rail in wall axes: from u0 to u1 at height y, d out from the wall */
    function railOfGarments(list, y, d) {
      list.forEach(function (g) { nest(K.frameOf([g.u, y, d], [0, 0, 1], [0, 1, 0], [1, 0, 0]), function () { garment(g.kind, g.h, g.w, g.m, { hangM: g.hangM, ph: g.u, uv: g.uv }); }); });
    }
    /* a bag: a body, a handle */
    function bag(x, y, z, w, h, dep, m, turn) {
      nest(K.facing([x, y, z], [Math.sin(turn || 0), 0, Math.cos(turn || 0)]), function () {
        rbox(-w / 2, 0, -dep / 2, w / 2, h, dep / 2, .6, m, 8);
        tube(function (s) { var a = PI * s; return [-w * .3 * Math.cos(a), h + w * .26 * Math.sin(a), 0]; }, .35, 6, 5, m);
      });
    }
    /* a pair of shoes on a surface at y */
    function shoes(x, y, z, m, turn) {
      nest(K.facing([x, y, z], [Math.sin(turn || 0), 0, Math.cos(turn || 0)]), function () {
        [-2.1, 2.1].forEach(function (dx, i) {
          rbox(dx - 1.6, 0, -5 + i, dx + 1.6, 1.4, 5 + i, .6, m, 12);
          rbox(dx - 1.5, 1.4, -5 + i, dx + 1.5, 4.6, -1.2 + i, .8, m, 12);
        });
      });
    }
    /* a spot on a track at the ceiling, aimed at (tx, ty, tz): a black can with a lens that lights like a downlight */
    function spot(x, z, tx, ty, tz, drop, pw) {
      pw = pw || 1;
      var hy = H - (drop || 7), d = K.norm([tx - x, ty - hy, tz - z]);
      var e1 = K.norm(K.cross(d, Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), e2 = K.cross(e1, d);
      var at = function (c, r, a, k) { return [c[0] + (e1[0] * Math.cos(a) + e2[0] * Math.sin(a)) * r + d[0] * k, c[1] + (e1[1] * Math.cos(a) + e2[1] * Math.sin(a)) * r + d[1] * k, c[2] + (e1[2] * Math.cos(a) + e2[2] * Math.sin(a)) * r + d[2] * k]; };
      var c = [x, hy, z];
      K.rodY(x, z, hy + 1.2, H - 1.6, .35, M.black, 6);
      box(x - .9, H - 2.6, z - 1.4, x + .9, H - 1.6, z + 1.4, M.black, 20);
      tube(function (s) { return at(c, 0, 0, -3 + 6.4 * s); }, 1.75 * pw, 1, 10, M.black);
      var f = at(c, 0, 0, 3.45), b = at(c, 0, 0, -3);
      surf(range(10), [0, 1], function (s, t) { return at(f, 1.3 * pw * t, s * 2 * PI, 0); }, M.downlight, { n: function () { return d; } });
      surf(range(10), [0, 1], function (s, t) { return at(f, lerp(1.3, 1.75, t) * pw, s * 2 * PI, -.05); }, M.black, { n: function () { return d; } });
      surf(range(10), [0, 1], function (s, t) { return at(b, 1.75 * pw * t, s * 2 * PI, 0); }, M.black, { n: function () { return [-d[0], -d[1], -d[2]]; } });
      /* no lens glow: the glows are drawn over everything, and showed through the curved wall as dots */
      if (ty < 42 && tx > 30 && tx < W - 30) fspot([tx, H - 12, tz], 650, .93, .985);   // its pool, over what it lights (not the wall bays)
    }
    /* the trial rooms: two rooms 4 by 5 ft against the north wall at the west end, curtains on their fronts */
    function trialRooms(o) {
      piece('trial-rooms');
      block(0, 0, 0, TRIAL.east, 96, TRIAL.front);
      var fz = TRIAL.front, ht = 96, m = o.m, t = 2;
      box(TRIAL.east - t, 0, 0, TRIAL.east, ht, fz, m, 12);                         // the side wall
      box(48.5, 0, 0, 50.5, ht, fz - t, m, 12);                                    // the wall between
      var segs = [[0, TRIAL.gaps[0][0]], [TRIAL.gaps[0][1], TRIAL.gaps[1][0]], [TRIAL.gaps[1][1], TRIAL.east - t]];
      segs.forEach(function (q) { box(q[0], 0, fz - t, q[1], ht, fz, m, 12); });
      TRIAL.gaps.forEach(function (g) { box(g[0], 84, fz - t, g[1], ht, fz, m, 12); });
      if (o.cap) box(-.5, ht, -.5, TRIAL.east + .5, ht + 2.5, fz + .8, o.cap, 24);
      if (o.detail) o.detail();
      /* the rods and curtains: the first room open, the second drawn */
      piece('curtains', 'none');
      TRIAL.gaps.forEach(function (g, i) {
        K.rodX(g[0] - 1, g[1] + 1, 82, fz + 1.8, .35, o.rodM, 6);
        var u0 = i === 0 ? g[0] : g[0], u1 = i === 0 ? g[0] + 9 : g[1];
        nest(K.frameOf([0, 0, fz + 1.2], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { if (o.heavy) K.drape(u0 - (i ? 0 : 1), u1 + (i ? 0 : 3), .4, 81, i === 0 ? 1.6 : 3.2, i * 1.7, .4, M.drape); else K.drape(u0, u1, 3, 81, i === 0 ? 2.2 : 4.6, i * 1.7, 0, M.drape); });
      });
      /* inside each room: a hook with a garment, a small mirror on the side wall, a stool */
      piece('trial-things', 'none');
      TRIAL.rooms.forEach(function (r, i) {
        var hx = (r[0] + r[1]) / 2;
        K.rodZ(hx, 70, 0, 3, .3, M.brushed, 6);
        nest(K.frameOf([hx, 70, 3.6], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { garment(i ? 'shirt' : 'dress', 34, 17, o.gm[i], { face: true, hangM: o.hangM }); });
        quad([i ? r[1] - .3 : r[0] + .3, 18, 14], [0, 0, 22], [0, 58, 0], M.sanitary, [i ? -1 : 1, 0, 0], 12);
        rbox(r[0] + 6, 0, 38, r[0] + 18, 17, 50, .6, o.stoolM, 10);
      });
    }
    /* the three-way mirror on the west wall (wall axes, u = L - z): a centre glass and two wings turned out */
    function triptych(o) {
      var u0 = L - TRIP[1], u1 = L - TRIP[0], c0 = u0 + 10, c1 = u1 - 10, y0 = 6, y1 = 80, a = 38 * PI / 180, cs = Math.cos(a), sn = Math.sin(a), d0 = 1.4;
      box(c0 - .3, y0 - .3, 0, c1 + .3, y1 + .3, d0, def(o.backM, M.black), 20);
      quad([c0, y0, d0 + .05], [c1 - c0, 0, 0], [0, y1 - y0, 0], M.sanitary, [0, 0, 1], 12);
      [[c1, 1], [c0, -1]].forEach(function (q) {
        var X = [q[1] * cs * 10, 0, sn * 10], nf = [-q[1] * sn, 0, cs];
        quad([q[0], y0, d0 + .05], X, [0, y1 - y0, 0], M.sanitary, nf, 12);
        quad([q[0] - nf[0] * .6, y0, d0 + .05 - nf[2] * .6], X, [0, y1 - y0, 0], def(o.backM, M.black), [-nf[0], 0, -nf[2]], 12);   // its back
        if (o.frame) o.frame(q[0], X, y0, y1);
      });
      if (o.frame) o.frame(null, null, y0, y1, c0, c1);
    }

    /* ================= the two themes ================= */
    var ST = {};

    /* ---- gallery white: seamless white walls, pale microcement, white plinths at three heights, single garments
            on thin black rails, a travertine cash block, a frameless full-height mirror, one sculptural chair, track
            spots, each piece in its own pool ---- */
    ST.gallery = {
      skirt: { A: [], B: [], C: [], D: [] }, cornice: false,
      gm: function (i) { return [M.black, M.linen, M.accent, M.fabric, M.linen, M.black][i % 6]; },
      bay: function (k, u0, u1, i) {
        /* a shadow line where the bays meet, a thin black rail on two arms, three garments with air between them,
           a white floating shelf with one thing on it, a white header */
        plane([u0 - .15, 0, .04], [.3, 0, 0], [0, H, 0], M.black, 40);
        box(u0 + .4, 0, 0, u1 - .4, 100, .3, M.joinery, 20, 'z');
        plane([u0 + 1, 99.9, 2], [u1 - u0 - 2, 0, 0], [0, 0, 2.4], M.led, 40);
        [u0 + 4, u1 - 4].forEach(function (u) {
          box(u - .5, 58, 0, u + .5, 68, .4, M.brushed, 20);
          tube(function (s) { return [u, 64, lerp(.4, 12, s)]; }, .3, 1, 5, M.brushed);
        });
        tube(function (s) { return [lerp(u0 + 3, u1 - 3, s), 64, 12]; }, .32, 2, 6, M.brushed);
        reseed(31 + i * 7 + (k === 'B' ? 50 : 0));
        var kinds = ['coat', 'dress', 'shirt', 'knit', 'dress', 'coat'], list = [];
        for (var g = 0; g < 3; g++) { var kd = kinds[(i * 2 + g + (k === 'B' ? 1 : 0)) % 6]; list.push({ u: u0 + 11 + g * 13, hangM: M.brushed, kind: kd, h: kd === 'coat' ? 44 : kd === 'dress' ? 42 : 28, w: kd === 'knit' ? 18 : 17, m: ST.gallery.gm(i + g * 2 + (k === 'B' ? 3 : 0)) }); }
        railOfGarments(list, 64, 12);
        rbox(u0 + 3, 80, 0, u1 - 3, 81.4, 12, .2, M.feature, 20);
        box(u0 + 3, 79.9, 12, u1 - 3, 81.5, 12.35, M.brushed, 20);
        [u0 + 9, u1 - 9].forEach(function (u) { box(u - .3, 74, 0, u + .3, 80, 8, M.brushed, 20); });
        if (i % 2) bag((u0 + u1) / 2, 81.4, 6, 11, 8, 4, i % 4 === 1 ? M.accent : M.black, 0);
        else { var y = 81.4; for (var f = 0; f < 3; f++) { rbox((u0 + u1) / 2 - 6.5, y, 2.5, (u0 + u1) / 2 + 6.5, y + 1.7, 11, .5, [M.linen, M.fabric, M.linen][f], 20); y += 1.7; } }
        box(u0, 100, 0, u1, 106, 14, M.feature, 20, 'z');
      },
      niche: function (k, u0, u1) {
        /* two white fins and a soffit with a hidden line of light; the west niche holds the full-height mirror,
           the east one a single bag on a travertine shelf */
        [u0, u1 - 3].forEach(function (u) { box(u, 0, 0, u + 3, 122, BD, M.feature, 20, 'z'); });
        box(u0, 120, 0, u1, 124, BD, M.feature, 20, 'z');
        plane([u0 + 3, 119.9, 2], [u1 - u0 - 6, 0, 0], [0, 0, 2.4], M.led, 40);
        line(wp(k, u0 + 5, 116, 4), wp(k, u1 - 5, 116, 4), 18);
        if (k === 'D') {
          box(u0 + 3, 0, 0, u1 - 3, 3, 1.2, M.black, 30, 'z');
          inGroup('mirror', function () { K.within(K.wallFrame(WALLS.D), function () { plane([u0 + 6, 1, .7], [u1 - u0 - 12, 0, 0], [0, 116, 0], M.mirror, 4); }); });
        } else {
          rbox(u0 + 8, 40, 0, u1 - 8, 44, 14, .4, M.stone, 20);
          bag((u0 + u1) / 2, 44, 7, 12, 9, 4.5, M.accent, .3);
          wglow(k, (u0 + u1) / 2, 60, 10, 10, .05);
        }
      },
      A: function () {
        K.door(STOCK[0], STOCK[1], 84);
        /* behind the counter: one long white shelf with three boxes, a canvas above it */
        rbox(176, 56, 0, 256, 57.6, 11, .2, M.feature, 20);
        [[184, 10, 6], [198, 8, 7], [236, 12, 5]].forEach(function (q) { rbox(q[0], 57.6, 2, q[0] + q[1], 57.6 + q[2], 9, .3, M.linen, 12); });
        K.picture(176, 66, 256, 130, 0, M.black, 0);
      },
      C: function () { K.shopfront(SHOP[0], SHOP[1], 120, { door: [W - DOOR[1], W - DOOR[0]], transom: 96, m: M.black, riser: 10, riserM: M.black, pane: 84, f: 1.6 }); },
      ceiling: function () {
        K.flatCeiling(W, L, H, [], []);
        /* three black tracks down the room, spots aimed at every piece */
        var tracks = [56, CX, 208];
        tracks.forEach(function (x) { box(x - .7, H - 1.6, 24, x + .7, H, 456, M.black, 60, 'Y'); });
        WEST.forEach(function (q) { if (q[2] === 'bay') spot(56, (q[0] + q[1]) / 2 + 10, 10, 50, (q[0] + q[1]) / 2); else spot(56, (q[0] + q[1]) / 2 + 22, 30, 20, (q[0] + q[1]) / 2); });
        EAST.forEach(function (q) { spot(208, (q[0] + q[1]) / 2 + 10, W - 10, q[2] === 'bay' ? 50 : 40, (q[0] + q[1]) / 2); });
        spot(CX, ZP[0] - 26, CX - 6, 10, ZP[0] + 4, 7, 1.35); spot(CX, ZP[0] + 30, CX + 8, 12, ZP[0] - 6, 7, 1.35);
        spot(CX, ZP[1] - 26, CX - 6, 10, ZP[1] + 2, 7, 1.35); spot(CX, ZP[1] + 12, CX + 2, 40, ZP[1] + 36, 7, 1.35);
        spot(56, ZP[2] + 22, CX - 4, 40, ZP[2] + 2, 7, 1.6); spot(208, ZP[2] + 22, CX + 4, 40, ZP[2] + 2, 7, 1.6); spot(CX, ZP[2] + 30, CX, 30, ZP[2] - 2, 7, 1.9);
        spot(CX, ZP[2] + 46, CX, 0, ZP[2] + 8, 7, 1.6);
        spot(56, 444, 50, 20, 452); spot(208, 444, 214, 20, 452);
        spot(208, 40, 196, 30, 66); spot(208, 92, 236, 30, 66);
        spot(56, 40, 36, 10, 84);
        group('furn');
      },
      counter: function () {
        /* the cash block: one raw travertine block, a card terminal, a parcel in tissue */
        piece('counter');
        rbox(CASH[0], 0, CASH[2], CASH[1], 38, CASH[3], 1.2, M.stone, 10);
        block(CASH[0], 0, CASH[2], CASH[1], 38, CASH[3]); foot((CASH[0] + CASH[1]) / 2, (CASH[2] + CASH[3]) / 2, 50, .3);
        piece('counter-things', 'none');
        rbox(CASH[0] + 18, 38, 58, CASH[0] + 22, 38.6, 64, .3, M.black, 10);
        box(CASH[0] + 18.4, 38.6, 58.4, CASH[0] + 21.6, 42, 59.6, M.black, 10);
        rbox(CASH[0] + 50, 38, 60, CASH[0] + 66, 41, 72, .4, M.linen, 10);
        box(CASH[0] + 57.6, 41, 60, CASH[0] + 58.4, 41.2, 72, M.black, 20);
        bag(CASH[0] + 80, 38, 68, 12, 10, 4.5, M.linen, -.4);
      },
      centre: function () {
        /* two groups of plinths at three heights, each piece on its own; then the hero: one coat alone on a
           thin black rail, on a low white disc */
        var plinth = function (x, z, w, h, turn) { piece('plinth'); put(x, z, Math.sin(turn || 0), Math.cos(turn || 0), function () { rbox(-w / 2, 0, -w / 2, w / 2, h, w / 2, 2.2, M.stone, 6); }); foot(x, z, w * .72, .45); block(x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2); };
        var z = ZP[0];
        plinth(CX - 16, z - 14, 30, 13); plinth(CX + 18, z, 24, 26, .2); plinth(CX - 6, z + 24, 18, 38, -.15);
        piece('plinth-things', 'none');
        var y = 13; for (var f = 0; f < 4; f++) { rbox(CX - 16 - 7, y, z - 14 - 5.5, CX - 16 + 7, y + 1.8, z - 14 + 5.5, .5, [M.fabric, M.linen, M.fabric, M.black][f], 20); y += 1.8; }
        shoes(CX + 18, 26, z, M.black, .4);
        bag(CX - 6, 38, z + 24, 12, 9, 5, M.accent, -.3);
        z = ZP[1];
        plinth(CX + 16, z - 18, 24, 38, .1); plinth(CX - 17, z - 2, 30, 12); plinth(CX + 26, z + 12, 20, 25, -.2);
        piece('plinth-things', 'none');
        K.vase(CX + 16, z - 18, 38, 14, 4.2, M.pot, 1);
        y = 12; for (f = 0; f < 3; f++) { rbox(CX - 17 - 8, y, z - 2 - 6, CX - 17 + 8, y + 2, z - 2 + 6, .5, [M.linen, M.black, M.linen][f], 20); y += 2; }
        shoes(CX + 26, 25, z + 12, M.accent, -.5);
        /* the hero */
        z = ZP[2];
        piece('hero-rail', 'round');
        lathe(CX, z, [[0, 0], [25.4, 0], [26, .6], [26, 1.4], [25.4, 2], [0, 2]], 48, M.stone, { step: 99 });
        [-16, 16].forEach(function (dx) { K.rodY(CX + dx, z, 2, 70, .5, M.brushed, 8); rbox(CX + dx - 3, 2, z - 1, CX + dx + 3, 2.5, z + 1, .2, M.brushed, 20); });
        tube(function (s) { return [lerp(CX - 16, CX + 16, s), 70, z]; }, .5, 2, 8, M.brushed);
        foot(CX, z, 30, .4); foot(CX, z, 8, .3);
        /* behind it, one curved wall of charcoal plaster, concave towards the door */
        piece('hero-wall');
        var RC = 400, RR = 90, RT = 5, HW = 44, HY = 110;
        var arc = function (r, s) { var dx = lerp(-HW, HW, s) * r / RR; return [CX + dx, RC - Math.sqrt(r * r - dx * dx)]; };
        surf(range(24), range(8), function (s, t) { var q = arc(RR, s); return [q[0], t * HY, q[1]]; }, M.c1, { out: function (p) { return [CX - p[0], 0, RC - p[2]]; } });
        surf(range(24), range(8), function (s, t) { var q = arc(RR + RT, s); return [q[0], t * HY, q[1]]; }, M.stone, { out: function (p) { return [p[0] - CX, 0, p[2] - RC]; } });
        surf(range(24), [0, 1], function (s, t) { var q = arc(lerp(RR, RR + RT, t), s); return [q[0], HY, q[1]]; }, M.metal, { out: function () { return [0, 1, 0]; } });
        [0, 1].forEach(function (e) { var a = arc(RR, e), b = arc(RR + RT, e); surf([0, 1], [0, 1], function (s, t) { return [lerp(a[0], b[0], s), t * HY, lerp(a[1], b[1], s)]; }, M.c1, { out: function () { return [e ? 1 : -1, 0, 0]; } }); });
        block(CX - HW, 0, RC - RR - RT, CX + HW, HY, RC - Math.sqrt(RR * RR - HW * HW));
        piece('hero-flutes', 'none');
        for (var fs = .012; fs < .99; fs += .024) { var fq = arc(RR - .9, fs); K.rodY(fq[0], fq[1], 2.2, HY - 2.2, 1, M.c1, 8); }
        tube(function (s) { var q = arc(RR - .6, s); return [q[0], 1.1, q[1]]; }, .7, 24, 6, M.metal);
        tube(function (s) { var q = arc(RR + RT / 2, s); return [q[0], HY + .5, q[1]]; }, .5, 24, 6, M.metal);
        /* a warm graze down the fluting from under its cap */
        for (var gs = 0; gs < 4; gs++) { var ga = arc(RR - 3, gs / 4 + .02), gb = arc(RR - 3, (gs + 1) / 4 - .02); line([ga[0], HY - 3, ga[1]], [gb[0], HY - 3, gb[1]], 9); }
        /* its back, travertine, is a second display: one shelf, one bag */
        rbox(CX - 15, 40, RC - RR - RT - 7, CX + 15, 41.8, RC - RR - RT + .6, .4, M.stone, 10);
        piece('hero-wall-bag', 'none');
        bag(CX + 2, 41.8, RC - RR - RT - 3.4, 12, 9, 4.5, M.accent, PI + .15);
        piece('hero-coat', 'none');
        nest(K.frameOf([CX, 70, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { garment('coat', 50, 19, M.accent, { face: true, th: 3.4 }); });
      },
      lobby: function () {
        /* outside the trial rooms: a white block bench with a boucle pad, and the one sculptural chair */
        piece('bench');
        foot(110, 32, 20, .4); block(102, 0, 10, 118, 15, 54);
        put(110, 32, 1, 0, function () { rbox(-22, 0, -8, 22, 15, 8, .5, M.feature, 12); K.soft(-21, 15, -7.4, 21, 18, 7.4, 1.2, M.sofa, { crown: .4 }); });
        piece('chair');
        foot(70, 104, 16, .4);
        put(70, 104, -.55, -.83, function () {
          var path = K.spline([[0, .6, 25], [.16, .6, 7], [.22, 2.4, 2.6], [.28, 6, 5], [.47, 14.4, 19.6], [.52, 16.8, 22.2], [.57, 17.6, 19.4], [.76, 17, 5], [.83, 19.6, 1.4], [1, 33, -1.8]]);
          K.ribbon(function (s) { return path(s); }, -10.5, 10.5, 1.1, M.wood, 64);
          K.soft(-9.5, 17.3, 5.5, 9.5, 19.6, 19.5, 1, M.sofa, { crown: .5 });
        });
      },
      windows: function () {
        /* each window: a white platform, a dress form wearing a long dress, a low plinth with a bag */
        PLAT.forEach(function (p, i) {
          piece('window-platform');
          rbox(p[0], 0, PZ[0], p[1], 12, PZ[1], .4, M.feature, 12);
          block(p[0], 0, PZ[0], p[1], 12, PZ[1]);
          piece('window-things', 'none');
          var x = i ? p[0] + 30 : p[1] - 30, z = (PZ[0] + PZ[1]) / 2 - 2, m = i ? M.black : M.linen;
          lathe(x, z, [[0, 12], [7, 12], [7, 12.8], [0, 12.8]], 16, M.black, { step: 99 });
          K.rodY(x, z, 12.8, 30, .5, M.black, 6);
          lathe(x, z, [[0, 30], [10.5, 30], [8, 40], [6.2, 49], [5.5, 54], [6.8, 61], [6.4, 66], [4.6, 69], [1.6, 70.4], [1.3, 72.4], [0, 73]], 18, m, { step: 2.5, wave: function (th) { return 1 - .2 * Math.pow(Math.sin(th), 2); } });
          rbox(i ? p[1] - 26 : p[0] + 8, 12, PZ[0] + 10, i ? p[1] - 8 : p[0] + 26, 22, PZ[0] + 28, .3, M.feature, 12);
          bag(i ? p[1] - 17 : p[0] + 17, 22, PZ[0] + 19, 10, 7, 4, i ? M.accent : M.black, i ? .5 : -.5);
        });
      }
    };

    T = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B' || k === 'D') {
        var list = k === 'B' ? EAST : WEST, bi = 0;
        list.forEach(function (q) {
          var u0 = k === 'B' ? q[0] : L - q[1], u1 = k === 'B' ? q[1] : L - q[0];
          if (q[2] === 'niche') T.niche(k, u0, u1); else T.bay(k, u0, u1, bi++);
        });
        if (k === 'D') triptych({ backM: M.black });
      } else T[k]();
    }, { skirt: T.skirt, cornice: T.cornice, step: 4 });

    /* ---------------- floor and furniture ---------------- */
    K.floor(W, L, 4);
    group('furn');
    trialRooms({ m: M.paint, cap: null, rodM: M.brushed, hangM: M.brushed, stoolM: M.stone, gm: [M.linen, M.black], heavy: true });
    T.counter();
    T.centre();
    T.lobby();
    T.windows();

    /* lamps at people height: brass sconces on the fins of both niches, three brass pendants over the cash block,
       a floor lamp beside the chair */
    var LAMPS = [];
    piece('sconces', 'none');
    [[22, 263.5, 1], [22, 314.5, 1], [W - 22, 231.5, -1], [W - 22, 278.5, -1]].forEach(function (q) {
      var x = q[0], z = q[1], n = q[2], xc = x + n * 5.4;
      box(Math.min(x, x + n * 1.2), 60, z - 1.3, Math.max(x, x + n * 1.2), 72, z + 1.3, M.metal, 30);
      K.rodX(Math.min(x + n * 1.2, xc), Math.max(x + n * 1.2, xc), 66, z, .35, M.metal, 6);
      lathe(xc, z, [[3.4, 62], [4, 71], [3.8, 71.2], [3.2, 62.2]], 32, M.shade, { step: 99 });
      lathe(xc, z, [[3.44, 61.8], [3.44, 62.4]], 32, M.metal, { step: 99 });
      glow(xc, 66, z, 26, .14); LAMPS.push([xc, 66, z]);
    });
    piece('pendants', 'none');
    [184, 215, 246].forEach(function (x) {
      var y = 78, z = 66;
      K.rodY(x, z, y + 9, H, .15, M.metal, 4);
      lathe(x, z, [[0, y + 9], [1.4, y + 9], [8, y + .4], [7.6, y], [.8, y + 8.4]], 40, M.metal, { step: 99 });
      lathe(x, z, [[0, y + 1], [6.4, y + .3], [0, y]], 20, M.shade, { step: 99 });
      glow(x, y - 4, z, 34, .12); LAMPS.push([x, y - 2, z]);
    });
    piece('floor-lamp', 'round');
    K.floorLamp(46, 114, 58); foot(46, 114, 9, .4); glow(46, 62, 114, 30, .14); LAMPS.push([46, 60, 114]);
    LAMPS.forEach(function (p) { fspot(p, 480, .5, .8); });

    /* ---------------- ceiling and what hangs from it ---------------- */
    group('furn'); piece('ceiling', 'none');
    T.ceiling();
    group('furn');
    var FIN = { sun: .55, sunDir: [.3, -.75, -.6], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP, nightFill: 0 };
    FIN.art = 0;
    return {
      finish: FIN,
      rug: [0, 0, 44, 80], glows: glows, mirror: MIRRORS.gallery,
      entry: [100, 452], look: [CX, 44, 352]
    };
  }

  var spec = {
    id: 'retail', name: 'Retail store', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [SHOP[0], W - DOOR[1]], kind: 'window', y: [10, 120], cols: 2 }, { wall: 'C', u: [W - DOOR[0], SHOP[1]], kind: 'window', y: [10, 120], cols: 2 },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'A', u: STOCK, kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    glassCut: { glassD: 'D' },
    emit: { daylight: [2.1, 2.2, 2.4], downlight: [80, 70, 56], led: [16, 11.6, 6.4], glass: [5.6, 3.8, 1.7], bulb: [34, 21, 8] },
    beam: { downlight: 48 },
    softboxes: [
      [[.36, .37, .4], [SHOP[0], 12, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, 106, 0], [0, 0, -1]],
      [[.75, .7, .58], [8, 16, L - 7], [W - 16, 0, 0], [0, 90, 0], [0, -.5, -.866], 30],
      [[.075, .075, .078], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]]
    ],
    view: {
      exposure: 1.45, balance: [1.0, .985, .965], pool: .12,
      start: { yaw: 34, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [100, 452], look: [CX, 44, 352],
      env: [W / 2, 60, L / 2], rug: [0, 0, 44, 80],
      mirror: MIRRORS.gallery,
      glows: []
    }
  };

  /* the controls (js/configurator.js): parts with their options, and the two themes */
  spec.ui = {
    tab: 'Retail store', title: 'Retail store', single: true,
    blurb: 'A 22 by 40 ft boutique with a glass shopfront and two window platforms, display bays down both long walls with a feature niche in each, three centre fixtures, two trial rooms with a three-way mirror, and the cash counter at the back.',
    strip: [['paint', 1], ['joinery', 1], ['accent', .8], ['stone', .8], ['floor', 1.2]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The plaster on the walls', opts: [
        ['white', 'Gallery white', '#fafaf8', { paint: '#fafaf8' }],
        ['warm', 'Warm white', '#f4f0e8', { paint: '#f4f0e8' }],
        ['cream', 'Lime cream', '#f0e6d2', { paint: '#f0e6d2' }],
        ['haldi', 'Pale turmeric', '#eedcb2', { paint: '#eedcb2' }],
        ['lime', 'Warm limewash', '#d9c49e', { paint: '#d9c49e' }],
        ['ivory', 'Warm ivory limewash', '#e7dbc3', { paint: '#e7dbc3' }],
        ['taupe', 'Warm taupe limewash', '#8c7a67', { paint: '#8c7a67' }]
      ] },
      { id: 'feature', name: 'Plinths and linings', note: 'The plinths, fins and headers, or the lining of the almirahs', opts: [
        ['chalk', 'Chalk white', '#f3f2ee', { feature: '#f3f2ee', featureGrain: 0 }],
        ['putty', 'Putty', '#e3ded4', { feature: '#e3ded4', featureGrain: 0 }],
        ['ivory', 'Ivory', '#ece1cb', { feature: '#ece1cb', featureGrain: 0 }],
        ['oxide', 'Red oxide', '#9a4a36', { feature: '#9a4a36', featureGrain: 0 }],
        ['walnut', 'Dark walnut', '#3e2a1e', { feature: '#3e2a1e', featureGrain: .8 }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Stone, microcement or red oxide', opts: [
        ['stone', 'Honed travertine', ['#cdbb9d', '#b8a383'], { floor: '#cdbb9d', floorB: '#b8a383', floorKind: 2 }],
        ['micro', 'Pale microcement', ['#ecebe7', '#d8d5ce'], { floor: '#ecebe7', floorB: '#d8d5ce', floorKind: 9 }],
        ['grey', 'Grey microcement', ['#c9c6c0', '#b3afa8'], { floor: '#c9c6c0', floorB: '#b3afa8', floorKind: 9 }],
        ['oxblood', 'Honed oxblood', ['#4f1d16', '#3b140f'], { floor: '#4f1d16', floorB: '#3b140f', floorKind: 15 }],
        ['oxide', 'Red oxide', ['#8f3b2a', '#6f2a1d'], { floor: '#8f3b2a', floorB: '#6f2a1d', floorKind: 9 }],
        ['black', 'Black oxide', ['#2b2826', '#1c1a19'], { floor: '#2b2826', floorB: '#1c1a19', floorKind: 9 }],
        ['smoked', 'Smoked oak', ['#3a2a1e', '#2f2218'], { floor: '#3a2a1e', floorB: '#2f2218', floorKind: 1 }]
      ] },
      { id: 'wood', name: 'Timber', note: 'The chair and the doors, or the display tables and the platform', opts: [
        ['ash', 'Pale ash', '#d9c8a8', { wood: '#d9c8a8', woodGrain: .7 }],
        ['oak', 'Oak', '#b89066', { wood: '#b89066', woodGrain: .8 }],
        ['teak', 'Teak', '#7a4c2a', { wood: '#7a4c2a', woodGrain: 1 }],
        ['rosewood', 'Dark rosewood', '#3f2618', { wood: '#3f2618', woodGrain: 1 }]
      ] },
      { id: 'joinery', name: 'Joinery', note: 'The almirahs, bays, counter and trial rooms', opts: [
        ['white', 'White lacquer', '#f2f1ed', { joinery: '#f2f1ed', joineryGrain: 0 }],
        ['black', 'Black stain', '#211f1d', { joinery: '#211f1d', joineryGrain: .4 }],
        ['teak', 'Teak', '#6e4526', { joineryGrain: 1, joinery: '#6e4526' }],
        ['rosewood', 'Rosewood', '#4a2a1c', { joinery: '#4a2a1c', joineryGrain: 1 }],
        ['walnut', 'Walnut', '#4e3222', { joinery: '#4e3222', joineryGrain: 1 }]
      ] },
      { id: 'seats', name: 'Upholstery', note: 'The seat pads, or the pink silks', opts: [
        ['boucle', 'Ivory boucle', '#eeebe4', { sofa: '#eeebe4', sheen: .4, gloss: 0 }],
        ['oat', 'Oatmeal', '#d6ccba', { sofa: '#d6ccba', sheen: .4, gloss: 0 }],
        ['rani', 'Rani pink silk', '#d23a6e', { sofa: '#d23a6e', sheen: 1.1, gloss: .15 }],
        ['rose', 'Deep rose silk', '#b5285a', { sofa: '#b5285a', sheen: 1.1, gloss: .15 }],
        ['jewel', 'Jewel rani', '#8f2450', { sofa: '#8f2450', sheen: 1, gloss: .1 }],
        ['velvet', 'Rust velvet', '#5a2618', { sofa: '#5a2618', sheen: 1, gloss: .05 }]
      ] },
      { id: 'accent', name: 'Accent cloth', note: 'The hero coat and bags, or the crimson silks and bolsters', opts: [
        ['camel', 'Camel', '#8a6240', { accent: '#8a6240' }],
        ['rust', 'Rust', '#9a4a2a', { accent: '#9a4a2a' }],
        ['crimson', 'Crimson', '#b3202a', { accent: '#b3202a' }],
        ['madder', 'Madder', '#8f2a1f', { accent: '#8f2a1f' }],
        ['ruby', 'Ruby', '#841a2e', { accent: '#841a2e' }]
      ] },
      { id: 'stone', name: 'Stone', note: 'The cash block or the counter top', opts: [
        ['travertine', 'Raw travertine', ['#b9a58a', '#977f61'], { stone: '#b9a58a', vein: '#977f61' }],
        ['limestone', 'Limestone', ['#d8d0c0', '#b8ad97'], { stone: '#d8d0c0', vein: '#b8ad97' }],
        ['marble', 'White marble', ['#f2f0ea', '#a9a59c'], { stone: '#f2f0ea', vein: '#a9a59c' }],
        ['green', 'Green marble', ['#4c5a4d', '#cfd3c6'], { stone: '#4c5a4d', vein: '#cfd3c6' }]
      ] },
      { id: 'print', name: 'Print panels', note: 'The block-printed panels', opts: [
        ['madder', 'Madder and indigo', ['#efe4cc', '#9b2d20', '#2f3e5c'], { rug: ['#efe4cc', '#9b2d20', '#2f3e5c', 1] }],
        ['indigo', 'Indigo lattice', ['#e8e2d2', '#2f3e5c', '#b0532e'], { rug: ['#e8e2d2', '#2f3e5c', '#b0532e', 2] }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'The rails, handles and lamps', opts: [
        ['bronze', 'Dark bronze', '#6e5238', { metal: [.22, .15, .09], rough: 1.8, brushed: '#6e5238' }],
        ['steel', 'Blackened steel', '#2a2a2a', { metal: [.05, .05, .05], rough: 2.6, brushed: '#2a2a2a' }],
        ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.5, .5, .49], rough: 2.2, brushed: '#b8b6b0' }],
        ['brass', 'Brass', '#c39a52', { metal: [.56, .40, .17], rough: 1.5, brushed: '#b38a4a' }],
        ['antique', 'Antique brass', '#9c7a3c', { metal: [.40, .29, .12], rough: 2.1, brushed: '#9c7a3c' }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the spots and lamps', opts: [
        ['white', 'Gallery white', '#f6f1e6', { light: 'white' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }]
      ] }
    ],
    looks: [
      { id: 'gallery', name: 'Walnut atelier', line: 'Walnut-lined bays on warm taupe limewash, travertine plinths at three heights, one camel coat before a curved fluted oxblood screen, smoked oak, brass sconces and pendants, oxblood velvet curtains',
        set: { paint: 'taupe', feature: 'walnut', floor: 'smoked', wood: 'rosewood', joinery: 'walnut', seats: 'velvet', accent: 'camel', stone: 'travertine', print: 'madder', fittings: 'brass', light: 'warm' },
        extra: { trim: '#b3a28c', linen: '#e8e0d0', fabric: '#5e4b3c', drape: '#4a1c18', pot: '#3b3936', ceramic: '#f1efea', sanitary: '#c9cccc', cane: '#c9b08a', c1: '#2c150f', art: ['#e6d6b8', '#4a1a14', '#b8894a'], mix: [1.12, .5, .5], glaze: .5, night: { day: .004, lamps: 2.5, accent: 2.4, exposure: .95 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.retail = spec; }
})(this);
