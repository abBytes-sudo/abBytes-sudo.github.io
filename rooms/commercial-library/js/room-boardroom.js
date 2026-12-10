/* The boardroom: 16 ft by 26 ft with a 10 ft ceiling, twelve seats, behind a glass front on a 4 ft strip of
   corridor (so the model is 16 ft by 30 ft). The screen wall at the far end, three windows on the right, the
   long feature wall on the left. Four themes, each with its own table, chairs, lights, wall finish and storage:
   Stone & skylight, Glass & graphite, Indigo studio, Limewash & oak. The tables, chairs, credenzas, ledge and
   lights of the three newer looks are built in this file, not taken from the kit.
   (The two looks they replaced, Walnut & marble and Teak & cane, are in parked/room-boardroom-before-new-looks.js.)
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js boardroom      World: x west to east 0..192, z from the screen wall 0..360. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 192, L = 360, RL = 312, H = 120;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the screen wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the windows
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the far side of the corridor
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the feature wall (u = 360 - z)
  };
  var STYLES = ['stone', 'graphite', 'indigo', 'limewash'];
  var CX = 96, CZ = 156;                                              // the middle of the table
  var WIN = [[30, 90], [126, 186], [222, 282]];                       // the windows, along z
  var NICHE = [150, 258];                                             // the 9 ft niche on wall D, in u
  var RAFT = [48, 60, 144, 252];
  var DOOR = [140, 182];
  var DOWN = [[22, 40], [22, 104], [22, 208], [22, 272], [170, 60], [170, 156], [170, 252], [48, 336], [144, 336]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };

    /* ---------------- shared parts ---------------- */
    /* twelve chairs: five a side, one at each end. fn builds one facing +z; back: how far its origin is behind the seat's middle */
    function seats(fn, back) {
      var list = [];
      [-60, -30, 0, 30, 60].forEach(function (dz) { list.push([CX - 35, CZ + dz, 1, 0], [CX + 35, CZ + dz, -1, 0]); });
      list.push([CX, CZ - 94, 0, 1], [CX, CZ + 94, 0, -1]);
      list.forEach(function (p) { piece('chair'); put(p[0] - p[2] * (back || 0), p[1] - p[3] * (back || 0), p[2], p[3], fn); });
    }
    /* the table runs along z: K.diningTable is built along its own x */
    function table(o) { K.nest(K.facing([CX, 0, CZ], [1, 0, 0]), function () { K.diningTable(0, 0, 168, 54, 30, o); }); }
    /* the credenza inside the glass front: x 14..98, 18 deep, its back to the glass */
    function credenza(o) {
      piece('credenza');
      K.nest(K.facing([98, 0, RL - 1.2], [0, 0, -1]), function () { K.sideboard(0, 84, o.h || 30, 18, o); });
      var y = o.h || 30;
      piece('credenza-things', 'none');
      K.tray(22, 298, 44, 308, y, o.trayM === undefined ? M.wood : o.trayM);
      K.liteBottle(27, 303, y + .35, 9.5, 1.6, M.ceramic, 2);
      inGroup('clear', function () { [[33, 301], [37, 304.5], [40.5, 301], [33.5, 306]].forEach(function (p) { K.glassCup(p[0], p[1], y + .35, 4, 1.3); }); });
      rbox(74, y, 297, 86, y + 13, 309, .6, M.black, 12);                 // the coffee machine
      box(76, y + 3, 295.6, 84, y + 4, 297, M.metal, 30); box(77.5, y + 9.5, 296.4, 82.5, y + 11.5, 297, M.metal, 30);
      [[66, 300], [69.5, 304.5]].forEach(function (p) { K.lathe(p[0], p[1], [[0, y + .3], [1.2, y + .3], [1.5, y + 2.6], [1.3, y + 2.6], [1.1, y + .5], [0, y + .5]], 8, M.ceramic, { step: 99 }); });
    }
    /* what lies on the table: laptops, pads, glasses and a tray of water in the middle */
    function tableThings(o) {
      o = o || {};
      piece('table-things', 'none');
      K.laptop(CX - 15, CZ - 30, 30, -PI / 2, o.caseM); K.laptop(CX + 15, CZ + 30, 30, PI / 2, o.caseM); K.laptop(CX, CZ - 72, 30, PI, o.caseM);
      [[-1, -60], [-1, 0], [-1, 60], [1, -60], [1, -30], [1, 0], [1, 60]].forEach(function (p) {
        box(CX + p[0] * 13, 30, CZ + p[1] - 4.2, CX + p[0] * 21, 30.4, CZ + p[1] + 4.2, M.linen, 30, 'y');
        tube(function (s) { return [CX + p[0] * 11.4, 30.2, CZ + p[1] - 3 + 6 * s]; }, .16, 1, 4, M.black);
      });
      inGroup('clear', function () { [-60, -30, 0, 30, 60].forEach(function (dz) { [-1, 1].forEach(function (sd) { K.glassCup(CX + sd * 9, CZ + dz + sd * 7, 30, 4.2, 1.3); }); }); });
      if (o.tray !== false) { K.tray(CX - 5, CZ + 3, CX + 5, CZ + 21, 30, o.trayM === undefined ? M.metal : o.trayM); K.liteBottle(CX, CZ + 8, 30.35, 10, 1.7, M.ceramic, 2); K.liteBottle(CX + 1, CZ + 15, 30.35, 8.5, 1.4, M.black, 0); }
      [CZ - 28, CZ + 28].forEach(function (z) { rbox(CX - 3, .02, z - 3, CX + 3, .2, z + 3, .08, M.metal, 30); });      // the floor boxes, at thirds
    }
    /* the niche on the feature wall (wall axes): a framed recess with lit shelves and a few things on them */
    function niche(m, backM, ys, o) {
      o = o || {};
      var u0 = NICHE[0], u1 = NICHE[1], y0 = o.y0 || 30, y1 = o.y1 || 100, dep = o.dep || 9;
      plane([u0, y0, .25], [u1 - u0, 0, 0], [0, y1 - y0, 0], backM, 4);
      [[u0 - 1.4, u0], [u1, u1 + 1.4]].forEach(function (q) { box(q[0], y0 - 1.4, 0, q[1], y1 + 1.4, dep, m, 12, 'z'); });
      [[y0 - 1.4, y0], [y1, y1 + 1.4]].forEach(function (q) { box(u0, q[0], 0, u1, q[1], dep, m, 12, 'z'); });
      if (o.mid !== false) [1, 2].forEach(function (k) { var u = u0 + (u1 - u0) * k / 3; box(u - .5, y0, 0, u + .5, y1, dep - .6, m, 12, 'z'); });
      K.reseed(o.seed || 7);
      [y0].concat(ys).forEach(function (y, k) {
        if (k) { box(u0, y - 1, 0, u1, y, dep - .4, m, 12, 'z'); plane([u0 + 1, y - 1.06, dep - 2.6], [u1 - u0 - 2, 0, 0], [0, 0, .9], M.led, 12); }
        for (var b = 0; b < 3; b++) {
          var a = u0 + (u1 - u0) * b / 3 + 3, e = u0 + (u1 - u0) * (b + 1) / 3 - 3, r = K.rnd(), c = (a + e) / 2;
          if (r < .34) { K.bookRow(a, a + 12 + K.rnd() * 8, y, .8, dep - 2.5); K.vase(e - 5, dep / 2, y, 8 + K.rnd() * 3, 2.4, K.rnd() < .5 ? M.ceramic : M.pot, Math.floor(K.rnd() * 3)); }
          else if (r < .67) { K.bookStack(c - 6, y, dep / 2, 3, 8.5, 6, .2); K.bowl(c + 8, dep / 2, y, 4, 2.2, o.bowlM === undefined ? M.ceramic : o.bowlM); }
          else { K.vase(c - 6, dep / 2, y, 11, 2.6, M.pot, 1); K.vase(c + 2, dep / 2, y, 6.5, 2.8, M.ceramic, 2); K.orb(c + 10, y + 2.4, dep / 2, 2.4, o.bowlM === undefined ? M.metal : o.bowlM, 10); }
        }
      });
      plane([u0 + 1, y1 - .06, dep - 2.6], [u1 - u0 - 2, 0, 0], [0, 0, .9], M.led, 12);
    }
    function windowsAndBlinds(kind, hem, o) {
      WIN.forEach(function (w) { K.windowAt(w[0], w[1], 30, 96, 2); if (kind) K.blind(w[0] - 2, w[1] + 2, 100, hem, kind, o); });
    }
    var off = function (d) { return K.frameOf([0, 0, d], [1, 0, 0], [0, 1, 0], [0, 0, 1]); };

    /* ================= the four themes ================= */
    var ST = {};

    /* ---------------- pieces the new looks build for themselves ---------------- */
    var sm = function (a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    var lerp = K.lerp;
    /* chairs round the table: list of [x, z, fx, fz], each chair built facing +z with its seat's middle at 0 */
    function place(list, fn) { list.forEach(function (p) { piece('chair'); put(p[0], p[1], p[2], p[3], fn); }); }
    /* five a side at dz, one at each end; side(dz): how far out from the table's middle line the seat sits */
    function around(dzs, side, end) {
      var list = [];
      dzs.forEach(function (dz) { var x = side(dz); list.push([CX - x, CZ + dz, 1, 0], [CX + x, CZ + dz, -1, 0]); });
      list.push([CX, CZ - end, 0, 1], [CX, CZ + end, 0, -1]);
      return list;
    }
    /* what sits on a credenza or a ledge at height y: a tray, a carafe, glasses, a coffee machine, two cups */
    function topThings(y, x0, z0, o) {
      o = o || {};
      piece('credenza-things', 'none');
      K.tray(x0, z0, x0 + 22, z0 + 10, y, def(o.trayM, M.wood));
      K.liteBottle(x0 + 5, z0 + 5, y + .35, 9.5, 1.6, M.ceramic, 2);
      inGroup('clear', function () { [[11, 3], [15, 6.5], [18.5, 3], [11.5, 8]].forEach(function (p) { K.glassCup(x0 + p[0], z0 + p[1], y + .35, 4, 1.3); }); });
      if (o.machine !== false) {
        var mx = x0 + 52;
        rbox(mx, y, z0 - 1, mx + 12, y + 13, z0 + 11, .6, M.black, 12);
        box(mx + 2, y + 3, z0 - 2.4, mx + 10, y + 4, z0 - 1, M.metal, 30); box(mx + 3.5, y + 9.5, z0 - 1.6, mx + 8.5, y + 11.5, z0 - 1, M.metal, 30);
        [[mx - 8, z0 + 2], [mx - 4.5, z0 + 6.5]].forEach(function (p) { K.lathe(p[0], p[1], [[0, y + .3], [1.2, y + .3], [1.5, y + 2.6], [1.3, y + 2.6], [1.1, y + .5], [0, y + .5]], 8, M.ceramic, { step: 99 }); });
      }
    }
    var def = function (v, d) { return v === undefined ? d : v; };
    /* a concave plaster fillet filling a vertical corner (wall axes, the corner at u = uc; dir +1 when the room
       runs on towards larger u, -1 when towards smaller) */
    function roundCorner(uc, dir, r, y1) {
      K.surf(K.range(8), [0, 1], function (s, t) { var a = s * PI / 2; return [uc + dir * (r - r * Math.sin(a)), t * y1, r - r * Math.cos(a)]; }, M.paint, { n: function (s) { var a = s * PI / 2; return [dir * Math.sin(a), 0, Math.cos(a)]; } });
    }
    /* a plaster cove where the wall meets the ceiling (wall axes, the wall face at d0) */
    function cove(u0, u1, d0, r) {
      K.surf([0, 1], K.range(6), function (s, t) { var a = t * PI / 2; return [lerp(u0, u1, s), H - r + r * Math.sin(a), d0 + r - r * Math.cos(a)]; }, M.paint, { n: function (s, t) { var a = t * PI / 2; return [0, -Math.sin(a), Math.cos(a)]; } });
    }

    /* ---- Stone & skylight: honed travertine, pale lime plaster with rounded corners, a pale wool carpet in a
            travertine border, thin lines of blackened steel; an oval travertine table on two stone drums under a
            glowing oval of the same shape in the ceiling, low shell chairs on four-star bases, a travertine ledge
            on the wall, a screen that drops from a slot in the ceiling ---- */
    /* the shell chair: one wool shell, seat and low back in one, on a four-star base of blackened steel */
    function shellChair() {
      var R = 9.4, sy = 17.6, top = 28.2, m = M.sofa, SS = K.range(36), PP = K.range(12);
      var k = function (s) { return 1 - sm(1.2, 2.3, Math.abs((2 * s - 1) * PI)); };
      var prof = function (s, p, outer) {
        var ph = (2 * s - 1) * PI, kk = k(s), r, y, q;
        if (p < .5) { q = p / .5; r = (R + (outer ? 1.1 : 0)) * q; y = outer ? sy - 2.4 + 1.6 * q * q : sy + .5 * q * q; }
        else { q = (p - .5) / .5; r = R + (outer ? 1.1 : 0) + (1.4 + 1.6 * kk) * Math.sin(q * PI / 2); y = sy + .5 + ((top - sy - .5) * kk + .7 * (1 - kk)) * q - (outer ? .8 * (1 - q) : 0); }
        return [r * Math.sin(ph), y, -r * Math.cos(ph)];
      };
      K.surf(SS, PP, function (s, p) { return prof(s, p, false); }, m, { out: function (q) { return [-q[0], 12, -q[2]]; } });
      K.surf(SS, PP, function (s, p) { return prof(s, p, true); }, m, { out: function (q) { return [q[0], -12, q[2]]; } });
      tube(function (s) { var a = prof(s, 1, false), b = prof(s, 1, true); return [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]; }, .62, 36, 6, m);
      K.rodY(0, 0, 3, sy - 2.3, 1.15, M.metal, 10);
      K.disc(0, 0, sy - 3, 4.6, .6, M.metal, 16);
      for (var i = 0; i < 4; i++) (function (a) {
        var c = Math.cos(a), sn = Math.sin(a);
        tube(function (s) { return [12.5 * s * c, 3.4 - 2.2 * s, 12.5 * s * sn]; }, .7, 2, 6, M.metal);
        K.orb(12.5 * c, 1, 12.5 * sn, .95, M.metal, 8);
      })(PI / 4 + i * PI / 2);
    }
    var OVAL = { a: 36, b: 96, n: 2.4 };                               // the table and the light above it: half width, half length, squareness
    var ovalX = function (dz) { return OVAL.a * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dz) / OVAL.b, OVAL.n)), 1 / OVAL.n); };
    var LEDGE = [34, 300];                                             // the ledge along the feature wall, along z (22 ft)
    ST.stone = {
      skirt: { A: [], B: [], D: [[0, 48]] },
      downs: [[48, 336], [144, 336]],
      A: function () {
        roundCorner(0, 1, 10, H); roundCorner(W, -1, 10, H);
        /* the screen, let down from its slot: matt white with a black border and a weighted bar */
        var u0 = 42, u1 = 150, y0 = 40;
        plane([u0, y0, 5.2], [u1 - u0, 0, 0], [0, H - .4 - y0, 0], M.trim, 8);
        [[u0, u1, H - 14, H - .4], [u0, u1, y0, y0 + 2.4]].forEach(function (q) { plane([q[0], q[2], 5.24], [q[1] - q[0], 0, 0], [0, q[3] - q[2], 0], M.black, 30); });
        [[u0, u0 + 1.6], [u1 - 1.6, u1]].forEach(function (q) { plane([q[0], y0, 5.24], [q[1] - q[0], 0, 0], [0, H - .4 - y0, 0], M.black, 30); });
        tube(function (s) { return [lerp(u0 - .4, u1 + .4, s), y0 - .5, 5.2]; }, .75, 3, 8, M.black);
      },
      B: function () { windowsAndBlinds('roller', 92, { m: M.drape }); },
      C: function () {},
      D: function () {
        /* the ledge: honed travertine on a hidden bracket, a thin line of light under it, a steel line above */
        var u0 = L - LEDGE[1], u1 = L - LEDGE[0];
        box(u0, 28, 0, u1, 30.4, 12, M.stone, 12);
        plane([u0 + 1, 27.94, 1.2], [u1 - u0 - 2, 0, 0], [0, 0, 1], M.led, 12);
        box(u0, 54, 0, u1, 54.4, .3, M.black, 30, 'z');
        box(48, 0, 0, L, .4, .3, M.black, 60, 'z');
      },
      ceiling: function () {
        /* the slot the screen drops from */
        plane([40, H - .06, 3.8], [112, 0, 0], [0, 0, 2.8], M.black, 30);
        /* the stretched membrane over the table: an oval of light in a thin plaster lip */
        var e = 2 / OVAL.n, a = OVAL.a + 4, b = OVAL.b + 4;
        var rim = function (s, kk) { var th = 2 * PI * s, c = Math.cos(th), sn = Math.sin(th); return [CX + a * kk * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e), CZ + b * kk * (sn < 0 ? -1 : 1) * Math.pow(Math.abs(sn), e)]; };
        K.surf(K.range(64), K.range(5), function (s, t) { var q = rim(s, t); return [q[0], H - .35, q[1]]; }, M.led, { n: function () { return [0, -1, 0]; } });
        K.surf(K.range(64), [0, 1], function (s, t) { var q = rim(s, 1 + .06 * t); return [q[0], H - .3, q[1]]; }, M.trim, { n: function () { return [0, -1, 0]; } });
        K.surf(K.range(64), [0, 1], function (s, t) { var q = rim(s, 1.06); return [q[0], H - .3 - 1.4 * t, q[1]]; }, M.trim, { out: function (p) { return [p[0] - CX, 0, p[2] - CZ]; } });
        K.surf(K.range(64), [0, 1], function (s, t) { var q = rim(s, 1); return [q[0], H - .3 - 1.4 * t, q[1]]; }, M.trim, { out: function (p) { return [CX - p[0], 0, CZ - p[2]]; } });
        K.surf(K.range(64), [0, 1], function (s, t) { var q = rim(s, 1 + .06 * t); return [q[0], H - 1.7, q[1]]; }, M.trim, { n: function () { return [0, -1, 0]; } });
        glow(CX, H - 20, CZ, 70, .04);
      },
      furnish: function () {
        /* the travertine border round a pale wool carpet, a steel line between them */
        group('floor');
        [[0, 0, W, 22], [0, RL - 22, W, RL], [0, 22, 22, RL - 22], [W - 22, 22, W, RL - 22]].forEach(function (q) { plane([q[0], .06, q[1]], [0, 0, q[3] - q[1]], [q[2] - q[0], 0, 0], M.stone, 12); });
        [[22, 22, W - 22, 22.4], [22, RL - 22.4, W - 22, RL - 22], [22, 22.4, 22.4, RL - 22.4], [W - 22.4, 22.4, W - 22, RL - 22.4]].forEach(function (q) { plane([q[0], .08, q[1]], [0, 0, q[3] - q[1]], [q[2] - q[0], 0, 0], M.black, 60); });
        group('furn');
        piece('table', 'round');
        K.ovalSlab(CX, CZ, OVAL.a, OVAL.b, OVAL.n, 27.6, 30, M.stone);
        [CZ - 50, CZ + 50].forEach(function (z) { K.lathe(CX, z, [[0, 0], [17, 0], [17, .4], [16.6, .8], [16.6, 27.2], [17, 27.6], [0, 27.6]], 40, M.stone, { step: 99 }); });
        place(around([-72, -36, 0, 36, 72], function (dz) { return ovalX(dz) + 13; }, OVAL.b + 12), shellChair);
        tableThings({ trayM: M.stone });
        piece('ledge-things', 'none');
        K.tray(1.5, 246, 10.5, 268, 30.4, M.stone);
        K.liteBottle(6, 251, 30.75, 9.5, 1.6, M.ceramic, 2);
        inGroup('clear', function () { [[4, 257], [7.5, 260], [4, 263.5], [8, 265]].forEach(function (p) { K.glassCup(p[0], p[1], 30.75, 4, 1.3); }); });
        K.lathe(7, 290, [[0, 30.4], [4.6, 30.4], [5.2, 31.4], [5.4, 33.6], [5, 34], [0, 34]], 24, M.stone, { step: 99 });
        K.vase(6.5, 298, 30.4, 15, 2.8, M.ceramic, 1); K.stems(6.5, 298, 45, 12, 3);
      }
    };

    /* ---- Indigo studio: indigo wool over acoustic panels on every wall, pale ash, cobalt saddle leather, a deep
            blue loop carpet, satin nickel; a racetrack ash table with a stitched leather writing inlay and a flush
            power trough, chairs in the wall fabric on ash legs, a long ash credenza with fabric doors, two fabric
            screens that slide over the display, a slot of light round the ceiling's edge ---- */
    function fabricPanels(u0, u1, y0, y1, w) {
      var n = Math.max(1, Math.round((u1 - u0) / w)), pw = (u1 - u0) / n;
      for (var i = 0; i < n; i++) rbox(u0 + i * pw + .3, y0 + .3, 0, u0 + (i + 1) * pw - .3, y1 - .3, 1.6, .6, M.feature, 30);
    }
    function fabricChair() {
      var m = M.fabric;
      rbox(-9.5, 15.2, -8.6, 9.5, 18.6, 9.4, 1.5, m, 30, function (p) { var u = p[0] / 9.5, t = Math.max(0, (p[1] - 17) / 1.6); return [p[0], p[1] + .45 * t * (1 - u * u), p[2]]; });
      rbox(-9.6, 19.4, -11.4, 9.6, 33.4, -8.9, 1.2, m, 30, function (p) { var u = p[0] / 9.6; return [p[0], p[1], p[2] + 1.3 * u * u - .14 * (p[1] - 19.4)]; });
      rbox(-8.6, 17.4, -10.6, 8.6, 20.4, -8.2, .5, m, 30);
      [[-7.9, 7.9, -.5, .4], [7.9, 7.9, .5, .4], [-7.9, -8.6, -.5, -.9], [7.9, -8.6, .5, -.9]].forEach(function (q) {
        tube(function (s) { return [q[0] + q[2] * s, 15.4 * (1 - s), q[1] + q[3] * s]; }, function (s) { return .85 - .3 * s; }, 3, 8, M.wood);
      });
    }
    var TRACK = { hw: 27, hl: 80 };                                    // the racetrack table: half width, half length of the whole
    function stadium(y, k, ins) {                                      // a point on the table's outline: s round it, k from the middle line out
      var r = TRACK.hw - ins, st = TRACK.hl - TRACK.hw;
      return function (s) {
        var c, tot = 4 * st + 2 * PI * r, t = s * tot;
        if (t < 2 * st) return [CX + r * k, y, CZ - st + t];
        t -= 2 * st;
        if (t < PI * r) { c = t / r; return [CX + r * k * Math.cos(c), y, CZ + st + r * k * Math.sin(c)]; }
        t -= PI * r;
        if (t < 2 * st) return [CX - r * k, y, CZ + st - t];
        t -= 2 * st; c = PI + t / r;
        return [CX + r * k * Math.cos(c), y, CZ - st + r * k * Math.sin(c)];
      };
    }
    function trackTable() {
      var S = K.range(120), y0 = 28.2, y1 = 30;
      K.surf(S, K.range(5), function (s, t) { return stadium(y1, lerp(.1, 1, t), 0)(s); }, M.wood, { n: function () { return [0, 1, 0]; } });
      K.surf(S, [0, 1], function (s, t) { return stadium(y1 - (y1 - y0) * t, 1, 0)(s); }, M.wood, { out: function (p) { return [p[0] - CX, 0, Math.max(0, Math.abs(p[2] - CZ) - (TRACK.hl - TRACK.hw)) * Math.sign(p[2] - CZ)]; } });
      K.surf(S, [0, 1], function (s, t) { return stadium(y0, t, 0)(s); }, M.wood, { n: function () { return [0, -1, 0]; } });
      /* the leather: from 4 in inside the edge to the trough, a stitch line round it */
      var lw = (TRACK.hw - 8) / TRACK.hw;                            // the leather a writing zone: 8 in of ash round it
      K.surf(S, K.range(4), function (s, t) { return stadium(y1 + .06, lerp(.3, lw, t), 0)(s); }, M.sofa, { n: function () { return [0, 1, 0]; } });
      tube(function (s) { return stadium(y1 + .08, lw - .03, 0)(s); }, .07, 120, 3, M.linen);
      /* the power trough down the middle, three small nickel task lights standing in it */
      K.surf(S, [0, 1], function (s, t) { return stadium(y1 - 1.4 * t, .1, 0)(s); }, M.black, { out: function (p) { return [CX - p[0], 0, 0]; } });
      K.surf(S, [0, 1], function (s, t) { return stadium(y1 - 1.4, .1 * t, 0)(s); }, M.black, { n: function () { return [0, 1, 0]; } });
      K.surf(S, [0, 1], function (s, t) { return stadium(y1 + .03, lerp(.1, .125, t), 0)(s); }, M.metal, { n: function () { return [0, 1, 0]; } });
      [CZ - 32, CZ, CZ + 32].forEach(function (z) {
        K.disc(CX, z, y1 - 1.3, 1.6, 1.3, M.metal, 12);
        K.rodY(CX, z, y1, y1 + 11, .3, M.metal, 6);
        tube(function (s) { return [CX + 3.2 * Math.sin(s * PI / 2), y1 + 11 + 1.4 * Math.sin(s * PI), z]; }, .3, 6, 5, M.metal);
        K.lathe(CX + 3.4, z, [[0, y1 + 9.2], [2.2, y1 + 9.2], [2.4, y1 + 11.8], [0, y1 + 11.8]], 14, M.metal, { step: 99 });
        K.disc(CX + 3.4, z, y1 + 9.12, 1.9, .08, M.led, 14);
        glow(CX + 3.4, y1 + 6, z, 12, .16);
      });
      /* two ash pedestals */
      [CZ - 44, CZ + 44].forEach(function (z) { rbox(CX - 15, 0, z - 4.5, CX + 15, y0, z + 4.5, 2, M.wood, 12, function (p) { var t = p[1] / y0; return [CX + (p[0] - CX) * (1 - .35 * t * (1 - t) * 4 * .5), p[1], p[2]]; }); });
    }
    function ashCredenza() {
      var x0 = 14, x1 = 126, z1 = RL - 1.2, z0 = z1 - 18, h = 27;
      piece('credenza');
      box(x0 + 2, 0, z0 + 2, x1 - 2, 3.4, z1, M.black, 60, 'y');
      box(x0, 3.4, z0, x1, h - 1.6, z1, M.joinery, 12);
      rbox(x0 - .6, h - 1.6, z0 - .8, x1 + .6, h, z1, .3, M.joinery, 12);
      var n = 4, w = (x1 - x0 - 2) / n;
      for (var i = 0; i < n; i++) rbox(x0 + 1 + i * w + .3, 5, z0 - .8, x0 + 1 + (i + 1) * w - .3, h - 2.6, z0 + .2, .4, M.fabric, 30);
      topThings(h, x0 + 8, z0 + 3, { trayM: M.metal });
    }
    ST.indigo = {
      skirt: { A: [], B: [], D: [[0, 48]] },
      downs: [[48, 336], [144, 336]],
      slots: [[1.6, 1.6, W - 1.6, 4.4], [1.6, 4.4, 4.4, RL - 1.6], [W - 4.4, 4.4, W - 1.6, RL - 1.6]],   // tight to the walls, so the light grazes down the fabric
      bands: function (k) { return k === 'A' ? [[0, H, M.feature]] : k === 'D' ? [[0, H, M.feature, 48, L], [0, H, M.paint, 0, 48]] : k === 'B' ? [[0, H, M.feature, 0, RL], [0, H, M.paint, RL, L]] : [[0, H, M.paint]]; },
      A: function () {
        fabricPanels(0, 44, 0, H, 22); fabricPanels(148, W, 0, H, 22); fabricPanels(44, 148, 0, 28, 26); fabricPanels(44, 148, 98, H, 26);
        K.avWall(58, 134, 42, { m: M.black, pad: 8 });
        plane([58.6, 42.6, 2.66], [75.6 - .2, 0, 0], [0, 76 * 9 / 16 - 1.2, 0], M.black, 30);              // the display, switched off
        /* two fabric screens on a nickel track, slid aside */
        tube(function (s) { return [lerp(18, 174, s), 108, 4.2]; }, .55, 4, 8, M.metal);
        [18, 174].forEach(function (u) { tube(function (s) { return [u, 108, 4.2 * s]; }, .35, 1, 5, M.metal); });
        [[26, 62], [130, 166]].forEach(function (q) { rbox(q[0], 24, 2.8, q[1], 106, 4.6, .7, M.feature, 30); [q[0] + 5, q[1] - 5].forEach(function (u) { tube(function (s) { return [u, 106 + 2 * s, 3.7 + .5 * s]; }, .25, 1, 4, M.metal); }); });
      },
      B: function () {
        [[0, 28], [92, 124], [188, 220], [284, RL]].forEach(function (q) { fabricPanels(q[0], q[1], 0, 48, 34); fabricPanels(q[0], q[1], 48, H, 34); });
        WIN.forEach(function (w) { fabricPanels(w[0] - 2, w[1] + 2, 0, 27, 64); fabricPanels(w[0] - 2, w[1] + 2, 99, H, 64); });
        windowsAndBlinds('roller', 74, { m: M.drape });
      },
      C: function () {},
      D: function () { fabricPanels(48, L, 0, 48, 26); fabricPanels(48, L, 48, H, 26); },
      ceiling: function () { glow(W / 2, H - 6, RL / 2, 90, .03); },
      furnish: function () {
        piece('table'); trackTable();
        place(around([-60, -30, 0, 30, 60], function () { return TRACK.hw + 11; }, TRACK.hl + 11), fabricChair);
        tableThings({ tray: false, caseM: M.metal });
        ashCredenza();
      }
    };

    /* ---- Limewash & oak: hand-trowelled lime plaster on every wall with a plaster cove, pale oak, a wool loop
            carpet, undyed linen; a long plank table on two trestles, ladder-back oak armchairs with linen pads, a
            long low oak credenza, an 18 ft niche in the plaster holding five vessels on a hidden line of light,
            three shallow plaster dishes over the table, sheer curtains ---- */
    var NICHE18 = [96, 312], NY = [34, 64], BUILD = 12;               // the long niche in the built-out wall D: u, y, the wall's depth
    function ladderChair() {
      var m = M.wood, post = function (y) { return -8.6 - 3 * y / 37; };
      [-1, 1].forEach(function (sd) {
        tube(function (s) { var y = 37.5 * s; return [sd * (9.6 - .3 * s), y, post(y)]; }, function (s) { return .85 - .2 * s; }, 4, 8, m);
        K.orb(sd * 9.3, 37.9, post(37.9), .9, m, 8);
        tube(function (s) { return [sd * 9.6, 25 * s, 8.6]; }, function (s) { return .85 - .15 * s; }, 3, 8, m);
        rbox(sd * 9.6 - 1.3, 24.6, post(25) - .4, sd * 9.6 + 1.3, 26, 10.2, .55, m, 30);
        tube(function (s) { return [sd * 9.6, 7, lerp(post(7), 8.6, s)]; }, .45, 2, 6, m);
      });
      tube(function (s) { return [lerp(-9.6, 9.6, s), 6, 8.6]; }, .45, 2, 6, m);
      rbox(-9.6, 15.6, -9, 9.6, 17.6, 9.2, .4, m, 30);
      rbox(-8.8, 17.6, -8.4, 8.8, 19.6, 8.8, 1, M.sofa, 30, function (p) { var u = p[0] / 8.8, t = Math.max(0, (p[1] - 18.6)); return [p[0], p[1] + .35 * t * (1 - u * u), p[2]]; });
      [21.5, 25.8, 30.1, 34.4].forEach(function (y) {
        var z = post(y + 1);
        rbox(-9, y, z - .4, 9, y + 2.3, z + .35, .3, m, 30, function (p) { var u = p[0] / 9; return [p[0], p[1], p[2] - 1.2 * (1 - u * u)]; });
      });
    }
    function trestleTable() {
      var y1 = 30, th = 1.8, hw = 22, hl = 86;
      rbox(CX - hw, y1 - th, CZ - hl, CX + hw, y1, CZ + hl, .4, M.wood, 12);
      [-11, 0, 11].forEach(function (dx) { plane([CX + dx - .08, y1 + .01, CZ - hl + .6], [0, 0, 2 * hl - 1.2], [.16, 0, 0], M.black, 60); });
      [CZ - 58, CZ + 58].forEach(function (z) {
        rbox(CX - 17, y1 - th - 2.8, z - 1.6, CX + 17, y1 - th, z + 1.6, .3, M.wood, 12);
        rbox(CX - 19.5, 0, z - 1.9, CX + 19.5, 2.8, z + 1.9, .3, M.wood, 12);
        [-1, 1].forEach(function (sd) { tube(function (s) { return [CX + sd * lerp(15, 9.5, s), lerp(2.8, y1 - th - 2.8, s), z]; }, 1.7, 1, 4, M.wood); });
      });
      rbox(CX - 1.3, 9, CZ - 58, CX + 1.3, 12.4, CZ + 58, .3, M.wood, 12);
    }
    function oakCredenza() {
      var x0 = 14, x1 = 132, z1 = RL - 1.2, z0 = z1 - 16, h = 22;
      piece('credenza');
      box(x0 + 2.5, 0, z0 + 2.5, x1 - 2.5, 3, z1, M.black, 60, 'y');
      box(x0, 3, z0, x1, h, z1, M.joinery, 12);
      var n = 5, w = (x1 - x0) / n;
      for (var i = 1; i < n; i++) box(x0 + i * w - .2, 4, z0 - .05, x0 + i * w + .2, h - 1.5, z0 + .5, M.black, 30, 'Z');
      plane([x0 + .5, h - 1.2, z0 - .06], [x1 - x0 - 1, 0, 0], [0, .3, 0], M.black, 60);
      topThings(h, x0 + 6, z0 + 3, { trayM: M.wood });
      piece('vessel', 'none'); K.vase(x1 - 14, z0 + 8, h, 15, 5, M.pot, 0); K.stems(x1 - 14, z0 + 8, h + 15, 16, 5);
    }
    function vessels() {
      /* five thrown pots, each its own shape (wall axes: u along the niche, d out from its back) */
      var y = NY[0], d = 6;
      [[118, [[0, 0], [3.4, 0], [5.6, 3], [6, 7], [4, 11.4], [2, 13], [2.2, 15], [0, 15]], M.ceramic],
       [154, [[0, 0], [2.6, 0], [3.4, 6], [3.6, 14], [3, 19.6], [2, 21], [2.4, 22.4], [0, 22.4]], M.pot],
       [196, [[0, 0], [5, 0], [7.4, 2], [7.6, 4.6], [6.4, 6.4], [0, 6.6]], M.accent],
       [240, [[0, 0], [3, 0], [5.2, 5], [5.6, 10], [4.2, 14], [1.4, 16], [1.6, 17.4], [0, 17.4]], M.ceramic],
       [284, [[0, 0], [2.2, 0], [4.4, 3], [4.8, 8], [3.6, 11.4], [0, 11.6]], M.pot]].forEach(function (v) {
        K.lathe(v[0], d, v[1].map(function (q) { return [q[0] * .7, y + q[1]]; }), 18, v[2], { step: 99 });
      });
    }
    function dish(x, z) {
      var y = H - 38;
      tube(function (s) { return [x, lerp(H - .5, y + 3, s), z]; }, .12, 2, 4, M.black);
      K.disc(x, z, H - .9, 1.8, .9, M.paint, 10);
      K.lathe(x, z, [[0, y + 1.2], [7, y + 1.6], [13, y + .6], [15.5, y], [15.7, y + .5], [13, y + 1.5], [7, y + 2.7], [0, y + 3]], 32, M.paint, { step: 99 });
      K.lathe(x, z, [[0, y + 1.05], [5.4, y + 1.05], [5.4, y + 1.15], [0, y + 1.15]], 18, M.shade, { step: 99 });
      glow(x, y - 4, z, 22, .1);
    }
    ST.limewash = {
      skirt: { D: [[0, 48]] },
      bands: function (k) { return [[0, H, M.paint]]; },
      A: function () { K.avWall(58, 134, 42, { m: M.paint, frameM: M.wood, pad: 8 }); cove(BUILD, W, 0, 7); },
      B: function () { WIN.forEach(function (w) { K.windowAt(w[0], w[1], 30, 96, 2); }); cove(0, RL, 0, 7); },
      C: function () {},
      D: function () {
        /* the wall built out 8 in, the niche cut into it */
        var u0 = 48, d = BUILD, a = NICHE18[0], b = NICHE18[1];
        [[u0, a, 0, H], [b, L, 0, H], [a, b, 0, NY[0]], [a, b, NY[1], H]].forEach(function (q) { plane([q[0], q[2], d], [q[1] - q[0], 0, 0], [0, q[3] - q[2], 0], M.paint, 3); });
        plane([u0, 0, 0], [0, 0, d], [0, H, 0], M.paint, 6);
        plane([a, NY[0], d], [b - a, 0, 0], [0, 0, -d + .3], M.paint, 6);
        plane([a, NY[1], .3], [b - a, 0, 0], [0, 0, d - .3], M.paint, 6);
        plane([a, NY[0], .3], [0, NY[1] - NY[0], 0], [0, 0, d - .3], M.paint, 6);
        plane([b, NY[0], d], [0, NY[1] - NY[0], 0], [0, 0, -d + .3], M.paint, 6);
        plane([a, NY[0], .32], [b - a, 0, 0], [0, NY[1] - NY[0], 0], M.feature, 4);
        plane([a + 1, NY[1] - .06, d - 2.4], [b - a - 2, 0, 0], [0, 0, 1], M.led, 12);
        vessels();
        cove(u0, L - BUILD, d, 7);
      },
      ceiling: function () { [CZ - 56, CZ, CZ + 56].forEach(function (z) { dish(CX, z); }); },
      furnish: function () {
        piece('table'); trestleTable();
        place(around([-64, -32, 0, 32, 64], function () { return 22 + 12.5; }, 86 + 12.5), ladderChair);
        tableThings({ trayM: M.wood });
        oakCredenza();
        /* sheer curtains across the window wall: drawn last, the glazing bars show through them */
        group('tallB'); piece('curtain', 'none');
        K.within(K.wallFrame(WALLS.B), function () {
          K.pole(14, 298, 106, 5.4);
          group('sheerB');
          K.surf(K.range(150), K.range(12), function (s, t) { return [K.lerp(18, 294, s), .6 + 104.8 * t, 4.6 + .5 * Math.sin(s * 2 * PI * 52) + .18 * Math.sin(s * 2 * PI * 131)]; }, M.sheer, { out: function () { return [0, 0, 1]; } });
        });
        group('furn');
      }
    };

    /* ---- glass and graphite: a steel-framed glass front, felt fins on the ceiling, a boat-shaped black oak
            table with a cable trough, mesh chairs, a glass writing wall, one long line of light ---- */
    ST.graphite = {
      A: function () { K.avWall(58, 134, 42, { m: M.black, pad: 40 }); },
      B: function () { windowsAndBlinds('roller', 92); },
      C: function () { K.picture(44, 44, 84, 84, 2, M.black, 0); K.picture(92, 44, 132, 84, 0, M.black, 0); },
      D: function () { box(NICHE[0] - 3, 26, 0, NICHE[1] + 3, 29, 3.2, M.metal, 30, 'z'); },
      slots: [[9, 30, 12, 290], [180, 30, 183, 290]],
      ceiling: function () { K.fins(26, 34, 166, 282, H, { m: M.fabric, dep: 10, pitch: 9, wave: 3 }); },
      furnish: function () {
        piece('table');
        K.ovalSlab(CX, CZ, 27, 84, 3.4, 28.4, 30, M.wood);
        [CZ - 54, CZ + 51.6].forEach(function (z) { rbox(CX - 21, 0, z, CX + 21, 28.4, z + 2.4, .35, M.black, 6); });
        rbox(CX - 1.2, 24.4, CZ - 51.6, CX + 1.2, 28.3, CZ + 51.6, .25, M.black, 12);
        rbox(CX - 3, 29.9, CZ - 56, CX + 3, 30.08, CZ + 56, .05, M.black, 60);
        [CZ - 40, CZ, CZ + 40].forEach(function (z) { rbox(CX - 2.6, 30, z - 5, CX + 2.6, 30.2, z + 5, .08, M.metal, 30); });
        seats(function () { K.meetingChair('mesh', { m: M.sofa, frameM: M.black }); });
        tableThings({ tray: false, caseM: M.black });
        credenza({ front: 'plain', n: 4, legs: 'plinth', topM: M.joinery, lift: 4, h: 26, handles: false, trayM: M.black });
        /* the writing wall: a sheet of glass standing off the wall, a faint diagram left on it */
        piece('writing-wall', 'none');
        var z0 = L - NICHE[1], z1 = L - NICHE[0];
        group('glassD'); box(1.6, 30, z0, 2.1, 98, z1, M.clear, 30); plane([1.2, 30, z0], [0, 0, z1 - z0], [0, 68, 0], M.frost, 30);
        group('tallD');
        [[z0 + 4, 34], [z1 - 4, 34], [z0 + 4, 94], [z1 - 4, 94]].forEach(function (q) { tube(function (s) { return [2.6 * s, q[1], q[0]]; }, .7, 1, 6, M.metal); });
        var ink = function (pts, m) { tube(function (s) { var k = s * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i; return [2.2, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f]; }, .16, (pts.length - 1) * 2, 3, m); };
        var bx = function (a, b, c, d, m) { ink([[a, b], [c, b], [c, d], [a, d], [a, b]], m); };
        bx(z0 + 14, 74, z0 + 34, 86, M.accent); bx(z0 + 46, 74, z0 + 66, 86, M.black); bx(z0 + 30, 50, z0 + 50, 62, M.black);
        ink([[z0 + 24, 74], [z0 + 24, 68], [z0 + 40, 68], [z0 + 40, 62]], M.black); ink([[z0 + 56, 74], [z0 + 56, 68], [z0 + 40, 68]], M.black);
        ink([[z0 + 74, 48], [z0 + 80, 60], [z0 + 86, 56], [z0 + 92, 72], [z0 + 98, 78]], M.accent); ink([[z0 + 72, 46], [z0 + 100, 46]], M.black); ink([[z0 + 72, 46], [z0 + 72, 82]], M.black);
        group('furn');
        piece('light', 'none'); K.linearPendant(CX, CZ - 76, CX, CZ + 76, H, 44, { m: M.black, w: 1.9 }); glow(CX, 74, CZ, 34, .05);
        piece('plant', 'round'); K.bush(168, 22, 0, 8, 22, 34, 14, 23, M.black);
      }
    };

    var S = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    var glassKind = { stone: 'clear', graphite: 'steel', indigo: 'fluted', limewash: 'band' }[style] || 'clear';
    var frameM = { stone: M.black, graphite: M.black, indigo: M.metal, limewash: M.wood }[style];
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (S[k]) S[k]();
    }, { skirt: S.skirt || {}, cornice: false, bands: S.bands, step: 3 });

    /* ---------------- floor, furniture, the glass front ---------------- */
    K.floor(W, L, 2.6);
    group('furn');
    S.furnish();
    group('furn');
    piece('glass-front', 'none');
    K.glassFront(0, W, RL, 108, { kind: glassKind, door: DOOR, m: frameM, H: H, swing: 82 });
    piece('corridor-plant', 'round'); K.bush(30, 338, 0, 7.5, 20, 30, 14, 31, M.pot);

    /* ---------------- ceiling ---------------- */
    K.flatCeiling(W, L, H, S.downs || DOWN, S.slots || []);
    S.ceiling();
    (S.downs || DOWN).forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [CX, CZ, CX, CZ], glows: glows };
  }

  var spec = {
    id: 'boardroom', name: 'Boardroom', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WIN.map(function (w) { return { wall: 'B', u: w, kind: 'window' }; }),
    skirt: {},
    tall: { tallB: 'B', tallD: 'D' }, glassCut: { sheerB: 'B', glassD: 'D' },
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.26, .268, .28], [W - 7, 24, 16], [0, 0, 284], [0, 78, 0], [-1, 0, 0]],
      [[.10, .10, .10], [20, H - 2, RL + 6], [152, 0, 0], [0, 0, 36], [0, -1, 0]]
    ].concat(WIN.map(function (w) { return [[1.2, 1.1, .92], [W - 7, 30.5, w[0] + .5], [0, 0, w[1] - w[0] - 1], [0, 33, 0], [-.6, -.76, .25], 80]; })),
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: 34, pitch: 36 }, centre: [96, 30, 176],
      entry: [120, 281], look: [88, 46, 0],
      env: [96, 56, 156], rug: [CX, CZ, CX, CZ],
      glows: []
    }
  };

  /* the controls for this room (js/configurator.js): parts with their options, and the four themes */
  spec.ui = {
    tab: 'Boardroom', title: 'Boardroom',
    blurb: 'A 16 by 26 ft boardroom for twelve behind a glass front: a screen wall, three windows and a long feature wall, in four looks that each bring their own table, chairs, lights and wall finish.',
    strip: [['feature', 1.2], ['paint', 1], ['wood', 1], ['chairs', .8], ['floor', 1]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The plaster on the walls', opts: [
        ['cream', 'Warm cream', '#ede6da', { paint: '#ede6da' }],
        ['cool', 'Cool grey', '#c9cdd2', { paint: '#c9cdd2' }],
        ['lime', 'Lime plaster', '#f1eadc', { paint: '#f1eadc' }],
        ['chalk', 'Chalk white', '#f5f1ea', { paint: '#f5f1ea' }],
        ['greige', 'Greige', '#d8d0c3', { paint: '#d8d0c3' }],
        ['sage', 'Sage', '#b7bea9', { paint: '#b7bea9' }],
        ['pale', 'Pale lime plaster', '#f3eee4', { paint: '#f3eee4' }],
        ['trowel', 'Trowelled lime', '#e9e3d8', { paint: '#e9e3d8' }]
      ] },
      { id: 'feature', name: 'Feature wall', note: 'The long wall, the raft and the screen wall panel', opts: [
        ['walnut', 'Walnut', '#6d4b34', { feature: '#6d4b34', featureGrain: 1 }],
        ['graphite', 'Graphite felt', '#55595f', { feature: '#55595f', featureGrain: 0 }],
        ['teak', 'Teak', '#8a5a2b', { feature: '#8a5a2b', featureGrain: 1 }],
        ['oak', 'Pale oak', '#c9a77c', { feature: '#c9a77c', featureGrain: 1 }],
        ['ebony', 'Smoked oak', '#3d342c', { feature: '#3d342c', featureGrain: .6 }],
        ['green', 'Deep green', '#2f4b3c', { feature: '#2f4b3c', featureGrain: 0 }],
        ['indigo', 'Indigo wool', '#2a3a68', { feature: '#2a3a68', featureGrain: 0 }],
        ['niche', 'Shadowed lime', '#ddd4c4', { feature: '#ddd4c4', featureGrain: 0 }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Stone, carpet tile, terrazzo or timber', opts: [
        ['marble', 'Veined marble tile', ['#f4efe6', '#b3a38c'], { floor: '#f4efe6', floorB: '#b3a38c', floorKind: 0 }],
        ['carpet', 'Charcoal carpet tile', ['#3a3d42', '#2b2e33'], { floor: '#3a3d42', floorB: '#2b2e33', floorKind: 8 }],
        ['terrazzo', 'Grey terrazzo', ['#d8cfc0', '#8c8478'], { floor: '#d8cfc0', floorB: '#8c8478', floorKind: 4 }],
        ['wool', 'Wool loop carpet', ['#e0d9cc', '#cfc7b8'], { floor: '#e0d9cc', floorB: '#cfc7b8', floorKind: 8 }],
        ['oak', 'Oak planks', ['#a7845c', '#8c6a45'], { floor: '#a7845c', floorB: '#8c6a45', floorKind: 1 }],
        ['kota', 'Kota stone', ['#8f9486', '#767b6e'], { floor: '#8f9486', floorB: '#767b6e', floorKind: 2 }],
        ['pale', 'Pale wool carpet', ['#e9e1d2', '#ddd4c2'], { floor: '#e9e1d2', floorB: '#ddd4c2', floorKind: 8 }],
        ['indigo', 'Deep blue loop', ['#2a3550', '#222b42'], { floor: '#2a3550', floorB: '#222b42', floorKind: 8 }]
      ] },
      { id: 'wood', name: 'Table and chair timber', note: 'The table, its base and the chair frames', opts: [
        ['walnut', 'Walnut', '#5a3a26', { wood: '#6b4a33', woodGrain: 1 }],
        ['black', 'Black oak', '#16181b', { wood: '#1d1f22', woodGrain: .5 }],
        ['teak', 'Teak', '#8a5a2b', { wood: '#8a5a2b', woodGrain: 1 }],
        ['oak', 'Pale oak', '#c9a77c', { wood: '#c9a77c', woodGrain: 1 }],
        ['ash', 'White ash', '#ddd0b8', { wood: '#ddd0b8', woodGrain: .8 }],
        ['paleash', 'Pale ash', '#d9c7a6', { wood: '#d9c7a6', woodGrain: .8 }]
      ] },
      { id: 'joinery', name: 'Credenza', note: 'The credenza inside the glass front', opts: [
        ['walnut', 'Walnut', '#6b4a33', { joinery: '#6b4a33', joineryGrain: 1 }],
        ['graphite', 'Graphite', '#33363b', { joinery: '#33363b', joineryGrain: 0 }],
        ['teak', 'Teak', '#8a6440', { joinery: '#8a6440', joineryGrain: 1 }],
        ['oak', 'Pale oak', '#c4a276', { joinery: '#c4a276', joineryGrain: 1 }],
        ['ivory', 'Ivory lacquer', '#e9e3d6', { joinery: '#e9e3d6', joineryGrain: 0 }],
        ['paleash', 'Pale ash', '#d9c7a6', { joinery: '#d9c7a6', joineryGrain: .8 }]
      ] },
      { id: 'stone', name: 'Stone', note: 'The stone table top and the credenza top', opts: [
        ['cream', 'Cream marble', ['#f4efe6', '#a89878'], { stone: '#f4efe6', vein: '#a89878' }],
        ['statuario', 'White marble', ['#e9e7e2', '#8e8b86'], { stone: '#e9e7e2', vein: '#8e8b86' }],
        ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }],
        ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }],
        ['verde', 'Green marble', ['#25392f', '#b8c3b2'], { stone: '#25392f', vein: '#b8c3b2' }],
        ['honed', 'Honed travertine', ['#bcae94', '#8f826b'], { stone: '#bcae94', vein: '#8f826b' }]
      ] },
      { id: 'chairs', name: 'Chair upholstery', note: 'The seats and backs of the twelve chairs', opts: [
        ['navy', 'Navy leather', '#1f3a5f', { sofa: '#1f3a5f', sheen: .5, gloss: .55 }],
        ['graphite', 'Graphite mesh', '#2b2e33', { sofa: '#2b2e33', sheen: .3, gloss: .05 }],
        ['oat', 'Oat cotton', '#d9ccb4', { sofa: '#d9ccb4', sheen: .3, gloss: 0 }],
        ['sage', 'Sage wool', '#7c8b6f', { sofa: '#7c8b6f', sheen: .5, gloss: 0 }],
        ['tan', 'Tan leather', '#a8642f', { sofa: '#a8642f', sheen: .5, gloss: .5 }],
        ['rust', 'Rust wool', '#b5462f', { sofa: '#b5462f', sheen: .5, gloss: 0 }],
        ['oatmeal', 'Oatmeal wool', '#cdbfa6', { sofa: '#cdbfa6', sheen: .4, gloss: 0 }],
        ['cobalt', 'Cobalt saddle leather', '#1f3d93', { sofa: '#1f3d93', sheen: .5, gloss: .45 }],
        ['linen', 'Undyed linen', '#d6cdba', { sofa: '#d6cdba', sheen: .3, gloss: 0 }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'The lights, the frames, the handles and the bases', opts: [
        ['brass', 'Antique brass', '#8f7445', { metal: [.38, .27, .12], rough: 1.7 }],
        ['aluminium', 'Brushed aluminium', '#b8b6b0', { metal: [.50, .50, .49], rough: 2.2 }],
        ['beaten', 'Beaten brass', '#c39a52', { metal: [.56, .40, .17], rough: 1.5 }],
        ['bronze', 'Dark bronze', '#6e5238', { metal: [.22, .15, .09], rough: 1.8 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }],
        ['steel', 'Blackened steel', '#2b2b2b', { metal: [.05, .05, .05], rough: 2.8 }],
        ['nickel', 'Satin nickel', '#b9b7b0', { metal: [.46, .46, .44], rough: 2.4 }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps, the downlights and the cove', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Cool white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'stone', name: 'Stone & skylight', line: 'Honed travertine, pale lime plaster with rounded corners, an oval table under an oval of light, shell chairs in oatmeal wool',
        set: { paint: 'pale', feature: 'niche', floor: 'pale', wood: 'ash', joinery: 'ivory', stone: 'honed', chairs: 'oatmeal', fittings: 'steel', light: 'white' },
        extra: { trim: '#f5f1e8', linen: '#efe9df', ceramic: '#ece5d8', pot: '#b9a98c', drape: '#efe8dc', accent: '#b9a98c', cane: '#c4a679', fabric: '#d9d2c4', art: ['#e9e1d2', '#c9b89a', '#2b2b2b'], mix: [1.15, .14], night: { day: .03, lamps: 2.1, exposure: .95, light: 'sun' }, dayExposure: .88, exposure: 1 } },
      { id: 'graphite', name: 'Glass & graphite', line: 'Steel-framed glass, felt fins, black oak, mesh chairs, one line of light',
        set: { paint: 'cool', feature: 'graphite', floor: 'carpet', wood: 'black', joinery: 'graphite', stone: 'nero', chairs: 'graphite', fittings: 'aluminium', light: 'white' },
        extra: { trim: '#e3e5e6', linen: '#e9eaea', ceramic: '#dfe1e2', pot: '#2b2e33', drape: '#d9dcdf', accent: '#19b8a6', cane: '#c4a679', fabric: '#6f747b', art: ['#c9cdd2', '#19b8a6', '#1c1e21'], mix: [1.9, .7], night: { day: .03, lamps: 2.9, exposure: 1.15 }, dayExposure: 1.15, exposure: 1.06 } },
      { id: 'indigo', name: 'Indigo studio', line: 'Indigo wool on every wall, pale ash, a racetrack table with a cobalt leather inlay, a slot of light round the ceiling',
        set: { paint: 'cool', feature: 'indigo', floor: 'indigo', wood: 'paleash', joinery: 'paleash', stone: 'statuario', chairs: 'cobalt', fittings: 'nickel', light: 'warm' },
        extra: { trim: '#d3d6de', linen: '#ece6da', ceramic: '#e6e1d6', pot: '#2a3550', drape: '#2c3854', accent: '#2447a8', cane: '#c4a679', fabric: '#2e3c60', art: ['#1e2a44', '#2447a8', '#d9c7a6'], mix: [1.8, .55], night: { day: .03, lamps: 10, exposure: 1.3 }, dayExposure: 1.2, exposure: 1.1 } },
      { id: 'limewash', name: 'Limewash & oak', line: 'Hand-trowelled lime plaster, a long plank table on trestles, ladder-back oak chairs, an 18 ft lit niche with five vessels',
        set: { paint: 'trowel', feature: 'niche', floor: 'wool', wood: 'oak', joinery: 'oak', stone: 'travertine', chairs: 'linen', fittings: 'bronze', light: 'warm' },
        extra: { trim: '#f5f1ea', linen: '#efe8dc', ceramic: '#ece6da', pot: '#b9a990', drape: '#ece6da', accent: '#7c8b6f', cane: '#c4a679', fabric: '#d9d2c4', art: ['#e9e3d8', '#7c8b6f', '#c9a77c'], mix: [1.2, .62], night: { day: .05, lamps: 3.6, exposure: 1.15, light: 'paper' }, exposure: 1.02 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).boardroom = spec;
})(this);
