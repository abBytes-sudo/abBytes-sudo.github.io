/* The bedroom on sheet B-02 as geometry. Used twice: by the viewer in the browser, and by
   tools/bake.js, which works out the light on every vertex. Both must build the same list,
   so after any change here run:  node tools/bake.js
   Units are inches. World: x east 0..192, y up, z south 0..156. Walls are built in their own
   axes (u along the wall as you face it, y up, d out into the room) so they can fold. */
(function (host) {
  'use strict';

  var PI = Math.PI, H = 132;

  /* albedo and emission are linear light */
  var MATS = [], M = {};
  function mat(name, albedo, emit) { M[name] = MATS.length; MATS.push({ name: name, albedo: albedo, emit: emit || [0, 0, 0] }); }
  mat('paint', [.80, .73, .62]);
  mat('trim', [.82, .77, .67]);
  mat('gold', [.34, .21, .08]);
  mat('marble', [.76, .71, .63]);
  mat('black', [.018, .015, .013]);
  mat('rug', [.46, .35, .23]);
  mat('drape', [.56, .43, .28]);
  mat('linen', [.84, .79, .70]);
  mat('throw', [.56, .45, .33]);
  mat('mirror', [.45, .45, .45]);
  mat('screen', [.006, .006, .008]);
  mat('shade', [.70, .60, .40], [1.25, .93, .50]);
  mat('cove', [.80, .70, .50], [6.5, 4.3, 1.85]);
  mat('downlight', [.9, .8, .6], [26, 20, 12]);
  mat('daylight', [.85, .85, .85], [4.2, 4.15, 4.1]);
  mat('sheer', [.80, .78, .74], [.55, .53, .49]);
  mat('wood', [.74, .63, .44]);
  mat('dark', [.045, .032, .026]);
  mat('bulb', [.9, .8, .6], [34, 22, 10]);
  mat('crystal', [.82, .74, .56], [.45, .33, .16]);
  mat('glass', [.82, .78, .68], [2.6, 2.0, 1.15]);
  mat('velvet', [.058, .088, .175]);

  /* wall frames when standing: local (u,y,d) -> origin + U*u + y + N*d */
  var WALLS = {
    A: { len: 192, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },
    B: { len: 156, o: [192, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },
    C: { len: 192, o: [192, 0, 156], U: [-1, 0, 0], N: [0, 0, -1] },
    D: { len: 156, o: [0, 0, 156], U: [0, 0, -1], N: [1, 0, 0] }
  };

  /* `other` is a room from another file (room-b01.js); without it, the bedroom on sheet B-02 */
  function build(wantJitter, other) {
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
    function rbox(x0, y0, z0, x1, y1, z1, r, m, step) {
      var lo = [x0, y0, z0], hi = [x1, y1, z1];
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
          surf(ticks(u), ticks(v), function (s, t) { var p = onBox(s, t), c = core(p), n = nrm(s, t); return add(c, mul(n, r)); }, m, { n: nrm });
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

    /* ---------------- walls ---------------- */
    var SECTION_A = [[0, 0], [0, .3], [.22, .42], [.42, .62], [.52, .68], [.74, .84], [1, .9], [1.26, .84], [1.48, .68], [1.58, .62], [1.78, .42], [2, .3], [2, 0]];
    var SMALL = [[0, 0], [0, .25], [.3, .55], [.8, .6], [1.1, .3], [1.1, 0]];
    var BEAD = [[0, 0], [.1, .4], [.45, .55], [.8, .4], [.9, 0]];

    function panel(x0, y0, x1, y1) {                        // the sheet's panel: two 2" mouldings, 5" apart
      run(rect(x0, y0, x1, y1), SECTION_A, M.gold);
      run(rect(x0 + 5, y0 + 5, x1 - 5, y1 - 5), SECTION_A, M.gold);
    }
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

    if (other) {
      other.make({ M: M, group: group, surf: surf, plane: plane, box: box, rbox: rbox, lathe: lathe, tube: tube, run: run, rect: rect,
        along: along, range: range, lerp: lerp, within: within, frameOf: frameOf, spline: spline, leg: leg, drawer: drawer,
        nightstand: nightstand, SECTION_A: SECTION_A, SMALL: SMALL });
      return finish();
    }

    function leaf(cu, y0, h, w, d0, lean) {
      surf(range(8), range(10), function (s, t) {
        var a = s * 2 - 1, wide = w * (Math.sin(PI * Math.min(.96, t * .82 + .12))) * (1 + .14 * Math.sin(t * PI * 5));
        var curl = t > .7 ? Math.pow((t - .7) / .3, 2) : 0;
        return [cu + a * wide, y0 + h * t - curl * h * .16, d0 + lean * t + curl * 1.25 + .5 * (1 - a * a) - .18 * Math.abs(Math.sin(a * PI * 2))];
      }, M.gold, { out: function () { return [0, 0, 1]; } });
    }
    function volute(cu, cy, d, r, turns, dir, thick) {
      tube(function (s) {
        var th = dir * s * turns * 2 * PI + PI / 2, rr = r * (1 - .72 * s);
        return [cu + rr * Math.cos(th), cy + rr * Math.sin(th), d + s * .5];
      }, function (s) { return (thick || .45) * (1 - .45 * s); }, 40, 8, M.gold);
    }
    function pilaster(u) {
      var c = u + 6;
      slab(u, 0, u + 12, 4, 2.8, M.trim, .4); slab(u + .6, 4, u + 11.4, 5.4, 2.5, M.gold, .6); slab(u + 1, 5.4, u + 11, 8, 2.1, M.trim, .9);
      /* fluted shaft */
      surf(range(72), [8, 14, 24, 40, 56, 72, 88, 98, 103, 106, 108], function (s, y) {
        var uu = u + 1.5 + 9 * s, k = (s * 9 - .75) / 1.5, d = 1.4;
        if (k > 0 && k < 5 && y > 11 && y < 105) { var f = k - Math.floor(k) - .5; if (Math.abs(f) < .38) d -= .62 * Math.sqrt(1 - Math.pow(f / .38, 2)); }
        return [uu, y, d];
      }, M.trim, { out: function () { return [0, 0, 1]; } });
      box(u + 1.5, 8, 0, u + 10.5, 108, 1.4, M.trim, 8, 'zZyY');
      slab(u + 1, 108, u + 11, 109.6, 2.1, M.gold, .6);
      /* capital: bell, two tiers of leaves, volutes, abacus */
      surf(range(14), range(8), function (s, t) {
        var th = PI * (1 - s), r = 3.9 + 1.5 * t * t;
        return [c + r * Math.cos(th), 109.6 + 11 * t, .4 + .55 * r * Math.sin(th)];
      }, M.gold, { out: function (p) { return [p[0] - c, 0, p[2]]; } });
      [-4, -1.35, 1.35, 4].forEach(function (o) { leaf(c + o, 109.6, 6.4, 1.55, 2.0 + (4 - Math.abs(o)) * .22, .5); });
      [-2.7, 0, 2.7].forEach(function (o) { leaf(c + o, 113, 6.8, 1.45, 1.9 + (2.7 - Math.abs(o)) * .2, .75); });
      volute(c - 3.9, 118.4, 3.1, 2.1, 1.6, 1, .55); volute(c + 3.9, 118.4, 3.1, 2.1, 1.6, -1, .55);
      volute(c - 1.1, 118.8, 3.0, .95, 1.4, -1, .3); volute(c + 1.1, 118.8, 3.0, .95, 1.4, 1, .3);
      slab(u + .5, 120.6, u + 11.5, 121.8, 3.9, M.gold, .5); slab(u, 121.8, u + 12, 124, 3.7, M.gold, .35);
    }
    function door(x0, x1, top, leaf0, leaf1, leafTop, p0, p1, cx) {
      var arch = [[0, 0], [0, .8], [.5, 1.35], [1, 1.6], [1.8, 1.2], [2.2, .9], [2.7, .75], [3, .45], [3, 0]];
      run([[x1, 0], [x1, top], [x0, top], [x0, 0]], arch, M.trim, 0, true);
      plane([leaf0, 0, .4], [leaf1 - leaf0, 0, 0], [0, leafTop, 0], M.trim, 4);
      run(rect(p0, 13, p1, 36), SMALL, M.trim, .4);
      run(rect(p0, 59, p1, 87), SMALL, M.trim, .4);
      var rings = [[10.8, .4], [10.5, 1.05], [9.8, 1.25], [9.1, .95], [8.8, .4]];
      for (var k = 0; k < rings.length - 1; k++) (function (a, b) {
        surf(range(56), [0, 1], function (s, t) {
          var r = lerp(a[0], b[0], t), th = s * 2 * PI;
          return [cx + r * Math.cos(th), 47.5 + r * Math.sin(th), lerp(a[1], b[1], t)];
        }, M.trim, { out: function () { return [0, 0, 1]; } });
      })(rings[k], rings[k + 1]);
      /* handle: back plate and lever */
      rbox(leaf0 + 2, 40, .4, leaf0 + 4, 52, 1.1, .4, M.gold, 4);
      tube(function (s) { return [leaf0 + 3 + 4.2 * s, 47 + .5 * Math.sin(s * PI * 1.5), 2.1 - (s < .12 ? (0.12 - s) * 9 : 0)]; }, .45, 12, 8, M.gold);
    }

    var DETAIL = {
      A: function () { panel(6, 10, 45, 118); panel(51, 10, 135, 118); panel(141, 10, 180, 118); pilaster(180); },
      B: function () {
        pilaster(0); pilaster(144);
        panel(12, 10, 42, 118); panel(114, 10, 144, 118); panel(48, 102, 108, 118); panel(48, 10, 108, 30);
        run(rect(48, 36, 108, 96), [[0, 0], [0, 1.6], [2.2, 1.6], [3, .6], [3, 0]], M.trim);
      },
      C: function () {
        pilaster(0);
        panel(12, 10, 61, 118);
        panel(67, 102, 101, 118); panel(153, 102, 186, 118);
        door(67, 101, 96, 70, 98, 93, 73.5, 94.5, 84);
        door(153, 192, 96, 157.5, 188, 91.5, 162, 183.5, 172.7);
        run(rect(107, 10, 147, 118), SECTION_A, M.gold);
        plane([113, 16, .35], [28, 0, 0], [0, 95, 0], M.mirror, 6);
        run([[118, 15], [136, 15], [136, 21], [142, 21], [142, 107], [136, 107], [136, 113], [118, 113],
             [118, 107], [112, 107], [112, 21], [118, 21]], SECTION_A, M.gold);
        slab(120.5, 17, 121.5, 111, .85, M.gold, .4); slab(132.5, 17, 133.5, 111, .85, M.gold, .4);
        [28.5, 31.5, 95.8, 98.8].forEach(function (y) { slab(114, y - .35, 140, y + .35, .8, M.gold, .3); });
      },
      D: function () { panel(6, 10, 42, 118); panel(48, 10, 108, 118); panel(114, 10, 150, 118); }
    };
    var SKIRT = { A: [[0, 180]], B: [[12, 144]], C: [[12, 67], [101, 153]], D: [[0, 156]] };
    var CROWN = [[122, 0], [122.3, .8], [123.4, 1.1], [124, 1], [126, 1.1], [126.3, 2], [127.4, 2.3], [128.6, 3], [129.6, 4.4], [130.2, 4.6], [131, 5.4], [132, 5.5]];

    Object.keys(WALLS).forEach(function (k) {
      var L = WALLS[k].len;
      group('wall' + k);
      plane([0, 0, 0], [L, 0, 0], [0, H, 0], M.paint, 3);
      SKIRT[k].forEach(function (s) { box(s[0], 0, 0, s[1], 4, .9, M.trim, 4, 'zy'); along(s[0], s[1], [[4, .9], [4.4, 1.2], [4.9, .8], [5.1, 0]], M.trim, 4); });
      along(0, L, CROWN, M.trim, 3.5);
      for (var u = 3; u < L - 2; u += 3.2) box(u, 124.4, 1, u + 1.7, 125.9, 2.2, M.trim, 4, 'zy');
      DETAIL[k]();
    });

    /* ---------------- floor ---------------- */
    group('floor');
    var flat = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    flat(6, 6, 186, 150, 0, M.marble, 2.4);
    flat(0, 0, 192, 6, 0, M.black, 3); flat(0, 150, 192, 156, 0, M.black, 3);
    flat(0, 6, 6, 150, 0, M.black, 3); flat(186, 6, 192, 150, 0, M.black, 3);

    /* ---------------- furniture ---------------- */
    group('furn');

    /* rug: 8 ft across, centred on the bed, its long side running with the bed and past the foot */
    var RUG = [37, 22, 133, 144];
    plane([RUG[0], .55, RUG[3]], [RUG[2] - RUG[0], 0, 0], [0, 0, RUG[1] - RUG[3]], M.rug, 2.6, function (s, t) { return [s, 1 - t]; });
    box(RUG[0], 0, RUG[1], RUG[2], .55, RUG[3], M.rug, 6, 'yY');

    function leg(x, z, top, dx, dz, r) {          // cabriole leg
      tube(function (s) {
        var y = top * (1 - s), bow = Math.sin(s * PI * 1.35) * 1.5 - (s > .8 ? -(s - .8) * 5 : 0);
        return [x + dx * bow, y + .25, z + dz * bow];
      }, function (s) { return r * (1 - .62 * Math.sin(Math.min(1, s * 1.08) * PI * .5) + (s > .9 ? (s - .9) * 3.2 : 0)); }, 24, 10, M.wood);
    }
    /* drawer front drawn on a vertical face; fr maps (u,y,d) */
    function drawer(u0, y0, u1, y1) {
      run(rect(u0, y0, u1, y1), BEAD, M.wood, 0);
      plane([u0 + .9, y0 + .9, .25], [u1 - u0 - 1.8, 0, 0], [0, y1 - y0 - 1.8, 0], M.wood, 3);
      var c = (u0 + u1) / 2, y = (y0 + y1) / 2;
      tube(function (s) { return [c - 2.2 + 4.4 * s, y - 1.1 * Math.sin(s * PI), .6 + .8 * Math.sin(s * PI)]; }, .34, 16, 7, M.gold);
      [-2.2, 2.2].forEach(function (o) { rbox(c + o - .55, y - .55, .2, c + o + .55, y + .55, .9, .4, M.gold, 3); });
    }
    function nightstand(cx) {
      var x0 = cx - 13, x1 = cx + 13;
      rbox(x0, 8, 1, x1, 23.6, 15.6, 1, M.wood, 4);
      rbox(x0 - 1.2, 23.4, .6, x1 + 1.2, 25.4, 17, .8, M.trim, 4);
      within(frameOf([x0 + 1.5, 9, 15.65], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { drawer(0, 7.4, 23, 13.8); drawer(0, 0, 23, 6.6); });
      [[x0 - .05, -1], [x1 + .05, 1]].forEach(function (side) {
        within(frameOf([side[0], 10, side[1] < 0 ? 3 : 13.6], [0, 0, side[1] < 0 ? 1 : -1], [0, 1, 0], [side[1], 0, 0]), function () { run(rect(0, 0, 10.6, 11.4), BEAD, M.gold, 0); });
      });
      [[x0 + 1.8, 2.8, -.7, -.7], [x1 - 1.8, 2.8, .7, -.7], [x0 + 1.8, 13.8, -.7, .7], [x1 - 1.8, 13.8, .7, .7]].forEach(function (l) { leg(l[0], l[1], 9, l[2], l[3], 1.7); });
    }
    function lamp(cx, cz) {
      lathe(cx, cz, [[0, 25.4], [4.6, 25.5], [4.4, 26.6], [2.4, 27.2], [1.6, 28.4], [2.2, 29.2]], 28, M.gold);
      lathe(cx, cz, [[2.2, 29.2], [3.9, 30.6], [4.7, 33], [4.2, 35.4], [2.4, 36.8]], 30, M.crystal, { wave: function (th) { return 1 + .018 * Math.sin(th * 16); }, step: 1 });
      lathe(cx, cz, [[2.4, 36.8], [2.9, 37.6], [1.3, 38.2], [.55, 39], [.55, 42]], 20, M.gold);
      lathe(cx, cz, [[10, 39.6], [4.8, 50.4]], 192, M.shade, { wave: function (th) { return 1 + .028 * Math.cos(th * 48); }, step: 2.2 });
      lathe(cx, cz, [[10.2, 39.4], [10.2, 40]], 64, M.gold); lathe(cx, cz, [[5, 50.2], [5, 50.7]], 48, M.gold);
      lathe(cx, cz, [[0, 42.5], [1.2, 43], [1.6, 44.4], [1.1, 45.8], [0, 46.2]], 12, M.bulb);
    }
    [40.5, 146].forEach(function (cx) { nightstand(cx); lamp(cx, 9); });

    /* bed: head against wall A, foot toward the doors */
    rbox(49, 5, 3, 121, 15, 87, 1.6, M.wood, 5);
    [[52, 6], [118, 6], [52, 84], [118, 84]].forEach(function (p) { lathe(p[0], p[1], [[1.2, 0], [2.3, 1.2], [1.7, 2.6], [2.8, 5.2]], 14, M.gold); });
    rbox(50, 14, 3, 120, 24, 86, 3.4, M.linen, 5);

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
    /* duvet: cross-section in x,y swept toward the foot, falling over the end */
    var cross2 = spline([[0, 45.6, 5], [.09, 46.6, 14], [.17, 47.6, 22.5], [.23, 51, 26.6], [.34, 63, 27.8], [.5, 85, 27.4], [.66, 107, 27.8], [.77, 119, 26.6], [.83, 122.4, 22.5], [.91, 123.4, 14], [1, 124.4, 6]]);
    function bedcloth(S, z0, z1, lift, m, hang, rumple) {
      var Z = [0]; var n = 44; for (var i = 1; i <= n; i++) Z.push(i / n);
      surf(S, Z, function (s, t) {
        var q = cross2(s), x = q[0], y = q[1], z = lerp(z0, z1, t);
        var side = Math.max(0, 1 - (y - 6) / 19);                 // how far down the hanging edge
        x += (s < .5 ? -1 : 1) * (side * (1.5 + .95 * Math.sin(z * .27 + Math.sin(z * .11) * 2.6) + .45 * Math.sin(z * .63 + 1.3)) + lift * side);
        y += (1 - side) * rumple * wr(x, z) + lift * (1 - side * .6);
        if (hang !== undefined && s < .24) y += hang * (1 - s / .24) * (.6 + .4 * Math.sin(z * .33));
        var end = Math.max(0, (z - 86) / 5);                      // roll down over the foot
        if (end > 0) { var drop = end * end; y = lerp(y, Math.min(y, 8 + lift + .7 * Math.sin(x * .27)), Math.min(1, drop)); z += lift * end + .3 * end * Math.sin(x * .38); }
        return [x, y, z];
      }, m, { out: function (p) { return [(p[0] - 85) * (p[1] < 24 ? 1 : .05), p[1] < 24 ? .2 : 1, p[2] > 84 ? 1 : 0]; } });
    }
    var fine = range(64);
    bedcloth(fine, 24, 91, 0, M.linen, undefined, .55);
    bedcloth(range(40).map(function (s) { return s * .78; }), 59, 80, .95, M.throw, 7, .5);
    /* turned-down sheet edge */
    tube(function (s) { var q = cross2(.2 + .6 * s); return [q[0], q[1] + .9 + .35 * wr(q[0], 24), 24.2]; }, function () { return 1.15; }, 40, 10, M.linen);

    function pillow(cx, cy, cz, a, b, c, tilt, m, turn) {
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
      surf(range(48), range(20), f, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
    }
    pillow(68.5, 36.5, 9, 17, 11, 4.6, .3, M.linen, .03);
    pillow(101.5, 36.5, 9, 17, 11, 4.6, .3, M.linen, -.03);
    pillow(68, 32.5, 17, 15, 8.6, 4.4, .42, M.linen, -.05);
    pillow(101, 32.5, 17.5, 15, 8.6, 4.4, .42, M.linen, .06);
    pillow(82, 30.5, 25, 10, 6.4, 3.4, .5, M.throw, .08);

    /* carved headboard */
    var crest = function (x) {
      var s = (x - 85) / 42;
      return 47 + 12.5 * Math.exp(-s * s * 7) + 3.2 * Math.exp(-Math.pow((Math.abs(s) - .74) * 6, 2)) - 2.2 * Math.pow(Math.abs(s), 6);
    };
    surf(range(84), [0, .2, .4, .55, .7, .8, .88, .94, 1], function (s, t) { var x = 43 + 84 * s; return [x, lerp(8, crest(x), t), 3.2]; }, M.wood, { n: function () { return [0, 0, 1]; } });
    surf(range(84), [0, 1], function (s, t) { var x = 43 + 84 * s; return [x, crest(x), 3.2 * t]; }, M.wood, { out: function () { return [0, 1, 0]; } });
    surf(range(40), range(10), function (s, t) {
      var x = 50 + 70 * s, top = crest(x) - 9, a = s * 2 - 1;
      return [x, lerp(16, top, t), 3.4 + 1.7 * Math.sin(PI * Math.min(1, t * .9 + .05)) * Math.pow(Math.max(0, 1 - Math.pow(a, 8)), .5)];
    }, M.linen, { out: function () { return [0, 0, 1]; } });
    tube(function (s) { var x = 43.5 + 83 * s; return [x, crest(x) - .8, 3.6]; }, 1.25, 150, 10, M.wood);
    tube(function (s) { var x = 47 + 76 * s; return [x, crest(x) - 4.4 - .7 * Math.sin(s * PI * 10), 3.9]; }, .5, 160, 8, M.wood);
    [43.8, 126.2].forEach(function (x) { tube(function (s) { return [x, 8 + (crest(x) - 8.5) * s, 3.4]; }, 1.5, 24, 10, M.wood); });
    function curl(cx, cy, r, turns, dir, start, thick) {
      tube(function (s) { var th = start + dir * s * turns * 2 * PI, rr = r * (1 - .75 * s); return [cx + rr * Math.cos(th), cy + rr * Math.sin(th), 4 + s * .9]; },
        function (s) { return thick * (1 - .5 * s); }, 44, 8, M.wood);
    }
    [-1, 1].forEach(function (k) {
      curl(85 + k * 7.5, 54.5, 4.6, 1.5, -k, k > 0 ? PI : 0, 1.05);
      curl(85 + k * 15, 49.5, 3.4, 1.4, k, PI / 2, .8);
      curl(85 + k * 25, 47, 2.8, 1.4, -k, PI / 2, .7);
      curl(85 + k * 31, 49.2, 3.6, 1.5, -k, k > 0 ? PI : 0, .85);
      curl(85 + k * 39, 47.4, 2.4, 1.3, k, PI / 2, .65);
    });
    within(frameOf([0, 0, 3.4], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
      for (var i = 0; i < 7; i++) {                          // shell at the crown
        var th = PI * (.12 + .126 * i);
        (function (th) {
          tube(function (s) { return [85 + Math.cos(th) * s * 6, 53.5 + Math.sin(th) * s * 6.6, 1 + 1.2 * Math.sin(s * PI)]; }, function (s) { return .5 + .75 * Math.sin(s * PI * .85); }, 16, 8, M.wood);
        })(th);
      }
      rbox(83, 51.8, .4, 87, 55.8, 2.8, 1.8, M.wood, 2);
    });

    /* curtains, pelmet and sheer in front of the window */
    var innerL = spline([[0, 65], [12, 63], [34, 57], [50, 52.2], [57, 52.6], [70, 59.5], [86, 69], [98, 76], [109, 80]]);
    var outerL = spline([[0, 44.5], [34, 45.5], [52, 47], [64, 45], [109, 44]]);
    [1, -1].forEach(function (k) {
      var flip = function (z) { return k > 0 ? z : 156 - z; };
      var Y = []; for (var i = 0; i <= 64; i++) Y.push(i / 64);
      surf(range(84), Y, function (s, t) {
        var y = .3 + 107 * t, o = outerL(y)[0], inn = innerL(y)[0];
        var pinch = Math.exp(-Math.pow((y - 54) / 13, 2));
        var z = lerp(o, inn, s);
        var fold = Math.sin(s * 2 * PI * 6.5 + .9 * Math.sin(y * .045) + k) + .35 * Math.sin(s * 2 * PI * 13 + y * .07);
        var x = 185.2 - fold * (1.35 + .7 * (1 - pinch) * (y < 50 ? 1 : .45)) - 1.4 * pinch * Math.sin(PI * s);
        var sag = Math.exp(-Math.pow((y - 66) / 13, 2)) * 7.5 * s * (1 - s * .35);
        return [x, y - sag, flip(z)];
      }, M.drape, { out: function () { return [-1, 0, 0]; } });
      /* straight outer drop behind the tied curtain */
      surf(range(30), [0, .1, .25, .4, .55, .7, .85, 1], function (s, t) {
        return [188.6 - .9 * Math.sin(s * 2 * PI * 3.2), .3 + 104 * t, flip(43.5 + 15 * s)];
      }, M.drape, { out: function () { return [-1, 0, 0]; } });
      var tz = flip(49.5);
      tube(function (s) { var th = PI * (.5 + s); return [184.6 + 3.6 * Math.cos(th), 54.5 - 1.4 * Math.sin(s * PI), tz + 4.6 * Math.sin(th)]; }, .85, 28, 10, M.gold);
      tube(function (s) { return [180.8 + .2 * s, 53.5 - 8 * s, tz + k * s]; }, .28, 8, 6, M.gold);
      lathe(180.9, tz + k, [[0, 46.6], [1, 46], [.8, 44.8], [1.5, 41], [0, 40.8]], 14, M.gold);
    });
    var SH = range(96);
    var sheerAt = function (s, y) { return [188.9 - .55 * Math.sin(s * 2 * PI * 15) - .2 * Math.sin(s * 2 * PI * 37), y, 53 + 50 * s]; };
    surf(SH, range(14), function (s, t) { return sheerAt(s, 34 + 74 * t); }, M.daylight, { out: function () { return [-1, 0, 0]; } });
    surf(SH, range(8), function (s, t) { return sheerAt(s, .3 + 33.7 * t); }, M.sheer, { out: function () { return [-1, 0, 0]; } });
    /* pelmet with its arched, scalloped edge */
    var skirt = function (z) { var s = (z - 78) / 35.5; return 96 + 11.5 * Math.pow(Math.max(0, Math.cos(s * PI / 2)), 1.3) - 2.4 * Math.exp(-Math.pow(s * 9, 2)) - 1.5 * Math.exp(-Math.pow((Math.abs(s) - .78) * 10, 2)); };
    surf(range(72), [0, .25, .5, .75, 1], function (s, t) { var z = 42.5 + 71 * s; return [182.4, lerp(skirt(z), 112.5, t), z]; }, M.linen, { n: function () { return [-1, 0, 0]; } });
    [42.5, 113.5].forEach(function (z) { box(182.4, 96, Math.min(z, z + (z < 78 ? .2 : -.2)), 192, 112.5, Math.max(z, z + (z < 78 ? .2 : -.2)), M.linen, 5, 'yYX'); });
    tube(function (s) { var z = 42.5 + 71 * s; return [182.2, skirt(z) + .2, z]; }, .5, 120, 8, M.gold);
    tube(function (s) { var z = 42.5 + 71 * s; return [182.2, skirt(z) + 2.6, z]; }, .22, 90, 6, M.gold);
    rbox(180.4, 112.5, 40, 192, 114.6, 116, .7, M.trim, 5);
    rbox(181.4, 114.6, 41, 192, 116.4, 115, .8, M.trim, 5);
    rbox(179.4, 116.4, 39, 192, 118.4, 117, .6, M.trim, 5);

    /* dresser against wall C */
    rbox(150, 7.5, 141.5, 188, 25.6, 155, 1, M.wood, 4);
    rbox(148.6, 25.4, 140, 189.4, 27.6, 155.6, .8, M.trim, 4);
    within(frameOf([186.4, 8.8, 141.45], [-1, 0, 0], [0, 1, 0], [0, 0, -1]), function () {
      for (var c = 0; c < 3; c++) { var u = c * 11.8; drawer(u, 8.2, u + 11.2, 15.6); drawer(u, 0, u + 11.2, 7.6); }
    });
    [[152, 143.4, -.7, -.7], [186, 143.4, .7, -.7], [152, 153, -.7, .4], [186, 153, .7, .4]].forEach(function (l) { leg(l[0], l[1], 8.5, l[2], l[3], 1.7); });
    lathe(158, 148, [[0, 27.6], [2.6, 27.7], [3.1, 31], [3, 40.5], [2.5, 41.6], [2.2, 41.6]], 28, M.dark);
    lathe(171, 150, [[0, 27.6], [2, 27.7], [2.6, 33], [3.4, 44], [3.1, 46.5], [2.6, 46.5]], 28, M.gold, { wave: function (th) { return 1 + .05 * Math.sin(th * 11); }, step: 1.2 });
    rbox(160.5, 27.6, 144.5, 169, 29, 151, .3, M.linen, 3); rbox(161.3, 29, 145, 168.4, 30.3, 150.4, .3, M.dark, 3);
    lathe(164.5, 147.5, [[0, 30.3], [1.8, 30.6], [2.3, 32.6], [1.2, 34.6], [0, 34.8]], 18, M.crystal);

    /* television */
    rbox(132, 45, 153.4, 180, 70.5, 155.6, .5, M.screen, 6);

    /* ---------------- ceiling ---------------- */
    group('ceil');
    var down = function (y) { return frameOf([0, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); };   // (x, z, drop)
    var facingDown = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step); };
    var facingUp = function (x0, z0, x1, z1, y, m, step) { plane([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, step); };
    facingDown(0, 0, 192, 156, 132, M.trim, 3.2);
    /* dropped border with a hidden strip of light lifting the middle */
    var R = [38, 31, 154, 125], Y0 = 127.6, Y1 = 128.8;
    [[0, 0, 192, R[1]], [0, R[3], 192, 156], [0, R[1], R[0], R[3]], [R[2], R[1], 192, R[3]]].forEach(function (q) {
      facingDown(q[0], q[1], q[2], q[3], Y0, M.trim, 3.2);
    });
    within(down(Y1), function () {                           // lip round the opening
      run(rect(R[0] - 1.6, R[1] - 1.6, R[2] + 1.6, R[3] + 1.6), [[0, 1.2], [0, 1.9], [.8, 2.2], [1.6, 1.9], [1.6, 0]], M.trim, 0);
    });
    facingUp(R[0] - 4, R[1] - 4, R[2] + 4, R[1] - 1.6, Y1, M.cove, 6); facingUp(R[0] - 4, R[3] + 1.6, R[2] + 4, R[3] + 4, Y1, M.cove, 6);
    facingUp(R[0] - 4, R[1] - 1.6, R[0] - 1.6, R[3] + 1.6, Y1, M.cove, 6); facingUp(R[2] + 1.6, R[1] - 1.6, R[2] + 4, R[3] + 1.6, Y1, M.cove, 6);
    [[R[0], R[1], R[2], R[1], 0, 1], [R[2], R[3], R[0], R[3], 0, -1], [R[0], R[3], R[0], R[1], 1, 0], [R[2], R[1], R[2], R[3], -1, 0]].forEach(function (e) {
      surf(range(30), [0, 1], function (s, t) { return [lerp(e[0], e[2], s), Y1 + .1 + .75 * t, lerp(e[1], e[3], s)]; }, M.cove, { n: function () { return [e[4], 0, e[5]]; } });
    });
    within(down(Y0), function () {
      run(rect(11, 11, 181, 145), SMALL, M.trim, 0);
      run(rect(25, 22, 167, 134), SMALL, M.trim, 0);
    });
    within(down(132), function () {
      run(rect(44, 37, 148, 119), SMALL, M.trim, 0);
      run(rect(49, 42, 143, 114), BEAD, M.trim, 0);
    });
    /* round cove in the middle */
    var C0 = [96, 78];
    var ring = function (r0, r1, y, m, up) {
      surf(range(96), [0, .5, 1], function (s, t) { var th = s * 2 * PI, r = lerp(r0, r1, t); return [C0[0] + r * Math.cos(th), y, C0[1] + r * Math.sin(th)]; }, m,
        { n: function () { return [0, up ? 1 : -1, 0]; } });
    };
    var wallRing = function (r, y0, y1, m, k) {
      surf(range(96), [0, 1], function (s, t) { var th = s * 2 * PI; return [C0[0] + r * Math.cos(th), lerp(y0, y1, t), C0[1] + r * Math.sin(th)]; }, m,
        { n: function (s) { var th = s * 2 * PI; return [k * Math.cos(th), 0, k * Math.sin(th)]; } });
    };
    ring(26, 33, 129.4, M.trim, false); wallRing(33, 129.4, 132, M.trim, 1);
    ring(26.4, 29.5, 130.4, M.cove, true); wallRing(26, 129.4, 130.3, M.trim, 1); wallRing(25.95, 130.35, 131.1, M.cove, -1);
    tube(function (s) { var th = s * 2 * PI; return [C0[0] + 33.4 * Math.cos(th), 129.7, C0[1] + 33.4 * Math.sin(th)]; }, .7, 96, 8, M.trim);
    /* downlights */
    var DOWN = [[31, 17], [75, 17], [117, 17], [161, 17], [31, 139], [75, 139], [117, 139], [161, 139], [18, 55], [18, 101], [174, 55], [174, 101]];
    DOWN.forEach(function (p) {
      ring0(p[0], p[1], 0, 1.5, Y0 - .12, M.downlight); ring0(p[0], p[1], 1.5, 2.5, Y0 - .2, M.gold);
    });
    function ring0(cx, cz, r0, r1, y, m) {
      surf(range(20), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } });
    }
    /* ceiling fan with light cluster */
    lathe(96, 78, [[0, 132], [4, 131.8], [3.4, 129.4], [1, 128.6]], 24, M.gold);
    lathe(96, 78, [[.9, 128.8], [.9, 119]], 12, M.gold);
    lathe(96, 78, [[1, 119], [4.4, 118], [8.6, 116.2], [9.4, 114.8], [8.8, 113.6], [9.6, 112.6], [7, 111], [3.2, 110], [3.6, 108.8], [2, 108]], 40, M.gold);
    for (var b = 0; b < 5; b++) {
      var th = b / 5 * 2 * PI + .62, c = Math.cos(th), s = Math.sin(th);
      within(frameOf([96, 113, 78], [c, 0, s], [0, 1, 0], [-s, 0, c]), function () {
        rbox(8, -.25, -1, 14, .25, 1, .2, M.gold, 3);
        surf(range(14), range(6), function (u, v) { var x = 13 + 22 * u, w = 3 + 1.1 * Math.sin(u * PI * .7) - 2.2 * Math.pow(Math.max(0, u - .85) / .15, 2); return [x, .5 * (v - .5), (v * 2 - 1) * w]; }, M.trim, { out: function () { return [0, -1, 0]; } });
        surf(range(8), range(2), function (u, v) { return [17 + 14 * u, .5 * (v - .5) * .7 - .18, (v * 2 - 1) * 1.5]; }, M.gold, { out: function () { return [0, -1, 0]; } });
      });
    }
    for (var g = 0; g < 4; g++) {
      var a = g / 4 * 2 * PI + .3, gx = 96 + 6 * Math.cos(a), gz = 78 + 6 * Math.sin(a);
      tube(function (s) { return [lerp(96, gx, s), 108.5 + 1.6 * Math.sin(s * PI) - s * 1.4, lerp(78, gz, s)]; }, .4, 10, 6, M.gold);
      lathe(gx, gz, [[1.3, 107.2], [2.6, 105.8], [3.2, 103.6], [3.9, 101.8]], 20, M.glass, { wave: function (t) { return 1 + .06 * Math.sin(t * 8); }, step: 1.2 });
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

  var api = { build: build, MATS: MATS, M: M, WALLS: WALLS, H: H };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else host.RoomGeo = api;
})(this);
