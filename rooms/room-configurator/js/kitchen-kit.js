/* Kitchen parts, shared by the kitchen layouts: base runs, worktops with sinks, gas hobs, chimneys,
   wall cabinets with lofts, tall towers (built-in oven and microwave, fridge, pantry, a lit crockery
   tower), stools, pendants and the things that stand about. Built on js/kit.js, sizes in inches.

   Joinery is laid out in a run frame: x along the units, y up, z out of the wall (the wall is z = 0).
   kk.at(origin, front, fn) draws fn() in such a frame. Every part also records what the viewer's finish
   needs (boxes that shade, boxes that cast, lamps and strips of light) in world space, and its glows;
   kk.result() hands them back for the room's view.

   The parts follow what a modular kitchen in an Indian apartment or bungalow carries: a counter
   at 36 in, a dado between counter and wall cabinets, wall cabinets with a loft to the ceiling, a gas
   hob with a wall chimney over it, a grain trolley and a cutlery drawer under the hob, a bottle pull-out,
   a sink with a dishwasher beside it, a magic corner, a tall unit with a built-in oven and microwave, a
   side-by-side fridge in its own recess and a lit crockery unit. */
(function (host) {
  'use strict';
  var THEMES = {
    'warm-wood': { frame: 'wood', base: 'fluted', wall: 'slab', tall: 'slab', pull: 'long', pendant: 'dome', stool: 'back', hood: 'box', ceil: 'tray', decor: 'brass', kettle: 'metal' },
    'black-stone': { frame: 'black', base: 'slab', wall: 'slab', tall: 'slab', pull: 'gola', pendant: 'cylinder', stool: 'sling', hood: 'box', ceil: 'flat', decor: 'stone', kettle: 'black' },
    'white-marble': { frame: 'trim', base: 'shaker', wall: 'shaker', tall: 'shaker', pull: 'knob', pendant: 'globe', stool: 'chair', hood: 'canopy', ceil: 'coffer', ledge: true, decor: 'white', kettle: 'ceramic' },
    'sage-oak': { frame: 'wood', base: 'groove', wall: 'glass', tall: 'groove', pull: 'cup', pendant: 'rattan', stool: 'cane', hood: 'breast', ceil: 'beams', decor: 'herb', kettle: 'pot' }
  };
  function KitchenKit(K, opt) {
    opt = opt || {};
    var M = K.M, box = K.box, rbox = K.rbox, plane = K.plane, surf = K.surf, lathe = K.lathe, tube = K.tube,
        range = K.range, lerp = K.lerp, PI = Math.PI;
    var HC = opt.HC, PL = 4, CT = 34.4, TOP = 36, D = 25;
    var WY0 = opt.wallFrom || 58, WY1 = opt.wallTo || 90, WD = 14;              // wall cabinets: bottom, top (the loft above), depth
    var DOOR = opt.door || 'slab', PULL = opt.pull || 'bar';
    /* themes: each changes the pieces themselves, not only their colours (the colours are the configurator's own rows).
       doors base / wall / tall: slab, shaker, fluted, groove (tongue and groove), glass (lit framed glass uppers);
       pull: long, gola (handleless), knob, cup; pendant, stool, hood (the chimney), ceil, ledge (a stone shelf on the
       backsplash), decor (a group of things on the counter), kettle */
    var T = THEMES[opt.theme] || null;
    var fin = { boxes: [], casters: [], spots: [], lines: [], blobs: [] }, glows = [];
    var F = null;

    /* ---------------- frames and what the finish needs ---------------- */
    function wpt(p) {
      if (!F) return p.slice();
      return [0, 1, 2].map(function (i) { return F.o[i] + F.X[i] * p[0] + F.Y[i] * p[1] + F.Z[i] * p[2]; });
    }
    function aabb(lo, hi) {
      var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
      [0, 1].forEach(function (i) { [0, 1].forEach(function (j) { [0, 1].forEach(function (k) {
        var p = wpt([i ? hi[0] : lo[0], j ? hi[1] : lo[1], k ? hi[2] : lo[2]]);
        for (var q = 0; q < 3; q++) { a[q] = Math.min(a[q], p[q]); b[q] = Math.max(b[q], p[q]); }
      }); }); });
      return [a, b];
    }
    /* a box that shades what is near it (shrunk a little inside the real faces), and may cast */
    function occ(lo, hi, cast) {
      var s = .5, b = aabb(lo, hi);
      var inner = [[b[0][0] + s, b[0][1], b[0][2] + s], [b[1][0] - s, b[1][1] - .3, b[1][2] - s]];
      for (var i = 0; i < 3; i++) if (inner[1][i] < inner[0][i]) { var m = (b[0][i] + b[1][i]) / 2; inner[0][i] = inner[1][i] = m; }
      fin.boxes.push(inner);
      if (cast) fin.casters.push(b);
    }
    function strip(a, b, I) { var A = wpt(a), B = wpt(b); fin.lines.push(A.concat(B, [I])); }
    function spot(p, I, co, ci, cast) { var P = wpt(p); fin.spots.push([P[0], P[1], P[2], I, co, ci, cast ? 1 : 0]); }
    function glow(p, r, k, tag, kind) { var P = wpt(p); glows.push([P[0], P[1], P[2], r, k, tag === undefined ? null : tag, kind]); }
    var tagNow = null;                                       // the wall the parts being drawn fold with (for glows)
    function at(o, front, fn, tag) {
      var was = F, wt = tagNow; F = K.facing(o, front); tagNow = tag === undefined ? null : tag;
      K.within(F, fn); F = was; tagNow = wt;
    }

    /* ---------------- small shapes ---------------- */
    function disk(cx, cz, r0, r1, y, m, up, seg) {
      surf(range(seg || 20), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m,
        { n: function () { return [0, up ? 1 : -1, 0]; } });
    }
    function diskV(cx, cy, z, r0, r1, m, seg) {           // a ring standing up, facing +z
      surf(range(seg || 24), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), cy + r * Math.sin(th), z]; }, m,
        { n: function () { return [0, 0, 1]; } });
    }
    function ball(cx, cy, cz, r, m, stretch) {
      var k = stretch || 1, P = [];
      for (var i = 0; i <= 8; i++) { var a = -PI / 2 + PI * i / 8; P.push([Math.max(0, r * Math.cos(a)), cy + r * k * Math.sin(a)]); }
      lathe(cx, cz, P, 16, m, { step: 1 });
    }
    /* a pull: a slim bar standing off the front on two posts */
    function bar(a, b, d, m) {
      var l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      tube(function (s) { return [lerp(a[0], b[0], s), lerp(a[1], b[1], s), a[2]]; }, .27, Math.max(2, Math.ceil(l / 5)), 8, m || M.metal);
      [.07, .93].forEach(function (k) {
        var x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k);
        tube(function (s) { return [x, y, d + (a[2] - d) * s]; }, .19, 1, 6, m || M.metal);
      });
    }
    var SHAKER = [[0, 0], [0, .12], [.3, .18], [.7, .18], [1, .07], [1, 0]];

    /* the door style for a front, from its material: base, wall or tall */
    function styleFor(m) {
      if (!T) return DOOR;
      var st = m === M.cabWall ? T.wall : m === M.cabTall ? T.tall : T.base;
      return st === 'glass' ? 'shaker' : st;
    }
    /* one door or drawer front at z = d with a shadow gap round it. pull: 'top' | 'l' | 'r' | { v: 'l' | 'r', y: [y0, y1] } | null */
    function front(x0, x1, y0, y1, d, m, pull, style) {
      var g = .12, st = style || styleFor(m), w = x1 - x0, h = y1 - y0;
      rbox(x0 + g, y0 + g, d - .75, x1 - g, y1 - g, d, .12, m, 7);
      if (st === 'shaker' && w > 9 && h > 9) {
        var e = Math.min(2.6, w * .16);
        K.panel(x0 + e, y0 + e, x1 - e, y1 - e, m, d, SHAKER);
      } else if (st === 'fluted' && w > 4 && h > 5) K.flutes(x0 + .6, x1 - .6, y0 + .6, y1 - .6, d, { pitch: 1.8, depth: .3, gap: .14, m: m });
      else if (st === 'groove' && w > 6) {
        var n = Math.max(2, Math.round(w / 3.4));
        for (var i = 1; i < n; i++) { var gx = lerp(x0, x1, i / n); box(gx - .07, y0 + .45, d - .1, gx + .07, y1 - .45, d + .03, M.black, 8, 'z'); }
      }
      if (pull) handle(x0, x1, y0, y1, d, pull);
    }
    function knob(x, y, d) { tube(function (s) { return [x, y, d + .9 * s]; }, .2, 1, 6, M.metal); K.ball(x, y, d + 1.05, .62, M.metal, 8); }
    function cup(x, y, d) { rbox(x - 1.9, y - .3, d, x + 1.9, y + .6, d + .22, .1, M.metal, 6); rbox(x - 1.6, y - .5, d + .2, x + 1.6, y + .35, d + .95, .32, M.metal, 4); }
    function handle(x0, x1, y0, y1, d, pull) {
      var kind = T ? T.pull : PULL, side = pull.v || pull, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, wall = y0 >= WY0 - 1;
      var yy = pull.y || (wall ? [y0 + 2, y0 + 9] : h > 40 ? [y0 + 30, y0 + 44] : [y1 - 11, y1 - 3]);
      if (kind === 'profile') {
        /* a handleless front with a metal edge along the side it opens from */
        if (side === 'top') box(x0 + 1.2, y1 - .7, d - .2, x1 - 1.2, y1 - .1, d + .5, M.metal, 8, 'z');
        else { var xe = side === 'l' ? x0 + .1 : x1 - .7; box(xe, lerp(y0, y1, .35), d - .2, xe + .6, Math.min(y1 - 1, lerp(y0, y1, .35) + 18), d + .5, M.metal, 8, 'z'); }
      } else if (kind === 'gola') {
        /* handleless: a dark channel along the edge it opens from */
        if (side === 'top') box(x0 + .12, y1 - 1.25, d - .05, x1 - .12, y1 - .12, d + .04, M.black, 8, 'z');
        else { var xg = side === 'l' ? x0 + .12 : x1 - 1.2; box(xg, wall ? y0 + .12 : lerp(y0, y1, .5), d - .05, xg + 1.08, wall ? lerp(y0, y1, .5) : y1 - .12, d + .04, M.black, 8, 'z'); }
      } else if (kind === 'knob' || kind === 'cup') {
        if (side === 'top') {
          var yk = y1 - (h > 14 ? 2.8 : h / 2), two = w > 24;
          (two ? [cx - w * .24, cx + w * .24] : [cx]).forEach(function (x) { if (kind === 'cup') cup(x, yk, d); else knob(x, yk, d); });
        } else knob(side === 'l' ? x0 + 2.2 : x1 - 2.2, wall ? y0 + 3 : (yy[0] + yy[1]) / 2, d);
      } else if (side === 'top') {
        var l = kind === 'long' ? Math.min(30, w * .72) : Math.min(13, w * .44), y = y1 - (h > 14 ? 2.4 : h / 2);
        bar([cx - l / 2, y, d + .95], [cx + l / 2, y, d + .95], d);
      } else {
        var x = side === 'l' ? x0 + 2 : x1 - 2, yl = kind === 'long' ? (wall ? [y0 + 2, y0 + 16] : h > 40 ? [y0 + 26, y0 + 50] : [y1 - 17, y1 - 3]) : yy;
        bar([x, yl[0], d + .95], [x, yl[1], d + .95], d);
      }
    }

    /* ---------------- base units ---------------- */
    /* units: [x0, x1, kind]. Kinds: 'dr3' three drawers, 'dr2' two deep drawers, 'hob' the cutlery drawer
       and the grain trolley under the hob, 'do' a pair of doors, 'door' one door, 'sink' the doors under the
       sink, 'dw' the dishwasher behind a panel, 'bottle' a narrow pull-out, 'corner' a magic corner,
       'wm' a front-loading washing machine, 'atta' a full-height pull-out. o: { m, d, toe, ends: [left, right] } */
    function baseRun(units, o) {
      o = o || {};
      var m = o.m === undefined ? M.cabBase : o.m, d = o.d || D, x0 = units[0][0], x1 = units[units.length - 1][1];
      box(x0, 0, 0, x1, PL, d - 3, M.black, 8, 'yz');
      box(x0, PL, 0, x1, CT, d - .75, M.black, 8, 'yYz');
      if (o.toe !== false) {
        plane([x0 + 1, PL - .06, d - 2.6], [x1 - x0 - 2, 0, 0], [0, 0, 1.1], M.cove, 8);
        strip([x0 + 1, PL - .1, d - 2.05], [x1 - 1, PL - .1, d - 2.05], 1.5);
      }
      occ([x0, PL, 0], [x1, CT + 1.6, d]); occ([x0, 0, 0], [x1, PL, d - 3.2]);
      (o.ends || []).forEach(function (e, i) {
        if (!e) return;
        var x = i ? x1 : x0 - .8;
        rbox(x, 0, 0, x + .8, CT, d + .1, .15, m, 6);
      });
      units.forEach(function (u) {
        var a = u[0], b = u[1], k = u[2], mid = (a + b) / 2;
        if (k === 'dr3' || k === 'hob') { front(a, b, PL, 17, d, m, 'top'); front(a, b, 17, 27.6, d, m, 'top'); front(a, b, 27.6, CT, d, m, 'top'); }
        else if (k === 'dr2') { front(a, b, PL, 20, d, m, 'top'); front(a, b, 20, CT, d, m, 'top'); }
        else if (k === 'do' || k === 'sink') { front(a, mid, PL, CT, d, m, 'r'); front(mid, b, PL, CT, d, m, 'l'); }
        else if (k === 'door' || k === 'doorL') front(a, b, PL, CT, d, m, k === 'doorL' ? 'l' : 'r');
        else if (k === 'dw') dishwasher(a, b, d, m);
        else if (k === 'bottle') bottleOut(a, b, d, m, o.shut);
        else if (k === 'atta') front(a, b, PL, CT, d, m, 'top');
        else if (k === 'gas') gasDoor(a, b, d, m);
        else if (k === 'corner') { front(a, a + 3, PL, CT, d, m, null, 'slab'); front(a + 3, b, PL, CT, d, m, 'l'); }
        else if (k === 'wm') washer(a, b, d);
        else if (k === 'blank') front(a, b, PL, CT, d, m, null);
      });
    }
    /* the dishwasher behind a matching panel: a steel control strip along its top edge, a long bar pull, a vent in the plinth */
    function dishwasher(a, b, d, m) {
      front(a, b, PL, CT - 2.4, d, m, null);
      rbox(a + .12, CT - 2.3, d - .75, b - .12, CT - .1, d + .05, .1, M.steel, 6);
      diskV(b - 3, CT - 1.2, d + .07, 0, .35, M.cove, 10);
      bar([a + 3, CT - 5.2, d + .95], [b - 3, CT - 5.2, d + .95], d);
      for (var y = .9; y < PL - .5; y += .7) box(a + 2, y, d - 2.98, b - 2, y + .3, d - 2.9, M.black, 8, 'z');
    }
    /* the bottle pull-out, drawn out: two steel wire baskets with bottles */
    function bottleOut(a, b, d, m, shut) {
      if (shut) { front(a, b, PL, CT, d, m, 'top', 'slab'); return; }
      var pz = 12, z0 = d + pz - 18, z1 = d + pz - .8;
      front(a, b, PL, CT, d + pz, m, 'top', 'slab');
      [[a + .3, a + .9], [b - .9, b - .3]].forEach(function (q) { box(q[0], PL + 1, z0, q[1], CT - 2, z0 + .6, M.steel, 6); });
      [PL + 2, 19].forEach(function (y, li) {
        box(a + .6, y, z0, b - .6, y + .25, z1, M.steel, 6);
        [[a + .5, a + .5], [b - .5, b - .5]].forEach(function (q) { tube(function (s) { return [q[0], y + 3.4, lerp(z0, z1, s)]; }, .14, 2, 5, M.steel); });
        tube(function (s) { return [lerp(a + .5, b - .5, s), y + 3.4, z0]; }, .14, 1, 5, M.steel);
        var n = Math.max(2, Math.floor((z1 - z0) / 5.6)), bw = b - a;
        for (var i = 0; i < n; i++) bottle((a + b) / 2 + (i % 2 ? .4 : -.4), lerp(z0 + 3, z1 - 3, i / (n - 1)), y + .25, Math.min(1.5, bw / 2 - 1), li ? 10.5 : 12, i % 3 === 1 ? M.glass : i % 3 ? M.black : M.accent);
      });
      occ([a, PL, d], [b, CT, d + pz]);
    }
    /* the gas cylinder cabinet: a door with vent slots low down */
    function gasDoor(a, b, d, m) {
      front(a, b, PL, CT, d, m, 'r');
      for (var y = PL + 1.6; y < PL + 6; y += 1.1) box(a + 2.5, y, d - .2, b - 2.5, y + .45, d + .02, M.black, 8, 'z');
    }
    /* a front-loading washing machine standing under the counter */
    function washer(a, b, d) {
      var c = (a + b) / 2;
      rbox(a + .4, 0, 1, b - .4, CT - .2, d - .4, .6, M.ceramic, 5);
      plane([a + .8, 26.5, d - .38], [b - a - 1.6, 0, 0], [0, 5.5, 0], M.screen, 5);
      diskV(c, 14.5, d - .3, 8.2, 9.4, M.steel, 32);
      diskV(c, 14.5, d - .35, 0, 8.2, M.screen, 32);
      box(b - 6, 28.6, d - .4, b - 4, 30.4, d + .3, M.steel, 4);
    }
    /* the worktop over a run, with an undermounted steel sink if asked: sink { x, w } */
    function worktop(x0, x1, o) {
      o = o || {};
      var d = (o.d || D) + .8, s = o.sink, top = TOP, m = o.m || M.stone;
      if (!s) { rbox(x0, CT, 0, x1, top, d, .3, m, 4); box(x0, CT, -.2, x1, top, 1, m, 6, 'zZ'); return; }
      var S0 = s.x - s.w / 2, S1 = s.x + s.w / 2, Z0 = 4.5, Z1 = 20;
      rbox(x0, CT, Z1, x1, top, d, .3, m, 4);
      box(x0, CT, 0, S0, top, Z1, m, 4, 'zZ');
      box(S1, CT, 0, x1, top, Z1, m, 4, 'zZ');
      box(S0, CT, 0, S1, top, Z0, m, 4, 'zx');
      var sy = 26, sh = CT - sy;
      plane([S0 + .4, sy, Z1 - .2], [S1 - S0 - .8, 0, 0], [0, 0, -(Z1 - Z0 - .4)], M.steel, 3);
      plane([S0 + .4, sy, Z0 + .2], [S1 - S0 - .8, 0, 0], [0, sh, 0], M.steel, 3);
      plane([S0 + .4, sy, Z1 - .2], [0, sh, 0], [S1 - S0 - .8, 0, 0], M.steel, 3);
      plane([S0 + .4, sy, Z0 + .2], [0, sh, 0], [0, 0, Z1 - Z0 - .4], M.steel, 3);
      plane([S1 - .4, sy, Z0 + .2], [0, 0, Z1 - Z0 - .4], [0, sh, 0], M.steel, 3);
      disk(s.x + s.w * .3, (Z0 + Z1) / 2, 0, 1.6, sy + .05, M.black, true);
      tap(s.x, 2.6, top);
    }
    function tap(x, z, top) {
      lathe(x, z, [[0, top], [1.4, top], [1.4, top + .5], [.75, top + 1.1], [.62, top + 2]], 20, M.metal);
      tube(function (s) {
        if (s < .4) return [x, lerp(top + 2, top + 15, s / .4), z];
        if (s < .8) { var a = (s - .4) / .4 * PI; return [x, top + 15 + 5 * Math.sin(a), z + 5 - 5 * Math.cos(a)]; }
        return [x, lerp(top + 15, top + 12.4, (s - .8) / .2), z + 10];
      }, .52, 40, 10, M.metal);
      tube(function (s) { return [x + .5 + 3.4 * s, top + 6.5 + .9 * s, z]; }, .22, 3, 6, M.metal);
    }
    /* a gas hob in black glass: n burners (3 or 4) with brass caps and cast-iron pan supports, knobs in front */
    function hob(cx, n, w) {
      w = w || 30;
      var y = TOP + .02, z0 = 3.4, z1 = 22.4;
      rbox(cx - w / 2, TOP - .05, z0, cx + w / 2, TOP + .25, z1, .25, M.screen, 6);
      y = TOP + .26;
      var B = n === 3 ? [[cx - w * .3, 9.4, 3.2], [cx + w * .3, 9.4, 3.2], [cx, 15.2, 4.2]] :
        [[cx - w * .27, 8.4, 3.2], [cx + w * .27, 8.2, 2.7], [cx - w * .27, 16.8, 3.4], [cx + w * .27, 16.6, 4.3]];
      if (n === 5) B.push([cx, 12.3, 4.4]);
      B.forEach(function (b) {
        lathe(b[0], b[1], [[b[2] * .55, y], [b[2] * .55, y + .5], [b[2] * .42, y + .6], [0, y + .62]], 22, M.black);
        lathe(b[0], b[1], [[0, y + .62], [b[2] * .32, y + .62], [b[2] * .34, y + .8], [0, y + .9]], 18, M.metal);
        /* the pan support in cast iron: a ring and fingers (five on the wok burner) */
        var nf = b[2] > 4 ? 5 : 4, r0 = b[2] * .6, r1 = b[2] * 1.12;
        tube(function (s) { var a = s * 2 * PI; return [b[0] + Math.cos(a) * r1, y + .45, b[1] + Math.sin(a) * r1]; }, .3, 20, 6, M.black);
        for (var i = 0; i < nf; i++) {
          var a = i * 2 * PI / nf + PI / 4;
          tube(function (s) { return [b[0] + Math.cos(a) * lerp(r0, r1, s), y + .95 + .15 * Math.sin(PI * s), b[1] + Math.sin(a) * lerp(r0, r1, s)]; }, .32, 2, 6, M.black);
          tube(function (s) { return [b[0] + Math.cos(a) * r1, y + .45 + .6 * s, b[1] + Math.sin(a) * r1]; }, .3, 1, 6, M.black);
        }
      });
      for (var i = 0; i < Math.max(3, n); i++) {
        var kx = cx - w * .36 + w * .72 * i / (Math.max(3, n) - 1);
        lathe(kx, z1 - 1.8, [[0, y], [1, y], [1, y + .15], [0, y + .15]], 16, M.black);
        lathe(kx, z1 - 1.8, [[.82, y + .15], [.85, y + .75], [.7, y + .95], [0, y + 1]], 18, M.steel);
        box(kx - .12, y + .98, z1 - 2.5, kx + .12, y + 1.12, z1 - 1.1, M.black, 4);
      }
      occ([cx - w / 2, TOP, z0], [cx + w / 2, TOP + 1, z1]);
    }
    /* a chimney on the wall over the hob. kind 'glass': a slanted black glass face on a steel body;
       'tee': a steel canopy with a slim flue; 'box': a canopy clad like the cabinets. y0: its bottom */
    function chimney(cx, w, y0, kind, flue) {
      if (T) kind = T.hood;
      var a = cx - w / 2, b = cx + w / 2, fw = flue ? flue.w : 11, fd = flue ? flue.d : 10.5, fm = flue ? flue.m : M.steel, top = HC + .5;
      if (kind === 'canopy' || kind === 'breast') {
        /* canopy: a plaster bell flaring out over the hob, a nickel band at its foot.
           breast: an oak beam, a plaster hood sloping back to a chimney breast */
        var cn = kind === 'canopy', hy = cn ? y0 + 1.6 : y0 + 4.5, ht = cn ? 20 : 17.5, wb = cn ? w + 2 : w + 3, wt = w * .72;
        var zf = function (t) { return cn ? 11.5 + 9.8 * Math.pow(1 - t, 1.6) : lerp(21.2, 12.4, t); };
        surf(range(12), range(8), function (s2, t) { return [cx + (s2 - .5) * lerp(wb, wt, t), hy + ht * t, zf(t)]; }, M.trim, { out: function () { return [0, .45, 1]; } });
        [-1, 1].forEach(function (sd) {
          surf([0, 1], range(8), function (s2, t) { return [cx + sd * lerp(wb, wt, t) / 2, hy + ht * t, lerp(0, zf(t), s2)]; }, M.trim, { n: function () { return [sd, 0, 0]; } });
        });
        rbox(cx - wt / 2, hy + ht - .2, -.5, cx + wt / 2, top, zf(1) + .1, .3, M.trim, 4);
        if (cn) { rbox(cx - wb / 2 - .3, y0, 0, cx + wb / 2 + .3, y0 + 1.7, 21.8, .4, M.trim, 4); box(cx - wb / 2 - .32, y0 + .7, 0, cx + wb / 2 + .32, y0 + 1, 21.84, M.metal, 6, 'zY'); }
        else rbox(a - 3.5, y0, -.2, b + 3.5, y0 + 4.5, 22.6, .5, M.wood, 4);
      } else if (kind === 'glass') {
        rbox(a, y0, 1, b, y0 + 3.2, 19.5, .5, M.steel, 5);
        surf(range(10), range(3), function (s, t) { return [lerp(a + .5, b - .5, s), lerp(y0 + 3.2, y0 + 17, t), lerp(19.2, 7.5, t)]; }, M.screen, { out: function () { return [0, .6, .8]; } });
        [a + .3, b - .3].forEach(function (x, i) {
          surf([0, 1], range(3), function (s, t) { var zz = lerp(19.2, 7.5, t); return [x, lerp(y0 + 3.2, y0 + 17, t), lerp(1, zz, s)]; }, M.steel, { n: function () { return [i ? 1 : -1, 0, 0]; } });
        });
        box(a + .3, y0 + 17, 1, b - .3, y0 + 18.2, 7.8, M.steel, 5, 'z');
        rbox(cx - fw / 2, y0 + 18, -.5, cx + fw / 2, top, fd, .4, fm, 5);
        box(cx - 5, y0 + 1.2, 19.3, cx + 5, y0 + 2, 19.8, M.metal, 4);              // the control strip
      } else if (kind === 'tee') {
        rbox(a, y0, 0, b, y0 + 3.6, 20, .3, M.steel, 5);
        surf(range(8), range(3), function (s, t) { return [lerp(a + 1, b - 1, s), lerp(y0 + 3.6, y0 + 8, t), lerp(19.5, 12, t)]; }, M.steel, { out: function () { return [0, .8, .6]; } });
        box(a + 1, y0 + 3.6, 0, b - 1, y0 + 8, 12, M.steel, 5, 'zY');
        rbox(cx - fw / 2, y0 + 8, -.5, cx + fw / 2, top, fd, .3, fm, 5);
        box(cx - 5.5, y0 + .9, 20, cx + 5.5, y0 + 2.5, 20.25, M.black, 5, 'z');
        for (var bi = 0; bi < 4; bi++) diskV(cx - 3.6 + bi * 2.4, y0 + 1.7, 20.27, 0, .42, bi === 3 ? M.cove : M.steel, 12);
      } else {
        rbox(a, y0, -.5, b, top, 20, .4, o_m(), 4);
        box(a - .2, y0 - .8, 0, b + .2, y0 + .5, 20.2, M.metal, 6, 'zY');
      }
      plane([a + 1, y0 - .02, 1.5], [w - 2, 0, 0], [0, 0, 17], kind === 'box' ? M.black : M.steel, 6);
      if (kind !== 'box') {
        /* two baffle filters between the lamps: steel blades in a frame */
        var bx = w * .28 - 2.4;
        [[cx - bx, cx - .3], [cx + .3, cx + bx]].forEach(function (q) {
          box(q[0], y0 - .35, 2.6, q[1], y0 - .02, 17.4, M.steel, 6, 'Y');
          for (var z = 3.6; z < 17; z += 1.15) box(q[0] + .4, y0 - .6, z, q[1] - .4, y0 - .35, z + .45, M.black, 8, 'Y');
        });
      }
      [cx - w * .28, cx + w * .28].forEach(function (x) {
        disk(x, 10, 0, 1.1, y0 - .06, M.downlight, false);
        spot([x, y0 - .4, 10], 420, .3, .7, false);
        glow([x, y0 - .5, 10], 5, .2, tagNow, 'lamp');
      });
      occ([a, y0, 0], [b, y0 + 18, 20], true); occ([cx - fw / 2, y0, 0], [cx + fw / 2, HC, fd], true);
    }
    var cladM = null;
    function o_m() { return cladM || M.cabWall; }

    /* ---------------- wall cabinets and the loft ---------------- */
    /* cells: [x0, x1, kind]: 'door' a pair of doors (one if narrow), 'glass' lit glass doors with shelves,
       'open' a lit open shelf, 'gap' nothing (a chimney, a window). o: { m, loft (true), loftM, light (true) } */
    function wallRun(cells, o) {
      o = o || {};
      var m = o.m === undefined ? M.cabWall : o.m, lm = o.loftM === undefined ? m : o.loftM, loft = o.loft !== false;
      var y0 = o.y0 || WY0, y1 = loft ? WY1 : (o.y1 || HC), d = o.d || WD;
      cells.forEach(function (c, i) {
        var a = c[0], b = c[1], k = c[2];
        if (k === 'gap') return;
        if ((k === 'door' || k === 'open') && T && T.wall === 'glass') k = 'glass';
        if (k === 'door') box(a, y0, 0, b, y1, d - .75, M.black, 8, 'z');
        if (loft) {
          box(a, y1, 0, b, HC - .1, d - .75, M.black, 8, 'z');
          plane([a, HC - .08, 0], [0, 0, d], [b - a, 0, 0], lm, 6);
          var nl = Math.max(1, Math.round((b - a) / 18));
          for (var j = 0; j < nl; j++) front(lerp(a, b, j / nl), lerp(a, b, (j + 1) / nl), y1, HC - .1, d, lm, nl > 1 && j % 2 ? 'l' : 'r');
        }
        plane([a, y0 - .06, 0], [0, 0, d], [b - a, 0, 0], M.black, 6);
        occ([a, y0, 0], [b, HC, d], true);
        if (o.light !== false) {
          plane([a + .8, y0 - .1, 2.4], [b - a - 1.6, 0, 0], [0, 0, 1.1], M.cove, 6);
          strip([a + 1, y0 - .2, 3], [b - 1, y0 - .2, 3], 4);
        }
        /* ends that show: finished side panels */
        var prev = cells[i - 1], next = cells[i + 1];
        var E = o.ends || [true, true];
        if (prev ? prev[2] === 'gap' || prev[1] < a - .5 : E[0]) rbox(a - .6, y0 - .1, 0, a, HC, d + .1, .12, m, 6);
        if (next ? next[2] === 'gap' || next[0] > b + .5 : E[1]) rbox(b, y0 - .1, 0, b + .6, HC, d + .1, .12, m, 6);
        if (k === 'door') {
          var n = Math.max(1, Math.round((b - a) / 18));
          for (var q = 0; q < n; q++) front(lerp(a, b, q / n), lerp(a, b, (q + 1) / n), y0, y1, d, m, n > 1 && q % 2 === 0 ? 'r' : 'l');
        } else if (k === 'glass' || k === 'open') litBox(a, b, y0, y1, d, m, k === 'glass');
      });
    }
    /* a box lit from inside: a back panel, two shelves with strips under them, things on them; with glass
       doors it gets slim metal frames */
    function litBox(a, b, y0, y1, d, m, doors) {
      var t = .9;
      rbox(a, y0, 0, a + t, y1, d, .1, m, 6); rbox(b - t, y0, 0, b, y1, d, .1, m, 6);
      rbox(a + t, y0, 0, b - t, y0 + t, d, .1, m, 6); rbox(a + t, y1 - t, 0, b - t, y1, d, .1, m, 6);
      plane([a + t, y0 + t, .7], [b - a - 2 * t, 0, 0], [0, y1 - y0 - 2 * t, 0], m, 4);
      var hs = (y1 - y0) / 3;
      [y0 + hs, y0 + 2 * hs].forEach(function (y) { rbox(a + t, y, .7, b - t, y + .6, d - 1.6, .08, m, 6); });
      [y0 + hs, y0 + 2 * hs, y1 - t].forEach(function (y) {
        plane([a + t + .4, y - .05, d - 3.6], [b - a - 2 * t - .8, 0, 0], [0, 0, 1], M.cove, 6);
        strip([a + t + .6, y - .2, d - 3.1], [b - t - .6, y - .2, d - 3.1], 2.2);
      });
      glow([(a + b) / 2, y0 + hs * 1.5, d - 4], Math.min(14, (b - a) * .5), .045, tagNow, 'lamp');
      K.reseed(a * 3.1 + y0);
      [y0 + t, y0 + hs + .6, y0 + 2 * hs + .6].forEach(function (y, r) {
        var x = a + t + 2.4;
        while (x < b - t - 3) {
          var pick = K.rnd(), sz = 1.6 + K.rnd();
          if (pick < .35) K.vase(x + sz, d * .45, y, Math.min(hs - 2.5, 5 + K.rnd() * 5), sz, K.rnd() < .5 ? M.ceramic : M.pot, Math.floor(K.rnd() * 3));
          else if (pick < .6) { for (var p = 0; p < 4; p++) lathe(x + 3, d * .45, [[0, y + p * .5], [3.4, y + p * .5], [3.7, y + .45 + p * .5], [0, y + .4 + p * .5]], 24, M.ceramic, { step: 1 }); sz = 3.6; }
          else if (pick < .8) { K.bowl(x + 2.4, d * .45, y, 2.6, 1.8, M.ceramic); sz = 2.6; }
          else { jar(x + 1.6, d * .4, y, 1.4, Math.min(hs - 3, 5.5)); sz = 1.5; }
          x += sz * 2 + 1.2 + (T && T.wall === 'glass' ? 7 : 0);
        }
      });
      if (doors) {
        var g = .1, fz = d - .1, n = Math.max(1, Math.round((b - a) / 18)), w = (b - a) / n;
        for (var q = 0; q < n; q++) {
          var x0 = a + q * w, x1 = a + (q + 1) * w;
          [[x0 + g, y0 + g, x0 + 1, y1 - g], [x1 - 1, y0 + g, x1 - g, y1 - g], [x0 + 1, y0 + g, x1 - 1, y0 + 1], [x0 + 1, y1 - 1, x1 - 1, y1 - g]].forEach(function (r) { box(r[0], r[1], fz, r[2], r[3], d + .3, m, 6, 'z'); });
          var px = q % 2 ? x0 + 2 : x1 - 2;
          bar([px, y0 + 2, d + 1.2], [px, y0 + 9, d + 1.2], d + .3);
        }
      }
    }
    function jar(x, z, y, r, h) {
      lathe(x, z, [[0, y], [r, y], [r, y + h], [r * .8, y + h + .2], [r * .8, y + h + .9], [0, y + h + 1]], 18, M.ceramic, { step: 1 });
    }

    /* ---------------- tall units ---------------- */
    /* kinds: 'otg' an oven and a microwave built in, 'fridge' a side-by-side fridge in its own recess,
       'pantry' tall doors, 'crock' a lit open crockery tower, 'broom' one tall door.
       o: { m, d, top (HC), ends: [left, right] } */
    function tall(cells, o) {
      o = o || {};
      var m = o.m === undefined ? M.cabTall : o.m, d = o.d || D, top = (o.top || HC) - .1;
      var x0 = cells[0][0], x1 = cells[cells.length - 1][1];
      box(x0, 0, 0, x1, PL, d - 3, M.black, 8, 'yz');
      plane([x0, top + .02, 0], [0, 0, d], [x1 - x0, 0, 0], m, 6);
      (o.ends || []).forEach(function (e, i) { if (e) { var x = i ? x1 : x0 - .8; rbox(x, 0, 0, x + .8, top + .1, d + .15, .15, m, 6); } });
      occ([x0, 0, 0], [x1, top, d]);
      for (var wx = x0 + 12; wx < x1 - 6; wx += 24) spot([wx, HC - .5, d + 9], 520, .3, .85, false);
      cells.forEach(function (c) {
        var a = c[0], b = c[1], k = c[2];
        if (k === 'crock') { box(a, PL, 0, b, 32, d - .75, M.black, 8, 'yYz'); box(a, WY1 + 2, 0, b, top, d - .75, M.black, 8, 'yYz'); }
        else if (k !== 'fridge') box(a, PL, 0, b, top, d - .75, M.black, 8, 'yYz');
        if (k === 'otg') {
          front(a, b, PL, 17, d, m, 'top'); front(a, b, 17, 20, d, m, null, 'slab');
          appliance(a, b, 20, 42, d, 'oven'); appliance(a, b, 42, 57, d, 'micro');
          front(a, b, 57, WY1, d, m, 'r'); front(a, b, WY1, top, d, m, 'r');
        } else if (k === 'fridge') {
          box(a, PL, 0, b, 72.5, 1, M.black, 8, 'z');
          box(a, 72.5, 0, b, top, d - .8, M.black, 8, 'z');
          front(a, b, 74, top, d, m, 'r');
          fridge(a + .8, b - .8, d);
          rbox(a, 72.5, 0, b, 74, d, .12, m, 6);
        } else if (k === 'pantry') {
          var mid = (a + b) / 2, two = b - a > 22;
          if (two) { front(a, mid, PL, WY1, d, m, 'r'); front(mid, b, PL, WY1, d, m, 'l'); front(a, mid, WY1, top, d, m, 'r'); front(mid, b, WY1, top, d, m, 'l'); }
          else { front(a, b, PL, WY1, d, m, 'r'); front(a, b, WY1, top, d, m, 'r'); }
        } else if (k === 'broom') { front(a, b, PL, WY1, d, m, 'l'); front(a, b, WY1, top, d, m, 'l'); }
        else if (k === 'crock') {
          front(a, (a + b) / 2, PL, 32, d, m, 'r'); front((a + b) / 2, b, PL, 32, d, m, 'l');
          crockTower(a, b, 32, WY1 + 2, d, m);
          front(a, (a + b) / 2, WY1 + 2, top, d, m, 'r'); front((a + b) / 2, b, WY1 + 2, top, d, m, 'l');
        }
      });
    }
    /* the open crockery tower: a grid of lit cubbies */
    function crockTower(a, b, y0, y1, d, m) {
      var t = .9, cols = b - a > 26 ? 2 : 1, rows = 3, cw = (b - a - (cols + 1) * t) / cols, rh = (y1 - y0 - (rows + 1) * t) / rows;
      plane([a, y0, .6], [b - a, 0, 0], [0, y1 - y0, 0], m, 4);
      for (var c = 0; c <= cols; c++) { var x = a + c * (cw + t); rbox(x, y0, .6, x + t, y1, d, .1, m, 6); }
      for (var r = 0; r <= rows; r++) { var y = y0 + r * (rh + t); rbox(a, y, .6, b, y + t, d, .1, m, 6); }
      K.reseed(a * 1.7 + 3);
      for (var r2 = 0; r2 < rows; r2++) for (var c2 = 0; c2 < cols; c2++) {
        var cx = a + t + c2 * (cw + t), cy = y0 + t + r2 * (rh + t);
        plane([cx + .4, cy + rh - .05, d - 3.8], [cw - .8, 0, 0], [0, 0, 1], M.cove, 6);
        strip([cx + .6, cy + rh - .2, d - 3.3], [cx + cw - .6, cy + rh - .2, d - 3.3], 2);
        var p = K.rnd(), mx = cx + cw / 2;
        if (p < .3) K.vase(mx, d * .45, cy, Math.min(rh - 3, 9), 2.6, M.pot, Math.floor(K.rnd() * 3));
        else if (p < .55) { for (var q = 0; q < 5; q++) lathe(mx, d * .45, [[0, cy + q * .55], [4.4, cy + q * .55], [4.8, cy + .5 + q * .55], [0, cy + .45 + q * .55]], 26, M.ceramic, { step: 1 }); }
        else if (p < .8) { K.bowl(mx - 2.5, d * .45, cy, 3, 2.4, M.ceramic); K.vase(mx + 3, d * .45, cy, 7, 1.8, M.ceramic, 1); }
        else { jar(mx - 2.4, d * .4, cy, 1.5, 6); jar(mx + 1, d * .4, cy, 1.5, 4.5); }
      }
      glow([(a + b) / 2, (y0 + y1) / 2, d - 4], Math.min(16, (b - a) * .5), .05, tagNow, 'lamp');
    }
    /* a built-in oven or microwave: black glass in a steel frame, a bar handle */
    function appliance(a, b, y0, y1, d, kind) {
      rbox(a + .3, y0 + .3, d - .9, b - .3, y1 - .3, d + .1, .2, M.steel, 6);
      if (kind === 'oven') {
        plane([a + 1.2, y0 + 1.2, d + .13], [b - a - 2.4, 0, 0], [0, y1 - y0 - 6.6, 0], M.screen, 6);
        plane([a + 1.2, y1 - 4.4, d + .13], [b - a - 2.4, 0, 0], [0, 3.2, 0], M.black, 6);
        var mc = (a + b) / 2;
        plane([mc - 1.8, y1 - 3.3, d + .15], [3.6, 0, 0], [0, 1, 0], M.cove, 6);                  // the clock
        [mc - 6, mc + 6].forEach(function (x) { diskV(x, y1 - 2.8, d + .16, 0, .9, M.steel, 16); });
        bar([a + 3, y1 - 6, d + 1.5], [b - 3, y1 - 6, d + 1.5], d + .1, M.steel);
      } else {
        plane([a + 1.2, y0 + 1.2, d + .13], [b - a - 7.4, 0, 0], [0, y1 - y0 - 2.4, 0], M.screen, 6);
        plane([b - 5.8, y0 + 1.2, d + .13], [4.6, 0, 0], [0, y1 - y0 - 2.4, 0], M.screen, 6);
        plane([b - 4.6, y1 - 3.6, d + .15], [2.2, 0, 0], [0, .8, 0], M.cove, 6);
        box(b - 6.5, y0 + 1.6, d + .1, b - 6.1, y1 - 1.6, d + .5, M.steel, 6, 'z');
      }
    }
    /* a side-by-side fridge in dark steel: two doors, a water dispenser, long handles */
    function fridge(a, b, d) {
      var mid = a + (b - a) * .44, h = 71;
      rbox(a, 0, 1.5, b, h, d - 1.2, .6, M.black, 6);
      rbox(a, .6, d - 1.4, mid - .12, h - .3, d + .6, .5, M.black, 6);
      rbox(mid + .12, .6, d - 1.4, b, h - .3, d + .6, .5, M.black, 6);
      rbox(a + 3, 42, d + .5, mid - 3.4, 52, d + .8, .3, M.screen, 4);
      rbox(a + 5, 45, d + .7, mid - 5.4, 49, d + 1, .2, M.steel, 4);
      [[mid - 1.3, 'l'], [mid + 1.3, 'r']].forEach(function (q) {
        tube(function (s) { return [q[0], lerp(28, 62, s), d + 1.9]; }, .4, 6, 8, M.steel);
        [30, 60].forEach(function (y) { tube(function (s) { return [q[0], y, d + .6 + 1.3 * s]; }, .28, 1, 6, M.steel); });
      });
    }

    /* ---------------- the splash (dado) on a wall: in wall axes ---------------- */
    function dado(u0, u1, y0, y1) {
      box(u0, y0, 0, u1, y1, .9, M.splash, 4, 'zy');
      if (T && T.ledge && y0 <= TOP + .1 && y1 >= TOP + 15 && u1 - u0 > 8) rbox(u0, TOP + 13, .9, u1, TOP + 14, 3.6, .25, M.stone, 4);
    }
    /* a window set in a deep painted reveal with a stone sill: sky behind slim black frames and glazing
       bars. Drawn in a wall's own frame (u along the wall, z out of it), like K.windowAt */
    function winBox(u0, u1, y0, y1, cols) {
      var FM = T ? M[T.frame] : M.black;
      var RD = 4.6, TR = 1.4, fw = 1.5, bw = .55, i;
      plane([u0, y0, .12], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.daylight, 5);
      box(u0 - TR, y0, 0, u0, y1 + TR, RD, M.trim, 4, 'z');
      box(u1, y0, 0, u1 + TR, y1 + TR, RD, M.trim, 4, 'z');
      box(u0, y1, 0, u1, y1 + TR, RD, M.trim, 4, 'zxX');
      box(u0 - TR - 1.6, y0 - 1.4, 0, u1 + TR + 1.6, y0, RD + 1.6, M.stone, 4, 'z');
      box(u0, y0, .12, u0 + fw, y1, 1.7, FM, 6, 'z'); box(u1 - fw, y0, .12, u1, y1, 1.7, FM, 6, 'z');
      box(u0 + fw, y0, .12, u1 - fw, y0 + fw, 1.7, FM, 6, 'zxX'); box(u0 + fw, y1 - fw, .12, u1 - fw, y1, 1.7, FM, 6, 'zxX');
      var w = (u1 - u0) / cols, yt = y0 + (y1 - y0) * .72;
      for (i = 1; i < cols; i++) box(u0 + w * i - .9, y0 + fw, .12, u0 + w * i + .9, y1 - fw, 1.7, FM, 6, 'z');
      box(u0 + fw, yt - .8, .12, u1 - fw, yt + .8, 1.5, FM, 6, 'z');
      /* glazing bars: the panes above the transom in two, those below in three */
      for (i = 0; i < cols; i++) {
        var a = u0 + w * i, b = a + w, m = (a + b) / 2;
        box(m - bw / 2, yt, .12, m + bw / 2, y1 - fw, .9, FM, 6, 'z');
        [1, 2].forEach(function (k) { var y = y0 + fw + (yt - y0 - fw) * k / 3; box(a + .9, y - bw / 2, .12, b - .9, y + bw / 2, .9, FM, 6, 'z'); });
      }
    }

    /* ---------------- seating and lights ---------------- */
    /* a stool at the counter. 'back' metal legs, an upholstered seat and back; 'sling' a black steel frame with a
       leather sling; 'chair' a counter chair, upholstered, with a tall curved back; 'cane' turned wood with a cane seat */
    function stool(cx, cz, front, tall) {
      var sh = tall ? 29 : 24, kind = T ? T.stool : 'back';
      K.within(K.facing([cx, 0, cz], front), function () {
        if (kind === 'sling') {
          var r = 7.2;
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { box(q[0] * r - .42, 0, q[1] * r - .42, q[0] * r + .42, q[1] < 0 ? sh + 8 : sh, q[1] * r + .42, M.black, 8); });
          [9, sh - .7].forEach(function (y) {
            box(-r, y, -r - .3, r, y + .6, -r + .3, M.black, 8); box(-r, y, r - .3, r, y + .6, r + .3, M.black, 8);
            box(-r - .3, y, -r, -r + .3, y + .6, r, M.black, 8); box(r - .3, y, -r, r + .3, y + .6, r, M.black, 8);
          });
          surf(range(10), range(8), function (s2, t) { return [lerp(-r + .4, r - .4, s2), sh - .1 - 1.2 * Math.sin(PI * t), lerp(-r + .3, r - .3, t)]; }, M.sofa, { out: function () { return [0, 1, 0]; } });
          K.soft(-r + .4, sh + 3.2, -r - .6, r - .4, sh + 7.4, -r + .2, .5, M.sofa, { seed: cx + cz });
        } else if (kind === 'chair') {
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
            tube(function (s2) { return [q[0] * lerp(6.4, 7.8, s2), lerp(sh - 1, 0, s2), q[1] * lerp(6.4, 7.8, s2)]; }, function (s2) { return .42 - .12 * s2; }, 3, 8, M.metal);
          });
          var rr = lerp(6.4, 7.8, (sh - 9) / sh);
          [[[-rr, rr], [rr, rr]], [[-rr, -rr], [rr, -rr]], [[-rr, -rr], [-rr, rr]], [[rr, -rr], [rr, rr]]].forEach(function (e) {
            tube(function (s2) { return [lerp(e[0][0], e[1][0], s2), 9, lerp(e[0][1], e[1][1], s2)]; }, .28, 3, 6, M.metal);
          });
          K.soft(-8.4, sh - 1.4, -8.2, 8.4, sh + 3.4, 8.4, 2.1, M.sofa, { crown: 1, seed: cx + cz });
          K.soft(-8.2, sh + 2.4, -10.6, 8.2, sh + 17.5, -7, 2.4, M.sofa, { belly: .9, crown: .7, seed: cx + 3 });
        } else if (kind === 'cane') {
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
            tube(function (s2) { return [q[0] * lerp(5.6, 7.2, s2), lerp(sh, 0, s2), q[1] * lerp(5.6, 7.2, s2)]; }, function (s2) { return .62 + .12 * Math.sin(s2 * 14) * (s2 < .5 ? 1 : 0) - .1 * s2; }, 10, 8, M.wood);
          });
          var rc = lerp(5.6, 7.2, (sh - 8) / sh);
          [[[-rc, rc], [rc, rc]], [[-rc, -rc], [rc, -rc]], [[-rc, -rc], [-rc, rc]], [[rc, -rc], [rc, rc]]].forEach(function (e) {
            tube(function (s2) { return [lerp(e[0][0], e[1][0], s2), 8, lerp(e[0][1], e[1][1], s2)]; }, .42, 3, 6, M.wood);
          });
          lathe(0, 0, [[0, sh - .6], [7.4, sh - .6], [7.8, sh + .2], [7.5, sh + 1], [6.7, sh + 1], [6.7, sh + .55], [0, sh + .55]], 36, M.wood, { step: 99 });
          lathe(0, 0, [[0, sh + .56], [6.7, sh + .56]], 36, M.sofa, { step: 1.2 });
          [-5.6, 5.6].forEach(function (x) { tube(function (s2) { return [x * lerp(1, .9, s2), lerp(sh, sh + 9, s2), lerp(-5.8, -7.2, s2)]; }, .55, 4, 8, M.wood); });
          tube(function (s2) { var a2 = lerp(-1, 1, s2); return [a2 * 6, sh + 8.8, -6.4 - 1.6 * Math.cos(a2 * PI / 2)]; }, .7, 12, 8, M.wood);
          [-2, 0, 2].forEach(function (x) { tube(function (s2) { return [x, lerp(sh + 1, sh + 8.4, s2), lerp(-6.6, -7.9, s2)]; }, .28, 3, 6, M.wood); });
        } else {
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
            tube(function (s2) { return [q[0] * lerp(6.1, 7.6, s2), lerp(sh, 0, s2), q[1] * lerp(6.1, 7.6, s2)]; }, function (s2) { return .46 - .08 * s2; }, 3, 8, M.metal);
          });
          var r0 = lerp(6.1, 7.6, (sh - 9) / sh);
          [[[-r0, r0], [r0, r0]], [[-r0, -r0], [r0, -r0]], [[-r0, -r0], [-r0, r0]], [[r0, -r0], [r0, r0]]].forEach(function (e) {
            tube(function (s2) { return [lerp(e[0][0], e[1][0], s2), 9, lerp(e[0][1], e[1][1], s2)]; }, .3, 3, 6, M.metal);
          });
          rbox(-7.4, sh - .6, -7.4, 7.4, sh + .4, 7.4, .35, M.metal, 4);
          K.soft(-8, sh + .2, -8, 8, sh + 3.4, 8.2, 1.7, M.sofa, { crown: .8, seed: cx + cz });
          [-5.4, 5.4].forEach(function (x) { tube(function (s2) { return [x, lerp(sh + .2, sh + 7.5, s2), lerp(-7.2, -7.9, s2)]; }, .34, 3, 6, M.metal); });
          K.soft(-7.8, sh + 4.4, -10.2, 7.8, sh + 11.2, -7.6, 1.3, M.sofa, { belly: .5, seed: cx + 3 });
        }
      });
      fin.blobs.push([cx, cz, 12, .3]);
    }
    /* a pendant: 'dome' a metal dome, 'globe' a glass globe under a metal cap, 'cone' a slim cone */
    function pendant(x, z, y, kind, H, gr) {
      if (T) kind = T.pendant;
      var R = gr || 5.2;
      lathe(x, z, [[0, H - 1], [2.6, H - .9], [2.8, H - .1], [0, H]], 24, M.pendant);
      if (kind === 'globe') {
        var t2 = 2 * R;
        tube(function (s) { return [x, lerp(H - 1, y + t2 + 1.2, s), z]; }, .16, 8, 6, M.pendant);
        lathe(x, z, [[0, y + t2 + 2], [1.8, y + t2 + 1.8], [2.3, y + t2 + .8], [2.4, y + t2 - .2], [0, y + t2 - .2]], 20, M.pendant);
        var P = [];
        for (var i = 0; i <= 12; i++) { var a = -PI / 2 + PI * i / 12; P.push([Math.max(0, R * Math.cos(a)), y + R + R * Math.sin(a)]); }
        P[P.length - 1] = [2.1, y + t2 - .2];
        lathe(x, z, P, 36, M.glass, { step: 1 });
        lathe(x, z, [[0, y + R - 1], [.9, y + R - .6], [1.2, y + R + .4], [1, y + R + 1.5], [0, y + R + 1.9]], 14, M.bulb);
        spot([x, y + 3, z], 520, -.4, .3, false);
        glow([x, y + R, z], R * 1.7, .08, null);
      } else if (kind === 'cylinder') {
        tube(function (s) { return [x, lerp(H - 1, y + 13, s), z]; }, .14, 8, 6, M.black);
        lathe(x, z, [[2.5, y], [2.5, y + 13], [.4, y + 13.2], [0, y + 13.2]], 28, M.pendant, { step: 1.4 });
        lathe(x, z, [[2.25, y + 12], [2.25, y + .1]], 28, M.black, { step: 3 });
        disk(x, z, 0, 2.2, y + 2.2, M.bulb, false);
        spot([x, y + .5, z], 900, .05, .6, false);
        glow([x, y - .6, z], 5, .1, null);
      } else if (kind === 'rattan') {
        tube(function (s) { return [x, lerp(H - 1, y + 10.2, s), z]; }, .18, 8, 6, M.black);
        var wv = { wave: function (th) { return 1 + .035 * Math.cos(th * 44); }, step: .7 };
        lathe(x, z, [[8.2, y], [8, y + 2.6], [6.8, y + 6], [4.2, y + 8.8], [1.3, y + 10.2], [0, y + 10.4]], 64, M.wood, wv);
        lathe(x, z, [[1.2, y + 9.6], [4, y + 8.2], [6.4, y + 5.6], [7.6, y + 2.4], [7.8, y + .3]], 48, M.shade, { step: 1 });
        lathe(x, z, [[0, y + 3], [.9, y + 3.4], [1.2, y + 4.4], [1, y + 5.4], [0, y + 5.8]], 14, M.bulb);
        spot([x, y + 1.5, z], 700, -.1, .5, false);
        glow([x, y + 3, z], 14, .12, null);
      } else if (kind === 'cone') {
        tube(function (s) { return [x, lerp(H - 1, y + 10, s), z]; }, .16, 8, 6, M.pendant);
        lathe(x, z, [[4.2, y], [4.1, y + .5], [1.4, y + 9.4], [.5, y + 10], [0, y + 10.1]], 36, M.pendant, { step: .9 });
        lathe(x, z, [[.5, y + 9.4], [1.3, y + 8.8], [3.9, y + .4]], 36, M.shade, { step: 1 });
        lathe(x, z, [[0, y + 1.6], [.8, y + 2], [1, y + 3], [.8, y + 4], [0, y + 4.3]], 14, M.bulb);
        spot([x, y + 1, z], 620, -.05, .55, false);
        glow([x, y - 1.5, z], 6, .08, null);
      } else {
        tube(function (s) { return [x, lerp(H - 1, y + 8.6, s), z]; }, .18, 8, 6, M.pendant);
        lathe(x, z, [[6.6, y], [6.55, y + .6], [6.15, y + 2.8], [5, y + 5.4], [3.2, y + 7.4], [1.3, y + 8.4], [.6, y + 8.7], [0, y + 8.8]], 44, M.pendant, { step: .9 });
        lathe(x, z, [[.6, y + 8.1], [3, y + 6.9], [4.8, y + 4.9], [6, y + 2.3], [6.45, y + .3]], 44, M.shade, { step: 1 });
        lathe(x, z, [[0, y + 2.2], [.9, y + 2.6], [1.2, y + 3.6], [1, y + 4.7], [0, y + 5.1]], 14, M.bulb);
        spot([x, y + 1.5, z], 680, -.1, .5, false);
        glow([x, y + 3, z], 15, .15, null);
      }
    }
    /* the ceiling's downlights: a spot each (only those near the wall runs cast shadows) and a glow */
    function downs(list, cast) {
      list.forEach(function (p) {
        fin.spots.push([p[0], HC - .3, p[1], 1500, .6, .88, cast && cast(p) ? 1 : 0]);
        glows.push([p[0], HC - .5, p[1], 5, .3, 'ceil']);
      });
    }

    /* ---------------- things that stand about (all in the current frame) ---------------- */
    function bottle(x, z, y, r, h, m) { lathe(x, z, [[0, y], [r, y], [r, y + h * .62], [r * .4, y + h * .8], [r * .32, y + h], [0, y + h]], 16, m || M.black, { step: 1 }); }
    function kettle(x, z, y) {
      var km = T ? M[T.kettle] : M.steel;
      lathe(x, z, [[0, y], [3.4, y], [3.6, y + .6], [3.7, y + 4], [3.1, y + 6.4], [1.4, y + 7.4], [0, y + 7.6]], 24, km, { step: 1 });
      tube(function (s) { return [x - 2.8 + 5.6 * s, y + 7.4 + 2.4 * Math.sin(PI * s), z]; }, .35, 8, 6, M.black);
      tube(function (s) { return [x + 3.4 + 2.4 * s, y + 2.6 + 3.4 * s, z]; }, .45, 3, 6, M.steel);
    }
    function pot(x, z, y, r) {
      lathe(x, z, [[0, y + .1], [r, y + .1], [r + .2, y + .6], [r + .2, y + 5.4], [r + .5, y + 5.6], [r - .4, y + 6.2], [1.2, y + 6.8], [.7, y + 7.6], [0, y + 7.7]], 32, M.steel, { step: 1 });
      [-1, 1].forEach(function (k) { tube(function (s) { return [x + k * (r + .2 + 1.3 * Math.sin(PI * s)), y + 4.6, z + (s - .5) * 3]; }, .3, 6, 6, M.black); });
    }
    function board(x, z, y, w, h, lean, m) {
      var a = lean || .14, X = [1, 0, 0], Y = [0, Math.cos(a), Math.sin(a)];
      var Fw = F; var o = wpt([x, y, z]), Xw = Fw ? [Fw.X[0], Fw.X[1], Fw.X[2]] : X;
      var Zw = Fw ? Fw.Z : [0, 0, 1], Yw = [Zw[0] * Math.sin(a), Math.cos(a), Zw[2] * Math.sin(a)];
      K.within(K.frameOf(o, Xw, Yw, K.cross(Xw, Yw)), function () {
        rbox(-w / 2, 0, 0, w / 2, h, .8, .4, m || M.wood, 4);
        rbox(-1.5, h - .4, 0, 1.5, h + 3, .8, .8, m || M.wood, 4);
      });
    }
    function fruitBowl(x, z, y) {
      K.bowl(x, z, y, 5.5, 3, M.ceramic);
      [[-1.4, -.8], [1.2, -1], [.3, 1.4], [-.2, 0, 1]].forEach(function (p) { ball(x + p[0], y + (p[2] ? 4.2 : 2.9), z + p[1], 1.45, M.accent, 1.15); });
    }
    function spices(x, z, y) {
      rbox(x - 5, y, z - 2.5, x + 5, y + .6, z + 2.5, .2, M.wood, 4);
      for (var i = 0; i < 4; i++) jar(x - 3.6 + i * 2.4, z, y + .6, .9, 2.6);
    }
    /* a pressure cooker: a steel body, a black lid handle along the body handle, the whistle */
    function cooker(x, z, y, r, ang) {
      r = r || 4.2;
      lathe(x, z, [[0, y], [r - .4, y], [r, y + .5], [r, y + 6.2], [r - .3, y + 6.5], [r - .9, y + 6.9], [0, y + 7]], 28, M.steel, { step: 1 });
      var c = Math.cos(ang || 0), sn = Math.sin(ang || 0);
      [[y + 5.4, r + 3.2, .5], [y + 7.1, r + 2.4, .45]].forEach(function (q) { tube(function (s) { var t = r * .2 + q[1] * s; return [x + c * t, q[0], z + sn * t]; }, q[2], 3, 6, M.black); });
      lathe(x, z, [[0, y + 7], [.55, y + 7], [.45, y + 8.2], [.7, y + 8.6], [0, y + 9.4]], 12, M.black);
    }
    /* the spice box: a round steel tin with its lid */
    function dabba(x, z, y) {
      lathe(x, z, [[0, y], [4.3, y], [4.5, y + .3], [4.5, y + 2.8], [4.6, y + 3.1], [0, y + 3.2]], 32, M.steel, { step: 1 });
      lathe(x, z, [[0, y + 3.2], [1, y + 3.2], [1, y + 3.8], [0, y + 3.9]], 12, M.steel);
    }
    /* a steel rail on the splash with hooks and the ladles, spoons and a strainer that hang from it.
       In a wall's own frame: from u0 to u1 at height y */
    function rail(u0, u1, y) {
      tube(function (s) { return [lerp(u0, u1, s), y, 1.9]; }, .32, 6, 8, M.steel);
      [u0 + 1, u1 - 1].forEach(function (u) { tube(function (s) { return [u, y, .9 + s]; }, .45, 1, 8, M.steel); diskV(u, y, .92, 0, .9, M.steel, 12); });
      var n = Math.floor((u1 - u0 - 4) / 3.6);
      for (var i = 0; i < n; i++) {
        var u = u0 + 3 + i * 3.6 + (i % 2) * .4, L = 9 + (i * 7 % 5), kind = i % 4;
        tube(function (s) { return [u, y - .3 - 1.2 * s, 1.9 + .2 * Math.sin(PI * s)]; }, .1, 3, 4, M.steel);
        tube(function (s) { return [u, y - 1.5 - L * s, 1.9]; }, .17, 2, 5, M.steel);
        if (kind === 0) lathe(u, 2.2, [[0, y - 1.5 - L - 1.6], [1.5, y - 1.5 - L - 1.2], [1.6, y - 1.5 - L], [0, y - 1.5 - L + .1]], 14, M.steel);
        else if (kind === 1) box(u - 1.1, y - 1.5 - L - 3.2, 1.7, u + 1.1, y - 1.5 - L, 2.1, M.steel, 6);
        else if (kind === 2) diskV(u, y - 1.5 - L - 2.2, 2.4, 0, 2.2, M.steel, 18);
        else ball(u, y - 1.5 - L - .9, 2.1, 1, M.steel, .5);
      }
    }
    /* a mixer-grinder: a white body, a steel jar with a black lid, three jars beside it */
    function mixer(x, z, y) {
      rbox(x - 4, y, z - 3.6, x + 4, y + 6, z + 3.6, .9, M.ceramic, 4);
      diskV(x, y + 3, z + 3.62, 0, .9, M.black, 14);
      lathe(x, z, [[0, y + 6], [2.6, y + 6], [3, y + 7], [3.4, y + 12.5], [3.5, y + 13], [0, y + 13.1]], 24, M.steel, { step: 1 });
      lathe(x, z, [[0, y + 13.1], [3.3, y + 13.1], [3.3, y + 14], [0, y + 14.2]], 22, M.black);
      tube(function (s) { return [x + 3.2 + 1.5 * Math.sin(PI * s), lerp(y + 12, y + 8, s), z]; }, .35, 6, 6, M.black);
      occ([x - 4, y, z - 3.6], [x + 4, y + 13, z + 3.6]);
    }
    /* a water purifier on the wall over the sink: a slim white case, a dark glass band, a steel tap.
       In a wall's own frame: centre u, bottom y */
    function purifier(u, y) {
      rbox(u - 6, y, .2, u + 6, y + 17, 5.8, 1.2, M.ceramic, 4);
      rbox(u - 5.2, y + 11, 5.6, u + 5.2, y + 14.4, 6, .5, M.screen, 4);
      diskV(u - 3, y + 12.7, 6.02, 0, .3, M.cove, 8); diskV(u - 1.6, y + 12.7, 6.02, 0, .3, M.cove, 8);
      tube(function (s) { return [u + 3, y - 1.8 * s, 4.6 + .6 * Math.sin(PI * s)]; }, .3, 3, 6, M.steel);
      box(u + 2.2, y - 2.2, 4, u + 3.8, y - 1.6, 5.4, M.steel, 4);
    }
    /* the gas line: a slim pipe down the splash to a valve with a red lever, in a wall's own frame */
    function gasLine(u, y0, y1) {
      tube(function (s) { return [u, lerp(y1, y0, s), 1.4]; }, .2, 3, 6, M.metal);
      box(u - .7, y0 - 1.2, .9, u + .7, y0 + .2, 2.4, M.metal, 4);
      box(u - .3, y0 - 1, 2.4, u + .3, y0 - .3, 5.4, M.accent, 4);
    }
    /* a dish rack in steel wire: a tray, rails, plates standing in a row, cups on pegs */
    function dishRack(x, z, y, w) {
      w = w || 16;
      box(x - w / 2, y, z - 5.5, x + w / 2, y + .5, z + 5.5, M.steel, 6);
      [[-5, 5], [5, 5]].forEach(function (q) { tube(function (s) { return [lerp(x - w / 2, x + w / 2, s), y + 4.6, z + q[0] * .95]; }, .13, 3, 5, M.steel); });
      for (var i = 0; i <= 4; i++) { var xx = lerp(x - w / 2 + .3, x + w / 2 - .3, i / 4); [-1, 1].forEach(function (k) { tube(function (s) { return [xx, y + .5 + 4.1 * s, z + k * 4.75]; }, .12, 1, 4, M.steel); }); }
      for (var p = 0; p < 6; p++) {
        var px = x - w / 2 + 2 + p * 1.4;
        surf(range(18), [0, 1], function (s, t) { var a = s * 2 * PI, r = t * 4.4; return [px, y + 5 + r * Math.sin(a), z - 1 + r * Math.cos(a)]; }, M.ceramic, { n: function () { return [1, 0, 0]; } });
      }
      [[x + w / 2 - 3, z - 2.5], [x + w / 2 - 3, z + 2.5]].forEach(function (c) { lathe(c[0], c[1], [[0, y + .5], [1.4, y + .5], [1.7, y + 4.2], [1.5, y + 4.3], [0, y + 1]], 16, M.ceramic, { step: 1 }); });
      occ([x - w / 2, y, z - 5.5], [x + w / 2, y + 9.5, z + 5.5]);
    }
    function coffee(x, z, y) {
      rbox(x - 7, y, z - 6, x + 7, y + 14, z + 6, .9, M.black, 4);
      rbox(x - 7.3, y + 11, z - 5.7, x + 7.3, y + 14.3, z + 6.6, .7, M.steel, 4);
      rbox(x - 5, y, z + 3, x + 5, y + 1, z + 7.6, .3, M.steel, 4);
      lathe(x, z + 4.4, [[0, y + 8.6], [1.6, y + 8.6], [1.7, y + 10.8], [0, y + 10.8]], 18, M.steel);
      lathe(x - 2, z + 5, [[0, y + 1], [1.2, y + 1], [1.6, y + 3.6], [0, y + 3.4]], 16, M.ceramic);
      plane([x - 4.5, y + 5.5, z + 6.03], [9, 0, 0], [0, 4, 0], M.screen, 6);
      occ([x - 7, y, z - 6], [x + 7, y + 14, z + 6]);
    }

    /* the ceiling: 'tray' a raised tray with a cove; 'coffer' the tray with a grid of shallow beams in it; 'flat'
       one plane with two slots of light; 'beams' a flat ceiling with oak beams across */
    function ceiling(W, L, H, Hc, R, list) {
      var c = T ? T.ceil : 'tray', i;
      if (c === 'tray' || c === 'coffer') {
        K.ceiling(W, L, H, Hc, R, list);
        if (c === 'coffer') {
          var nx = Math.max(2, Math.round((R[2] - R[0]) / 30)), nz = Math.max(2, Math.round((R[3] - R[1]) / 30));
          for (i = 1; i < nx; i++) { var x = lerp(R[0], R[2], i / nx); box(x - 1.5, H - 3.4, R[1], x + 1.5, H, R[3], M.trim, 6, 'Y'); }
          for (i = 1; i < nz; i++) { var z = lerp(R[1], R[3], i / nz); box(R[0], H - 3.4, z - 1.5, R[2], H, z + 1.5, M.trim, 6, 'Y'); }
        }
        return;
      }
      K.group('ceil');
      plane([0, Hc, 0], [W, 0, 0], [0, 0, L], M.trim, 3.6);
      list.forEach(function (p) { disk(p[0], p[1], 0, 1.3, Hc - .12, M.downlight, false); disk(p[0], p[1], 1.3, 2.2, Hc - .18, M.metal, false); });
      if (c === 'flat') {
        var along = W >= L;
        [.36, .64].forEach(function (k) {
          if (along) { var zq = L * k; plane([R[0], Hc - .06, zq - .7], [R[2] - R[0], 0, 0], [0, 0, 1.4], M.cove, 6); strip([R[0] + 2, Hc - .4, zq], [R[2] - 2, Hc - .4, zq], 3); }
          else { var xq = W * k; plane([xq - .7, Hc - .06, R[1]], [1.4, 0, 0], [0, 0, R[3] - R[1]], M.cove, 6); strip([xq, Hc - .4, R[1] + 2], [xq, Hc - .4, R[3] - 2], 3); }
        });
      } else {
        if (W >= L) for (var bx = 26; bx < W - 10; bx += 34) box(bx - 2.6, Hc - 5.5, 0, bx + 2.6, Hc, L, M.wood, 6, 'Y');
        else for (var bz = 26; bz < L - 10; bz += 34) box(0, Hc - 5.5, bz - 2.6, W, Hc, bz + 2.6, M.wood, 6, 'Y');
      }
    }
    /* a few things grouped on the counter, chosen by the theme */
    function decor(x, z, y) {
      var d = T ? T.decor : null;
      if (!d) return;
      K.reseed(x * 1.7 + z * .3);
      if (d === 'brass') {
        rbox(x - 7, y, z - 4.4, x + 7, y + .5, z + 4.4, .3, M.metal, 4);
        bottle(x - 3.8, z - 1, y + .5, 1.2, 8, M.black); bottle(x - 1, z + 1.2, y + .5, 1.05, 6.4, M.ceramic);
        K.bowl(x + 3.8, z, y + .5, 3, 2, M.wood);
      } else if (d === 'stone') {
        lathe(x - 3.4, z, [[0, y], [2.6, y], [3, y + .6], [3.1, y + 3], [2.7, y + 3.4], [2.2, y + 3.4], [2.4, y + 1.3], [0, y + 1.1]], 24, M.stone, { step: 1 });
        tube(function (s) { return [x - 3.4 + 2.2 * s, y + 1.4 + 4 * s, z + .6]; }, function (s) { return .5 + .25 * s; }, 4, 8, M.stone);
        K.vase(x + 3, z, y, 10, 2.4, M.black, 1); K.stems(x + 3, z, y + 10, 12, 3);
      } else if (d === 'white') {
        lathe(x - 3.4, z, [[0, y], [2.2, y], [1, y + .6], [.8, y + 4], [5, y + 4.3], [5.3, y + 4.8], [0, y + 4.9]], 28, M.ceramic, { step: 1 });
        lathe(x - 3.4, z, [[0, y + 4.9], [3.6, y + 4.9], [3.6, y + 6.6], [0, y + 6.6]], 24, M.linen, { step: 1 });
        K.vase(x + 4.2, z, y, 9, 2.6, M.ceramic, 0); K.stems(x + 4.2, z, y + 9, 11, 5);
      } else if (d === 'herb') {
        [-5, 0, 5].forEach(function (dx, k) { K.bush(x + dx, z + (k === 1 ? -.8 : .6), y, 1.9, 3.6, 7 - k, 14, 7 + k, M.pot); });
      }
    }

    function result(extra) {
      var f = { ao: .85, lamp: .42, soft: 260, grade: [.2, 1.06], vignette: .3 };
      for (var k in extra || {}) f[k] = extra[k];
      ['boxes', 'casters', 'spots', 'lines', 'blobs'].forEach(function (k) { f[k] = fin[k].concat(f[k] || []); });
      return { finish: f, glows: glows };
    }
    function setClad(m) { cladM = m; }

    return {
      PL: PL, CT: CT, TOP: TOP, D: D, WY0: WY0, WY1: WY1, WD: WD, HC: HC,
      at: at, occ: occ, strip: strip, spot: spot, glow: glow, wpt: wpt,
      front: front, bar: bar, disk: disk, diskV: diskV, ball: ball, jar: jar,
      baseRun: baseRun, worktop: worktop, tap: tap, hob: hob, chimney: chimney, setClad: setClad,
      wallRun: wallRun, litBox: litBox, tall: tall, appliance: appliance, fridge: fridge, dado: dado, window: winBox,
      frameM: function () { return T ? M[T.frame] : M.black; },
      stool: stool, pendant: pendant, downs: downs, ceiling: ceiling, decor: decor, theme: T, THEMES: THEMES,
      bottle: bottle, kettle: kettle, pot: pot, board: board, fruitBowl: fruitBowl, spices: spices, coffee: coffee, cooker: cooker, dabba: dabba, rail: rail, mixer: mixer, purifier: purifier, gasLine: gasLine, dishRack: dishRack,
      result: result, fin: fin, glows: glows
    };
  }
  KitchenKit.THEMES = THEMES;
  if (typeof module !== 'undefined' && module.exports) module.exports = KitchenKit;
  else host.KitchenKit = KitchenKit;
})(typeof window !== 'undefined' ? window : this);
