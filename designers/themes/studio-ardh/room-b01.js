/* The bedroom on sheet B-01. Same rules as room-geo.js, whose kit it uses: sizes in inches,
   walls built in their own axes (u along the wall as you face it, y up, d into the room).
   After any change here run:  node tools/bake.js 900 b01
   World: x west to east 0..156, z from the bed wall 0..192. */
(function (host) {
  'use strict';
  var PI = Math.PI;

  var WALLS = {
    A: { len: 156, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },        // the bed
    B: { len: 192, o: [0, 0, 192], U: [0, 0, -1], N: [1, 0, 0] },     // the 7 ft window
    C: { len: 156, o: [156, 0, 192], U: [-1, 0, 0], N: [0, 0, -1] },  // the 5 ft window
    D: { len: 192, o: [156, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] }      // two doors
  };
  /* mirror leaning on wall D: width along z, foot out from the wall */
  var LEAN = Math.atan2(3.7, 75.5), MO = [151.2, .5, 40], MY = [Math.sin(LEAN), Math.cos(LEAN), 0], MZ = [-Math.cos(LEAN), Math.sin(LEAN), 0];

  function make(K) {
    var M = K.M, surf = K.surf, plane = K.plane, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, run = K.run,
        rect = K.rect, along = K.along, range = K.range, lerp = K.lerp, within = K.within, frameOf = K.frameOf, group = K.group;

    var STRIP = [[0, 0], [.08, .28], [.25, .36], [.42, .28], [.5, 0]];
    var CORNICE = [[126, 0], [126.3, .8], [127.1, 1], [128, 1.1], [128.4, 1.9], [129.4, 2.7], [130.2, 3], [131, 4.1], [132, 4.4]];

    /* ---- carved ornament, painted like the wall ---- */
    var o = { u: 0, y: 0, sx: 1, sy: 1, k: 1, d: 0 };
    function at(a, b, d) { return [o.u + o.sx * a * o.k, o.y + o.sy * b * o.k, o.d + d * o.k]; }
    function stem(p0, p1, p2, thick, d) {                      // a tapering carved stroke
      tube(function (s) {
        var v = 1 - s;
        return at(v * v * p0[0] + 2 * v * s * p1[0] + s * s * p2[0], v * v * p0[1] + 2 * v * s * p1[1] + s * s * p2[1], (d || .2) + .35 * Math.sin(s * PI));
      }, function (s) { return o.k * thick * (1 - .6 * s); }, 14, 6, M.trim);
    }
    function curl(a, b, r, turns, dir, start, thick) {
      tube(function (s) { var th = start + dir * s * turns * 2 * PI, rr = r * (1 - .74 * s); return at(a + rr * Math.cos(th), b + rr * Math.sin(th), .25 + .5 * s); },
        function (s) { return o.k * thick * (1 - .45 * s); }, 26, 6, M.trim);
    }
    function bud(a, b, r) { var c = at(a, b, .1); rbox(c[0] - r * o.k, c[1] - r * o.k, o.d, c[0] + r * o.k, c[1] + r * o.k, o.d + 1.1 * r * o.k, r * o.k * .9, M.trim, 3); }
    function place(u, y, sx, sy, k) { o.u = u; o.y = y; o.sx = sx; o.sy = sy; o.k = k || 1; o.d = 0; }
    /* M1: acanthus into a corner */
    function m1(u, y, sx, sy, k) {
      place(u, y, sx, sy, k);
      curl(1.9, 1.9, 1.5, 1.4, 1, PI * .25, .42);
      [[1, 0], [0, 1]].forEach(function (dir) {
        var f = function (a, b) { return dir[0] ? [a, b] : [b, a]; };
        stem(f(1.5, 1), f(5, -.2), f(10.5, .8), .55);
        stem(f(2.6, 1.3), f(5, 3), f(6.6, 2.3), .45);
        stem(f(5, .7), f(7, 2.1), f(8.8, 1.5), .35);
        curl(f(9.9, 1.4)[0], f(9.9, 1.4)[1], .75, 1.2, dir[0] ? 1 : -1, -PI / 2, .24);
        bud(f(3.8, .7)[0], f(3.8, .7)[1], .55);
      });
      bud(1.9, 1.9, .8);
    }
    /* M2: a long crest, symmetrical */
    function m2(u, y, sy, k) {
      [-1, 1].forEach(function (sx) {
        place(u, y, sx, sy, k);
        stem([.5, 0], [6, 2.4], [13.5, .2], .6);
        stem([1, -.8], [5, -2], [8.5, -.6], .48);
        stem([2, .8], [4, 3.2], [6, 3], .42);
        curl(13.4, 1.4, 1.35, 1.3, -1, -PI / 2, .34);
        curl(4.4, 0, 1.5, 1.5, 1, PI, .36);
        stem([7, .8], [9, -1], [11, -.8], .3);
      });
      place(u, y, 1, sy, k);
      for (var i = -2; i <= 2; i++) stem([0, -1], [i * .6, .8], [i * 1.15, 2.6 - Math.abs(i) * .3], .5);
      bud(0, -1, .9);
    }
    /* M3: shell with a drop hanging below it */
    function m3(u, y, sy, k) {
      [-1, 1].forEach(function (sx) {
        place(u, y, sx, sy, k);
        stem([.6, 0], [4.5, 2.2], [8.4, -.4], .55);
        curl(7.4, -.4, 1.2, 1.3, -1, 0, .3);
        stem([.8, -.6], [4, -1.2], [3.4, -3.6], .42);
        curl(2.2, -1, 1.25, 1.4, 1, PI / 2, .3);
        stem([.3, -3], [2.2, -4.2], [1.4, -6.4], .34);
      });
      place(u, y, 1, sy, k);
      for (var i = -3; i <= 3; i++) stem([0, .2], [i * .55, 1.8], [i * .85, 3 - Math.abs(i) * .35], .42);
      stem([0, -1], [0, -5], [0, -9], .55);
      bud(0, 0, .95); bud(0, -5.4, .55); bud(0, -9.4, .42);
    }

    /* the sheet's panel: a 2" moulding with a 1/2" strip 3" inside it */
    function panel(u0, y0, u1, y1) {
      run(rect(u0, y0, u1, y1), K.SECTION_A, M.trim);
      run(rect(u0 + 5, y0 + 5, u1 - 5, y1 - 5), STRIP, M.trim);
    }
    function corners(u0, y0, u1, y1, k) {
      m1(u0 + 5.4, y1 - 5.4, 1, -1, k); m1(u1 - 5.4, y1 - 5.4, -1, -1, k);
      m1(u0 + 5.4, y0 + 5.4, 1, 1, k); m1(u1 - 5.4, y0 + 5.4, -1, 1, k);
    }
    function tall(u0, u1) {
      panel(u0, 8, u1, 122);
      var c = (u0 + u1) / 2, k = Math.min(1.2, (u1 - u0) / 40);
      m3(c, 116.6, 1, k); m3(c, 13.4, -1, k);
    }

    function door(x0, x1, rects, ring, handle) {
      var arch = [[0, 0], [0, .8], [.5, 1.35], [1, 1.6], [1.8, 1.2], [2.2, .9], [2.7, .75], [3, .45], [3, 0]];
      run([[x1, 0], [x1, 96], [x0, 96], [x0, 0]], arch, M.trim, 0, true);
      plane([x0 + 3, 0, .4], [x1 - x0 - 6, 0, 0], [0, 93, 0], M.trim, 3);
      rects.forEach(function (r) { run(rect(r[0], r[1], r[2], r[3]), K.SMALL, M.trim, .4); });
      if (ring) [[10.8, .4], [10.5, 1.05], [9.8, 1.25], [9.1, .95], [8.8, .4]].reduce(function (a, b) {
        surf(range(56), [0, 1], function (s, t) { var r = lerp(a[0], b[0], t), th = s * 2 * PI; return [ring[0] + r * Math.cos(th), ring[1] + r * Math.sin(th), lerp(a[1], b[1], t)]; }, M.trim, { out: function () { return [0, 0, 1]; } });
        return b;
      });
      rbox(handle - .9, 37, .4, handle + .9, 53, 1.1, .5, M.gold, 4);
      tube(function (s) { return [handle - 4 * s, 45.5 + .5 * Math.sin(s * PI * 1.5), 2.1 - (s < .12 ? (.12 - s) * 9 : 0)]; }, .45, 12, 8, M.gold);
      lathe_u(handle, 54, .8, M.gold); lathe_u(handle, 36, .8, M.gold);
    }
    function lathe_u(u, y, r, m) { rbox(u - r, y - r, .4, u + r, y + r, 1.5, r * .9, m, 3); }

    /* window: casing, sill, glazing bars and the sky behind them */
    function windowAt(u0, u1, cols) {
      run(rect(u0, 36, u1, 96), [[0, 0], [0, 1.6], [2.2, 1.6], [3, .6], [3, 0]], M.trim);
      plane([u0 + 3, 39, .15], [u1 - u0 - 6, 0, 0], [0, 54, 0], M.daylight, 5);
      var w = (u1 - u0 - 6) / cols;
      for (var i = 1; i < cols; i++) box(u0 + 3 + w * i - 1, 39, .15, u0 + 3 + w * i + 1, 93, 1.1, M.trim, 6, 'z');
      for (i = 0; i < cols; i++) box(u0 + 3 + w * (i + .5) - .3, 39, .15, u0 + 3 + w * (i + .5) + .3, 93, .7, M.trim, 6, 'z');
      [52, 66, 80].forEach(function (y) { box(u0 + 3, y - .35, .15, u1 - 3, y + .35, .7, M.trim, 5, 'z'); });
      box(u0 - 1, 34, 0, u1 + 1, 36, 2.6, M.trim, 5, 'z');
    }

    function sconce(u) {
      rbox(u - 2, 74, 0, u + 2, 82, 1.2, 1.1, M.gold, 3);
      lathe_u(u, 72.4, 1, M.crystal);
      [-1, 1].forEach(function (k) {
        tube(function (s) { return [u + k * 5.4 * s, 77 - 2.6 * Math.sin(s * PI) + 3.4 * s * s, .8 + 3.4 * Math.sin(s * PI * .6)]; }, .42, 22, 8, M.gold);
        within(frameOf([u + k * 5.4, 0, 4], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
          lathe(0, 0, [[0, 79.6], [1.6, 80], [.5, 80.5], [.5, 84]], 14, M.gold);
          lathe(0, 0, [[2.7, 83.4], [1.8, 88.4]], 40, M.shade, { wave: function (th) { return 1 + .04 * Math.cos(th * 16); }, step: 2 });
          lathe(0, 0, [[0, 74.2], [.9, 75.4], [.5, 77.6], [0, 78]], 8, M.crystal);
          lathe(0, 0, [[0, 84.4], [.6, 85], [0, 86]], 8, M.bulb);
        });
      });
    }

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {
        [[4, 21, .5], [25, 97, 1], [101, 118, .5], [122, 152, .78]].forEach(function (p) { panel(p[0], 8, p[1], 122); corners(p[0], 8, p[1], 122, p[2]); });
        sconce(15.8); sconce(110.2);
      },
      B: function () {
        tall(4, 50); tall(142, 188);
        panel(54, 100, 138, 122); panel(54, 8, 138, 32); corners(54, 100, 138, 122, .55); corners(54, 8, 138, 32, .55);
        windowAt(54, 138, 4);
      },
      C: function () {
        tall(4, 44); tall(112, 152);
        panel(48, 100, 108, 122); panel(48, 8, 108, 32); m2(78, 111, 1, 1); m2(78, 20, -1, 1);
        windowAt(48, 108, 2);
        /* television and its unit, from the key plan: part of this wall, so they fold with it */
        rbox(96, 9, 0, 146, 24, 14, .8, M.wood, 4); rbox(95, 23.6, 0, 147, 25.4, 15, .6, M.trim, 4);
        [99, 143].forEach(function (u) { box(u - 1, 0, 11, u + 1, 9, 13, M.gold, 4, 'y'); });
        [97.5, 114, 130.5].forEach(function (u) { run(rect(u, 11, u + 14, 22), STRIP, M.gold, 14); });
        rbox(100, 31, 0, 142, 55, 1.4, .4, M.screen, 5);
      },
      D: function () {
        panel(4, 100, 39, 122); panel(90, 100, 125, 122); m2(21.5, 111, 1, .72); m2(107.5, 111, 1, .72);
        tall(43, 86); tall(129, 179);
        door(0, 39, [[9, 13, 30, 36], [9, 59, 30, 87]], [19.5, 47.8], 32.4);
        door(90, 125, [[97, 8, 117, 27], [97, 31, 117, 43], [97, 47, 117, 89]], null, 118.4);
      }
    };
    var SKIRT = { A: [[0, 156]], B: [[0, 192]], C: [[0, 156]], D: [[39, 90], [125, 192]] };
    Object.keys(WALLS).forEach(function (k) {
      var L = WALLS[k].len;
      group('wall' + k);
      plane([0, 0, 0], [L, 0, 0], [0, 132, 0], M.paint, 3);
      SKIRT[k].forEach(function (s) { box(s[0], 0, 0, s[1], 4, .9, M.trim, 4, 'zy'); along(s[0], s[1], [[4, .9], [4.4, 1.2], [4.9, .8], [5.1, 0]], M.trim, 4); });
      along(0, L, CORNICE, M.trim, 3.5);
      for (var u = 3; u < L - 2; u += 2.6) box(u, 126.5, 1, u + 1.4, 127.9, 2.2, M.trim, 4, 'zy');
      DETAIL[k]();
    });

    /* ---------------- floor: marble with two dark inlaid lines ---------------- */
    group('floor');
    var flat = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    var band = function (a, b, m, step) {                      // the ring between insets a and b
      flat(a, a, 156 - a, b, 0, m, step); flat(a, 192 - b, 156 - a, 192 - a, 0, m, step);
      flat(a, b, b, 192 - b, 0, m, step); flat(156 - b, b, 156 - a, 192 - b, 0, m, step);
    };
    band(0, 6, M.marble, 3); band(6, 10.4, M.black, 3); band(10.4, 16, M.marble, 3); band(16, 17, M.black, 3);
    flat(17, 17, 139, 175, 0, M.marble, 2.4);

    /* ---------------- furniture ---------------- */
    group('furn');
    var RUG = [7, 30, 125, 111];
    plane([RUG[0], .55, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.rug, 2.4, function (s, t) { return [s, 1 - t]; });
    box(RUG[0], 0, RUG[1], RUG[2], .55, RUG[3], M.rug, 6, 'yY');

    function lamp(cx, cz) {
      lathe(cx, cz, [[0, 25.4], [3.6, 25.5], [3.5, 26.6], [1.8, 27.4], [1.2, 28.6], [1.6, 29.4]], 26, M.gold);
      lathe(cx, cz, [[1.6, 29.4], [2.1, 31], [2.9, 38.4], [2.2, 39.6], [1.6, 39.8]], 28, M.crystal, { wave: function (th) { return 1 + .03 * Math.sin(th * 12); }, step: 1 });
      lathe(cx, cz, [[1.6, 39.8], [2.1, 40.6], [.8, 41.4], [.45, 42], [.45, 45]], 18, M.gold);
      lathe(cx, cz, [[6.6, 43.4], [4.5, 51.6]], 144, M.shade, { wave: function (th) { return 1 + .03 * Math.cos(th * 36); }, step: 2.2 });
      lathe(cx, cz, [[6.7, 43.3], [6.7, 43.9]], 56, M.gold);
      lathe(cx, cz, [[0, 44.6], [1, 45], [1.3, 46.2], [.9, 47.4], [0, 47.8]], 10, M.bulb);
    }
    [15, 111].forEach(function (cx) { K.nightstand(cx); lamp(cx, 9); });

    var wr = function (a, b) { return Math.sin(a * .31 + 1.7 * Math.sin(b * .17)) * Math.sin(b * .23 + a * .11) + .5 * Math.sin(a * .73 - b * .51); };
    var CX = 63;

    /* bed: painted frame, mattress, then the blue cover falling over the sides */
    rbox(27.5, 7, 3, 98.5, 15.4, 70, 1.6, M.wood, 4);
    [[30, 6, -.6, -.6], [96, 6, .6, -.6], [30, 67, -.7, .7], [96, 67, .7, .7]].forEach(function (l) { K.leg(l[0], l[1], 8.5, l[2], l[3], 2); });
    run_foot();
    function run_foot() { tube(function (s) { return [28.5 + 69 * s, 9 - 1.2 * Math.sin(s * PI), 70.3]; }, .55, 60, 8, M.gold); }
    rbox(28.5, 14.5, 3, 97.5, 24, 69, 3.4, M.linen, 5);

    var cross = K.spline([[0, -38.6, 10.5], [.07, -37.8, 15], [.14, -36.8, 21], [.2, -34, 24.4], [.32, -22, 25.8], [.5, 0, 25.4], [.68, 22, 25.8], [.8, 34, 24.4], [.86, 36.8, 21], [.93, 37.8, 15], [1, 38.6, 10.5]]);
    function cover(z0, z1, lift, m, ripple, hem) {
      surf(range(64), range(36), function (s, t) {
        var q = cross(s), x = CX + q[0], y = q[1], z = lerp(z0, z1, t);
        var side = Math.max(0, Math.min(1, 1 - (y - 11) / 12));
        x += (s < .5 ? -1 : 1) * side * (.8 + .7 * Math.sin(z * .31 + Math.sin(z * .13) * 2.4) + lift);
        y += (1 - side) * ripple * wr(x * 1.2, z * 1.3) + lift * (1 - side * .6) + side * hem * Math.sin(z * .21 + (s < .5 ? 0 : 2));
        return [x, y, z];
      }, m, { out: function (p) { return [(p[0] - CX) * (p[1] < 23 ? 1 : .05), p[1] < 23 ? .2 : 1, 0]; } });
    }
    cover(24, 61, .9, M.velvet, .75, 1.6);
    tube(function (s) { var q = cross(.16 + .68 * s); return [CX + q[0], q[1] + 1.4 + .4 * wr(q[0], 24), 24.4]; }, 1.25, 40, 10, M.velvet);
    /* the cover's near edge, and the white sheet showing at the foot */
    surf(range(40), [0, 1], function (s, t) { var q = cross(.2 + .6 * s); return [CX + q[0], q[1] + .9 - t * 1.4, 61]; }, M.velvet, { out: function () { return [0, 0, 1]; } });

    function pillow(cx, cy, cz, a, b, c, tilt, m, turn) {
      var pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
      var ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(turn || 0), sr = Math.sin(turn || 0);
      surf(range(44), range(18), function (s, t) {
        var u = s * 2 * PI, v = (t - .5) * PI;
        var x = a * pw(Math.cos(v), .45) * pw(Math.cos(u), .42), y = b * pw(Math.cos(v), .45) * pw(Math.sin(u), .42), z = c * pw(Math.sin(v), 1);
        z *= 1 - .42 * Math.pow(Math.abs(x / a), 3) - .3 * Math.pow(Math.abs(y / b), 3);
        z += .3 * wr(x * 2.1, y * 2.3) * Math.cos(v);
        var x2 = x * cr - y * sr, y2 = x * sr + y * cr;
        return [cx + x2, cy + y2 * ct + z * st, cz - y2 * st + z * ct];
      }, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
    }
    pillow(47, 30.4, 12.5, 15.4, 7.8, 4.2, .34, M.linen, .02);
    pillow(79, 30.4, 12.5, 15.4, 7.8, 4.2, .34, M.linen, -.02);
    pillow(CX, 29.4, 19, 8.6, 5.6, 3, .4, M.velvet, 0);

    /* deep-buttoned blue velvet in a carved gilt frame */
    function tuft(x, y) {
      var a = (x - CX + (y - 38) * 1.15) / 10.4, b = (x - CX - (y - 38) * 1.15) / 10.4;
      var da = Math.abs(a - Math.round(a)) * 2, db = Math.abs(b - Math.round(b)) * 2;
      return Math.pow(Math.min(1, da * 1.6), .5) * Math.pow(Math.min(1, db * 1.6), .5);
    }
    var crest = function (x) {
      var s = (x - CX) / 36.5;
      return 47.6 + 8.2 * Math.exp(-s * s * 3.2) - 1.7 * Math.exp(-Math.pow((Math.abs(s) - .68) * 6, 2)) + 1.2 * Math.exp(-Math.pow((Math.abs(s) - .94) * 12, 2));
    };
    surf(range(88), range(44), function (s, t) {
      var x = CX - 33.5 + 67 * s, y = lerp(17, crest(x) - 3, t), edge = Math.min(1, Math.min(s, 1 - s) * 9, Math.min(t * 3, (1 - t)) * 7);
      return [x, y, 3.6 + (1.1 + 1.5 * tuft(x, y)) * Math.sqrt(Math.max(0, edge))];
    }, M.velvet, { out: function () { return [0, 0, 1]; } });
    surf(range(60), [0, 1], function (s, t) { var x = CX - 36.5 + 73 * s; return [x, lerp(8, crest(x), t), 3.2]; }, M.wood, { n: function () { return [0, 0, 1]; } });
    tube(function (s) { var x = CX - 36 + 72 * s; return [x, crest(x) - 1.1, 4.6]; }, 1.55, 150, 10, M.gold);
    tube(function (s) { var x = CX - 33 + 66 * s; return [x, crest(x) - 3.4, 5.2]; }, .45, 130, 7, M.gold);
    [-35.4, 35.4].forEach(function (dx) {
      tube(function (s) { return [CX + dx, 9 + (crest(CX + dx) - 10) * s, 4.4]; }, 1.7, 24, 10, M.gold);
      for (var y = 20; y < 44; y += 5.4) rbox(CX + dx - 2, y, 3.6, CX + dx + 2, y + 2.6, 6.4, 1.2, M.gold, 2);
    });
    (function carving() {
      var top = crest(CX);
      var c = function (a, b, r, turns, dir, start, thick) {
        tube(function (s) { var th = start + dir * s * turns * 2 * PI, rr = r * (1 - .74 * s); return [a + rr * Math.cos(th), b + rr * Math.sin(th), 5 + s * .8]; }, function (s) { return thick * (1 - .45 * s); }, 30, 8, M.gold);
      };
      [-1, 1].forEach(function (k) {
        c(CX + k * 5.6, top + .4, 3, 1.4, -k, k > 0 ? PI : 0, .8);
        c(CX + k * 10.5, top - 1.8, 2, 1.3, k, PI / 2, .6);
        c(CX + k * 33.5, crest(CX + k * 33.5) + .4, 2.3, 1.4, -k, k > 0 ? PI : 0, .65);
      });
      for (var i = 0; i < 7; i++) (function (th) {
        tube(function (s) { return [CX + Math.cos(th) * s * 4.2, top - .6 + Math.sin(th) * s * 4.8, 5.4 + .8 * Math.sin(s * PI)]; }, function (s) { return .35 + .6 * Math.sin(s * PI * .85); }, 12, 7, M.gold);
      })(PI * (.14 + .12 * i));
    })();

    /* bench at the foot */
    rbox(35, 12.4, 80.5, 90, 15.6, 95.5, .9, M.wood, 3);
    surf(range(66), range(20), function (s, t) {
      var x = 34.4 + 56.2 * s, z = 80 + 16 * t, edge = Math.min(1, Math.min(s, 1 - s) * 14, Math.min(t, 1 - t) * 4.5);
      var a = (x + z * 1.2) / 7.4, b = (x - z * 1.2) / 7.4, da = Math.abs(a - Math.round(a)) * 2, db = Math.abs(b - Math.round(b)) * 2;
      return [x, 15.4 + Math.pow(Math.max(0, edge), .4) * (4.9 + 1.1 * Math.sqrt(Math.min(1, da * 1.8) * Math.min(1, db * 1.8))), z];
    }, M.velvet, { out: function () { return [0, 1, 0]; } });
    [[37, 82.5, -.8, -.6], [88, 82.5, .8, -.6], [37, 93.5, -.9, .6], [88, 93.5, .9, .6]].forEach(function (l) {
      K.leg(l[0], l[1], 13, l[2], l[3], 1.9);
      tube(function (s) { return [l[0] + l[2] * (1.2 + 1.6 * Math.sin(s * PI)), 12.6 - 6 * s, l[1] + l[3] * (1.4 + 1.2 * Math.sin(s * PI))]; }, function (s) { return .55 * (1 - .6 * s); }, 14, 6, M.gold);
    });
    tube(function (s) { return [37 + 51 * s, 12.3 - 1.5 * Math.pow(Math.sin(s * PI), 2) - .5 * Math.sin(s * PI * 9), 95.9]; }, .62, 120, 8, M.gold);
    [-1, 1].forEach(function (k) {
      [0, 12, 21].forEach(function (off, i) {
        var cx = 62.5 + k * (off + 2.4);
        tube(function (s) { var th = (k > 0 ? PI : 0) - k * s * 2.4 * PI, r = (2 - i * .4) * (1 - .7 * s); return [cx + r * Math.cos(th), 11.4 + r * Math.sin(th) * .7, 95.8]; }, function (s) { return .55 * (1 - .4 * s); }, 22, 6, M.gold);
      });
    });
    rbox(60.5, 9.6, 95, 64.5, 13.4, 96.8, 1.6, M.gold, 2);

    /* curtains at the 7 ft window (wall B is at x = 0) */
    var back = K.spline([[0, 66], [12, 63], [34, 55], [47, 50], [56, 51], [72, 58], [90, 66], [127, 74]]);
    var front = K.spline([[0, 126], [12, 129], [34, 137], [47, 142], [56, 141], [72, 134], [90, 127], [127, 119]]);
    [[back, K.spline([[0, 38], [34, 40], [60, 39], [127, 38]]), -1], [front, K.spline([[0, 156], [34, 153], [60, 154], [127, 154]]), 1]].forEach(function (side) {
      var inner = side[0], outer = side[1], k = side[2];
      var Y = []; for (var i = 0; i <= 68; i++) Y.push(i / 68);
      surf(range(78), Y, function (s, t) {
        var y = .3 + 127 * t, z = lerp(outer(y)[0], inner(y)[0], s);
        var pinch = Math.exp(-Math.pow((y - 47) / 13, 2));
        var fold = Math.sin(s * 2 * PI * 5.5 + .9 * Math.sin(y * .045) + k) + .35 * Math.sin(s * 2 * PI * 11 + y * .07);
        var pool = y < 5 ? (5 - y) * .7 : 0;
        return [6.4 + fold * (1.5 + .8 * (1 - pinch) * (y < 45 ? 1 : .4)) + 1.6 * pinch * Math.sin(PI * s) + pool, y, z];
      }, M.drape, { out: function () { return [1, 0, 0]; } });
      var tz = (inner(47)[0] + outer(47)[0]) / 2, half = Math.abs(inner(47)[0] - outer(47)[0]) / 2 + .8;
      [46.1, 47.9].forEach(function (ty) {
        tube(function (s) { var th = PI * (s - .5); return [4 + 7 * Math.cos(th), ty - 1.6 * Math.cos(th), tz + half * Math.sin(th)]; }, .7, 40, 8, M.linen);
      });
    });
    var SH = range(110);
    var sheerAt = function (s, y) { return [3.65 + .55 * Math.sin(s * 2 * PI * 19) + .2 * Math.sin(s * 2 * PI * 43), y, 46 + 100 * s]; };
    surf(SH, range(14), function (s, t) { return sheerAt(s, 36 + 60 * t); }, M.daylight, { out: function () { return [1, 0, 0]; } });
    surf(SH, range(8), function (s, t) { return sheerAt(s, .3 + 35.7 * t); }, M.sheer, { out: function () { return [1, 0, 0]; } });
    surf(SH, range(7), function (s, t) { return sheerAt(s, 96 + 31 * t); }, M.sheer, { out: function () { return [1, 0, 0]; } });
    box(0, 126.6, 36, 10.5, 127.7, 158, M.trim, 5, 'xY');

    /* the standing mirror */
    within(frameOf(MO, [0, 0, 1], MY, MZ), function () {
      var top = function (a) { var s = (a - 20.5) / 20.5; return 68 + 7.6 * Math.exp(-s * s * 4) - 1.6 * Math.exp(-Math.pow((Math.abs(s) - .72) * 7, 2)); };
      surf(range(30), range(30), function (s, t) { var a = 3.4 + 34.2 * s; return [a, lerp(5, top(a) - 3, t), .55]; }, M.wood, { n: function () { return [0, 0, 1]; } });
      group('mirror');
      surf(range(30), range(30), function (s, t) { var a = 3.8 + 33.4 * s; return [a, lerp(5.4, top(a) - 3.4, t), .62]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
      group('furn');
      tube(function (s) { var a = 1.8 + 37.4 * s; return [a, top(a) - 1.6, .9]; }, 1.5, 100, 10, M.gold);
      tube(function (s) { return [1.8 + 37.4 * s, 3.4 + 1.1 * Math.sin(s * PI), .9]; }, 1.7, 40, 10, M.gold);
      [1.8, 39.2].forEach(function (a) { tube(function (s) { return [a, 2 + (top(a) - 3.6) * s, .9]; }, 1.6, 40, 10, M.gold); });
      [[1.8, 2.6], [39.2, 2.6], [1.8, 66], [39.2, 66]].forEach(function (p) { rbox(p[0] - 2.2, p[1] - 2.2, 0, p[0] + 2.2, p[1] + 2.2, 2.6, 1.8, M.gold, 2); });
      for (var i = 0; i < 7; i++) (function (th) {
        tube(function (s) { return [20.5 + Math.cos(th) * s * 4.4, 74 + Math.sin(th) * s * 4.6, 1.2 + .6 * Math.sin(s * PI)]; }, function (s) { return .35 + .65 * Math.sin(s * PI * .85); }, 12, 7, M.gold);
      })(PI * (.14 + .12 * i));
    });

    /* ---------------- ceiling ---------------- */
    group('ceil');
    var down = function (y) { return frameOf([0, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); };
    var facingDown = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
    var facingUp = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    facingDown(0, 0, 156, 192, 132, M.trim, 3.2);
    var R = [37, 50, 119, 142], Y0 = 127.6, Y1 = 128.8;
    [[0, 0, 156, R[1]], [0, R[3], 156, 192], [0, R[1], R[0], R[3]], [R[2], R[1], 156, R[3]]].forEach(function (q) { facingDown(q[0], q[1], q[2], q[3], Y0, M.trim, 3.2); });
    within(down(Y1), function () { run(rect(R[0] - 1.6, R[1] - 1.6, R[2] + 1.6, R[3] + 1.6), [[0, 1.2], [0, 1.9], [.8, 2.2], [1.6, 1.9], [1.6, 0]], M.trim, 0); });
    facingUp(R[0] - 4, R[1] - 4, R[2] + 4, R[1] - 1.6, Y1, M.cove, 6); facingUp(R[0] - 4, R[3] + 1.6, R[2] + 4, R[3] + 4, Y1, M.cove, 6);
    facingUp(R[0] - 4, R[1] - 1.6, R[0] - 1.6, R[3] + 1.6, Y1, M.cove, 6); facingUp(R[2] + 1.6, R[1] - 1.6, R[2] + 4, R[3] + 1.6, Y1, M.cove, 6);
    [[R[0], R[1], R[2], R[1], 0, 1], [R[2], R[3], R[0], R[3], 0, -1], [R[0], R[3], R[0], R[1], 1, 0], [R[2], R[1], R[2], R[3], -1, 0]].forEach(function (e) {
      surf(range(30), [0, 1], function (s, t) { return [lerp(e[0], e[2], s), Y1 + .1 + .75 * t, lerp(e[1], e[3], s)]; }, M.cove, { n: function () { return [e[4], 0, e[5]]; } });
    });
    within(down(Y0), function () { run(rect(12, 20, 144, 172), K.SMALL, M.trim, 0); run(rect(30, 43, 126, 149), K.SMALL, M.trim, 0); });
    /* plaster rose and scrolls round the fan */
    within(down(132), function () {
      var CZ = 96, ring = function (r, t) { tube(function (s) { var th = s * 2 * PI; return [78 + r * Math.cos(th), CZ + r * Math.sin(th), .2]; }, t, 110, 7, M.trim); };
      run(rect(44, 57, 112, 135), STRIP, M.trim, 0);
      ring(9, .6); ring(11.4, .35); ring(19, .45);
      for (var i = 0; i < 16; i++) (function (th) {
        var c = Math.cos(th), s = Math.sin(th), p = function (r, off) { return [78 + c * r - s * off, CZ + s * r + c * off]; };
        tube(function (u) { var q = p(11.6 + 7 * u, 1.6 * Math.sin(u * PI)); return [q[0], q[1], .3 + .5 * Math.sin(u * PI)]; }, function (u) { return .7 * (1 - .6 * u); }, 10, 6, M.trim);
        tube(function (u) { var q = p(19.5 + 6 * u, -1.8 * Math.sin(u * PI * 1.4)); return [q[0], q[1], .25]; }, function (u) { return .45 * (1 - .5 * u); }, 10, 5, M.trim);
      })(i / 16 * 2 * PI);
    });
    var DOWN = [[24, 9], [78, 9], [132, 9], [23, 55], [139, 55], [23, 102], [133, 102], [23, 148], [133, 148], [49, 30], [110, 30], [49, 168], [110, 168]];
    var ring0 = function (cx, cz, r0, r1, y, m) {
      surf(range(18), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } });
    };
    DOWN.forEach(function (p) { ring0(p[0], p[1], 0, 1.4, Y0 - .12, M.downlight); ring0(p[0], p[1], 1.4, 2.3, Y0 - .2, M.gold); });
    /* fan on a long rod, with its cluster of glass shades */
    lathe(78, 96, [[0, 132], [3.6, 131.8], [3.2, 129.6], [1, 128.8]], 24, M.gold);
    lathe(78, 96, [[.8, 129], [.8, 121]], 10, M.gold);
    lathe(78, 96, [[1, 121], [3.8, 120.4], [6.8, 119], [7.3, 117.6], [6, 116.4], [6.8, 115.4], [4.6, 114], [2.4, 113.4], [2.8, 112.2], [1.4, 111.4]], 40, M.gold);
    for (var b = 0; b < 5; b++) {
      var th = b / 5 * 2 * PI + .35, c = Math.cos(th), s = Math.sin(th);
      within(frameOf([78, 117.4, 96], [c, 0, s], [0, 1, 0], [-s, 0, c]), function () {
        rbox(8, -.25, -.9, 13, .25, .9, .2, M.gold, 3);
        surf(range(12), range(4), function (u, v) { var x = 12 + 17 * u, w = 2.6 + .9 * Math.sin(u * PI * .7) - 1.8 * Math.pow(Math.max(0, u - .85) / .15, 2); return [x, .5 * (v - .5), (v * 2 - 1) * w]; }, M.trim, { out: function () { return [0, -1, 0]; } });
        surf(range(6), range(2), function (u, v) { return [15 + 12 * u, -.32, (v * 2 - 1) * 1.3]; }, M.gold, { out: function () { return [0, -1, 0]; } });
      });
    }
    for (var g = 0; g < 4; g++) {
      var a = g / 4 * 2 * PI + .7, gx = 78 + 5 * Math.cos(a), gz = 96 + 5 * Math.sin(a);
      tube(function (u) { return [lerp(78, gx, u), 111.8 + 1.3 * Math.sin(u * PI) - u * 1.2, lerp(96, gz, u)]; }, .35, 10, 6, M.gold);
      lathe(gx, gz, [[1.1, 110.6], [2.2, 109.4], [2.7, 107.6], [3.3, 106.2]], 18, M.glass, { wave: function (t) { return 1 + .06 * Math.sin(t * 8); }, step: 1.2 });
    }
  }

  var GLOWS = [[15, 48, 9, 24, .15], [111, 48, 9, 24, .15], [78, 108, 96, 14, .07], [8, 68, 96, 60, .09]];
  [10.4, 21.2, 104.8, 115.6].forEach(function (x) { GLOWS.push([x, 86, 4, 7, .2]); });
  [[24, 9], [78, 9], [132, 9], [23, 55], [139, 55], [23, 102], [133, 102], [23, 148], [133, 148], [49, 30], [110, 30], [49, 168], [110, 168]]
    .forEach(function (p) { GLOWS.push([p[0], 127, p[1], 6, .36]); });

  var room = {
    id: 'b01', WALLS: WALLS, size: [156, 192], make: make,
    /* colours this room changes; everything else is as in room-geo.js */
    albedo: { paint: [.74, .655, .56], trim: [.775, .695, .60], wood: [.80, .735, .63], drape: [.33, .265, .20], black: [.05, .022, .015], marble: [.74, .68, .60], linen: [.82, .78, .72], gold: [.26, .16, .065], rug: [.46, .39, .27] },
    emit: { daylight: [2.1, 2.05, 2.0], cove: [7.2, 4.9, 2.3], downlight: [24, 18, 10.5] },
    softboxes: [[[.30, .275, .245], [28, 122, 50], [100, 0, 0], [0, 0, 100], [0, -1, 0]], [[.16, .15, .135], [153, 30, 60], [0, 0, 120], [0, 80, 0], [-1, 0, 0]]],
    view: {
      sheet: { ppi: 33.08 / 12, margin: [52, 14, 14, 56], plan: 38 },
      exposure: 1.55, balance: [1.015, .975, .955],
      gilt: [.50, .32, .135],                                   // older, browner gold than the other room
      panes: { z: 57, dz: 19.5, y: [52, 66, 80] },              // glazing bars showing through the sheer
      /* camera solved from the sheet's reference render */
      cam: { eye: [69, 58.6, 265], yaw: -PI / 2, f: 1211, px: 788, py: 660, w: 1600, h: 1307 },
      over: { x: 78, z: [128, 92], halfW: [300, 180], halfH: [258, 280] },
      tour: [
        { eye: [134, 63, 152], at: [48, 40, 20], h: 80 },        // the bed
        { eye: [120, 62, 120], at: [0, 56, 84], h: 78 },         // the window
        { eye: [24, 62, 140], at: [156, 50, 52], h: 80 }         // the doors and mirror
      ],
      env: [78, 62, 100],
      mirror: {
        group: 'mirror', wall: null, skip: null, gap: 6,
        p: [MO[0] + MZ[0] * .62, 38, 60], n: MZ,
        pts: [[151.4, 6, 44], [151.4, 6, 77], [154.4, 68, 44], [154.4, 68, 77], [153, 38, 60]]
      },
      glows: GLOWS
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = room; else host.RoomB01 = room;
})(this);
