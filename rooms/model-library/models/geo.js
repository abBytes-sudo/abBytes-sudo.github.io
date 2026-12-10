/* The model library rooms as geometry: the room kit (the surface grid, boxes, lathes, tubes, mouldings) and its helpers.
   Used twice: by the viewer in the browser and by tools/bake.js, which works out the light on every vertex. Both must
   build the same list, so after any change to a room run:  node tools/bake.js <room> [samples]
   Units are inches. A room is a spec (see living.js): its walls are built in their own axes (u along the wall as you
   face it, y up, d out into the room) so they can fold; everything else is in world axes (x east, y up, z south). */
(function (host) {
  'use strict';
  var PI = Math.PI;

  /* albedo and emission are linear light. kind picks the shader branch in view.js; p is its one parameter set */
  var MATS = [], M = {};
  function mat(name, albedo, emit, kind, p) { M[name] = MATS.length; MATS.push({ name: name, albedo: albedo, emit: emit || [0, 0, 0], kind: kind || 'matte', p: p || [0, 0, 0] }); }
  /* walls and ceiling */
  mat('paint', [.80, .76, .68], 0, 'matte');
  mat('ceilp', [.84, .80, .72], 0, 'matte');
  mat('trim', [.84, .80, .72], 0, 'satin');
  mat('weave', [.66, .57, .43], 0, 'weave');          // grasscloth wallpaper
  mat('stone', [.36, .26, .17], 0, 'stone');          // honed brown stone panels
  mat('cream', [.80, .74, .62], 0, 'satin');          // fluted cream panelling
  mat('greige', [.36, .31, .25], 0, 'satin');         // painted joinery of the study
  mat('sagewall', [.70, .73, .66], 0, 'matte');       // the bedroom's pale sage-grey
  /* timber */
  mat('oak', [.58, .42, .25], 0, 'wood');
  mat('walnut', [.19, .10, .055], 0, 'wood');
  mat('cane', [.66, .50, .30], 0, 'cane');
  mat('pale', [.74, .70, .62], 0, 'satin');
  /* floors */
  mat('marble', [.62, .50, .34], 0, 'floor', [.50, .38, .24]);
  mat('marbleC', [.70, .62, .48], 0, 'floor', [.55, .46, .32]);   // the bedroom's paler marble
  mat('whitestone', [.78, .76, .72], 0, 'floor', [.30, .30, .32]);
  /* cloth */
  mat('sofa', [.72, .66, .56], 0, 'fabric');
  mat('cushBrown', [.10, .055, .035], 0, 'velvet');
  mat('cushOlive', [.36, .34, .20], 0, 'velvet');
  mat('cushBeige', [.62, .55, .40], 0, 'fabric');
  mat('mustard', [.66, .32, .045], 0, 'velvet');
  mat('chairGrey', [.42, .38, .33], 0, 'fabric');
  mat('leather', [.085, .045, .03], 0, 'satin');
  mat('curtain', [.55, .45, .34], 0, 'fabric');
  mat('linen', [.82, .78, .70], 0, 'fabric');
  mat('sage', [.30, .40, .30], 0, 'velvet');
  mat('throw', [.72, .68, .60], 0, 'fabric');
  mat('tex', [1, 1, 1], 0, 'tex');                      // anything drawn on the picture atlas
  /* metal and dark things */
  mat('black', [.016, .014, .013], 0, 'metal', [.05, .045, .04]);
  mat('blackdoor', [.020, .018, .017], 0, 'satin');
  mat('brass', [.34, .22, .09], 0, 'metal', [.62, .42, .18]);
  mat('chrome', [.5, .5, .5], 0, 'metal', [.85, .85, .85]);
  mat('screen', [.006, .006, .008], 0, 'screen');
  /* glass and light */
  mat('glass', [.82, .78, .68], [2.2, 1.7, 1.0], 'glass');
  mat('bulb', [.9, .8, .6], [34, 22, 10], 'emit');
  mat('shade', [.70, .60, .40], [1.1, .82, .46], 'shade');
  mat('cove', [.80, .70, .50], [6.8, 4.5, 1.9], 'emit');
  mat('downlight', [.9, .8, .6], [26, 20, 12], 'emit');
  mat('track', [.9, .86, .78], [20, 15, 9], 'emit');    // the lit slits of the track rails
  mat('strip', [.85, .75, .55], [9.5, 6.0, 2.4], 'emit'); // LED edge of a panel or shelf
  mat('daylight', [.85, .85, .85], [3.2, 3.1, 3.0], 'sky');       // what is outside a window
  mat('sheer', [.80, .78, .74], [.55, .53, .49], 'voile');      // a sheer curtain, half see-through
  mat('zebra', [.80, .76, .68], [.9, .8, .62], 'zebra');
  /* plants, ceramics, books, things */
  mat('leaf', [.045, .105, .035], 0, 'leaf');
  mat('olive', [.075, .095, .05], 0, 'leaf');          // the grey-green of olive leaves
  mat('trunk', [.10, .07, .045], 0, 'matte');
  mat('pot', [.70, .68, .62], 0, 'satin');
  mat('potdark', [.04, .035, .03], 0, 'satin');
  mat('dry', [.62, .50, .34], 0, 'fabric');
  mat('bookA', [.68, .65, .58], 0, 'matte');
  mat('bookB', [.50, .47, .41], 0, 'matte');
  mat('bookC', [.23, .20, .17], 0, 'matte');
  mat('bookD', [.78, .76, .72], 0, 'matte');
  mat('bottleD', [.012, .02, .012], 0, 'glassy');
  mat('bottleA', [.25, .10, .03], 0, 'glassy');
  mat('bottleG', [.05, .13, .06], 0, 'glassy');
  mat('bottleC', [.50, .48, .40], 0, 'glassy');
  mat('label', [.80, .76, .66], 0, 'matte');
  mat('ceramic', [.72, .70, .64], 0, 'satin');
  mat('gold', [.42, .28, .10], 0, 'metal', [.7, .5, .2]);
  mat('bubble', [.16, .155, .145], [.42, .36, .26], 'glass');      // clear glass globes: nothing in the bake, reflections in the view
  mat('tan', [.66, .33, .09], 0, 'satin');           // the lounge chair's smooth orange-tan leather
  mat('pink', [.56, .10, .30], 0, 'velvet');          // the sides of the printed bench
  mat('mint', [.52, .62, .52], 0, 'fabric');
  mat('bedding', [.84, .82, .76], 0, 'fabric');
  mat('deskTop', [.72, .70, .64], 0, 'satin');
  mat('boucle', [.80, .76, .68], 0, 'fabric');        // nubbly off-white upholstery
  mat('rust', [.36, .12, .055], 0, 'velvet');          // a burnt-orange velvet accent
  mat('oat', [.70, .64, .54], 0, 'fabric');           // oatmeal linen
  mat('blind', [.82, .78, .70], [.75, .68, .54], 'sheer');   // a linen roman blind with daylight behind it
  mat('alabaster', [.80, .74, .62], [1.5, 1.15, .7], 'shade'); // lit alabaster and opal glass
  mat('terracotta', [.46, .22, .12], 0, 'satin');
  mat('bookClay', [.34, .17, .11], 0, 'matte');       // the odd coloured spine among the neutrals
  mat('bookSage', [.26, .31, .24], 0, 'matte');
  mat('bookInk', [.09, .11, .15], 0, 'matte');
  /* added for the living room's themes (looks.js recolours them per theme and colour) */
  mat('boardA', [.62, .48, .32], 0, 'floor', [.54, .41, .27]);   // timber floor boards, in three tones
  mat('boardB', [.58, .44, .29], 0, 'floor', [.50, .38, .25]);
  mat('boardC', [.66, .52, .35], 0, 'floor', [.57, .44, .29]);
  mat('ribglass', [.46, .50, .47], 0, 'glassy');      // ribbed glass of a screen
  mat('clearglass', [.20, .22, .21], 0, 'glassy');    // a glass table top, cabinet glazing
  mat('mirror', [.50, .50, .49], 0, 'metal', [.78, .79, .78]);
  mat('accent', [.36, .12, .055], 0, 'velvet');       // the theme's accent cloth
  /* added for the bedroom's themes */
  mat('ribglow', [.66, .64, .58], [.85, .72, .50], 'shade');   // fluted glass lit from behind: a lit wardrobe bay
  mat('bulbDine', [.9, .8, .6], [34, 22, 10], 'emit');         // the bulb, for a light that needs its own night level (the classic dining chandelier)
  mat('bulbLow', [.9, .8, .6], [34, 22, 10], 'emit');          // the bulb, for lamps kept low at night (the classic sofa-end lamps)

  /* `spec` is a room: spec.WALLS, spec.H, spec.make(K); optional spec.albedo / spec.emit change colours for that room only */
  function build(wantJitter, spec) {
    var P = [], N = [], T = [], Mi = [], J = [], I = {}, order = [], cur = null, xf = null, count = 0;

    function group(name) { if (!I[name]) { I[name] = []; order.push(name); } cur = I[name]; }
    /* optional frame: local (u,v,w) -> o + X*u + Y*v + Z*w */
    function within(frame, fn) { var was = xf; xf = frame; fn(); xf = was; }
    function frameOf(o, X, Y, Z) { return { o: o, X: X, Y: Y, Z: Z }; }
    function map(p) {
      if (!xf) return p;
      return [xf.o[0] + xf.X[0] * p[0] + xf.Y[0] * p[1] + xf.Z[0] * p[2],
              xf.o[1] + xf.X[1] * p[0] + xf.Y[1] * p[1] + xf.Z[1] * p[2],
              xf.o[2] + xf.X[2] * p[0] + xf.Y[2] * p[1] + xf.Z[2] * p[2]];
    }
    function mapDir(d) {
      if (!xf) return d;
      return [xf.X[0] * d[0] + xf.Y[0] * d[1] + xf.Z[0] * d[2],
              xf.X[1] * d[0] + xf.Y[1] * d[1] + xf.Z[1] * d[2],
              xf.X[2] * d[0] + xf.Y[2] * d[1] + xf.Z[2] * d[2]];
    }

    var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
    var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
    var mul = function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; };
    var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
    var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
    var len = function (a) { return Math.sqrt(dot(a, a)); };
    var norm = function (a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    var lerp = function (a, b, k) { return a + (b - a) * k; };

    function range(n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; }

    /* The one primitive: a grid over (s,t). opt.n gives the normal; otherwise it is taken from the
       surface and turned to face opt.out(point). */
    function surf(S, Tt, f, m, opt) {
      opt = opt || {};
      var nu = S.length, nv = Tt.length, base = count, pts = [], i, j;
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) pts.push(map(f(S[i], Tt[j])));
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
        var s = S[i], t = Tt[j], n;
        if (opt.n) n = mapDir(opt.n(s, t));
        else {
          var e = 1e-3, s2 = s, t2 = t;
          /* step off poles and seams where the surface collapses */
          if (i === 0) s2 = lerp(S[0], S[1], .02); if (i === nu - 1) s2 = lerp(S[nu - 1], S[nu - 2], .02);
          if (j === 0) t2 = lerp(Tt[0], Tt[1], .02); if (j === nv - 1) t2 = lerp(Tt[nv - 1], Tt[nv - 2], .02);
          var du = sub(f(s2 + e, t2), f(s2 - e, t2)), dv = sub(f(s2, t2 + e), f(s2, t2 - e));
          n = mapDir(cross(du, dv));
          if (opt.out) {
            var ref = mapDir(opt.out(f(s2, t2)));
            if (dot(n, ref) < 0) n = mul(n, -1);
          }
        }
        n = norm(n);
        var p = pts[j * nu + i];
        P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Mi.push(m);
        var uv = opt.uv ? opt.uv(s, t) : null;
        T.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
        if (wantJitter) {
          [i > 0 ? pts[j * nu + i - 1] : p, i < nu - 1 ? pts[j * nu + i + 1] : p,
           j > 0 ? pts[(j - 1) * nu + i] : p, j < nv - 1 ? pts[(j + 1) * nu + i] : p].forEach(function (q) {
            J.push((q[0] - p[0]) * .6, (q[1] - p[1]) * .6, (q[2] - p[2]) * .6);
          });
        }
        count++;
      }
      for (j = 0; j < nv - 1; j++) for (i = 0; i < nu - 1; i++) {
        var a = base + j * nu + i, b = a + 1, c = a + nu + 1, d = a + nu;
        cur.push(a, b, c, a, c, d);
      }
    }

    /* flat rectangle: corner o, edges a and b; normal a x b */
    function plane(o, a, b, m, step, uv) {
      var n = norm(cross(a, b));
      surf(range(Math.max(1, Math.ceil(len(a) / step - 1e-6))), range(Math.max(1, Math.ceil(len(b) / step - 1e-6))),
        function (s, t) { return [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t]; },
        m, { n: function () { return n; }, uv: uv });
    }
    function box(x0, y0, z0, x1, y1, z1, m, step, skip) {
      step = step || 6; skip = skip || '';
      var w = x1 - x0, h = y1 - y0, d = z1 - z0;
      if (skip.indexOf('z') < 0) plane([x0, y0, z0], [0, h, 0], [w, 0, 0], m, step);
      if (skip.indexOf('Z') < 0) plane([x0, y0, z1], [w, 0, 0], [0, h, 0], m, step);
      if (skip.indexOf('x') < 0) plane([x0, y0, z0], [0, 0, d], [0, h, 0], m, step);
      if (skip.indexOf('X') < 0) plane([x1, y0, z0], [0, h, 0], [0, 0, d], m, step);
      if (skip.indexOf('y') < 0) plane([x0, y0, z0], [w, 0, 0], [0, 0, d], m, step);
      if (skip.indexOf('Y') < 0) plane([x0, y1, z0], [0, 0, d], [w, 0, 0], m, step);
    }
    /* box with rounded edges */
    function rbox(x0, y0, z0, x1, y1, z1, r, m, step, warp) {
      var lo = [x0, y0, z0], hi = [x1, y1, z1], mid = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
      r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2);
      var ticks = function (k) {
        var a = lo[k], b = hi[k], L = b - a, list = [0, r * .35, r], n = Math.ceil((L - 2 * r) / (step || 6));
        for (var i = 1; i < n; i++) list.push(r + (L - 2 * r) * i / n);
        list.push(L - r, L - r * .35, L);
        return list.filter(function (v, i) { return !i || v - list[i - 1] > 1e-4; }).map(function (v) { return v / L; });
      };
      [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (ax) {
        var k = ax[0], u = ax[1], v = ax[2];
        [0, 1].forEach(function (side) {
          var onBox = function (s, t) { var p = [0, 0, 0]; p[k] = side ? hi[k] : lo[k]; p[u] = lerp(lo[u], hi[u], s); p[v] = lerp(lo[v], hi[v], t); return p; };
          var core = function (p) { return [0, 1, 2].map(function (i) { return Math.max(lo[i] + r, Math.min(hi[i] - r, p[i])); }); };
          var nrm = function (s, t) {
            var p = onBox(s, t), d = sub(p, core(p));
            if (len(d) < 1e-6) { d = [0, 0, 0]; d[k] = side ? 1 : -1; }
            return norm(d);
          };
          surf(ticks(u), ticks(v), function (s, t) { var p = onBox(s, t), c = core(p), n = nrm(s, t), q = add(c, mul(n, r)); return warp ? warp(q) : q; }, m,
            warp ? { out: function (p) { return sub(p, mid); } } : { n: nrm });
        });
      });
    }

    /* surface of revolution about the vertical axis through (cx, cz); profile [radius, y] */
    function lathe(cx, cz, profile, seg, m, opt) {
      opt = opt || {};
      for (var k = 0; k < profile.length - 1; k++) {
        (function (a, b) {
          var dr = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dr * dr + dy * dy) || 1, nr = dy / l, ny = -dr / l;
          var wave = opt.wave || function () { return 1; };
          var n = Math.max(1, Math.ceil(l / (opt.step || 3)));
          surf(range(seg), range(n), function (s, t) {
            var th = s * 2 * PI, r = lerp(a[0], b[0], t) * wave(th);
            return [cx + r * Math.cos(th), lerp(a[1], b[1], t), cz + r * Math.sin(th)];
          }, m, opt.wave ? { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } }
                         : { n: function (s) { var th = s * 2 * PI; return [nr * Math.cos(th), ny, nr * Math.sin(th)]; } });
        })(profile[k], profile[k + 1]);
      }
    }

    /* round section swept along a path */
    function tube(path, radius, along, around, m) {
      var frameAt = function (s) {
        var e = 1e-3, t = norm(sub(path(Math.min(1, s + e)), path(Math.max(0, s - e))));
        var up = Math.abs(t[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
        var a = norm(cross(t, up)), b = cross(a, t);
        return [a, b];
      };
      var nrm = function (s, v) { var f = frameAt(s), th = v * 2 * PI; return add(mul(f[0], Math.cos(th)), mul(f[1], Math.sin(th))); };
      surf(range(along), range(around), function (s, v) { return add(path(s), mul(nrm(s, v), typeof radius === 'function' ? radius(s) : radius)); }, m, { n: nrm });
    }

    /* A moulding mitred round a right-angled outline (counter-clockwise) in the u,y plane,
       standing off it in d. profile: [inset from the outline, height] */
    function inset(poly, k) {
      var n = poly.length;
      return poly.map(function (p, i) {
        var a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
        var e1 = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])], e2 = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])];
        return [p[0] + k * (-e1[1] - e2[1]), p[1] + k * (e1[0] + e2[0])];
      });
    }
    function segNormal(profile, s) {
      var di = profile[s + 1][0] - profile[s][0], dh = profile[s + 1][1] - profile[s][1], l = Math.sqrt(di * di + dh * dh) || 1;
      return [-dh / l, di / l];
    }
    function pointNormal(profile, s, end) {
      var own = segNormal(profile, s), other = end ? s + 1 : s - 1;
      if (other < 0 || other > profile.length - 2) return own;
      var o = segNormal(profile, other);
      if (own[0] * o[0] + own[1] * o[1] < .6) return own;           // a crisp arris stays crisp
      var x = own[0] + o[0], y = own[1] + o[1], l = Math.sqrt(x * x + y * y) || 1;
      return [x / l, y / l];
    }
    function run(poly, profile, m, d0, open, step) {
      d0 = d0 || 0;
      for (var k = 0; k < profile.length - 1; k++) {
        var r0 = inset(poly, profile[k][0]), r1 = inset(poly, profile[k + 1][0]);
        var h0 = d0 + profile[k][1], h1 = d0 + profile[k + 1][1], n0 = pointNormal(profile, k, false), n1 = pointNormal(profile, k, true);
        for (var i = 0; i < poly.length - (open ? 1 : 0); i++) {
          (function (i, j) {
            var ex = poly[j][0] - poly[i][0], ey = poly[j][1] - poly[i][1], l = Math.sqrt(ex * ex + ey * ey);
            var inx = -ey / l, iny = ex / l;
            surf(range(Math.max(1, Math.ceil(l / (step || 4)))), [0, 1], function (s, t) {
              var a = t ? r1 : r0;
              return [lerp(a[i][0], a[j][0], s), lerp(a[i][1], a[j][1], s), t ? h1 : h0];
            }, m, { n: function (s, t) { var q = t ? n1 : n0; return [inx * q[0], iny * q[0], q[1]]; } });
          })(i, (i + 1) % poly.length);
        }
      }
    }
    function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
    /* extrude a [y, d] profile along u */
    function along(u0, u1, profile, m, step) {
      for (var k = 0; k < profile.length - 1; k++) {
        (function (a, b) {
          var dy = b[0] - a[0], dd = b[1] - a[1], l = Math.sqrt(dy * dy + dd * dd) || 1, n = [0, -dd / l, dy / l];
          surf(range(Math.max(1, Math.ceil((u1 - u0) / (step || 4)))), [0, 1], function (s, t) {
            return [lerp(u0, u1, s), t ? b[0] : a[0], t ? b[1] : a[1]];
          }, m, { n: function () { return n; } });
        })(profile[k], profile[k + 1]);
      }
    }
    function slab(x0, y0, x1, y1, d, m, r) { rbox(x0, y0, 0, x1, y1, d, r || .3, m, 5); }

    /* ---------------- extra helpers for these rooms ---------------- */
    var wr = function (a, b) { return Math.sin(a * .31 + 1.7 * Math.sin(b * .17)) * Math.sin(b * .23 + a * .11) + .5 * Math.sin(a * .73 - b * .51); };
    function rng(seed) {                                    // the same numbers in the browser and in the bake
      var s = (seed >>> 0) || 1;
      return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    }
    function spline(pts) {                                   // Catmull-Rom through [t, value...] rows
      return function (t) {
        var n = pts.length, i = 0;
        while (i < n - 2 && t > pts[i + 1][0]) i++;
        var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
        var k = Math.max(0, Math.min(1, (t - p1[0]) / (p2[0] - p1[0] || 1))), out = [];
        for (var c = 1; c < p1.length; c++) {
          var m1 = (p2[c] - p0[c]) / ((p2[0] - p0[0]) || 1) * (p2[0] - p1[0]), m2 = (p3[c] - p1[c]) / ((p3[0] - p1[0]) || 1) * (p2[0] - p1[0]);
          var k2 = k * k, k3 = k2 * k;
          out.push((2 * k3 - 3 * k2 + 1) * p1[c] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[c] + (k3 - k2) * m2);
        }
        return out;
      };
    }
    /* elliptical (or, with n > 2, squarer) slab: semi-axes a along x, b along z, from y0 to y1, edge eased by r */
    function oval(cx, cz, a, b, y0, y1, m, opt) {
      opt = opt || {};
      var n = opt.n || 2, step = opt.step || 3, r = Math.min(opt.round === undefined ? .6 : opt.round, (y1 - y0) / 2, a / 2, b / 2);
      var R = function (th) { return 1 / Math.pow(Math.pow(Math.abs(Math.cos(th)) / a, n) + Math.pow(Math.abs(Math.sin(th)) / b, n), 1 / n); };
      var seg = Math.max(32, Math.ceil(PI * (a + b) * 1.15 / step)), nr = Math.max(2, Math.ceil(Math.max(a, b) / step));
      var P = function (th, rho, y) { return [cx + Math.cos(th) * rho, y, cz + Math.sin(th) * rho]; };
      surf(range(seg), range(nr), function (s, t) { var th = s * 2 * PI; return P(th, Math.max(0, R(th) - r) * t, y1); }, m, { n: function () { return [0, 1, 0]; }, uv: opt.uv });
      surf(range(seg), [0, .5, 1], function (s, t) {
        var th = s * 2 * PI, ang = t * PI / 2, rho = R(th) - r + r * Math.sin(ang);
        return P(th, rho, y1 - r + r * Math.cos(ang));
      }, m, { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } });
      var rows = [y1 - r]; for (var y = y1 - r - step; y > y0 + .5; y -= step) rows.push(y); rows.push(y0);
      surf(range(seg), rows.map(function (y) { return (y1 - r - y) / ((y1 - r - y0) || 1); }), function (s, t) { return P(s * 2 * PI, R(s * 2 * PI), lerp(y1 - r, y0, t)); }, m, { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } });
      if (opt.bottom !== false) surf(range(seg), range(Math.max(2, nr >> 1)), function (s, t) { var th = s * 2 * PI; return P(th, R(th) * t, y0); }, m, { n: function () { return [0, -1, 0]; } });
    }
    function ellipsoid(cx, cy, cz, rx, ry, rz, m, seg, rows, wob) {
      var r = wob ? rng(wob[0]) : null, ph = r ? [r() * 6, r() * 6, r() * 6, r() * 6] : null;
      surf(range(seg || 16), range(rows || 10), function (s, t) {
        var th = s * 2 * PI, v = (t - .5) * PI, k = 1;
        if (wob) k += wob[1] * (Math.sin(th * 3 + ph[0] + v * 2) * Math.cos(v * 4 + ph[1]) + .6 * Math.sin(th * 5 + ph[2]) * Math.sin(v * 3 + ph[3]));
        return [cx + rx * k * Math.cos(v) * Math.cos(th), cy + ry * k * Math.sin(v), cz + rz * k * Math.cos(v) * Math.sin(th)];
      }, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
    }
    /* one leaf blade from base p0 toward tip p1, widest wid, drooping by bend; the outline is the geometry (no cut-outs) */
    function blade(p0, p1, wid, bend, m, rows, fold) {
      var d = sub(p1, p0), l = len(d), dir = norm(d), side = norm(cross(dir, Math.abs(dir[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, dir);
      surf(range(4), range(rows || 8), function (s, t) {
        var a = s * 2 - 1, w = wid * Math.pow(Math.sin(PI * Math.min(.98, t * .9 + .06)), .85) * (t < .12 ? t / .12 * .6 + .4 : 1);
        var x = a * w, drop = bend * t * t, ridge = -(fold === undefined ? .25 : fold) * w * Math.abs(a);
        return [p0[0] + dir[0] * l * t + side[0] * x + up[0] * ridge, p0[1] + dir[1] * l * t + side[1] * x + up[1] * ridge - drop, p0[2] + dir[2] * l * t + side[2] * x + up[2] * ridge];
      }, m, { out: function (p) { return [0, 1, 0]; } });
    }
    function bottle(x, y, z, h, r, m, lab) {
      var kind = Math.abs(Math.round(x * 7 + z * 13 + y)) % 3, p, wide = r;
      if (kind === 0) p = [[0, y], [r * .92, y], [r, y + .35], [r, y + h * .55], [r * .9, y + h * .63], [r * .42, y + h * .76], [r * .3, y + h * .8], [r * .3, y + h - 1.2]];        // wine: long shoulders
      else if (kind === 1) { wide = r * 1.08; p = [[0, y], [r, y], [wide, y + .4], [wide, y + h * .6], [r * .95, y + h * .68], [r * .38, y + h * .74], [r * .34, y + h - 1.2]]; }   // spirits: square shoulders, a short neck
      else p = [[0, y], [r * .8, y], [r * 1.2, y + h * .12], [r * 1.25, y + h * .34], [r * .8, y + h * .56], [r * .32, y + h * .7], [r * .3, y + h - 1.2]];                         // a decanter
      lathe(x, z, p, 16, m, { step: 2.5 });
      var nr = p[p.length - 1][0];
      lathe(x, z, [[nr, y + h - 1.2], [nr + .14, y + h - 1.1], [nr + .14, y + h - .1], [0, y + h]], 12, kind === 1 ? M.black : M.gold);
      if (lab && kind < 2) lathe(x, z, [[wide + .04, y + h * .18], [wide + .04, y + h * .44]], 16, M.label);
    }
    function pillow(cx, cy, cz, a, b, c, tilt, m, turn, ry) {
      var pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
      var ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(turn || 0), sr = Math.sin(turn || 0);
      var f = function (s, t) {
        var u = s * 2 * PI, v = (t - .5) * PI;
        var x = a * pw(Math.cos(v), .45) * pw(Math.cos(u), .42), y = b * pw(Math.cos(v), .45) * pw(Math.sin(u), .42), z = c * pw(Math.sin(v), 1);
        z *= 1 - .42 * Math.pow(Math.abs(x / a), 3) - .3 * Math.pow(Math.abs(y / b), 3);
        z += .35 * wr(x * 2.1, y * 2.3) * Math.cos(v);
        var x2 = x * cr - y * sr, y2 = x * sr + y * cr;
        return [cx + x2, cy + y2 * ct + z * st, cz - y2 * st + z * ct];
      };
      surf(range(36), range(16), f, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
    }
    /* a cushion with square sides: a rounded box whose top is crowned, whose front can belly out, and which can lean back
       (shear: inches of z for every inch of height) */
    function soft(x0, y0, z0, x1, y1, z1, r, m, o) {
      o = o || {};
      var cr = o.crown || 0, be = o.belly || 0, sh = o.shear || 0, sd = o.seed || 0;
      var bump = function (a) { a = a * a; return Math.max(0, 1 - a * a); };
      rbox(x0, y0, z0, x1, y1, z1, r, m, o.step || 3, function (p) {
        var u = 2 * (p[0] - x0) / (x1 - x0) - 1, v = 2 * (p[2] - z0) / (z1 - z0) - 1, t = (p[1] - y0) / (y1 - y0), f = (v + 1) / 2;
        var y = p[1] + (cr * bump(u) * bump(v) + (cr ? .14 : 0) * wr(p[0] * 1.9 + sd, p[2] * 1.7)) * t * t;
        var z = p[2] + (be * bump(u) * bump(2 * t - 1) + (be ? .14 : 0) * wr(p[0] * 1.7 + sd, p[1] * 1.9)) * f * f + sh * (p[1] - y0);
        return [p[0], y, z];
      });
    }
    function leg(x, z, h, dx, dz, m) {                       // a tapered leg, splayed out by (dx, dz) at the floor
      tube(function (s) { return [x + dx * s, h + .5 - (h + .5) * s, z + dz * s]; }, function (s) { return 1.2 - .55 * s; }, 3, 10, m);
    }
    /* a lounge chair in its own frame (x across 0..w, z from the back 0 to the front d, y up): a tub back that wraps round
       into the arms, a loose seat and back cushion, on splayed tapered legs */
    function tubChair(w, d, m, o) {
      o = o || {};
      var lh = o.leg || 6.5, seat = o.seat || 17, armH = o.armH || 23, backH = o.backH || 31, th = o.th || 2.3;
      var cx = w / 2, zf = d - 2.8, a = w / 2 - th - .3, b = zf - th - .3;
      var pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
      var path = function (s) { var an = PI * Math.max(0, Math.min(1, s)); return [cx - a * pw(Math.cos(an), .62), zf - b * pw(Math.sin(an), .62)]; };
      var top = function (s) { var k = Math.max(0, Math.min(1, (Math.sin(PI * s) - .52) / .44)); return armH + (backH - armH) * k * k * (3 - 2 * k); };
      var side = function (s) { var e = 2e-3, p0 = path(s - e), p1 = path(s + e), tx = p1[0] - p0[0], tz = p1[1] - p0[1], l = Math.sqrt(tx * tx + tz * tz) || 1; return [-tz / l, tx / l]; };
      surf(range(52), range(16), function (s, v) {
        var p = path(s), n = side(s), an = v * 2 * PI, end = Math.min(1, Math.min(s, 1 - s) / .04), cap = Math.sqrt(1 - (1 - end) * (1 - end));
        var y1 = top(s), yc = (lh + y1) / 2, hh = (y1 - lh) / 2, ex = pw(Math.cos(an), .7) * th * cap, ey = pw(Math.sin(an), .42) * hh * (.94 + .06 * cap);
        return [p[0] + n[0] * ex, yc + ey, p[1] + n[1] * ex];
      }, m, { n: function (s, v) { var n = side(s), an = v * 2 * PI, hh = (top(s) - lh) / 2, c = Math.cos(an) / th, q = Math.sin(an) / hh; return [n[0] * c, q, n[1] * c]; } });
      rbox(4.6, lh, 5.6, w - 4.6, seat - 4.8, d - 1.8, 2, m, 5);
      soft(2 * th + .9, seat - 5, 2 * th + 1.6, w - 2 * th - .9, seat + .8, d - .2, 2.6, m, { crown: 1.2, seed: w });
      soft(2 * th + 1.6, seat + .7, 2 * th + .8, w - 2 * th - 1.6, backH - .6, 2 * th + 6.6, 2.6, m, { crown: .6, belly: 1.2, shear: -.09, seed: w + 9 });
      var lm = o.legM === undefined ? M.walnut : o.legM;
      leg(5.6, 6.6, lh, -1.1, -1.1, lm); leg(w - 5.6, 6.6, lh, 1.1, -1.1, lm); leg(5.8, d - 5.6, lh, -1.1, 1.1, lm); leg(w - 5.8, d - 5.6, lh, 1.1, 1.1, lm);
    }
    /* skirting with a moulded top (wall axes): a flat face, a small ogee, a shadow line where it meets the wall */
    function skirt(u0, u1, m, h) {
      h = h || 6.2;
      box(u0, 0, 0, u1, h - 1.5, .9, m, 4, 'zyY');
      along(u0, u1, [[h - 1.5, .9], [h - 1.2, .72], [h - .9, .42], [h - .3, .42], [h, 0]], m, 4);
    }
    /* small leaves on thin twigs round each of `centres` [x, y, z]: the crown of an olive or a ficus */
    function foliage(centres, spread, twigs, seed, m, twigM, len) {
      var r = rng(seed); len = len || 3.9;
      for (var t = 0; t < twigs; t++) (function (c) {
        var a = r() * 2 * PI, up = r() * 1.5 - .35, cu = Math.cos(up), dir = [Math.cos(a) * cu, Math.sin(up), Math.sin(a) * cu];
        var s0 = spread * (.08 + .2 * r()), s1 = spread * (.55 + .5 * r());
        var p0 = [c[0] + dir[0] * s0, c[1] + dir[1] * s0 * .8, c[2] + dir[2] * s0], p1 = [c[0] + dir[0] * s1, c[1] + dir[1] * s1 * .8 + 1.2, c[2] + dir[2] * s1];
        tube(function (s) { return [lerp(p0[0], p1[0], s), lerp(p0[1], p1[1], s) - 1.6 * s * (1 - s), lerp(p0[2], p1[2], s)]; }, .16, 3, 4, twigM);
        for (var l = 0; l < 7; l++) {
          var k = (l + .7) / 7, b = [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k) - 1.6 * k * (1 - k), lerp(p0[2], p1[2], k)];
          var la = r() * 2 * PI, lu = r() * 1.3 - .35, lc = Math.cos(lu), ll = len * (.75 + .5 * r());
          var ld = norm([dir[0] * .8 + Math.cos(la) * lc, dir[1] * .5 + Math.sin(lu), dir[2] * .8 + Math.sin(la) * lc]);
          blade(b, [b[0] + ld[0] * ll, b[1] + ld[1] * ll, b[2] + ld[2] * ll], len * .27, .5, m, 3, .2);
        }
      })(centres[t % centres.length]);
    }
    /* a row of books standing on a shelf: x or z runs along the shelf; returns nothing */
    function books(x0, y, z0, along, gap, count, depth, seed, mats, hmin, hmax) {
      var r = rng(seed), cur = 0, run = 0, hRun = 0, accent = [M.bookClay, M.bookSage, M.bookInk];
      var pick = function () { return r() < .15 ? accent[Math.floor(r() * 3) % 3] : mats[Math.floor(r() * mats.length) % mats.length]; };
      var put = function (a0, a1, y0, y1, d1, m, standing) {     // along the shelf a0..a1, from the back out to d1
        if (along === 'x') box(x0 + a0, y0, z0, x0 + a1, y1, z0 + d1, m, 12, standing ? 'yz' : 'z');
        else box(x0, y0, z0 + a0, x0 + d1, y1, z0 + a1, m, 12, standing ? 'yx' : 'x');
      };
      for (var i = 0; i < count && cur < gap; i++) {
        if (run-- <= 0) {
          if (i && r() < .5 && cur + 9.5 < gap) {              // between two runs, a few lying flat
            var n = 2 + Math.floor(r() * 2), w = 7 + r() * 2, yy = y;
            for (var j = 0; j < n; j++) { var th = .9 + r() * .7; put(cur + .5 + j * .35, cur + .5 + w - j * .45, yy, yy + th, depth - .5 - r() * .9, pick(), false); yy += th; }
            cur += w + 1.4;
          } else if (i) cur += .8 + r() * 2;
          run = 3 + Math.floor(r() * 6); hRun = hmin + r() * (hmax - hmin);
        }
        var t = .7 + r() * r() * 2.1, h = Math.max(hmin - .6, Math.min(hmax, hRun + (r() - .5) * 1.3));
        if (cur + t > gap) break;
        put(cur, cur + t, y, y + h, depth - r() * 1.3, pick(), true);
        cur += t + .06;
      }
      return cur;
    }

    if (spec) {
      spec.make({ M: M, group: group, surf: surf, plane: plane, box: box, rbox: rbox, lathe: lathe, tube: tube, run: run, rect: rect,
        along: along, range: range, lerp: lerp, within: within, frameOf: frameOf, spline: spline, slab: slab, oval: oval, ellipsoid: ellipsoid,
        blade: blade, skirt: skirt, foliage: foliage, bottle: bottle, pillow: pillow, books: books, soft: soft, leg: leg, tubChair: tubChair, rng: rng, wr: wr, norm: norm, cross: cross, sub: sub, add: add, mul: mul, len: len, dot: dot });
    }
    return finish();

    /* index list in drawing order */
    function finish() {
      var total = 0, groups = {};
      order.forEach(function (n) { groups[n] = [total, I[n].length]; total += I[n].length; });
      var index = new Uint32Array(total);
      order.forEach(function (n) { index.set(I[n], groups[n][0]); });
      return {
        count: count, pos: new Float32Array(P), nrm: new Float32Array(N), uv: new Float32Array(T), mat: new Uint8Array(Mi),
        jit: wantJitter ? new Float32Array(J) : null, index: index, groups: groups
      };
    }
  }

  var api = { build: build, MATS: MATS, M: M };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else host.LibGeo = api;
})(this);
