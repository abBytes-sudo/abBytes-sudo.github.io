/* Room kit: the geometry helpers and the furniture the rooms are made of.
   Units are inches. World: x east, y up, z south. Walls are built in their own axes
   (u along the wall as you face it, y up, d out into the room) so the viewer can fold them away.
   Used twice: by the viewer in the browser and by tools/bake.js, which works out the light on
   every vertex. Both must build the same list, so after any change here or in a room file run:
   node tools/bake.js <room>   */
(function (host) {
  'use strict';

  var PI = Math.PI;

  /* Materials. Albedo and emission are linear light. The albedos here are the neutral ones the
     light is baked with; the viewer recolours them at run time. */
  var MATS = [], M = {};
  function mat(name, albedo, emit, two) { M[name] = MATS.length; MATS.push({ name: name, albedo: albedo, emit: emit || [0, 0, 0], two: !!two }); }
  mat('paint', [.70, .68, .64]);
  mat('feature', [.62, .59, .54]);
  mat('trim', [.78, .76, .72]);
  mat('floor', [.58, .55, .50]);
  mat('wood', [.44, .37, .30]);
  mat('sofa', [.58, .55, .50]);
  mat('accent', [.50, .43, .36]);
  mat('rug', [.55, .51, .46]);
  mat('metal', [.42, .34, .21]);
  mat('drape', [.60, .57, .52]);
  mat('sheer', [.80, .78, .74], [.42, .42, .40]);
  mat('daylight', [.85, .85, .85], [3.4, 3.45, 3.5]);
  mat('stone', [.70, .68, .64]);
  mat('linen', [.80, .78, .74]);
  mat('glass', [.82, .78, .68], [2.4, 1.85, 1.1], true);
  mat('shade', [.72, .64, .50], [1.25, .95, .55], true);
  mat('bulb', [.9, .8, .6], [30, 21, 10]);
  mat('cove', [.8, .7, .5], [6.2, 4.4, 2.2]);
  mat('downlight', [.9, .8, .6], [22, 17, 10.5]);
  mat('leaf', [.10, .15, .07]);
  mat('pot', [.56, .52, .47]);
  mat('art', [.58, .54, .48]);
  mat('screen', [.006, .006, .008]);
  mat('black', [.03, .028, .026]);
  mat('mirror', [.45, .45, .45]);
  mat('ceramic', [.66, .63, .58]);
  mat('book', [.45, .40, .34]);
  mat('bark', [.16, .12, .09]);
  mat('joinery', [.52, .47, .40]);
  /* the library's additions: wall and floor cladding with joints, a second cladding, clear glass (seen
     through, and no shadow in the bake), glazed sanitaryware, a back-lit stone, a hidden LED strip, water */
  mat('tile', [.70, .68, .64]);
  mat('tile2', [.62, .60, .56]);
  mat('clear', [.90, .92, .92], null, true);
  mat('sanitary', [.80, .79, .77]);
  mat('onyx', [.80, .72, .58], [.62, .46, .26]);
  mat('led', [.9, .8, .6], [9, 6.6, 3.6]);
  mat('fabric', [.62, .58, .52]);
  mat('cane', [.55, .45, .32]);
  /* the commercial library's additions: frosted glass (drawn with the clear glass, but nearly opaque) */
  mat('frost', [.74, .77, .77], null, true);
  /* brushed metal (the home kitchens' steel, tinted by its colour: steel, bronze, brass): drawn with a fine grain */
  mat('brushed', [.6, .6, .585]);
  /* four free colours for a look to set as it likes (extra: { c1: '#hex' } or a part's option): satin, drawn last */
  mat('c1', [.60, .56, .50]);
  mat('c2', [.40, .36, .32]);
  mat('c3', [.75, .72, .66]);
  mat('c4', [.22, .20, .18]);

  /* style: which of the room's styles to build (room.styles), if it has any */
  function build(wantJitter, room, style) {
    var P = [], N = [], T = [], Mi = [], J = [], I = {}, order = [], cur = null, xf = null, count = 0;
    var SEED = [0, 0], pieces = [], bendFn = null;

    var curName = '';
    function group(name) { if (!I[name]) { I[name] = []; order.push(name); } cur = I[name]; curName = name; }
    function groupNow() { return curName; }
    function within(frame, fn) { var was = xf; xf = frame; fn(); xf = was; }
    /* everything drawn in body() is pushed through fn(point) first: a straight sofa becomes a curved one */
    function bent(fn, body) { var was = bendFn; bendFn = fn; body(); bendFn = was; }
    function frameOf(o, X, Y, Z) { return { o: o, X: X, Y: Y, Z: Z }; }
    /* like within, but inside whatever frame is already set: a piece that places its own parts can itself be placed */
    function nest(frame, fn) { var was = xf; xf = was ? { o: map(frame.o), X: mapDir(frame.X), Y: mapDir(frame.Y), Z: mapDir(frame.Z) } : frame; fn(); xf = was; }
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
    /* a seeded random, so every build is the same */
    var rs = 1;
    function rnd() { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; }
    function reseed(v) { rs = Math.max(1, Math.floor(v * 7919) % 2147483646); }

    /* The one primitive: a grid over (s,t). opt.n gives the normal; otherwise it is taken from the
       surface and turned to face opt.out(point). opt.uv gives texture coordinates; otherwise the
       current seed() is stored there, which the shader uses to tell pieces apart. */
    function surf(S, Tt, f, m, opt) {
      opt = opt || {};
      var nu = S.length, nv = Tt.length, base = count, pts = [], i, j, f0 = f, B = bendFn;
      if (B) f = function (s, t) { return B(f0(s, t)); };
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) pts.push(map(f(S[i], Tt[j])));
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
        var s = S[i], t = Tt[j], n;
        if (opt.n && !B) n = mapDir(opt.n(s, t));
        else {
          var e = 1e-3, s2 = s, t2 = t;
          if (i === 0) s2 = lerp(S[0], S[1], .02); if (i === nu - 1) s2 = lerp(S[nu - 1], S[nu - 2], .02);
          if (j === 0) t2 = lerp(Tt[0], Tt[1], .02); if (j === nv - 1) t2 = lerp(Tt[nv - 1], Tt[nv - 2], .02);
          var du = sub(f(s2 + e, t2), f(s2 - e, t2)), dv = sub(f(s2, t2 + e), f(s2, t2 - e));
          n = cross(du, dv);
          var ref = null;
          if (B) {
            var p0 = f0(s2, t2), want = opt.n ? opt.n(s, t) : opt.out ? opt.out(p0, s, t) : null;
            if (want) ref = sub(B(add(p0, mul(norm(want), .05))), B(p0));
          } else if (opt.out) ref = opt.out(f(s2, t2), s, t);
          if (ref) { if (len(n) < 1e-9) n = ref; else if (dot(n, ref) < 0) n = mul(n, -1); }
          n = mapDir(n);
        }
        n = norm(n);
        var p = pts[j * nu + i];
        P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Mi.push(m);
        var uv = opt.uv ? opt.uv(s, t) : SEED;
        T.push(uv[0], uv[1]);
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
    function seed(a, b) { SEED = [a || 0, b || 0]; }
    /* a named piece of furniture, for the floor plan (tools/plan.js): from here to the next piece */
    function piece(name, shape) { pieces.push({ name: name, shape: shape || 'box', from: count, group: curName }); }

    /* flat rectangle: corner o, edges a and b; normal a x b */
    function plane(o, a, b, m, step, uv) {
      var n = norm(cross(a, b));
      surf(range(Math.max(1, Math.ceil(len(a) / step - 1e-6))), range(Math.max(1, Math.ceil(len(b) / step - 1e-6))),
        function (s, t) { return [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t]; },
        m, { n: function () { return n; }, uv: uv });
    }
    /* the finer kit (K.finer, opt-in per room): a small chamfer on every closed box, so its edges catch the light,
       and round lathes with at least FINE.seg sides (8-sided and fewer are left as they are, being drawn so) */
    var FINE = { chamfer: 0, seg: 0, min: 4 };
    function finer(o) { o = o || {}; FINE.chamfer = o.chamfer === undefined ? .2 : o.chamfer; FINE.seg = o.seg === undefined ? 32 : o.seg; FINE.min = o.min === undefined ? 4 : o.min; }
    /* a face drawn so its normal points along out */
    function faceOut(o, a, b, out, m, step) { if (dot(cross(a, b), out) < 0) plane(o, b, a, m, step); else plane(o, a, b, m, step); }
    function chamferBox(lo, hi, c, m, step) {
      var L = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], e = function (k, v) { var r = [0, 0, 0]; r[k] = v; return r; };
      [0, 1, 2].forEach(function (k) {                    // the six faces, each pulled in by c from its edges
        var u = (k + 1) % 3, v = (k + 2) % 3;
        [0, 1].forEach(function (sd) {
          var o = [0, 0, 0]; o[k] = sd ? hi[k] : lo[k]; o[u] = lo[u] + c; o[v] = lo[v] + c;
          faceOut(o, e(u, L[u] - 2 * c), e(v, L[v] - 2 * c), e(k, sd ? 1 : -1), m, step);
        });
      });
      [0, 1, 2].forEach(function (k) {                    // the twelve bevels, along axis k
        var i = (k + 1) % 3, j = (k + 2) % 3;
        [0, 1].forEach(function (si) {
          [0, 1].forEach(function (sj) {
            var gi = si ? 1 : -1, gj = sj ? 1 : -1, p = [0, 0, 0], q = [0, 0, 0];
            p[k] = q[k] = lo[k] + c;
            p[i] = si ? hi[i] : lo[i]; p[j] = (sj ? hi[j] : lo[j]) - gj * c;
            q[i] = (si ? hi[i] : lo[i]) - gi * c; q[j] = sj ? hi[j] : lo[j];
            var out = [0, 0, 0]; out[i] = gi; out[j] = gj;
            faceOut(p, sub(q, p), e(k, L[k] - 2 * c), out, m, step);
          });
        });
      });
    }
    function box(x0, y0, z0, x1, y1, z1, m, step, skip) {
      step = step || 6; skip = skip || '';
      var w = x1 - x0, h = y1 - y0, d = z1 - z0;
      if (FINE.chamfer && !skip && Math.min(w, h, d) >= FINE.min * FINE.chamfer && Math.max(w, h, d) >= 3) {
        chamferBox([x0, y0, z0], [x1, y1, z1], Math.min(FINE.chamfer, Math.min(w, h, d) / 4), m, step); return;
      }
      if (skip.indexOf('z') < 0) plane([x0, y0, z0], [0, h, 0], [w, 0, 0], m, step);
      if (skip.indexOf('Z') < 0) plane([x0, y0, z1], [w, 0, 0], [0, h, 0], m, step);
      if (skip.indexOf('x') < 0) plane([x0, y0, z0], [0, 0, d], [0, h, 0], m, step);
      if (skip.indexOf('X') < 0) plane([x1, y0, z0], [0, h, 0], [0, 0, d], m, step);
      if (skip.indexOf('y') < 0) plane([x0, y0, z0], [w, 0, 0], [0, 0, d], m, step);
      if (skip.indexOf('Y') < 0) plane([x0, y1, z0], [0, 0, d], [w, 0, 0], m, step);
    }
    /* box with rounded edges; warp(point) can push it out of true (a cushion's crown, a lean) */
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
            warp ? { out: function (p, s, t) {                     // outwards, after the warp: the warped step along the box's own normal
              var c = core(onBox(s, t)), n = nrm(s, t), d = sub(warp(add(c, mul(n, r + .05))), warp(add(c, mul(n, r))));
              return len(d) > 1e-9 ? d : sub(p, mid);
            } } : { n: nrm });
        });
      });
    }
    /* surface of revolution about the vertical axis through (cx, cz); profile [radius, y] */
    function lathe(cx, cz, profile, seg, m, opt) {
      opt = opt || {};
      if (FINE.seg && seg > 8 && seg < FINE.seg) seg = FINE.seg;
      var segN = profile.map(function (a, k) {
        if (k === profile.length - 1) return null;
        var b = profile[k + 1], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dr * dr + dy * dy) || 1;
        return [dy / l, -dr / l, l];
      });
      var at = function (k, end) {                           // the normal at a profile point: shared when the turn is gentle
        var own = segN[k], o = segN[end ? k + 1 : k - 1];
        if (!o || own[0] * o[0] + own[1] * o[1] < .35) return own;
        var x = own[0] + o[0], y = own[1] + o[1], l = Math.sqrt(x * x + y * y) || 1;
        return [x / l, y / l];
      };
      for (var k = 0; k < profile.length - 1; k++) {
        (function (a, b, n0, n1, l) {
          var wave = opt.wave || function () { return 1; };
          var n = Math.max(1, Math.ceil(l / (opt.step || 3)));
          surf(range(seg), range(n), function (s, t) {
            var th = s * 2 * PI, r = lerp(a[0], b[0], t) * wave(th);
            return [cx + r * Math.cos(th), lerp(a[1], b[1], t), cz + r * Math.sin(th)];
          }, m, opt.wave ? { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } }
                         : { n: function (s, t) { var th = s * 2 * PI, nr = lerp(n0[0], n1[0], t), ny = lerp(n0[1], n1[1], t); return [nr * Math.cos(th), ny, nr * Math.sin(th)]; } });
        })(profile[k], profile[k + 1], at(k, false), at(k, true), segN[k][2]);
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
    /* a moulding mitred round a right-angled outline (counter-clockwise) in the u,y plane,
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
      if (own[0] * o[0] + own[1] * o[1] < .6) return own;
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
    /* extrude a [y, d] profile along u (wall axes) */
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
    var wr = function (a, b) { return Math.sin(a * .31 + 1.7 * Math.sin(b * .17)) * Math.sin(b * .23 + a * .11) + .5 * Math.sin(a * .73 - b * .51); };

    /* a frame standing at o whose local +z faces `front` (a horizontal direction) */
    function facing(o, front) {
      var Z = norm([front[0], 0, front[2]]), Y = [0, 1, 0];
      return frameOf(o, cross(Y, Z), Y, Z);
    }
    /* the axes of a wall: local (u, y, d) */
    function wallFrame(w) { return frameOf(w.o, w.U, [0, 1, 0], w.N); }

    /* ================= soft things ================= */
    /* cushion: half sizes a (across), b (up), c (thick); tilt leans the top back; turn spins it in its plane */
    function pillow(cx, cy, cz, a, b, c, tilt, m, turn, seg) {
      var pw = function (v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
      var ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(turn || 0), sr = Math.sin(turn || 0);
      surf(range(seg || 40), range(16), function (s, t) {
        var u = s * 2 * PI, v = (t - .5) * PI;
        var x = a * pw(Math.cos(v), .45) * pw(Math.cos(u), .42), y = b * pw(Math.cos(v), .45) * pw(Math.sin(u), .42), z = c * pw(Math.sin(v), 1);
        z *= 1 - .42 * Math.pow(Math.abs(x / a), 3) - .3 * Math.pow(Math.abs(y / b), 3);
        z += .3 * wr(x * 2.1 + cx, y * 2.3 + cz) * Math.cos(v);
        var x2 = x * cr - y * sr, y2 = x * sr + y * cr;
        return [cx + x2, cy + y2 * ct + z * st, cz - y2 * st + z * ct];
      }, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
    }

    /* a cushion with square sides: a rounded box whose top is crowned, whose front can belly out,
       and which can lean back (shear: inches of z for every inch of height) */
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
      tube(function (s) { return [x + dx * s, h + .5 - (h + .5) * s, z + dz * s]; }, function (s) { return 1.2 - .55 * s; }, 3, 10, m || M.wood);
    }

    /* A sofa in its own frame: x along it 0..w, z from the back (0) to the front (d), y up.
       Built with `within(facing(...))`. A frame on tapered legs, track arms, a loose seat and a
       leaning back cushion for every seat, then the scatter cushions. */
    function sofa(w, d, seats, m, o) {
      o = o || {};
      var arm = o.arm || 8, back = o.back || 7.5, seat = o.seat || 17, armH = o.armH || 24, backH = o.backH || 31, lh = o.leg || 4.6;
      var ins = 3.4, xs = w > 60 ? [ins, w / 2, w - ins] : [ins, w - ins];
      xs.forEach(function (x) {
        var dx = x < w / 2 - 1 ? -.7 : x > w / 2 + 1 ? .7 : 0;
        leg(x, ins + 1, lh, dx, -.6, o.legM); leg(x, d - ins, lh, dx, .7, o.legM);
      });
      rbox(0, lh, 0, w, seat - 5.6, d, 1.4, m, 6);
      rbox(0, lh, 0, arm, armH, d, Math.min(3.4, arm / 2 - .2), m, 4);
      rbox(w - arm, lh, 0, w, armH, d, Math.min(3.4, arm / 2 - .2), m, 4);
      rbox(arm - .6, seat - 6, 0, w - arm + .6, backH - 4.5, back, 2.4, m, 5);
      var n = seats, sw = (w - 2 * arm) / n;
      for (var i = 0; i < n; i++) {
        var x0 = arm + i * sw + .25, x1 = arm + (i + 1) * sw - .25;
        soft(x0, seat - 5.4, back + 1.2, x1, seat + .7, d + .6, 2.2, m, { crown: 1.1, seed: i * 7 + w });
        soft(x0 + .15, seat + .6, back + 1.8, x1 - .15, backH + 1.6, back + 8.2, 2.6, m, { crown: .7, belly: 1.3, shear: -2.5 / (backH + 1 - seat), seed: i * 5 + 3 });
      }
      (o.cushions || []).forEach(function (c) {           // [x, size, turn]: scatter cushions in the accent fabric
        var s = c[1] || 9;
        pillow(c[0], seat + 1 + s * .9, back + 11.4 + (c[3] || 0), s, s, 2.8, .38, c[4] === undefined ? M.accent : c[4], c[2] || 0, 30);
      });
      if (o.throwAt) {                                       // a throw over the far arm: [z0, z1]
        var path = spline([[0, w - arm - 6.5, seat + 2.2], [.16, w - arm - 1.2, seat + 2.6], [.3, w - arm - .5, armH - 2], [.42, w - arm + 1.6, armH + .55], [.56, w - 1.8, armH + .55],
          [.68, w + .5, armH - 2], [.84, w + .62, armH - 8], [1, w + .7, armH - 13.5]]);
        var z0 = o.throwAt[0], z1 = o.throwAt[1];
        surf(range(34), range(16), function (s, t) {
          var q = path(s), z = lerp(z0, z1, t) + 1.1 * Math.sin(s * 5.1) + .5 * wr(s * 40, t * 9);
          var k = .28 * Math.sin(t * 17 + s * 6) + .2 * wr(t * 31 + 4, s * 23);
          return [q[0] + (s > .62 ? k : 0), q[1] + (s > .62 ? 0 : k * .8), z];
        }, M.accent, { out: function (p) { return [p[0] - (w - arm / 2), p[1] - (armH - 5), 0]; } });
      }
    }
    /* A lounge chair in the same frame: a tub back that wraps round into the arms, a loose seat
       and back cushion, on splayed tapered legs. */
    function chair(w, d, m, o) {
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
      leg(5.6, 6.6, lh, -1.1, -1.1, o.legM); leg(w - 5.6, 6.6, lh, 1.1, -1.1, o.legM); leg(5.8, d - 5.6, lh, -1.1, 1.1, o.legM); leg(w - 5.8, d - 5.6, lh, 1.1, 1.1, o.legM);
      if (o.cushion) pillow(cx + (o.cushion[2] || 0), seat + 1 + o.cushion[0] * .9, 2 * th + 9.6, o.cushion[0], o.cushion[0] * .78, 2.6, .4, M.accent, o.cushion[1] || 0, 30);
    }

    /* ================= tables, lamps ================= */
    function roundTable(cx, cz, r, h, top, base) {
      lathe(cx, cz, [[0, h - 1.5], [r - .6, h - 1.5], [r, h - 1.1], [r, h], [0, h]], 40, top || M.stone, { step: 2 });
      lathe(cx, cz, [[r * .52, 0], [r * .55, .5], [r * .5, 1.1], [1.6, 2.2], [1.2, 4], [1.2, h - 2.6], [2.4, h - 1.5]], 28, base || M.metal, { step: 4 });
      lathe(cx, cz, [[0, 0], [r * .52, 0]], 28, base || M.metal);
    }
    function tableLamp(cx, cz, y0, s) {
      s = s || 1;
      var Y = function (v) { return y0 + v * s; };
      lathe(cx, cz, [[0, Y(0)], [3.3 * s, Y(0)], [3.5 * s, Y(.45)], [3.1 * s, Y(.9)], [2.2 * s, Y(1)]], 32, M.metal);
      lathe(cx, cz, [[2.2 * s, Y(1)], [3.3 * s, Y(1.9)], [4.7 * s, Y(4)], [5.4 * s, Y(6.6)], [5.2 * s, Y(9.2)], [4.2 * s, Y(11.4)], [2.8 * s, Y(13)], [1.7 * s, Y(13.9)]], 40, M.ceramic, { step: 1.1 });
      lathe(cx, cz, [[1.9 * s, Y(13.9)], [1.9 * s, Y(14.4)], [.7 * s, Y(14.8)], [.5 * s, Y(18)]], 16, M.metal);
      lathe(cx, cz, [[0, Y(17.6)], [.8, Y(17.8)], [1, Y(19)], [0, Y(20)]], 10, M.bulb);
      lathe(cx, cz, [[7.9 * s, Y(15.4)], [6.3 * s, Y(25)]], 64, M.shade, { wave: function (th) { return 1 + .01 * Math.cos(th * 24); }, step: 2 });
      lathe(cx, cz, [[8.14 * s, Y(15.2)], [8.14 * s, Y(15.75)]], 48, M.metal);
      lathe(cx, cz, [[6.5 * s, Y(24.7)], [6.5 * s, Y(25.1)]], 48, M.metal);
      lathe(cx, cz, [[.25, Y(24.6)], [.25, Y(25.6)], [.7, Y(26)], [.7, Y(26.5)], [0, Y(27)]], 12, M.metal);
    }
    function floorLamp(cx, cz, h) {
      h = h || 62;
      lathe(cx, cz, [[0, 0], [6.3, 0], [6.5, .5], [6.1, 1.1], [1.6, 1.5], [.9, 2.6], [.6, 4]], 32, M.metal);
      lathe(cx, cz, [[.6, 4], [.6, h - 6]], 10, M.metal, { step: 12 });
      lathe(cx, cz, [[.6, h - 6], [1.1, h - 5.6], [1.1, h - 4.6], [.5, h - 4.2], [.5, h - 1]], 12, M.metal);
      lathe(cx, cz, [[0, h - 2], [1, h - 1.8], [1.2, h - .4], [0, h + .6]], 10, M.bulb);
      lathe(cx, cz, [[9, h - 4], [8.4, h + 8]], 72, M.shade, { wave: function (th) { return 1 + .01 * Math.cos(th * 30); }, step: 2 });
      lathe(cx, cz, [[9.26, h - 4.2], [9.26, h - 3.7]], 48, M.metal);
      lathe(cx, cz, [[8.64, h + 7.7], [8.64, h + 8.1]], 48, M.metal);
    }
    /* statement pendant: two rings of light hung from the ceiling */
    function ringLight(cx, cz, ceil, drop, r1, r2) {
      lathe(cx, cz, [[0, ceil - 1.6], [4.2, ceil - 1.4], [4.5, ceil - .1], [0, ceil]], 32, M.metal);
      var y1 = ceil - drop, y2 = y1 - 7;
      [0, 1, 2, 3, 4, 5].forEach(function (k) {
        var th = k / 6 * 2 * PI + .3, x = cx + r1 * Math.cos(th), z = cz + r1 * Math.sin(th);
        tube(function (s) { return [lerp(cx + 2.5 * Math.cos(th), x, s), lerp(ceil - 1.4, y1 + .9, s), lerp(cz + 2.5 * Math.sin(th), z, s)]; }, .1, 4, 4, M.metal);
      });
      [[r1, y1], [r2, y2]].forEach(function (q, i) {
        tube(function (s) { var th = s * 2 * PI; return [cx + q[0] * Math.cos(th), q[1], cz + q[0] * Math.sin(th)]; }, .9, 120, 10, M.metal);
        tube(function (s) { var th = s * 2 * PI; return [cx + q[0] * Math.cos(th), q[1] - 1.2, cz + q[0] * Math.sin(th)]; }, .55, 120, 8, M.glass);
        if (i) [0, 1, 2].forEach(function (k) {
          var th = k / 3 * 2 * PI + .8;
          tube(function (s) { return [cx + lerp(r1, r2, s) * Math.cos(th), lerp(y1 - .4, y2 + .6, s), cz + lerp(r1, r2, s) * Math.sin(th)]; }, .1, 4, 4, M.metal);
        });
      });
    }
    /* a stack of books lying flat, and books standing on a shelf (wall axes or world: x along) */
    function bookStack(x, y, z, n, w, d, turn) {
      var h = y;
      for (var i = 0; i < n; i++) {
        var t = 1 + rnd() * 1.1, ww = w * (.86 + rnd() * .14), dd = d * (.86 + rnd() * .14), tw = (turn || 0) + (rnd() - .5) * .16;
        seed(rnd() * 37 + 1, 0);
        within(facing([x, h, z], [Math.sin(tw), 0, Math.cos(tw)]), function () { rbox(-ww / 2, 0, -dd / 2, ww / 2, t, dd / 2, .15, M.book, 6); });
        h += t;
      }
      seed(0, 0);
      return h;
    }
    function bookRow(x0, x1, y, z0, z1) {                     // in a frame where x runs along the shelf
      var x = x0;
      while (x < x1 - 1.2) {
        var t = .8 + rnd() * 1.3, h = 7.5 + rnd() * 3.5, dz = (z1 - z0) * (.8 + rnd() * .2);
        if (x + t > x1) break;
        seed(rnd() * 37 + 1, 0);
        rbox(x, y, z0, x + t, y + h, z0 + dz, .12, M.book, 6);
        x += t + .05;
        if (rnd() < .12) x += 2 + rnd() * 3;
      }
      seed(0, 0);
    }
    /* kind 0 a shouldered vase, 1 a long-necked bottle, 2 a lidded jar */
    var VASES = [
      [[0, 0], [.55, 0], [.64, .03], [.93, .2], [1, .4], [.88, .6], [.6, .78], [.42, .89], [.42, .95], [.52, 1], [.42, 1]],
      [[0, 0], [.6, 0], [.7, .03], [1, .2], [.97, .36], [.66, .52], [.34, .63], [.27, .78], [.28, .93], [.38, 1], [.29, 1]],
      [[0, 0], [.5, 0], [.6, .04], [.95, .26], [1, .5], [.84, .74], [.52, .87], [.5, .92], [.62, .93], [.6, .97], [.2, 1.03], [.16, 1.09], [0, 1.1]]
    ];
    function vase(cx, cz, y, h, r, m, kind) {
      lathe(cx, cz, VASES[kind || 0].map(function (p) { return [p[0] * r, y + p[1] * h]; }), 28, m || M.ceramic, { step: 1.2 });
    }
    /* a few leafy stems standing in a vase whose mouth is at (cx, y, cz) */
    function stems(cx, cz, y, h, n) {
      for (var i = 0; i < n; i++) {
        (function (a, lean, hh) {
          var at = function (s) { return [cx + Math.cos(a) * lean * s * s, y - 2 + (hh + 2) * s, cz + Math.sin(a) * lean * s * s]; };
          tube(at, .13, 6, 4, M.bark);
          for (var j = 0; j < 6; j++) { var s = .45 + .55 * rnd(), b = a + (rnd() - .5) * 3; leafAt(at(s), [Math.cos(b), .35 + rnd() * .5, Math.sin(b)], 2.2 + rnd() * 1.6, .5 + rnd() * .25); }
        })(rnd() * 2 * PI, h * (.14 + rnd() * .3), h * (.7 + .3 * rnd()));
      }
    }
    /* a low tray with a rim, and a candle to stand on things */
    function tray(x0, z0, x1, z1, y, m) {
      rbox(x0, y, z0, x1, y + .35, z1, .15, m || M.wood, 6);
      [[x0, z0, x1, z0 + .4], [x0, z1 - .4, x1, z1], [x0, z0, x0 + .4, z1], [x1 - .4, z0, x1, z1]].forEach(function (q) { rbox(q[0], y, q[1], q[2], y + 1.1, q[3], .15, m || M.wood, 6); });
    }
    function candle(cx, cz, y, h, r) {
      lathe(cx, cz, [[0, y], [r, y], [r, y + h], [r * .5, y + h], [r * .4, y + h - .25], [0, y + h - .25]], 20, M.linen, { step: 3 });
      lathe(cx, cz, [[.05, y + h - .25], [.05, y + h + .35]], 4, M.black);
    }
    function bowl(cx, cz, y, r, h, m) {
      lathe(cx, cz, [[0, y + h * .12], [r * .45, y + h * .1], [r * .5, y], [r * .85, y + h * .3], [r, y + h], [r * .92, y + h], [r * .78, y + h * .4], [0, y + h * .35]], 32, m || M.ceramic, { step: 1 });
    }

    /* ================= plants ================= */
    function leafAt(p, dir, l, w, m) {                       // one leaf from p, pointing along dir
      var d = norm(dir), side = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d);
      var tw = rnd() * PI;
      var sx = add(mul(side, Math.cos(tw)), mul(up, Math.sin(tw)));
      var F = K.leafFine;                                    // K.leafFine: a room may ask for rounder leaves (more points); off by default
      surf(F ? [0, .25, .5, .75, 1] : [0, .5, 1], F ? [0, .14, .28, .43, .57, .71, .86, 1] : [0, .33, .66, 1], function (s, t) {
        var a = (s * 2 - 1) * w * Math.sin(PI * Math.min(.98, t * .9 + .05)), droop = t * t * l * .25;
        var q = add(add(p, mul(d, t * l)), mul(sx, a));
        return [q[0], q[1] - droop + .4 * (1 - (s * 2 - 1) * (s * 2 - 1)) * w, q[2]];
      }, m || M.leaf, { out: function () { return [0, 1, 0]; } });
    }
    /* a small tree in a planter: olive-like, many small leaves round a few clusters */
    function tree(cx, cz, potR, potH, h, sd) {
      reseed(sd || 1);
      lathe(cx, cz, [[0, 0], [potR * .82, 0], [potR * .86, .8], [potR, potH], [potR - .9, potH], [potR - .9, potH - 1.4], [0, potH - 1.4]], 40, M.pot, { step: 2 });
      var tops = [];
      for (var b = 0; b < 4; b++) {
        var a = b / 4 * 2 * PI + rnd(), lean = 4 + rnd() * 6, top = [cx + Math.cos(a) * lean, h * (.62 + rnd() * .28), cz + Math.sin(a) * lean];
        var mid = [cx + Math.cos(a) * lean * .3, h * .35, cz + Math.sin(a) * lean * .3];
        tube(function (s) { var q = 1 - s; return [q * q * cx + 2 * q * s * mid[0] + s * s * top[0], potH - 1.4 + (q * 2 * s * (mid[1] - potH) + s * s * (top[1] - potH + 1.4)), q * q * cz + 2 * q * s * mid[2] + s * s * top[2]]; },
          function (s) { return .9 - .55 * s; }, 14, 6, M.bark);
        tops.push(top);
      }
      tops.forEach(function (t) {
        var R = h * .17 + rnd() * h * .06;
        for (var i = 0; i < 70; i++) {
          var u = rnd() * 2 * PI, v = Math.acos(rnd() * 1.6 - .6), rr = R * (.55 + .45 * rnd());
          var p = [t[0] + rr * Math.sin(v) * Math.cos(u), t[1] + rr * Math.cos(v) * .8, t[2] + rr * Math.sin(v) * Math.sin(u)];
          var out = norm([p[0] - t[0], (p[1] - t[1]) + 2, p[2] - t[2]]);
          leafAt(p, [out[0] + rnd() - .5, out[1] * .6 - .25, out[2] + rnd() - .5], 3.2 + rnd() * 1.4, .7 + rnd() * .3);
        }
      });
    }
    /* a leafy plant in a pot: long leaves rising from the middle */
    function bush(cx, cz, y0, potR, potH, h, n, sd, pot) {
      reseed(sd || 3);
      lathe(cx, cz, [[0, y0], [potR * .7, y0], [potR, y0 + potH * .45], [potR * .9, y0 + potH], [potR * .8, y0 + potH], [0, y0 + potH - 1]], 32, pot || M.pot, { step: 1.5 });
      for (var i = 0; i < n; i++) {
        var a = rnd() * 2 * PI, up = .55 + rnd() * .45, l = h * (.55 + rnd() * .45);
        leafAt([cx + Math.cos(a) * potR * .3, y0 + potH - .8, cz + Math.sin(a) * potR * .3], [Math.cos(a) * (1 - up), up, Math.sin(a) * (1 - up)], l, l * .16 + 1);
      }
    }

    /* ================= on walls (wall axes: u along, y up, d into the room) ================= */
    var CASING = [[0, 0], [0, .85], [.3, 1.1], [.55, 1.1], [.75, .92], [1.05, .92], [1.3, 1.25], [2.7, 1.3], [3.1, 1.08], [3.4, .82], [3.6, .7], [3.6, 0]];    // a moulded architrave: [across, out]
    var PANEL = [[0, 0], [0, .42], [.45, .72], [1, .72], [1.5, .3], [1.5, 0]];
    /* a moulding laid out as a frame on the wall (or on a door: d0 is the face it stands on) */
    function panel(u0, y0, u1, y1, m, d0, profile) { run(rect(u0, y0, u1, y1), profile || PANEL, m === undefined ? M.paint : m, d0 || 0, false, 6); }
    function windowAt(u0, u1, y0, y1, cols) {
      plane([u0, y0, .12], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.daylight, 5);
      var fw = 1.6;
      box(u0 - fw, y0 - fw, 0, u1 + fw, y0, 2.2, M.black, 6, 'z');
      box(u0 - fw, y1, 0, u1 + fw, y1 + fw, 2.2, M.black, 6, 'z');
      box(u0 - fw, y0, 0, u0, y1, 2.2, M.black, 6, 'z');
      box(u1, y0, 0, u1 + fw, y1, 2.2, M.black, 6, 'z');
      var w = (u1 - u0) / cols;
      for (var i = 1; i < cols; i++) box(u0 + w * i - .8, y0, .12, u0 + w * i + .8, y1, 1.8, M.black, 6, 'z');
      box(u0, y0 + (y1 - y0) * .78 - .6, .12, u1, y0 + (y1 - y0) * .78 + .6, 1.4, M.black, 6, 'z');
      var c = fw + 3.6;
      run(rect(u0 - c, Math.max(.2, y0 - c), u1 + c, y1 + c), CASING, M.trim, 0, false, 6);
    }
    function door(u0, u1, h) {
      run([[u1 + 3.6, 0], [u1 + 3.6, h + 3.6], [u0 - 3.6, h + 3.6], [u0 - 3.6, 0]], CASING, M.trim, 0, true, 6);
      rbox(u0 + .15, 0, 0, u1 - .15, h - .15, 1.5, .2, M.wood, 6);
      var P = [[0, 0], [0, .3], [.5, .5], [1.1, .5], [1.5, .15], [1.5, 0]];
      [[7, 35.5], [41.5, h - 6]].forEach(function (q) { panel(u0 + 5.5, q[0], u1 - 5.5, q[1], M.wood, 1.5, P); });
      rbox(u1 - 5.3, 36, 1.5, u1 - 3.5, 45, 2.05, .5, M.metal, 3);
      tube(function (s) { return [u1 - 4.4, 41.5, 2.05 + 1.7 * s]; }, .45, 3, 8, M.metal);
      tube(function (s) { return [u1 - 4.4 - 5.2 * s, 41.5, 3.7]; }, .42, 6, 8, M.metal);
    }
    /* curtains: a pole on brackets with ball ends, and a drape whose pleats are gathered at the
       heading and open out, unevenly, towards the hem */
    function pole(u0, u1, y, d) {
      tube(function (s) { return [lerp(u0, u1, s), y, d]; }, .7, Math.ceil((u1 - u0) / 12), 10, M.metal);
      [u0, u1].forEach(function (u) { lathe(u, d, [[0, y - 1.25], [.9, y - .9], [1.25, y], [.9, y + .9], [0, y + 1.25]], 14, M.metal); });
      [u0 + 5, (u0 + u1) / 2, u1 - 5].forEach(function (u) { box(u - .4, y - .5, 0, u + .4, y + .5, d - .5, M.metal, 8, 'z'); });
    }
    function drape(u0, u1, y0, y1, folds, ph, d0, m) {
      var ss = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
      surf(range(Math.round(folds * 12)), range(30), function (s, t) {
        var y = lerp(y0, y1, t), g = ss(.8, 1, t), a = s * 2 * PI * folds + ph;
        var a2 = a + .55 * Math.sin(a * .31 + ph * 2.3) + .25 * Math.sin(y * .021 + a * .13);
        var f = Math.sin(a2); f = f * (1.3 - .3 * f * f);
        var amp = (1.55 + .45 * Math.sin(a * .19 + 1.3)) * (1 - .5 * g) * (1 + .3 * (1 - t));
        var u = lerp(u0, u1, s) + .5 * Math.sin(y * .045 + ph) * (1 - t);
        return [u, y, d0 + amp * f + .3 * Math.sin(a * 2.3 + y * .03) * (1 - g) + .2 * g * Math.sin(a * 3) + (y - y0 < 3 ? (3 - y + y0) * .5 : 0)];
      }, m || M.drape, { out: function () { return [0, 0, 1]; } });
    }
    /* a framed picture: idx tells the shader which picture */
    function picture(u0, y0, u1, y1, idx, frame, matW) {
      var f = 1.1, m = matW || 0;
      rbox(u0, y0, 0, u1, y1, 1.6, .25, frame || M.metal, 6);
      if (m) plane([u0 + f, y0 + f, 1.62], [u1 - u0 - 2 * f, 0, 0], [0, y1 - y0 - 2 * f, 0], M.linen, 6);
      plane([u0 + f + m, y0 + f + m, 1.7], [u1 - u0 - 2 * (f + m), 0, 0], [0, y1 - y0 - 2 * (f + m), 0], M.art, 2.5,
        function (s, t) { return [idx + s * .999, t]; });
    }
    function sconce(u, y) {
      rbox(u - 2.2, y - 3, 0, u + 2.2, y + 3, .8, .6, M.metal, 3);
      tube(function (s) { return [u, y, .8 + 4 * s]; }, .45, 6, 8, M.metal);
      within(frameOf([u, 0, 5.2], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
        lathe(0, 0, [[0, y - 6], [3.4, y - 5.6], [3.2, y + 4]], 40, M.glass, { step: 1.5 });
        lathe(0, 0, [[3.4, y - 5.8], [3.5, y - 5.2]], 32, M.metal);
      });
    }
    /* standard walls: plaster, skirting, a crisp cornice; detail(k) adds each wall's own things */
    var SKIRT = [[0, 1.15], [4.4, 1.15], [4.6, 1.0], [5.0, 1.0], [5.25, .78], [5.5, .62], [6.1, .55], [6.35, .38], [6.6, .2], [6.8, 0]];              // [height, out]
    var CORNICE = [[6, 0], [6, .45], [5.3, .6], [5.1, 1.1], [4.3, 1.25], [3.2, 1.6], [2.1, 2.4], [1.5, 3.4], [1.3, 4.2], [.6, 4.35], [.5, 4.9], [0, 5]];    // [drop below the ceiling, out], wall to ceiling
    /* opt.bands(k): the wall's finish as [y0, y1, material] bands (default paint all the way up);
       opt.cornice false: no cornice (tiles to the ceiling); opt.step: the mesh step (finer shows light pools) */
    function walls(R, detail, opt) {
      opt = opt || {};
      var H = R.H, Hc = R.Hc || H;                        // Hc: where the wall meets the ceiling border
      var skirt = opt.skirt || R.skirt, CORNICE = opt.cornice === undefined ? K.CORNICE : opt.cornice;
      Object.keys(R.WALLS).forEach(function (k) {
        var L = R.WALLS[k].len;
        group('wall' + k);
        var bands = opt.bands ? opt.bands(k) : [[0, Hc, M.paint]];
        bands.forEach(function (b) { var u0 = b[3] || 0, u1 = b[4] === undefined ? L : b[4]; plane([u0, b[0], 0], [u1 - u0, 0, 0], [0, b[1] - b[0], 0], b[2], opt.step || 3); });
        (skirt[k] || [[0, L]]).forEach(function (s) { box(s[0], 0, 0, s[1], SKIRT[1][0], SKIRT[1][1], M.trim, 4, 'zyY'); along(s[0], s[1], SKIRT.slice(1), M.trim, 4); });
        if (CORNICE) along(0, L, CORNICE.map(function (p) { return [Hc - p[0], p[1]]; }), M.trim, 3.5);
        detail(k);
      });
    }
    /* A flat ceiling at H with a shadow gap round the edge, downlights (with their trims) and recessed
       light slots [x0, z0, x1, z1] lit by a hidden strip. */
    function flatCeiling(W, L, H, downs, slots, o) {
      o = o || {};
      group('ceil');
      var down = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
      var G = o.gap === undefined ? 1 : o.gap, D = 1.2;
      /* the ceiling, cut round each slot */
      var xs = [G, W - G], zs = [G, L - G];
      (slots || []).forEach(function (q) { xs.push(q[0], q[2]); zs.push(q[1], q[3]); });
      xs = xs.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      zs = zs.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      for (var i = 0; i < xs.length - 1; i++) for (var j = 0; j < zs.length - 1; j++) {
        var cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
        if ((slots || []).some(function (q) { return cx > q[0] && cx < q[2] && cz > q[1] && cz < q[3]; })) continue;
        down(xs[i], zs[j], xs[i + 1], zs[j + 1], H, M.trim, o.step || 3);
      }
      if (G) {                                              // the shadow gap: a dark recess where the ceiling stops short of the wall
        down(0, 0, W, G, H + D, M.black, 6); down(0, L - G, W, L, H + D, M.black, 6);
        down(0, G, G, L - G, H + D, M.black, 6); down(W - G, G, W, L - G, H + D, M.black, 6);
        surf([0, 1], [0, 1], function (s, t) { return [lerp(G, W - G, s), H + D * t, G]; }, M.trim, { n: function () { return [0, 0, -1]; } });
        surf([0, 1], [0, 1], function (s, t) { return [lerp(G, W - G, s), H + D * t, L - G]; }, M.trim, { n: function () { return [0, 0, 1]; } });
        surf([0, 1], [0, 1], function (s, t) { return [G, H + D * t, lerp(G, L - G, s)]; }, M.trim, { n: function () { return [-1, 0, 0]; } });
        surf([0, 1], [0, 1], function (s, t) { return [W - G, H + D * t, lerp(G, L - G, s)]; }, M.trim, { n: function () { return [1, 0, 0]; } });
      }
      (slots || []).forEach(function (q) {                  // a slot: two deep sides, a lit strip in the top
        var dep = q[4] || 3;
        surf([0, 1], range(2), function (s, t) { return [lerp(q[0], q[2], s), H + dep * t, q[1]]; }, M.trim, { n: function () { return [0, 0, 1]; } });
        surf([0, 1], range(2), function (s, t) { return [lerp(q[0], q[2], s), H + dep * t, q[3]]; }, M.trim, { n: function () { return [0, 0, -1]; } });
        surf([0, 1], range(2), function (s, t) { return [q[0], H + dep * t, lerp(q[1], q[3], s)]; }, M.trim, { n: function () { return [1, 0, 0]; } });
        surf([0, 1], range(2), function (s, t) { return [q[2], H + dep * t, lerp(q[1], q[3], s)]; }, M.trim, { n: function () { return [-1, 0, 0]; } });
        down(q[0], q[1], q[2], q[3], H + dep, M.led, 3);
      });
      var ring0 = function (cx, cz, r0, r1, y, m) {
        surf(range(20), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } });
      };
      (downs || []).forEach(function (p) {                  // a deep-set downlight: a dark baffle round a small bright lens
        var r = p[2] || 1.6;
        ring0(p[0], p[1], 0, r * .62, H - .1, M.downlight);
        ring0(p[0], p[1], r * .62, r, H - .08, M.black);
        ring0(p[0], p[1], r, r + .45, H - .12, M.metal);
      });
    }

    /* ================= ceiling ================= */
    /* A dropped border round the room at Hc, and inside it a tray up to H lit by a hidden strip
       behind an upturned lip. R: the tray's opening [x0, z0, x1, z1]. Downlights sit in the border. */
    /* Detail under a flat ceiling at height H, so each theme can have its own ceiling (in the 'ceil' group):
       'beams'  timber beams across the room (o.n of them, o.m), clear of the downlights between them
       'panel'  an inset painted panel (o.m) inside a thin trim frame, o.inset from the walls
       'frame'  a moulded trim frame o.inset from the walls, and a round medallion at o.at [x, z]
       'slats'  timber slats along x over the rectangle o.area [x0, z0, x1, z1] */
    function ceilingDetail(kind, W, L, H, o) {
      o = o || {};
      var was = curName; group('ceil');
      var m = o.m === undefined ? M.wood : o.m, inset = o.inset || 14;
      if (kind === 'beams') {
        var n = o.n || 3, bw = o.w || 5, bd = o.d || 5.5;
        for (var i = 0; i < n; i++) {
          var B = o.rect || [.5, .5, W - .5, L - .5];        // beams can be kept inside a tray
          if (o.along === 'z') { var x = lerp(B[0], B[2], (i + 1) / (n + 1)) + (o.shift || 0); rbox(x - bw / 2, H - bd, B[1], x + bw / 2, H - .02, B[3], .35, m, 8); }
          else { var z = lerp(B[1], B[3], (i + 1) / (n + 1)) + (o.shift || 0); rbox(B[0], H - bd, z - bw / 2, B[2], H - .02, z + bw / 2, .35, m, 8); }
        }
      } else if (kind === 'panel' || kind === 'frame') {
        var R = o.rect || [inset, inset, W - inset, L - inset], x0 = R[0], z0 = R[1], x1 = R[2], z1 = R[3], t = 2.2, mm = kind === 'panel' ? (o.frameM === undefined ? M.trim : o.frameM) : m;
        if (kind === 'panel') {                             // cut round the downlights (o.downs), so they still light the room
          var hole = 3.2, xs = [x0, x1], zs = [z0, z1], ds = (o.downs || []).filter(function (d) { return d[0] > x0 && d[0] < x1 && d[1] > z0 && d[1] < z1; });
          ds.forEach(function (d) { var h = d[2] ? d[2] + 1.2 : hole; xs.push(d[0] - h, d[0] + h); zs.push(d[1] - h, d[1] + h); });
          xs.sort(function (a, b) { return a - b; }); zs.sort(function (a, b) { return a - b; });
          for (var a = 0; a < xs.length - 1; a++) for (var b = 0; b < zs.length - 1; b++) {
            var mx = (xs[a] + xs[a + 1]) / 2, mz = (zs[b] + zs[b + 1]) / 2;
            if (xs[a + 1] - xs[a] < .01 || zs[b + 1] - zs[b] < .01) continue;
            if (ds.some(function (d) { var h = d[2] ? d[2] + 1.2 : hole; return Math.abs(mx - d[0]) < h && Math.abs(mz - d[1]) < h; })) continue;
            plane([xs[a], H - .06, zs[b]], [xs[a + 1] - xs[a], 0, 0], [0, 0, zs[b + 1] - zs[b]], o.m, 8);
          }
        }
        [[x0 - t, z0 - t, x1 + t, z0], [x0 - t, z1, x1 + t, z1 + t], [x0 - t, z0, x0, z1], [x1, z0, x1 + t, z1]].forEach(function (q) {
          rbox(q[0], H - 1.1, q[1], q[2], H - .02, q[3], .4, mm, 6);
        });
        if (o.at) {
          var cx = o.at[0], cz = o.at[1], r = o.r || 14;
          lathe(cx, cz, [[0, H - .02], [r, H - .02], [r, H - .5], [r * .85, H - .9], [r * .6, H - 1.1], [r * .55, H - 1.6], [r * .3, H - 1.8], [0, H - 1.9]], 48, mm, { step: 99 });
        }
      } else if (kind === 'slats') {
        var A = o.area, sw = o.w || 2.2, gap = o.gap || 1.4;
        var cut = o.downs || [];
        for (var x = A[0]; x + sw <= A[2]; x += sw + gap) {
          /* each slat in runs along z, broken round any downlight (or fitting, [x, z, r]) in its way */
          var runs = [[A[1], A[3]]];
          cut.forEach(function (d) {
            var h = d[2] ? d[2] + 1.2 : 3; if (d[0] + h < x || d[0] - h > x + sw) return;
            runs = runs.reduce(function (out, r) {
              if (d[1] + h <= r[0] || d[1] - h >= r[1]) out.push(r);
              else { if (d[1] - h - r[0] > 1) out.push([r[0], d[1] - h]); if (r[1] - d[1] - h > 1) out.push([d[1] + h, r[1]]); }
              return out;
            }, []);
          });
          runs.forEach(function (r) { rbox(x, H - 1.6, r[0], x + sw, H - .02, r[1], .3, m, 10); });
        }
        rbox(A[0] - 1, H - 2.4, A[1] - 1.5, A[2] + 1, H - 1.6, A[1], .3, m, 8); rbox(A[0] - 1, H - 2.4, A[3], A[2] + 1, H - 1.6, A[3] + 1.5, .3, m, 8);
      }
      group(was);
    }
    function ceiling(W, L, H, Hc, R, downs) {
      group('ceil');
      var facingDown = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
      var facingUp = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
      var G = 5, X = [R[0] - G, R[1] - G, R[2] + G, R[3] + G], lip = Hc + 2;
      [[0, 0, W, R[1]], [0, R[3], W, L], [0, R[1], R[0], R[3]], [R[2], R[1], W, R[3]]].forEach(function (q) { facingDown(q[0], q[1], q[2], q[3], Hc, M.trim, 3.2); });
      var ring = function (Q, y0, y1, m, inward, step) {
        [[Q[0], Q[1], Q[2], Q[1], 0, 1], [Q[2], Q[3], Q[0], Q[3], 0, -1], [Q[0], Q[3], Q[0], Q[1], 1, 0], [Q[2], Q[1], Q[2], Q[3], -1, 0]].forEach(function (e) {
          var l = Math.hypot(e[2] - e[0], e[3] - e[1]), k = inward ? 1 : -1;
          surf(range(Math.ceil(l / (step || 4))), range(Math.max(1, Math.ceil((y1 - y0) / 3))), function (s, t) { return [lerp(e[0], e[2], s), lerp(y0, y1, t), lerp(e[1], e[3], s)]; }, m,
            { n: function () { return [e[4] * k, 0, e[5] * k]; } });
        });
      };
      ring(R, Hc, lip, M.trim, true);                                    // the lip's face
      ring([R[0] - .8, R[1] - .8, R[2] + .8, R[3] + .8], Hc, lip, M.trim, false);
      facingUp(R[0] - .8, R[1] - .8, R[2] + .8, R[1], lip, M.trim, 6); facingUp(R[0] - .8, R[3], R[2] + .8, R[3] + .8, lip, M.trim, 6);
      facingUp(R[0] - .8, R[1], R[0], R[3], lip, M.trim, 6); facingUp(R[2], R[1], R[2] + .8, R[3], lip, M.trim, 6);
      facingUp(X[0], X[1], X[2], R[1] - 1, Hc + .1, M.cove, 6); facingUp(X[0], R[3] + 1, X[2], X[3], Hc + .1, M.cove, 6);
      facingUp(X[0], R[1] - 1, R[0] - 1, R[3] + 1, Hc + .1, M.cove, 6); facingUp(R[2] + 1, R[1] - 1, X[2], R[3] + 1, Hc + .1, M.cove, 6);
      ring(X, Hc, H, M.trim, true, 3.2);                                 // the tray's walls
      facingDown(X[0], X[1], X[2], X[3], H, M.trim, 3.6);
      var ring0 = function (cx, cz, r0, r1, y, m) {
        surf(range(18), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } });
      };
      downs.forEach(function (p) { ring0(p[0], p[1], 0, 1.3, Hc - .12, M.downlight); ring0(p[0], p[1], 1.3, 2.2, Hc - .2, M.metal); });
    }

    /* ================= floor and rug ================= */
    function floor(W, L, step) {
      group('floor');
      plane([0, 0, L], [W, 0, 0], [0, 0, -L], M.floor, step || 2.4);
    }
    function rug(x0, z0, x1, z1, fringe) {
      plane([x0, .6, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], M.rug, 2.2, function (s, t) { return [s, 1 - t]; });
      box(x0, 0, z0, x1, .6, z1, M.rug, 6, 'yY');
      if (fringe === false) return;
      reseed(97);
      [[x0, -1], [x1, 1]].forEach(function (e) {
        for (var z = z0 + .35; z < z1 - .5; z += .95) {
          var l = 2 + rnd() * .7, j = (rnd() - .5) * .5;
          plane([e[0], .5, z + (e[1] > 0 ? .5 : 0)], [0, 0, e[1] > 0 ? -.5 : .5], [e[1] * l, -.42, j], M.linen, 9);
        }
      });
    }

    var K = {
      M: M, PI: PI, style: style || '', group: group, groupNow: groupNow, within: within, nest: nest, bent: bent, frameOf: frameOf, facing: facing, wallFrame: wallFrame,
      surf: surf, plane: plane, box: box, rbox: rbox, lathe: lathe, finer: finer, tube: tube, run: run, rect: rect, along: along,
      range: range, lerp: lerp, spline: spline, wr: wr, rnd: rnd, reseed: reseed, seed: seed, piece: piece,
      norm: norm, cross: cross, add: add, mul: mul, sub: sub, dot: dot, len: len,
      pillow: pillow, soft: soft, leg: leg, sofa: sofa, chair: chair, roundTable: roundTable, tableLamp: tableLamp, floorLamp: floorLamp, ringLight: ringLight,
      bookStack: bookStack, bookRow: bookRow, vase: vase, stems: stems, tray: tray, candle: candle, bowl: bowl, leafAt: leafAt, tree: tree, bush: bush,
      windowAt: windowAt, door: door, flatCeiling: flatCeiling, ceilingDetail: ceilingDetail, panel: panel, pole: pole, drape: drape, picture: picture, sconce: sconce, walls: walls, ceiling: ceiling, floor: floor, rug: rug,
      SKIRT: SKIRT, CORNICE: CORNICE
    };
    if (api.forms) api.forms(K);                           // js/forms.js: the shapes the styles are made of
    var view = room.make(K, style) || {};                 // what this style changes in room.view (rug, glows)

    var total = 0, groups = {};
    order.forEach(function (n) { groups[n] = [total, I[n].length]; total += I[n].length; });
    var index = new Uint32Array(total);
    order.forEach(function (n) { index.set(I[n], groups[n][0]); });
    pieces.forEach(function (p, i) { p.to = i + 1 < pieces.length ? pieces[i + 1].from : count; });
    /* finish: { auto: true } (in room.view or from make): the finish's lists worked out from the room itself.
       Lamps (glass, shade, bulb, downlight) become spots, lit strips (led, cove) become lines, everything that
       stands on the floor gets contact shade under it, and the big blocks occlusion. Lists given stay first.
       Every room has it unless it says finish: false (room.view or make); a room's own lists are used as they are. */
    var fin = view.finish !== undefined ? view.finish : room.view && room.view.finish !== undefined ? room.view.finish : { auto: true };
    if (fin && fin.auto) view.finish = autoFinish(fin);
    function autoFinish(f) {
      var out = {}, k;
      for (k in f) if (k !== 'auto') out[k] = f[k];
      var POW = { downlight: 1300, glass: 700, shade: 700, bulb: 500 }, LINE = { led: 1, cove: 1 };
      var cells = {}, key = function (x, y, z, ln) { var q = ln ? 14 : 6; return (ln ? 'L' : 'S') + ',' + Math.floor(x / q) + ',' + Math.floor(y / (ln ? 20 : 6)) + ',' + Math.floor(z / q); };
      for (var v = 0; v < count; v++) {
        var mm = MATS[Mi[v]]; if (!mm) continue; var nm = mm.name;
        if (!(POW[nm] || LINE[nm]) || mm.emit[0] + mm.emit[1] + mm.emit[2] <= 0) continue;
        var x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2], c = key(x, y, z, !!LINE[nm]), cl = cells[c];
        if (!cl) cl = cells[c] = { v: [], line: !!LINE[nm], pow: POW[nm] || 0 };
        cl.v.push(v); if (POW[nm] > cl.pow) cl.pow = POW[nm];
      }
      var seen = {}, comps = [];
      Object.keys(cells).forEach(function (c0) {                     // cells that touch, of one kind, are one lamp or one strip
        if (seen[c0]) return;
        var stack = [c0], comp = { v: [], line: cells[c0].line, pow: 0 }; seen[c0] = 1;
        while (stack.length) {
          var c = stack.pop(), cl = cells[c], tag = c[0], ijk = c.slice(2).split(',').map(Number);
          comp.v = comp.v.concat(cl.v); comp.pow = Math.max(comp.pow, cl.pow);
          for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) for (var d = -1; d <= 1; d++) {
            if (tag === 'S' && Math.abs(a) + Math.abs(b) + Math.abs(d) > 1) continue;     // lamps join only face to face
            var nb = tag + ',' + (ijk[0] + a) + ',' + (ijk[1] + b) + ',' + (ijk[2] + d);
            if (cells[nb] && !seen[nb]) { seen[nb] = 1; stack.push(nb); }
          }
        }
        comps.push(comp);
      });
      var spots = [], lines = [];
      comps.forEach(function (cp) {
        var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], nn = [0, 0, 0];
        cp.v.forEach(function (v) { for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], P[3 * v + i]); hi[i] = Math.max(hi[i], P[3 * v + i]); nn[i] += N[3 * v + i]; } });
        var ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], mid = [0, 1, 2].map(function (i) { return (lo[i] + hi[i]) / 2; });
        var ax = ext[0] >= ext[1] && ext[0] >= ext[2] ? 0 : ext[1] >= ext[2] ? 1 : 2;
        if (cp.line || ext[ax] > 30) {
          var nl = Math.sqrt(nn[0] * nn[0] + nn[1] * nn[1] + nn[2] * nn[2]) || 1, off = [0, 1, 2].map(function (i) { return nn[i] / nl * 4; });
          var A = mid.slice(), B = mid.slice(); A[ax] = lo[ax] + 2; B[ax] = hi[ax] - 2;
          lines.push({ q: [A[0] + off[0], A[1] + off[1], A[2] + off[2], B[0] + off[0], B[1] + off[1], B[2] + off[2], cp.line ? 18 : 24], size: ext[ax] });
        } else if (lo[1] > 30) spots.push({ q: [mid[0], lo[1] - .5, mid[2], cp.pow, .6, .88, 0], size: cp.v.length });   // a lamp low down lights only its own foot
      });
      spots.sort(function (a, b) { return b.size - a.size; }); lines.sort(function (a, b) { return b.size - a.size; });
      out.spots = (f.spots || []).concat(spots.slice(0, Math.max(0, 16 - (f.spots || []).length)).map(function (o) { return o.q; }));
      out.lines = (f.lines || []).concat(lines.slice(0, Math.max(0, 10 - (f.lines || []).length)).map(function (o) { return o.q; }));
      var blobs = [], boxes = [];
      pieces.forEach(function (pc) {                                  // what stands on the floor
        if (pc.shape === 'none' || pc.to <= pc.from) return;
        var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (var v = pc.from; v < pc.to; v++) for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], P[3 * v + i]); hi[i] = Math.max(hi[i], P[3 * v + i]); }
        if (lo[1] > 2) return;
        var w = hi[0] - lo[0], d = hi[2] - lo[2], h = hi[1] - lo[1];
        if (h < 50 && Math.max(w, d) < 70) blobs.push([(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2, Math.min(26, Math.max(6, .55 * Math.max(w, d))), .3]);
        if (w > 18 && d > 18 && h > 16) boxes.push({ b: [lo, hi], a: w * d });
      });
      boxes.sort(function (a, b) { return b.a - a.a; });
      out.blobs = (f.blobs || []).concat(blobs.slice(0, 48));
      out.boxes = (f.boxes || []).concat(boxes.slice(0, 10).map(function (o) { return o.b; }));
      out.casters = f.casters || [];
      ['ao', 'lamp', 'soft', 'sun'].forEach(function (k) { if (out[k] === undefined) out[k] = { ao: .5, lamp: .4, soft: 220, sun: .5 }[k]; });   // the sun only where windows give their height
      return out;
    }
    return {
      count: count, pos: new Float32Array(P), nrm: new Float32Array(N), uv: new Float32Array(T), mat: new Uint8Array(Mi),
      jit: wantJitter ? new Float32Array(J) : null, index: index, groups: groups, pieces: pieces, view: view
    };
  }

  var api = { build: build, MATS: MATS, M: M };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else host.RoomKit = api;
})(this);
