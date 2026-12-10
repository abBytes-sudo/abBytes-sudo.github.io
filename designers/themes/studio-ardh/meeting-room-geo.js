/* Meeting room 2 as geometry. Used twice: by meeting-room.js in the browser and by
   meeting-room-tools/bake.js, which works out the light. Both must build the same list, so after
   any change here run:  node meeting-room-tools/bake.js
   Units are inches. x: 0 at the panelled wall, to the windows. y: up. z: 0 at the shelf wall.
   Sizes are estimates solved from three views of the room (meeting-room-tools/solve.js).
   The small modelling kit started as a copy of room-geo.js. */
(function (host) {
  'use strict';

  var PI = Math.PI;
  var W = 183.6, L = 243, H = 121.6;

  /* albedo and emission are linear light; group says which lamp an emitter belongs to */
  var MATS = [], M = {};
  var GROUPS = ['cove', 'strips', 'down', 'lamps', 'shelf', 'chand', 'sky'];
  function mat(name, albedo, opt) {
    opt = opt || {};
    M[name] = MATS.length;
    MATS.push({ name: name, albedo: albedo, group: opt.g || null, emit: opt.e || [0, 0, 0], ghost: !!opt.ghost, two: !!opt.two });
  }
  mat('floor', [.52, .43, .31]);
  mat('skirt', [.50, .41, .30]);
  mat('grey', [.150, .140, .134]);
  mat('groove', [.014, .013, .012]);
  mat('cream', [.74, .68, .57]);
  mat('ceilp', [.80, .74, .63]);
  mat('timber', [.115, .052, .026]);
  mat('strip', [.75, .68, .55], { g: 'strips', e: [1.5, 1.08, .62] });
  mat('raftedge', [.42, .27, .14]);
  mat('coveled', [.8, .7, .5], { g: 'cove', e: [8.5, 5.4, 2.55] });
  mat('downled', [.9, .8, .6], { g: 'down', e: [420, 300, 170] });
  mat('ring', [.55, .50, .40]);
  mat('slot', [.018, .016, .015]);
  mat('walnut', [.135, .062, .030]);
  mat('shelfled', [.8, .6, .4], { g: 'shelf', e: [9, 5.2, 2.2] });
  mat('gloss', [.010, .009, .008]);
  mat('matte', [.016, .015, .014]);
  mat('leather', [.84, .79, .72]);
  mat('quilt', [.058, .092, .148]);
  mat('piping', [.020, .012, .010]);
  mat('sbtop', [.030, .020, .014]);
  mat('flute', [.11, .085, .062]);
  mat('brass', [.40, .27, .11]);
  mat('stonec', [.60, .50, .35]);
  mat('stoned', [.040, .031, .023]);
  mat('glass', [.8, .8, .8], { ghost: true });
  mat('wax', [.80, .76, .66]);
  mat('shade', [.72, .58, .36], { g: 'lamps', e: [1.15, .76, .36], two: true });
  mat('lampbulb', [.9, .8, .6], { g: 'lamps', e: [190, 120, 52] });
  mat('crystal', [.62, .56, .45]);
  mat('leaf', [.047, .078, .020], { two: true });
  mat('stem', [.13, .10, .035]);
  mat('soil', [.030, .020, .012]);
  mat('art1', [.38, .26, .13]);
  mat('art2', [.36, .26, .15]);
  mat('book', [.74, .71, .64]);
  mat('objdark', [.032, .026, .021]);
  mat('objwarm', [.30, .18, .085]);
  mat('objpale', [.58, .49, .37]);
  mat('sprig', [.25, .33, .10]);
  mat('blind', [.68, .61, .49]);
  mat('sky', [.0, .0, .0], { g: 'sky', e: [2.3, 2.42, 2.65] });
  mat('exterior', [.10, .10, .11]);
  mat('chandm', [.46, .32, .13]);
  mat('petal', [.66, .54, .31]);
  mat('chandbulb', [.9, .8, .6], { g: 'chand', e: [210, 140, 66] });
  mat('metal', [.42, .40, .37]);
  mat('frame', [.018, .017, .016]);

  /* sizes shared with the viewer */
  var ROOM = {
    W: W, L: L, H: H,
    raft: { x0: 37.8, x1: 144.9, z0: 38.1, z1: 204.9, top: 126.6 },
    strips: { x: 91.35, z: [93.9, 149.2], w: 4.0 },
    down: { x: [63.8, 119.0], z: [66, 121.5, 177.5], r: 2.1 },
    table: { x0: 71.2, x1: 113.3, z0: 54.6, z1: 187.4, y: 30, dark: [96.5, 146.5] },
    blind: { x: 179.6, up: 103, mid: 52.7, down: 28, joints: [1.7, 61.7, 121.6, 181.7, 241.7] },
    window: { y0: 27.5, y1: 117.5, glass: 187.2, posts: [1.5, 49, 96.5, 146.5, 194, 241.5] },
    tile: { size: 25, x: 5, z: 1.5 }
  };

  /* ============ the kit ============ */
  function build(opts) {
    opts = opts || {};
    var wantSamples = !!opts.samples;
    var P = [], N = [], T = [], Mi = [], Lt = [], count = 0, groups = {}, order = [], cur = null, xf = null;
    var sP = [], sN = [], sJ = [], nS = 0;                       // light samples on vertices
    var charts = [];                                             // flat surfaces with their own light picture
    var shared = null;                                           // when set, every vertex names this one sample

    var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
    var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
    var mul = function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; };
    var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
    var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
    var len = function (a) { return Math.sqrt(dot(a, a)); };
    var norm = function (a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    var lerp = function (a, b, k) { return a + (b - a) * k; };
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    function range(n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; }

    function group(name) { if (!groups[name]) { groups[name] = []; order.push(name); } cur = groups[name]; }
    function within(frame, fn) {
      var was = xf;
      if (was) {                                                 // frames nest
        frame = { o: map(frame.o), X: mapDir(frame.X), Y: mapDir(frame.Y), Z: mapDir(frame.Z) };
      }
      xf = frame; fn(); xf = was;
    }
    function frame(o, X, Y, Z) { return { o: o, X: X, Y: Y, Z: Z }; }
    function turn(x, y, z, yaw) {                                // local z points (sin yaw, cos yaw)
      var c = Math.cos(yaw), s = Math.sin(yaw);
      return frame([x, y, z], [c, 0, -s], [0, 1, 0], [s, 0, c]);
    }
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

    /* one light sample shared by every vertex that names it */
    function probe(p, n, spread) {
      var q = map(p), m = norm(mapDir(n)), k = nS++;
      if (wantSamples) {
        sP.push(q[0], q[1], q[2]); sN.push(m[0], m[1], m[2]);
        var s = spread || .4, a = norm(cross(Math.abs(m[1]) < .9 ? [0, 1, 0] : [1, 0, 0], m)), b = cross(m, a);
        sJ.push(-a[0] * s, -a[1] * s, -a[2] * s, a[0] * s, a[1] * s, a[2] * s, -b[0] * s, -b[1] * s, -b[2] * s, b[0] * s, b[1] * s, b[2] * s);
      }
      return k;
    }

    /* The one primitive: a grid over (s,t). */
    function surf(S, Tt, f, m, opt) {
      opt = opt || {};
      var nu = S.length, nv = Tt.length, base = count, pts = [], i, j;
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) pts.push(map(f(S[i], Tt[j])));
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
        var s = S[i], t = Tt[j], n;
        if (opt.n) n = mapDir(opt.n(s, t));
        else {
          var e = 1e-3, s2 = s, t2 = t;
          if (i === 0) s2 = lerp(S[0], S[1], .02); if (i === nu - 1) s2 = lerp(S[nu - 1], S[nu - 2], .02);
          if (j === 0) t2 = lerp(Tt[0], Tt[1], .02); if (j === nv - 1) t2 = lerp(Tt[nv - 1], Tt[nv - 2], .02);
          var du = sub(f(s2 + e, t2), f(s2 - e, t2)), dv = sub(f(s2, t2 + e), f(s2, t2 - e));
          n = mapDir(cross(du, dv));
          /* a profile that steps from point to point has no slope between them: use the neighbours */
          if (!(len(n) > 1e-10)) {
            var iu = pts[j * nu + Math.max(0, i - 1)], iv = pts[j * nu + Math.min(nu - 1, i + 1)];
            var ju = pts[Math.max(0, j - 1) * nu + i], jv = pts[Math.min(nv - 1, j + 1) * nu + i];
            n = cross(sub(iv, iu), sub(jv, ju));
          }
          var ref = opt.out ? mapDir(opt.out(f(s2, t2), s2, t2)) : null;
          if (!(len(n) > 1e-10)) n = ref || [0, 1, 0];
          if (ref && dot(n, ref) < 0) n = mul(n, -1);
        }
        n = norm(n);
        var p = pts[j * nu + i];
        P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Mi.push(m);
        var uv = opt.uv ? opt.uv(s, t) : null;
        T.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
        if (shared !== null) Lt.push(shared, -1);
        else if (opt.probe !== undefined) Lt.push(opt.probe, -1);
        else if (opt.chart) { var cu = opt.chartAt(s, t); Lt.push(cu[0], cu[1]); opt.chart.verts.push(count); }
        else {
          Lt.push(nS, -1);
          if (wantSamples) {
            sP.push(p[0], p[1], p[2]); sN.push(n[0], n[1], n[2]);
            [i > 0 ? pts[j * nu + i - 1] : p, i < nu - 1 ? pts[j * nu + i + 1] : p,
             j > 0 ? pts[(j - 1) * nu + i] : p, j < nv - 1 ? pts[(j + 1) * nu + i] : p].forEach(function (q) {
              sJ.push((q[0] - p[0]) * .5, (q[1] - p[1]) * .5, (q[2] - p[2]) * .5);
            });
          }
          nS++;
        }
        count++;
      }
      for (j = 0; j < nv - 1; j++) for (i = 0; i < nu - 1; i++) {
        var a = base + j * nu + i, b = a + 1, c2 = a + nu + 1, d = a + nu;
        cur.push(a, b, c2, a, c2, d);
      }
    }

    /* a light picture for a flat rectangle: corner o, edges a and b, facing n, res texels per inch */
    function chart(o, a, b, n, res) {
      var c = { id: charts.length, o: map(o), a: mapDir(a), b: mapDir(b), n: norm(mapDir(n)), res: res,
                w: Math.max(2, Math.round(len(a) * res)), h: Math.max(2, Math.round(len(b) * res)), verts: [] };
      charts.push(c);
      return c;
    }
    /* flat rectangle lit from its own picture */
    function flat(o, a, b, n, m, res, uv) {
      var c = chart(o, a, b, n, res);
      surf([0, 1], [0, 1], function (s, t) { return [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t]; },
        m, { n: function () { return n; }, uv: uv, chart: c, chartAt: function (s, t) { return [s, t]; } });
      return c;
    }
    /* flat rectangle lit per vertex */
    function plane(o, a, b, n, m, step, uv) {
      surf(range(Math.max(1, Math.ceil(len(a) / step - 1e-6))), range(Math.max(1, Math.ceil(len(b) / step - 1e-6))),
        function (s, t) { return [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t]; },
        m, { n: function () { return n; }, uv: uv });
    }
    /* box with rounded edges */
    function rbox(x0, y0, z0, x1, y1, z1, r, m, step, skip) {
      var lo = [x0, y0, z0], hi = [x1, y1, z1];
      r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2);
      skip = skip || '';
      var soft = r > .34;                                        // only big radii need the extra row
      var ticks = function (k) {
        var a = lo[k], b = hi[k], Ln = b - a, list = soft ? [0, r * .3, r] : [0, r], n = Math.ceil((Ln - 2 * r) / (step || 8));
        for (var i = 1; i < n; i++) list.push(r + (Ln - 2 * r) * i / n);
        if (soft) list.push(Ln - r, Ln - r * .3, Ln); else list.push(Ln - r, Ln);
        return list.filter(function (v, i) { return !i || v - list[i - 1] > 1e-4; }).map(function (v) { return v / Ln; });
      };
      [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (ax) {
        var k = ax[0], u = ax[1], v = ax[2];
        [0, 1].forEach(function (side) {
          if (skip.indexOf((side ? 'XYZ' : 'xyz')[k]) >= 0) return;
          var onBox = function (s, t) { var p = [0, 0, 0]; p[k] = side ? hi[k] : lo[k]; p[u] = lerp(lo[u], hi[u], s); p[v] = lerp(lo[v], hi[v], t); return p; };
          var core = function (p) { return [0, 1, 2].map(function (i) { return clamp(p[i], lo[i] + r, hi[i] - r); }); };
          var nrm = function (s, t) {
            var p = onBox(s, t), d = sub(p, core(p));
            if (len(d) < 1e-6) { d = [0, 0, 0]; d[k] = side ? 1 : -1; }
            return norm(d);
          };
          surf(ticks(u), ticks(v), function (s, t) { return add(core(onBox(s, t)), mul(nrm(s, t), r)); }, m, { n: nrm });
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
          var n = Math.max(1, Math.ceil(l / (opt.step || 5)));
          var o = { n: function (s) { var th = s * 2 * PI; return [nr * Math.cos(th), ny, nr * Math.sin(th)]; } };
          if (opt.wave) o = { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } };
          if (opt.probe !== undefined) o.probe = opt.probe;
          if (opt.uv) o.uv = function (s, t) { return opt.uv(s, lerp(a[1], b[1], t)); };
          surf(range(seg), range(n), function (s, t) {
            var th = s * 2 * PI, r = lerp(a[0], b[0], t) * wave(th);
            return [cx + r * Math.cos(th), lerp(a[1], b[1], t), cz + r * Math.sin(th)];
          }, m, o);
        })(profile[k], profile[k + 1]);
      }
    }
    /* round (or squared-off) section swept along a path */
    function tube(path, radius, along, around, m, opt) {
      opt = opt || {};
      var frameAt = function (s) {
        var e = 1e-3, t = norm(sub(path(Math.min(1, s + e)), path(Math.max(0, s - e))));
        var up = Math.abs(t[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
        var a = norm(cross(t, up)), b = cross(a, t);
        return [a, b];
      };
      var nrm = function (s, v) {
        var f = frameAt(s), th = v * 2 * PI, c = Math.cos(th), sn = Math.sin(th);
        if (opt.square) { c = Math.sign(c) * Math.pow(Math.abs(c), opt.square); sn = Math.sign(sn) * Math.pow(Math.abs(sn), opt.square); }
        return add(mul(f[0], c), mul(f[1], sn));
      };
      var o = { n: function (s, v) { return norm(nrm(s, v)); } };
      if (opt.probe !== undefined) o.probe = opt.probe;
      if (opt.uv) o.uv = opt.uv;
      surf(Array.isArray(along) ? along : range(along), range(around),
        function (s, v) { return add(path(s), mul(nrm(s, v), typeof radius === 'function' ? radius(s) : radius)); }, m, o);
    }
    /* smooth curve through points */
    function spline(pts) {
      var n = pts.length - 1;
      return function (s) {
        var i = Math.min(n - 1, Math.max(0, Math.floor(s * n))), k = s * n - i;
        var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
        return p1.map(function (v, c) {
          var m1 = (p2[c] - p0[c]) / 2, m2 = (p3[c] - p1[c]) / 2, k2 = k * k, k3 = k2 * k;
          return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[c] + (k3 - k2) * m2;
        });
      };
    }
    /* monotone-enough piecewise curve y(x) from [x, y] pairs sorted by x */
    function curve(pairs) {
      return function (x) {
        if (x <= pairs[0][0]) return pairs[0][1];
        for (var i = 1; i < pairs.length; i++) if (x <= pairs[i][0]) {
          var a = pairs[i - 1], b = pairs[i], k = (x - a[0]) / (b[0] - a[0]);
          var pa = pairs[Math.max(0, i - 2)], pb = pairs[Math.min(pairs.length - 1, i + 1)];
          var m1 = (b[1] - pa[1]) / (b[0] - pa[0]) * (b[0] - a[0]), m2 = (pb[1] - a[1]) / (pb[0] - a[0]) * (b[0] - a[0]);
          var k2 = k * k, k3 = k2 * k;
          return (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * b[1] + (k3 - k2) * m2;
        }
        return pairs[pairs.length - 1][1];
      };
    }
    function ball(c, r, m, seg, opt) {
      opt = opt || {};
      var o = { n: function (s, t) { var th = s * 2 * PI, ph = (t - .5) * PI; return [Math.cos(ph) * Math.cos(th), Math.sin(ph), Math.cos(ph) * Math.sin(th)]; } };
      if (opt.probe !== undefined) o.probe = opt.probe;
      surf(range(seg || 8), range(Math.max(3, (seg || 8) >> 1)), function (s, t) {
        var th = s * 2 * PI, ph = (t - .5) * PI;
        return [c[0] + r * Math.cos(ph) * Math.cos(th), c[1] + r * Math.sin(ph), c[2] + r * Math.cos(ph) * Math.sin(th)];
      }, m, o);
    }
    function disc(c, r0, r1, n, m, seg, opt) {                    // flat ring facing n (n = +-y)
      opt = opt || {};
      var o = { n: function () { return n; } };
      if (opt.probe !== undefined) o.probe = opt.probe;
      surf(range(seg), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [c[0] + r * Math.cos(th), c[1], c[2] + r * Math.sin(th)]; }, m, o);
    }

    var rnd = (function () { var s = 12345; return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; })();

    var K = { forBake: wantSamples, group: group, within: within, frame: frame, turn: turn, surf: surf, flat: flat, plane: plane, chart: chart, probe: probe, rbox: rbox, lathe: lathe,
      tube: tube, spline: spline, curve: curve, ball: ball, disc: disc, range: range, lerp: lerp, clamp: clamp, rnd: rnd, norm: norm, sub: sub, add: add, mul: mul, cross: cross };

    /* The blinds move, so the viewer lights them itself: they all name sample 0 and the number
       of samples stays the same wherever they hang. `only: 'blind'` rebuilds just them. */
    var spare = probe([W - 6, 70, L / 2], [-1, 0, 0], 1);
    if (opts.only !== 'blind') { shell(K); ceiling(K); windows(K); table(K); chairs(K); sideboard(K); lamps(K); shelves(K); pictures(K); plants(K); chandelier(K); setting(K); }
    if (opts.blind !== undefined) { group('blind'); shared = spare; blinds(K, opts.blind); shared = null; }

    /* ---------------- pack the light pictures into one sheet ---------------- */
    var AW = 1024, pad = 2, sorted = charts.slice().sort(function (a, b) { return b.h - a.h || b.w - a.w; });
    var x = 0, y = 0, row = 0;
    sorted.forEach(function (c) {
      var w = c.w + 2 * pad, h = c.h + 2 * pad;
      if (x + w > AW) { x = 0; y += row; row = 0; }
      c.x = x + pad; c.y = y + pad; x += w; row = Math.max(row, h);
    });
    var AH = Math.ceil((y + row) / 16) * 16;
    charts.forEach(function (c) {
      c.verts.forEach(function (v) { Lt[v * 2] = c.x + Lt[v * 2] * c.w; Lt[v * 2 + 1] = c.y + Lt[v * 2 + 1] * c.h; });
    });

    var index = [], g = {};
    order.forEach(function (name) { g[name] = [index.length, groups[name].length]; for (var i = 0; i < groups[name].length; i++) index.push(groups[name][i]); });
    var mt = new Uint8Array(count); mt.set(Mi);
    return {
      count: count, pos: new Float32Array(P), nrm: new Float32Array(N), uv: new Float32Array(T), mat: mt, lit: new Float32Array(Lt),
      index: new Uint32Array(index), groups: g,
      samples: nS, sPos: wantSamples ? sP : null, sNrm: wantSamples ? sN : null, sJit: wantSamples ? sJ : null,
      atlas: { w: AW, h: AH, pad: pad, charts: charts }
    };
  }

  /* ================================================================ walls and floor */
  function shell(K) {
    var flat = K.flat, plane = K.plane, rbox = K.rbox, group = K.group, surf = K.surf, range = K.range, lerp = K.lerp;
    var uvXZ = function (x0, z0, w, d) { return function (s, t) { return [x0 + w * s, z0 + d * t]; }; };

    group('floor');
    var under = flat([0, 0, 0], [W, 0, 0], [0, 0, L], [0, 1, 0], M.floor, 2.6, uvXZ(0, 0, W, L));
    /* a little floor past the near wall, for the view that stands outside it: it borrows the
       light from inside, mirrored, because the bake has a closed room */
    surf([0, 1], [0, 1], function (s, t) { return [W * s, 0, L + 62 * t]; }, M.floor,
      { n: function () { return [0, 1, 0]; }, uv: uvXZ(0, L, W, 62), chart: under, chartAt: function (s, t) { return [s, 1 - 62 * t / L]; } });

    /* a rectangle of wall: axis 'x' or 'z', at that coordinate, from a..b along, y0..y1 */
    function wallRect(axis, at, a, b, y0, y1, inward, m, res) {
      if (b - a < .05 || y1 - y0 < .05) return;
      var o = axis === 'x' ? [at, y0, a] : [a, y0, at], e = axis === 'x' ? [0, 0, b - a] : [b - a, 0, 0];
      var n = axis === 'x' ? [inward, 0, 0] : [0, 0, inward];
      return flat(o, e, [0, y1 - y0, 0], n, m, res || .9, function (s, t) { return [a + (b - a) * s, y0 + (y1 - y0) * t]; });
    }
    /* thin dark shadow joint on a wall */
    function joint(axis, at, a, y0, y1, inward, w) {
      w = w || .38;
      var d = .04 * inward;
      if (axis === 'x') plane([at + d, y0, a - w / 2], [0, 0, w], [0, y1 - y0, 0], [inward, 0, 0], M.groove, 24);
      else plane([a - w / 2, y0, at + d], [w, 0, 0], [0, y1 - y0, 0], [0, 0, inward], M.groove, 24);
    }
    function hjoint(axis, at, a, b, y, inward, w) {
      w = w || .38;
      var d = .04 * inward;
      if (axis === 'x') plane([at + d, y - w / 2, a], [0, 0, b - a], [0, w, 0], [inward, 0, 0], M.groove, 16);
      else plane([a, y - w / 2, at + d], [b - a, 0, 0], [0, w, 0], [0, 0, inward], M.groove, 16);
    }

    /* ---- panelled wall, x = 0 ---- */
    group('wallA');
    var g0 = 22.8, g1 = 175.8, cols = 10, rows = 8, dx = (g1 - g0) / cols, dy = H / rows, face = 1.7;
    wallRect('x', 0, 0, g0, 4, H, 1, M.grey);
    wallRect('x', 0, g1, L, 4, H, 1, M.grey);
    [5.6, 9.4, 17.8, g0 - .15, g1 + .15, 181.3, 192.6, 196.3].forEach(function (z) { joint('x', 0, z, 4, H, 1); });
    /* flush door at the near end */
    var d0 = 208.5, d1 = 242.4, dh = 95.6;
    joint('x', 0, d0, 0, H, 1, .45); joint('x', 0, d1, 0, H, 1, .45);
    hjoint('x', 0, d0, d1, dh, 1, .45);
    var foot = wallRect('x', .02, d0 + .2, d1 - .2, .15, 4, 1, M.grey);
    /* a hair behind the door's foot, so that no slit shows round it from close by */
    surf([0, 1], [0, 1], function (s, t) { return [-.02, -.3 + 4.6 * t, d0 - .2 + (L - d0 + .2) * s]; }, M.grey,
      { n: function () { return [1, 0, 0]; }, chart: foot, chartAt: function (s, t) { return [.02 + .96 * s, .05 + .9 * t]; } });
    rbox(.05, 37.8, 209.8, 1.1, 39.5, 218.6, .45, M.metal, 4);
    K.ball([1.15, 38.65, 210.8], .45, M.metal, 8); K.ball([1.15, 38.65, 217.4], .45, M.metal, 8);
    /* the grid of squares: flat field with rounded mouldings on the lines */
    flat([face, 0, g0], [0, 0, g1 - g0], [0, H, 0], [1, 0, 0], M.cream, 1.5);
    flat([0, 0, g0], [face, 0, 0], [0, H, 0], [0, 0, -1], M.cream, 1);
    flat([0, 0, g1], [face, 0, 0], [0, H, 0], [0, 0, 1], M.cream, 1);
    var bw = 1.05, bh = .95;
    var bead = [[-bw, 0], [-bw * .92, bh * .55], [-bw * .6, bh * .9], [0, bh], [bw * .6, bh * .9], [bw * .92, bh * .55], [bw, 0]];
    function bar(along, fixed, a, b, vertical) {
      var n = Math.max(1, Math.ceil((b - a) / 7.6));
      surf(range(n), range(bead.length - 1), function (s, t) {
        var i = Math.round(t * (bead.length - 1)), p = bead[i], u = lerp(a, b, s);
        return vertical ? [face + p[1], u, fixed + p[0]] : [face + p[1], fixed + p[0], u];
      }, M.cream, { out: function (p) { return [1, vertical ? 0 : p[1] - fixed, vertical ? p[2] - fixed : 0]; } });
    }
    var i, j;
    for (i = 0; i <= cols; i++) bar(true, K.clamp(g0 + i * dx, g0 + bw, g1 - bw), .1, H - .05, true);
    for (j = 0; j <= rows; j++) {
      var yy = K.clamp(j * dy, bw, H - bw);
      for (i = 0; i < cols; i++) {
        /* each end runs into the upright it meets, so no open end of a moulding shows */
        var a = K.clamp(g0 + i * dx, g0 + bw, g1 - bw) + bw * .3, b = K.clamp(g0 + (i + 1) * dx, g0 + bw, g1 - bw) - bw * .3;
        bar(false, yy, a, b, false);
      }
    }
    /* marble skirting */
    skirting('x', 0, 0, g0, 1); skirting('x', 0, g1, d0, 1);
    function skirting(axis, at, a, b, inward) {
      var o = at + .45 * inward;
      var uv = function (s, t) { return [a + (b - a) * s, 4 * t]; };
      if (axis === 'x') { plane([o, 0, a], [0, 0, b - a], [0, 4, 0], [inward, 0, 0], M.skirt, 9, uv); plane([at, 4, a], [0, 0, b - a], [o - at, 0, 0], [0, 1, 0], M.skirt, 9, uv); }
      else { plane([a, 0, o], [b - a, 0, 0], [0, 4, 0], [0, 0, inward], M.skirt, 9, uv); plane([a, 4, at], [b - a, 0, 0], [0, 0, o - at], [0, 1, 0], M.skirt, 9, uv); }
    }

    /* the open ends of the skirting, lit like the floor beside them */
    function endCap(x0, z0, x1, z1, n) {
      surf([0, 1], [0, 1], function (s, t) { return [lerp(x0, x1, s), 4 * t, lerp(z0, z1, s)]; }, M.skirt,
        { n: function () { return n; }, uv: function (s, t) { return [.45 * s, 4 * t]; }, chart: under, chartAt: function () { return [K.clamp(x0 / W, .01, .99), K.clamp(z0 / L, .01, .99)]; } });
    }
    endCap(0, d0, .45, d0, [0, 0, 1]);

    /* ---- window wall dado, x = W ---- */
    group('wallW');
    wallRect('x', W, 0, L, 4, 23.6, -1, M.grey, 1.1);
    skirting('x', W, 0, L, -1);

    /* ---- shelf wall, z = 0, open where the niche is ---- */
    group('wallB');
    var nx0 = 2.8, nx1 = 55;
    wallRect('z', 0, 0, nx0, 4, H, 1, M.grey);
    wallRect('z', 0, nx1, W, 4, H, 1, M.grey);
    [61, 75.2, 84, 152.1, 157.6, 168.7, 172.4].forEach(function (x) { joint('z', 0, x, 4, H, 1); });
    skirting('z', 0, nx1, W, 1); skirting('z', 0, 0, nx0, 1);
    endCap(nx0, 0, nx0, .45, [1, 0, 0]); endCap(nx1, 0, nx1, .45, [-1, 0, 0]);

    /* ---- the other end, z = L, with its shallow recess ---- */
    group('wallD');
    var rx = 53.2, deep = 2.6;
    wallRect('z', L, rx, W, 4, H, -1, M.grey);
    var recess = wallRect('z', L + deep, 0, rx, 4, H, -1, M.grey);
    /* what closes the recess, seen only from inside the room: its end, its head and the skirting at its foot.
       Each borrows the light along one edge of the recess wall */
    function close(o, a, b, n, m, at) {
      surf([0, 1], [0, 1], function (s, t) { return [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t]; }, m,
        { n: function () { return n; }, uv: function (s, t) { return [s * (a[0] || a[2]), t * b[1]]; }, chart: recess, chartAt: at });
    }
    close([0, 0, L], [0, 0, deep], [0, H, 0], [1, 0, 0], M.grey, function (s, t) { return [.02, .01 + .98 * t]; });
    close([0, H, L], [rx, 0, 0], [0, 0, deep], [0, -1, 0], M.grey, function (s) { return [.01 + .98 * s, .98]; });
    close([0, 0, L + deep], [rx, 0, 0], [0, 4, 0], [0, 0, -1], M.skirt, function (s) { return [.01 + .98 * s, .02]; });
    close([rx, 0, L], [0, 0, deep], [0, 4, 0], [-1, 0, 0], M.skirt, function () { return [.98, .02]; });
    flat([rx, 4, L], [0, 0, deep], [0, H - 4, 0], [-1, 0, 0], M.grey, 1);
    plane([rx - 1.1, 5, L + deep - .1], [.7, 0, 0], [0, H - 7, 0], [0, 0, -1], M.shelfled, 12);
    [69, 72.4, 83.7, 89.2, 151.3, 153.6, 160.1, 163.9].forEach(function (x) { joint('z', L, x, 4, H, -1); });
    skirting('z', L, rx, W, -1);
    endCap(rx, L - .45, rx, L, [-1, 0, 0]);
  }

  /* ================================================================ ceiling */
  function ceiling(K) {
    var flat = K.flat, plane = K.plane, group = K.group;
    var e = 25, deep = 6.5, ty = 129, lip = 1.9;
    group('ceil');
    /* the lower ring, with its black air slot */
    var uv = null;
    flat([0, H, 0], [W, 0, 0], [0, 0, e], [0, -1, 0], M.ceilp, 1.1);
    flat([0, H, L - e], [W, 0, 0], [0, 0, e], [0, -1, 0], M.ceilp, 1.1);
    flat([0, H, e], [e, 0, 0], [0, 0, L - 2 * e], [0, -1, 0], M.ceilp, 1.1);
    flat([W - e, H, e], [e, 0, 0], [0, 0, L - 2 * e], [0, -1, 0], M.ceilp, 1.1);
    var s = 10.4, sw = 2.3;
    [[s, s, W - s, s + sw], [s, L - s - sw, W - s, L - s], [s, s + sw, s + sw, L - s - sw], [W - s - sw, s + sw, W - s, L - s - sw]].forEach(function (r) {
      plane([r[0], H - .04, r[1]], [r[2] - r[0], 0, 0], [0, 0, r[3] - r[1]], [0, -1, 0], M.slot, 12);
      [.42, .66].forEach(function (k) {                          // two thin vanes inside
        if (r[2] - r[0] > r[3] - r[1]) plane([r[0], H - .06, r[1] + sw * k], [r[2] - r[0], 0, 0], [0, 0, .16], [0, -1, 0], M.metal, 20);
        else plane([r[0] + sw * k, H - .06, r[1]], [.16, 0, 0], [0, 0, r[3] - r[1]], [0, -1, 0], M.metal, 20);
      });
    });
    /* upstand that hides the cove strip, then the tray above */
    flat([e, H, e], [W - 2 * e, 0, 0], [0, lip, 0], [0, 0, 1], M.ceilp, 1.6);
    flat([e, H, L - e], [W - 2 * e, 0, 0], [0, lip, 0], [0, 0, -1], M.ceilp, 1.6);
    flat([e, H, e], [0, 0, L - 2 * e], [0, lip, 0], [1, 0, 0], M.ceilp, 1.6);
    flat([W - e, H, e], [0, 0, L - 2 * e], [0, lip, 0], [-1, 0, 0], M.ceilp, 1.6);
    var i0 = e - deep, i1 = W - e + deep, k0 = e - deep, k1 = L - e + deep;
    flat([i0, ty, k0], [i1 - i0, 0, 0], [0, 0, k1 - k0], [0, -1, 0], M.ceilp, 1.1);
    flat([i0, H + .3, k0], [i1 - i0, 0, 0], [0, ty - H - .3, 0], [0, 0, 1], M.ceilp, 1.3);
    flat([i0, H + .3, k1], [i1 - i0, 0, 0], [0, ty - H - .3, 0], [0, 0, -1], M.ceilp, 1.3);
    flat([i0, H + .3, k0], [0, 0, k1 - k0], [0, ty - H - .3, 0], [1, 0, 0], M.ceilp, 1.3);
    flat([i1, H + .3, k0], [0, 0, k1 - k0], [0, ty - H - .3, 0], [-1, 0, 0], M.ceilp, 1.3);
    /* the strip itself, facing up, tucked behind the upstand */
    var a = e - 4.6, b = e - 1.2, y = H + .9;
    plane([a, y, a], [W - 2 * a, 0, 0], [0, 0, b - a], [0, 1, 0], M.coveled, 12);
    plane([a, y, L - b], [W - 2 * a, 0, 0], [0, 0, b - a], [0, 1, 0], M.coveled, 12);
    plane([a, y, b], [b - a, 0, 0], [0, 0, L - 2 * b], [0, 1, 0], M.coveled, 12);
    plane([W - b, y, b], [b - a, 0, 0], [0, 0, L - 2 * b], [0, 1, 0], M.coveled, 12);
    /* grille on the far face */
    var vx = 22, vy = 123.9;
    plane([vx, vy, i0 + .1], [25, 0, 0], [0, 4.6, 0], [0, 0, 1], M.slot, 8);
    for (var v = 0; v < 8; v++) K.rbox(vx + .3, vy + .25 + v * .54, i0 + .1, vx + 24.7, vy + .55 + v * .54, i0 + .45, .08, M.metal, 8, 'z');

    /* the hung timber raft */
    var R = ROOM.raft, sw2 = ROOM.strips.w / 2;
    var xs = [R.x0, ROOM.strips.x - sw2, ROOM.strips.x + sw2, R.x1];
    var zs = [R.z0, ROOM.strips.z[0] - sw2, ROOM.strips.z[0] + sw2, ROOM.strips.z[1] - sw2, ROOM.strips.z[1] + sw2, R.z1];
    for (var ix = 0; ix < 3; ix++) for (var iz = 0; iz < 5; iz++) {
      var lit = ix === 1 || iz % 2 === 1;
      var x0 = xs[ix], x1 = xs[ix + 1], z0 = zs[iz], z1 = zs[iz + 1];
      var uvW = (function (x0, x1, z0, z1) { return function (s, t) { return [x0 + (x1 - x0) * s, z0 + (z1 - z0) * t]; }; })(x0, x1, z0, z1);
      if (lit) K.plane([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], M.strip, 9);
      else flat([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], M.timber, 1, uvW);
    }
    var h = R.top - H;
    var edgeUV = function (len) { return function (s, t) { return [len * s, h * t]; }; };
    plane([R.x0, H, R.z0], [R.x1 - R.x0, 0, 0], [0, h, 0], [0, 0, -1], M.raftedge, 10, edgeUV(R.x1 - R.x0));
    plane([R.x0, H, R.z1], [R.x1 - R.x0, 0, 0], [0, h, 0], [0, 0, 1], M.raftedge, 10, edgeUV(R.x1 - R.x0));
    plane([R.x0, H, R.z0], [0, 0, R.z1 - R.z0], [0, h, 0], [-1, 0, 0], M.raftedge, 10, edgeUV(R.z1 - R.z0));
    plane([R.x1, H, R.z0], [0, 0, R.z1 - R.z0], [0, h, 0], [1, 0, 0], M.raftedge, 10, edgeUV(R.z1 - R.z0));
    /* downlights */
    var D = ROOM.down;
    D.x.forEach(function (x) {
      D.z.forEach(function (z) {
        K.disc([x, H - .12, z], D.r * .82, D.r * 1.2, [0, -1, 0], M.ring, 20);
        K.disc([x, H - .08, z], 0, D.r * .82, [0, -1, 0], M.downled, 20);
      });
    });
  }

  /* ================================================================ windows */
  function windows(K) {
    var rbox = K.rbox, plane = K.plane, flat = K.flat, group = K.group;
    var WN = ROOM.window, y0 = WN.y0, y1 = WN.y1, gx = WN.glass;
    group('wallW');
    /* sill, reveal and head */
    flat([W, 23.6, 0], [0, 0, L], [gx + 3 - W, 0, 0], [0, 1, 0], M.frame, .5);
    rbox(W - .5, 23.4, 0, W + 2.4, y0, L, .35, M.frame, 7);
    rbox(W - .2, y1, 0, W + 4.4, H, L, .3, M.frame, 10);
    plane([gx - 1.4, y0, 0], [0, 0, L], [1.4, 0, 0], [0, 1, 0], M.objpale, 14);
    WN.posts.forEach(function (z, i) {
      var end = i === 0 || i === WN.posts.length - 1;
      if (end) rbox(W, y0, z - 1.5, gx + .5, y1, z + 1.5, .3, M.frame, 8);
      else { rbox(W + .4, y0, z - 4.6, gx + .5, y1, z - 1.5, .3, M.frame, 8); rbox(W + 1.6, y0, z + 1.5, gx + .5, y1, z + 4.4, .3, M.frame, 8); }
    });
    [25.5, 72.7, 121.5, 170.2, 217.7].forEach(function (z) { rbox(gx - .9, y0, z - .55, gx + .5, y1, z + .55, .2, M.frame, 14); });
    rbox(gx - .9, y0, 1.5, gx + .5, y0 + 1.6, 241.5, .2, M.frame, 14);
    /* what is outside: a hazy sky, and the posts of the next structure */
    group('sky');
    /* wide enough to be there however sharply one looks out of a window; the number of pieces is fixed */
    function outer(o, a, b, n, m, na, nb, uv) {
      K.surf(K.range(na), K.range(nb), function (s, t) { return [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t]; }, m,
        { n: function () { return n; }, uv: uv });
    }
    outer([262, -70, -900], [0, 330, 0], [0, 0, 2000], [-1, 0, 0], M.sky, 9, 14, function (s, t) { return [t * 2000 - 900, s * 330 - 70]; });
    outer([W + 4, 150, -900], [78, 0, 0], [0, 0, 2000], [0, -1, 0], M.sky, 2, 7);
    outer([W + 4, 8, -900], [78, 0, 0], [0, 0, 2000], [0, 1, 0], M.exterior, 2, 7);
    [14, 68, 132, 188, 236].forEach(function (z, i) { rbox(214 + (i % 2) * 7, 8, z, 216.5 + (i % 2) * 7, 150, z + 2.6, .4, M.exterior, 30); });
  }

  /* Roman blinds. `bottom` is the height of the lower hem. Four of them side by side. */
  function blinds(K, bottom) {
    var B = ROOM.blind, surf = K.surf, curve = K.curve;
    var top = H - .1, raised = K.clamp((bottom - B.down) / (B.up - B.down), 0, 1);
    /* the folds gather above the hem: deeper and taller the higher the blind is drawn */
    var stack = Math.min(13 + raised * 5, top - bottom - 2), out = 2.3 + raised * 2.3;
    var prof = [[0, .05], [.4, .2]];                              // [height above hem, how far into the room]
    var f = stack - .4;
    prof = prof.concat([[f * .075, .95], [f * .17, .5], [f * .235, .12], [f * .31, 1.05], [f * .43, .62], [f * .50, .14], [f * .585, 1.15], [f * .72, .66], [f * .80, .18], [f * .88, .62], [f, .04]]);
    var depth = curve(prof);
    var heights = [], y;
    for (var i = 0; i <= 26; i++) heights.push(bottom + stack * i / 26);
    var rest = top - (bottom + stack), n = Math.max(1, Math.ceil(rest / 4));
    for (i = 1; i <= n; i++) heights.push(bottom + stack + rest * i / n);
    var tmax = heights.length - 1;
    for (var k = 0; k < B.joints.length - 1; k++) {
      var z0 = B.joints[k] + .12, z1 = B.joints[k + 1] - .12;
      (function (z0, z1) {
        var zs = [0, .012, .03, .06], j;
        for (j = 1; j < 8; j++) zs.push(.06 + .88 * j / 8);
        zs.push(.94, .97, .988, 1);
        surf(zs, K.range(tmax), function (s, t) {
          var idx = Math.min(tmax, Math.max(0, t * tmax)), a = Math.floor(idx), b = Math.min(tmax, a + 1);
          var h = heights[a] + (heights[b] - heights[a]) * (idx - a);
          var d = h - bottom < f ? depth(h - bottom) * out : 0;
          var edge = Math.min(s, 1 - s) * (z1 - z0);              // side hems roll forward a little
          var hem = edge < 1.7 ? .42 * Math.sin(PI * edge / 1.7) : 0;
          var sag = d * .30 * Math.sin(PI * s);                  // each fold hangs a little in the middle
          return [B.x - d - hem - sag, h - sag * .6, K.lerp(z0, z1, s)];
        }, M.blind, { out: function () { return [-1, 0, 0]; }, uv: function (s, t) {
          var idx = Math.min(tmax, Math.max(0, Math.round(t * tmax)));
          return [K.lerp(z0, z1, s), heights[idx] - bottom];
        } });
      })(z0, z1);
      /* the head rail, hem bar and bead chain */
      K.rbox(B.x - .4, top - 1.5, z0, B.x + 1.2, top, z1, .3, M.blind, 20);
      K.rbox(B.x - .55, bottom - .35, z0, B.x + .25, bottom + .45, z1, .3, M.blind, 20);
      [0, .55].forEach(function (dz) {
        var cz = z1 - 3 + dz;
        for (var c = 0; c < 26; c++) {
          var cy = bottom - 1 - c * .95 + (dz ? -1 : 0);
          if (cy > ROOM.window.y0 + 1) K.ball([B.x - .7, cy, cz], .27, M.metal, 4);
        }
      });
    }
  }

  /* ================================================================ table */
  function outline(x0, x1, z0, z1, r, bow) {
    /* rounded rectangle with gently bowed long sides, as a closed loop of points going round */
    var pts = [], i, n = 7;
    var zc = (z0 + z1) / 2, half = (z1 - z0) / 2;
    var wide = function (z) { return bow * (1 - Math.pow((z - zc) / half, 2)); };
    function arc(cx, cz, a0) { for (i = 0; i <= n; i++) { var a = a0 + i / n * PI / 2; var z = cz + r * Math.sin(a); var x = cx + r * Math.cos(a); pts.push([x + (Math.cos(a) > 0 ? 1 : -1) * wide(z) * Math.abs(Math.cos(a)), z, Math.cos(a), Math.sin(a)]); } }
    var side = function (x, sgn, za, zb) { var m = 12; for (var k = 1; k < m; k++) { var z = za + (zb - za) * k / m; pts.push([x + sgn * wide(z), z, sgn, 0]); } };
    arc(x1 - r, z1 - r, 0);
    var e = function (x0_, z_, x1_, nz) { for (var k = 1; k < 4; k++) pts.push([x0_ + (x1_ - x0_) * k / 4, z_, 0, nz]); };
    e(x1 - r, z1, x0 + r, 1);
    arc(x0 + r, z1 - r, PI / 2);
    side(x0, -1, z1 - r, z0 + r);
    arc(x0 + r, z0 + r, PI);
    e(x0 + r, z0, x1 - r, -1);
    arc(x1 - r, z0 + r, 3 * PI / 2);
    side(x1, 1, z0 + r, z1 - r);
    pts.push(pts[0]);
    return pts;
  }
  function slabLoop(K, loop, y0, y1, bev, mTop, mEdge, cx, cz, res) {
    /* a slab cut to `loop`, with a small bevel on both arrises */
    var n = loop.length - 1, surf = K.surf, range = K.range;
    var xs = loop.map(function (p) { return p[0]; }), zs = loop.map(function (p) { return p[1]; });
    var bx0 = Math.min.apply(null, xs), bx1 = Math.max.apply(null, xs), bz0 = Math.min.apply(null, zs), bz1 = Math.max.apply(null, zs);
    var c = K.chart([bx0, y1, bz0], [bx1 - bx0, 0, 0], [0, 0, bz1 - bz0], [0, 1, 0], res);
    var at = function (s) { return loop[Math.min(n, Math.max(0, Math.round(s * n)))]; };
    surf(range(n), [0, .5, 1], function (s, t) {
      var p = at(s), x = p[0] - p[2] * bev, z = p[1] - p[3] * bev;
      return [K.lerp(x, cx, t), y1, K.lerp(z, cz, t)];
    }, mTop, { n: function () { return [0, 1, 0]; }, uv: function (s, t) { var p = at(s); return [K.lerp(p[0] - p[2] * bev, cx, t), K.lerp(p[1] - p[3] * bev, cz, t)]; },
      chart: c, chartAt: function (s, t) { var p = at(s); return [(K.lerp(p[0] - p[2] * bev, cx, t) - bx0) / (bx1 - bx0), (K.lerp(p[1] - p[3] * bev, cz, t) - bz0) / (bz1 - bz0)]; } });
    var ring = [[bev, y1, 0, 1], [bev * .3, y1 - bev * .3, .7, .7], [0, y1 - bev, 1, 0], [0, y0 + bev, 1, 0], [bev * .5, y0, .5, -.86]];
    surf(range(n), range(ring.length - 1), function (s, t) {
      var p = at(s), q = ring[Math.round(t * (ring.length - 1))];
      return [p[0] - p[2] * q[0], q[1], p[1] - p[3] * q[0]];
    }, mEdge, { n: function (s, t) { var p = at(s), q = ring[Math.round(t * (ring.length - 1))]; return [p[2] * q[2], q[3], p[3] * q[2]]; },
      uv: function (s, t) { var p = at(s); return [p[0], p[1]]; } });
    surf(range(n), [0, 1], function (s, t) { var p = at(s); return t ? [cx, y0, cz] : [p[0] - p[2] * bev, y0, p[1] - p[3] * bev]; }, mEdge, { n: function () { return [0, -1, 0]; } });
  }

  function table(K) {
    var T = ROOM.table, group = K.group, surf = K.surf, range = K.range;
    group('furn');
    var cx = (T.x0 + T.x1) / 2, y0 = T.y - 1.35;
    /* two cream ends and the dark middle, each its own stone */
    var d0 = T.dark[0], d1 = T.dark[1];
    function end(z0, z1, toward) {
      var loop = outline(T.x0, T.x1, z0, z1, 6.5, 0);
      /* square off the corners that meet the middle */
      loop.forEach(function (p) {
        var inner = toward > 0 ? p[1] > z1 - 6.5 : p[1] < z0 + 6.5;
        if (inner) {
          var edge = toward > 0 ? z1 : z0;
          if (Math.abs(p[2]) > 1e-3) { p[0] = p[2] > 0 ? T.x1 : T.x0; if (Math.abs(p[3]) > .7) p[1] = edge; p[2] = p[2] > 0 ? 1 : -1; p[3] = Math.abs(p[3]) > .7 ? toward : 0; if (p[3]) p[2] = 0; }
        }
      });
      slabLoop(K, loop, y0, T.y, .32, M.stonec, M.stonec, cx, (z0 + z1) / 2, 2.4);
    }
    end(T.z0, d0, 1); end(d1, T.z1, -1);
    slabLoop(K, outline(T.x0 + .4, T.x1 - .4, d0 + .12, d1 - .12, .5, 0), y0 + .25, T.y - .1, .16, M.stoned, M.stoned, cx, (d0 + d1) / 2, 2.4);
    /* a brass reveal under the top */
    K.rbox(T.x0 + 3, y0 - .5, T.z0 + 4, T.x1 - 3, y0, T.z1 - 4, .15, M.brass, 14, 'Y');
    /* two U-shaped brass legs */
    [d0 + 2.5, d1 - 2.5].forEach(function (z) {
      var w = 11.8, r = 4.2, th = 1.5, dz = 2.9;
      var path = [], i, top = y0 - .45;
      path.push([-w, top, 0, -1]);
      path.push([-w, r + th / 2, 0, -1]);
      for (i = 1; i < 8; i++) { var a = PI + i / 8 * PI / 2; path.push([-w + r + r * Math.cos(a), th / 2 + r + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      path.push([-w + r, th / 2, 0, -1]); path.push([w - r, th / 2, 0, -1]);
      for (i = 1; i < 8; i++) { var b = 3 * PI / 2 + i / 8 * PI / 2; path.push([w - r + r * Math.cos(b), th / 2 + r + r * Math.sin(b), Math.cos(b), Math.sin(b)]); }
      path.push([w, r + th / 2, 1, 0]); path.push([w, top, 1, 0]);
      /* outward normals for the straight runs */
      path[0] = [-w, top, -1, 0]; path[1] = [-w, r + th / 2, -1, 0];
      var posts = 4.4;
      var n = path.length - 1;
      var wid = function (p) { return p[1] > th ? posts : posts; };
      [[1, 0], [-1, 0]].forEach(function (face) {                // outer and inner skins
        surf(range(n), [0, 1], function (s, t) {
          var p = path[Math.round(s * n)], k = face[0] * th / 2;
          return [cx + p[0] + p[2] * k * (p[2] || p[3] ? 1 : 0), p[1] + p[3] * k, z + (t - .5) * dz * 2 * .5 + 0];
        }, M.brass, { n: function (s) { var p = path[Math.round(s * n)]; return [p[2] * face[0], p[3] * face[0], 0]; } });
      });
      [-1, 1].forEach(function (side) {                          // the two edges
        surf(range(n), [0, 1], function (s, t) {
          var p = path[Math.round(s * n)], k = (t - .5) * th;
          return [cx + p[0] + p[2] * k, p[1] + p[3] * k, z + side * dz / 2];
        }, M.brass, { n: function () { return [0, 0, side]; } });
      });
    });
  }

  /* ================================================================ one chair, eight times */
  function chair(K) {
    var surf = K.surf, range = K.range, lerp = K.lerp, tube = K.tube, spline = K.spline, curve = K.curve, clamp = K.clamp;
    var base = 15.4, th = 1.05;                                   // bottom of the shell, half its thickness
    /* the plan of the shell: from the left arm, round the back, to the right arm */
    var half = [[9.5, 8.9], [9.9, 4.6], [10.0, .4], [9.75, -3.8], [9.0, -7.1], [7.1, -9.3], [3.8, -10.35], [0, -10.65]];
    var pts = half.map(function (p) { return [-p[0], p[1]]; }).concat(half.slice(0, -1).reverse());
    var plan = spline(pts);
    /* height of the top edge, by how far forward the point is */
    var topAt = curve([[-10.7, 36.6], [-10.2, 36.45], [-9.2, 35.7], [-8.2, 34.1], [-6.8, 31.2], [-5.2, 28.3], [-3.4, 26.5], [-1, 25.55], [2, 25.3], [5.2, 25.0], [7.1, 24.1], [8.2, 22.4], [8.95, 19.4]]);
    var seatTop = 19.7;
    function nrm2(s) {
      var e = .002, a = plan(clamp(s - e, 0, 1)), b = plan(clamp(s + e, 0, 1));
      var tx = b[0] - a[0], tz = b[1] - a[1], l = Math.sqrt(tx * tx + tz * tz) || 1;
      return [-tz / l, tx / l];                                   // outward, going left front -> back -> right front
    }
    var sgn = (function () { var n = nrm2(.5); return n[1] < 0 ? 1 : -1; })();
    function out(s) { var n = nrm2(s); return [n[0] * sgn, n[1] * sgn]; }
    function top(s) { return topAt(plan(s)[1]); }
    /* the shell at plan position s, height y, offset o outward from its middle: leans back and draws in as it rises */
    function at(s, y, o) {
      var p = plan(s), n = out(s), back = clamp((-p[1] - 1) / 8, 0, 1), up = Math.max(0, y - 18);
      var x = p[0] * (1 - back * .0105 * Math.max(0, y - 24)), z = p[1] - up * .165 * back;
      var low = clamp((y - base) / 3, 0, 1);                      // tucks in at the very bottom
      var tuck = (1 - low) * (1 - low) * .55;
      return [x + n[0] * (o - tuck), y, z + n[1] * (o - tuck)];
    }
    var S = [], i;
    var marks = [0, .02, .05, .09, .13, .17, .21, .25, .285, .32, .355, .39, .425, .46, .5];
    S = marks.concat(marks.slice(0, -1).reverse().map(function (v) { return 1 - v; }));
    var arc = [0], prev = at(0, 22, th);
    for (i = 1; i <= 100; i++) { var q = at(i / 100, 22, th); arc.push(arc[i - 1] + Math.hypot(q[0] - prev[0], q[2] - prev[2])); prev = q; }
    var along = function (s) { var k = s * 100, a = Math.floor(k), b = Math.min(100, a + 1); return arc[a] + (arc[b] - arc[a]) * (k - a); };
    var band = 2.35;
    var seam = function (s) { return Math.max(base + .6, top(s) - band); };

    /* outside: quilted. Square on the back, on the slant along the arms. */
    var cut = [.0, .285, .715, 1];
    for (var part = 0; part < 3; part++) {
      (function (a, b, slant) {
        var Sp = S.filter(function (v) { return v > a + 1e-6 && v < b - 1e-6; });
        Sp.unshift(a); Sp.push(b);
        surf(Sp, range(9), function (s, t) { return at(s, lerp(base, seam(s), t), th + .22 * Math.sin(PI * t)); }, M.quilt, {
          out: function (p, s) { var n = out(s); return [n[0], .05, n[1]]; },
          uv: function (s, t) {
            var u = along(s) - along(.5), v = lerp(base, seam(s), t);
            return slant ? [(u + v) * .707, (v - u) * .707] : [u, v];
          } });
      })(cut[part], cut[part + 1], part !== 1);
    }
    /* the cream roll over the top edge, and the inside */
    var roll = function (s, t) {
      var y1 = top(s), y0 = seam(s), r = th;
      if (t < .34) return at(s, lerp(y0, y1 - r, t / .34), th + .02);
      var a = (t - .34) / .66 * PI;
      return at(s, y1 - r + r * Math.sin(a), r * Math.cos(a));
    };
    surf(S, [0, .17, .34, .45, .56, .67, .78, .89, 1], roll, M.leather, { out: function (p, s, t) {
      var n = out(s), a = t < .34 ? 0 : (t - .34) / .66 * PI; return [n[0] * Math.cos(a), Math.sin(a), n[1] * Math.cos(a)]; } });
    surf(S, range(8), function (s, t) { return at(s, lerp(seatTop - 3.4, top(s) - th, t), -th - .18 * Math.sin(PI * t) * clamp((top(s) - 26) / 8, 0, 1)); }, M.leather,
      { out: function (p, s) { var n = out(s); return [-n[0], .1, -n[1]]; } });
    /* the fronts of the two arms, rounded off */
    [0, 1].forEach(function (end) {
      var sg = end ? 1 : -1, y1 = top(end);
      surf(range(8), range(6), function (u, t) {
        var a = u * PI, y = lerp(base, y1 - th, t);
        var p = at(end, y, th * Math.cos(a));
        var f = out(end), tx = -f[1] * sg * sgn, tz = f[0] * sg * sgn;
        var fwd = [0, 1];                                          // forward is +z at both ends
        return [p[0] + fwd[0] * Math.sin(a) * .75, y, p[2] + fwd[1] * Math.sin(a) * .75];
      }, M.leather, { out: function (p) { var f = at(end, p[1], 0); return [p[0] - f[0], 0, p[2] - f[2] + .05]; } });
      surf(range(8), range(3), function (u, t) {
        var a = u * PI, r = th * (1 - t);
        var p = at(end, y1 - th, r * Math.cos(a));
        return [p[0], y1 - th + th * t, p[2] + .75 * Math.sin(a) * (1 - t)];
      }, M.leather, { out: function () { return [0, .5, 1]; } });
    });
    /* piping: along both shoulders of the roll, down the arm fronts, round the foot */
    var many = [];
    for (i = 0; i < S.length - 1; i++) many.push(S[i], (S[i] + S[i + 1]) / 2);
    many.push(1);
    tube(function (s) { var a = .27 * PI, y1 = top(s); return at(s, y1 - th + th * Math.sin(a), th * Math.cos(a) + .1); }, .24, many, 5, M.piping);
    tube(function (s) { var y1 = top(s); return at(s, y1 - th - .1, -th - .04); }, .17, many, 4, M.piping);
    tube(function (s) { return at(s, base + .28, th + .06); }, .26, many, 5, M.piping);

    /* seat cushion */
    var ring = function (v) {                                      // plan of the cushion, v round
      var a = v * 2 * PI, c = Math.cos(a), s = Math.sin(a);
      var wx = 8.95, wz = s > 0 ? 10.3 : 8.9, p = s > 0 ? .5 : .62;
      return [Math.sign(c) * Math.pow(Math.abs(c), .45) * wx * (1 - .04 * Math.max(0, s)), Math.sign(s) * Math.pow(Math.abs(s), p) * wz];
    };
    var prof = [[.93, base + .35], [.985, base + .9], [1.0, base + 1.7], [.992, 18.3], [.97, 19.05], [.92, 19.55], [.8, 19.9], [.55, 20.15], [.25, 20.28], [0, 20.32]];
    var V = range(40);
    surf(V, range(prof.length - 1), function (v, t) {
      var p = ring(v), q = prof[Math.round(t * (prof.length - 1))];
      return [p[0] * q[0], q[1], p[1] * q[0] + .3];
    }, M.leather, { out: function (p) { return [p[0] * .25, p[1] > 19.4 ? 6 : .1, p[2] * .25]; } });
    tube(function (v) { var p = ring(v === 1 ? 0 : v); return [p[0] * .99, 18.72, p[1] * .99 + .3]; }, .27, 56, 5, M.piping);

    /* the black frame under it, and four tapered legs */
    var framePts = [];
    for (i = 0; i <= 18; i++) { var p = at(i / 18, base + .5, .35); framePts.push([p[0], p[2]]); }
    var front = [[7.6, 10.0], [3, 10.4], [-3, 10.4], [-7.6, 10.0]];
    var loop = framePts.concat(front);
    loop.push(framePts[0]);
    var loopAt = spline(loop);
    tube(function (v) { var p = loopAt(v); return [p[0], base - .55, p[1]]; }, .78, 72, 8, M.gloss, { square: .65 });
    var legs = [[-8.7, 8.6, -9.9, 10.0], [8.7, 8.6, 9.9, 10.0], [-7.7, -8.4, -9.1, -11.3], [7.7, -8.4, 9.1, -11.3]];
    legs.forEach(function (l) {
      var path = function (s) { var bend = Math.sin(PI * s) * .22; return [lerp(l[0], l[2], s) - (l[2] - l[0]) * bend * .6, lerp(base - .2, 0, s), lerp(l[1], l[3], s) - (l[3] - l[1]) * bend * .6]; };
      tube(path, function (s) { return lerp(1.28, .46, Math.pow(s, .7)); }, 9, 10, M.gloss, { square: .72 });
      K.disc([l[2], .03, l[3]], 0, .47, [0, 1, 0], M.gloss, 8);
    });
  }

  function chairs(K) {
    K.group('furn');
    var list = [[92, 193, PI], [92, 50, 0]];
    [160, 122, 84].forEach(function (z) { list.push([119, z, -PI / 2]); list.push([65, z, PI / 2]); });
    list.forEach(function (c) { K.within(K.turn(c[0], 0, c[1], c[2]), function () { chair(K); }); });
  }

  /* ================================================================ sideboard */
  function frontAt(z) {                                            // how far the sideboard stands off the wall
    var a = 50, b = 72, c = 142, d = 173;
    if (z < b) { var k = (b - z) / (b - a); return 3 + 24 * Math.sqrt(Math.max(0, 1 - Math.pow(k, 2.4))); }
    if (z <= c) return 27;
    var m = (z - c) / (d - c); return 3 + 22.2 * Math.sqrt(Math.max(0, 1 - Math.pow(m, 2.4)));
  }
  function sideboard(K) {
    var surf = K.surf, range = K.range, lerp = K.lerp, rbox = K.rbox, tube = K.tube, group = K.group;
    group('furn');
    var Z0 = 50, Z1 = 173, x0 = 1.9;
    var ticks = [Z0, 50.3, 51.2, 53, 56, 60, 66, 72, 80, 89, 98, 107, 116, 125, 134, 141.9, 142.1, 150, 158, 164, 168, 171, 172.3, 172.8, Z1];
    var n = ticks.length - 1;
    var zAt = function (s) { return ticks[Math.min(n, Math.max(0, Math.round(s * n)))]; };
    /* a horizontal slab that follows the front */
    function deck(y0, y1, over, m) {
      var c = K.chart([x0, y1, Z0], [29, 0, 0], [0, 0, Z1 - Z0], [0, 1, 0], 1.8);
      var front = function (z) { return frontAt(z) + over; };
      surf(range(n), [0, 1], function (s, t) { var z = zAt(s); return [t ? front(z) : x0, y1, z]; }, m,
        { n: function () { return [0, 1, 0]; }, uv: function (s, t) { var z = zAt(s); return [t ? front(z) : x0, z]; },
          chart: c, chartAt: function (s, t) { var z = zAt(s); return [((t ? front(z) : x0) - x0) / 29, (z - Z0) / (Z1 - Z0)]; } });
      var prof = [[-.3, y1], [-.08, y1 - .09], [0, y1 - .3], [0, y0 + .3], [-.3, y0]];
      surf(range(n), range(4), function (s, t) { var z = zAt(s), q = prof[Math.round(t * 4)]; return [front(z) + q[0], q[1], z]; }, m, { out: function () { return [1, .1, 0]; } });
      surf(range(n), [0, 1], function (s, t) { var z = zAt(s); return [t ? front(z) - .3 : x0, y0, z]; }, m, { n: function () { return [0, -1, 0]; } });
    }
    deck(28.7, 30.1, 1.0, M.sbtop);
    deck(27.2, 28.7, .1, M.gloss);
    deck(8.2, 10.1, .15, M.gloss);
    /* fluted doors: reeds of dark mirror glass standing along the curve */
    var arc = [], z = Z0 + 1.3, prev = null, total = 0, pts = [];
    for (var i = 0; i <= 246; i++) { var zz = Z0 + .8 + (Z1 - Z0 - 1.6) * i / 246, p = [frontAt(zz) - 1.15, zz]; if (prev) total += Math.hypot(p[0] - prev[0], p[1] - prev[1]); pts.push([total, p]); prev = p; }
    function along(d) { for (var k = 1; k < pts.length; k++) if (pts[k][0] >= d) { var a = pts[k - 1], b = pts[k], t = (d - a[0]) / (b[0] - a[0] || 1); return [lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t)]; } return pts[pts.length - 1][1]; }
    var pitch = 2.05, posts = [72, 107, 142];
    for (var d = 1.4; d < total - 1; d += pitch) {
      var c = along(d), a = along(d - .7), b = along(d + .7);
      if (posts.some(function (q) { return Math.abs(c[1] - q) < 1.5; })) continue;
      var tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      var nx = tz, nz = -tx;                                       // outward
      surf(range(6), [0, 1], function (u, t) {
        var ang = (u - .5) * PI;
        return [c[0] + tx * Math.sin(ang) * 1.0 + nx * Math.cos(ang) * .85, lerp(10.1, 27.2, t), c[1] + tz * Math.sin(ang) * 1.0 + nz * Math.cos(ang) * .85];
      }, M.flute, { n: function (u) { var ang = (u - .5) * PI; return [tx * Math.sin(ang) + nx * Math.cos(ang), 0, tz * Math.sin(ang) + nz * Math.cos(ang)]; } });
    }
    surf(range(n), [0, 1], function (s, t) { var z = zAt(s); return [Math.max(x0, frontAt(z) - 1.6), t ? 27.2 : 10.1, z]; }, M.gloss, { out: function () { return [1, 0, 0]; } });
    posts.forEach(function (q) {
      var f = Math.min(frontAt(q - .6), frontAt(q + .6));
      rbox(f - 1.6, 8.2, q - 1.25, f + .45, 28.7, q + 1.25, .35, M.gloss, 8);
    });
    [[Z0 + 3, 0], [72, 1], [142, 1], [Z1 - 3, 0]].forEach(function (q) {
      var f = frontAt(q[0]) - 1.2;
      tube(function (s) { return [f + .5 * s * s, 8.4 * (1 - s), q[0]]; }, function (s) { return lerp(1.25, .55, s); }, 6, 8, M.gloss, { square: .6 });
      tube(function (s) { return [3.4, 8.4 * (1 - s), q[0]]; }, function (s) { return lerp(1.1, .55, s); }, 3, 6, M.gloss, { square: .6 });
    });
    /* two knobs with tassels on each pair of doors */
    [[88.6, 90.8], [123.4, 125.6], [60, 62]].forEach(function (pair) {
      pair.forEach(function (z) {
        var f = frontAt(z);
        K.ball([f - .05, 22.6, z], .62, M.metal, 8);
        K.lathe(f + .15, z, [[0, 22.1], [.22, 22], [.22, 21.4], [.55, 20.9], [.7, 19.3], [.35, 18.9], [0, 18.9]], 7, M.objpale);
      });
    });
    /* things on top */
    var y = 30.1;
    rbox(8, y, 112, 20, y + 1.4, 124, .25, M.objpale, 8);
    rbox(8.6, y + 1.45, 112.6, 19.4, y + 2.9, 123.4, .2, M.book, 8);
    rbox(9, y + 2.95, 113.4, 19, y + 4.2, 122.6, .25, M.objwarm, 8);
    K.within(K.frame([13, y + 6.4, 118.5], [0, 0, 1], [1, 0, 0], [0, 1, 0]), function () { K.lathe(0, 0, [[0, -.55], [2.25, -.55], [2.4, 0], [2.25, .55], [0, .55]], 18, M.objwarm); });
    K.lathe(11, 104.5, [[0, y], [3.1, y], [3.1, y + 11.4], [2.9, y + 11.7], [0, y + 11.7]], 20, M.objpale);
    K.lathe(12.8, 99.4, [[0, y], [2.3, y], [2.3, y + 8.4], [2.1, y + 8.7], [0, y + 8.7]], 18, M.objpale);
    K.within(K.turn(12, y, 90, .5), function () { rbox(-2.6, 0, -2.6, 2.6, 5, 2.6, .9, M.crystal, 3); rbox(-2, 1.1, 2.5, 2, 4, 2.9, .2, M.brass, 3); });
  }

  /* ================================================================ the two table lamps */
  function lamps(K) {
    var lathe = K.lathe, tube = K.tube, spline = K.spline, group = K.group;
    group('furn');
    [[13.4, 62.5], [11.6, 136]].forEach(function (c) {
      var x = c[0], z = c[1], y = 30.1;
      lathe(x, z, [[0, y], [4.4, y], [4.5, y + .5], [3.9, y + .75], [4.0, y + 1.25], [3.2, y + 1.6], [2.25, y + 2.1], [2.0, y + 3.0], [2.55, y + 3.45], [2.0, y + 3.9], [1.5, y + 4.1]], 24, M.brass);
      lathe(x, z, [[1.5, y + 4.1], [2.15, y + 4.7], [2.2, y + 5.6], [1.55, y + 6.1]], 20, M.crystal, { uv: function (s, h) { return [s, h]; } });
      lathe(x, z, [[1.55, y + 6.1], [3.0, y + 6.6], [4.35, y + 7.8], [5.0, y + 9.4], [4.85, y + 11], [3.9, y + 12.1], [2.7, y + 12.6]], 24, M.crystal, { step: 1.4, uv: function (s, h) { return [s, h]; } });
      lathe(x, z, [[2.7, y + 12.6], [2.9, y + 13], [1.7, y + 13.8], [1.35, y + 15], [.5, y + 15.4], [.45, y + 17]], 18, M.brass);
      [-1, 1].forEach(function (side) {                            // the scrolled handles
        var h = spline([[x, y + 12.4, z + side * 3.0], [x, y + 12.6, z + side * 5.2], [x, y + 10.8, z + side * 6.0], [x, y + 9.0, z + side * 5.1], [x, y + 7.6, z + side * 5.6], [x, y + 7.0, z + side * 4.4], [x, y + 7.7, z + side * 4.1]]);
        tube(h, function (s) { return .48 - s * .18; }, 20, 6, M.brass);
      });
      K.ball([x, y + 18.6, z], 1.35, M.lampbulb, 10);
      /* pleated shade */
      lathe(x, z, [[10.2, y + 12.6], [4.7, y + 23.3]], 168, M.shade, { step: 20, wave: function (th) { return 1 + .016 * Math.abs(Math.sin(th * 42)) - .008; }, uv: function (s, h) { return [s * 84, (h - y - 12.6) / 10.7]; } });
      lathe(x, z, [[10.28, y + 12.55], [10.2, y + 13.0]], 42, M.objpale);
      lathe(x, z, [[4.82, y + 22.95], [4.74, y + 23.35]], 32, M.objpale);
      lathe(x, z, [[.5, y + 23.2], [.35, y + 24.4], [.75, y + 24.9], [.55, y + 25.4], [0, y + 25.8]], 10, M.brass);
    });
  }

  /* ================================================================ lit shelf niche */
  function shelves(K) {
    var plane = K.plane, flat = K.flat, rbox = K.rbox, group = K.group, lathe = K.lathe, tube = K.tube, ball = K.ball, rnd = K.rnd;
    group('wallB');
    var x0 = 2.8, x1 = 55, back = -10.5;
    var uv = function (s, t) { return [x0 + (x1 - x0) * s, H * t]; };
    var rear = flat([x0, 0, back], [x1 - x0, 0, 0], [0, H, 0], [0, 0, 1], M.walnut, 1.2, uv);
    /* the bottom board of the niche, lit like the foot of its back */
    K.surf([0, 1], [0, 1], function (s, t) { return [x0 + (x1 - x0) * s, 0, back * (1 - t)]; }, M.walnut,
      { n: function () { return [0, 1, 0]; }, uv: function (s, t) { return [x0 + (x1 - x0) * s, 10.5 * t]; }, chart: rear, chartAt: function (s, t) { return [s, .02 + .04 * t]; } });
    flat([x0, 0, back], [0, 0, -back], [0, H, 0], [1, 0, 0], M.walnut, 1, function (s, t) { return [s * 10.5 + 4, H * t]; });
    flat([x1, 0, back], [0, 0, -back], [0, H, 0], [-1, 0, 0], M.walnut, 1, function (s, t) { return [s * 10.5 + 40, H * t]; });
    flat([x0, H, back], [x1 - x0, 0, 0], [0, 0, -back], [0, -1, 0], M.walnut, .8, uv);
    plane([x1 - .08, 3, -2.4], [0, 0, .75], [0, H - 6, 0], [-1, 0, 0], M.shelfled, 10);
    plane([x1 - 1.9, 3, back + .12], [.85, 0, 0], [0, H - 6, 0], [0, 0, 1], M.shelfled, 8);   // the strip seen in the niche
    var levels = [25.6, 50, 73.8, 98.2];
    levels.forEach(function (y) {
      rbox(x0 + .05, y - 1.25, back, x1 - .05, y, -.5, .18, M.walnut, 5);
      plane([x0 + 2, y - 1.3, back + .25], [x1 - x0 - 4, 0, 0], [0, 0, .4], [0, -1, 0], M.shelfled, 9);
    });
    group('detail');
    function books(x, y, n, h, w, lean) {
      for (var i = 0; i < n; i++) {
        var hh = h - rnd() * 1.1, ww = w * (.85 + rnd() * .3);
        rbox(x, y, -8.6, x + ww, y + hh, -3 - rnd() * .5, .14, M.book, 6);
        x += ww + .12;
      }
    }
    function stack(x, y, w, hs) { var at = y; hs.forEach(function (h, i) { rbox(x + (i % 2) * .5, at, -8.4, x + w - (i % 2) * .4, at + h, -3, .2, M.book, 6); at += h + .1; }); }
    function openCube(cx, y, s, z) {
      var t = .5;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) {
        var ax = cx - s / 2 + c[0] * (s - t), ay = y + c[1] * (s - t);
        rbox(ax, ay, z - t, ax + t, ay + t, z + s * .55, .1, M.brass, 4);
      });
      [0, s - t].forEach(function (dy) { rbox(cx - s / 2, y + dy, z + s * .55 - t, cx + s / 2, y + dy + t, z + s * .55, .1, M.brass, 4); rbox(cx - s / 2, y + dy, z - t, cx + s / 2, y + dy + t, z, .1, M.brass, 4); });
      [0, s - t].forEach(function (dx) { rbox(cx - s / 2 + dx, y, z + s * .55 - t, cx - s / 2 + dx + t, y + s, z + s * .55, .1, M.brass, 4); });
    }
    function oval(cx, y) {
      lathe(cx, -5.5, [[0, y], [1.7, y], [1.7, y + 2.6], [0, y + 2.6]], 14, M.objpale);
      tube(function (s) { return [cx, y + 2.6 + s * 2, -5.5]; }, .22, 2, 5, M.objdark);
      K.within(K.frame([cx, y + 8.4, -5.5], [1, 0, 0], [0, 1, 0], [0, 0, .22]), function () {
        K.surf(K.range(16), K.range(10), function (s, t) { var a = s * 2 * PI, b = (t - .5) * PI; return [2.4 * Math.cos(b) * Math.cos(a) * (1 - .15 * Math.sin(b)), 4.2 * Math.sin(b), 2.4 * Math.cos(b) * Math.sin(a)]; }, M.objwarm, { out: function (p) { return p; } });
      });
    }
    var y = levels[3];
    openCube(10.2, y, 4.4, -7); openCube(14.4, y, 3.8, -5.5); openCube(11, y + 4.4, 4.2, -6.4); openCube(11.6, y + 8.6, 3.6, -6.4);
    lathe(21.5, -5, [[0, y], [2.6, y], [3.4, y + 1.4], [3.1, y + 2.4], [0, y + 2.4]], 16, M.objdark);
    for (var i = 0; i < 70; i++) { var a = rnd() * 2 * PI, r = Math.sqrt(rnd()) * 3.1; ball([21.5 + r * Math.cos(a), y + 3 + rnd() * 2.2 - r * .25, -5 + r * Math.sin(a) * .8], .55 + rnd() * .35, M.sprig, 5); }
    lathe(29.5, -5, [[0, y], [1.5, y], [1.2, y + 1], [0, y + 1]], 10, M.objdark);
    for (i = 0; i < 16; i++) { var bx = 29.5 + (rnd() - .5) * 6, by = y + 4 + rnd() * 5; tube(K.spline([[29.5, y + 1, -5], [29.5 + (bx - 29.5) * .35, y + 3.5, -5], [bx, by, -5 + (rnd() - .5) * 2]]), .13, 5, 4, M.objwarm); }
    books(36.5, y, 7, 13.2, 1.85);
    y = levels[2];
    lathe(9, -5, [[0, y], [1.1, y], [2.1, y + 2.2], [.8, y + 4.4], [2.2, y + 6], [.7, y + 7.2]], 16, M.objpale);
    lathe(9, -5, [[.7, y + 7.2], [1.6, y + 9.6], [.5, y + 11.8], [0, y + 11.9]], 16, M.book);
    openCube(16.5, y, 4.6, -7); openCube(21.4, y, 4, -6); openCube(17.2, y + 4.6, 4, -6.6); openCube(17.6, y + 8.8, 3.4, -6);
    rbox(33.6, y, -7, 37.4, y + 3.2, -3.6, .5, M.book, 4);
    lathe(41, -5, [[0, y], [2.2, y], [1.4, y + 1.8], [2.4, y + 3.2], [2.4, y + 5], [0, y + 5]], 14, M.objpale);
    rbox(46, y, -7.4, 51.6, y + 2.2, -3.4, .3, M.objdark, 4);
    [47.4, 49.8].forEach(function (x, i) { tube(function (s) { return [x, y + 2.2 + s * (9 + i * 3), -5.4]; }, .22, 2, 5, M.objdark); rbox(x - .9, y + 11 + i * 3, -5.8, x + .9, y + 15 + i * 3, -5.2, .25, M.objdark, 4); });
    y = levels[1];
    K.within(K.turn(7.6, y + 3.1, -5.5, .4), function () { rbox(-2.6, -2.6, -.9, 2.6, 2.6, .9, 1.4, M.objpale, 3); });
    books(11.4, y, 4, 12.2, 2.2);
    oval(26.8, y); oval(33.2, y - .1);
    stack(40, y, 13, [1.7, 1.5, 1.6]);
    lathe(45.6, -5.4, [[0, y + 5], [1.4, y + 5], [1.8, y + 8.4], [0, y + 8.4]], 12, M.book);
    for (i = 0; i < 24; i++) { a = rnd() * 2 * PI; r = Math.sqrt(rnd()) * 1.6; ball([45.6 + r * Math.cos(a), y + 10 + rnd() * 2, -5.4 + r * Math.sin(a)], .55, M.leaf, 5); }
    books(52, y, 1, 12.5, 1.8);
    y = levels[0];
    lathe(13, -5.5, [[0, y], [2.4, y], [2.4, y + 11], [0, y + 11]], 16, M.objdark);
    ball([20, y + 3.6, -5.5], 3.6, M.objwarm, 14);
    [33, 40].forEach(function (x) { rbox(x - 1.8, y, -7, x + 1.8, y + 3.6, -3.6, .25, M.objdark, 4); tube(function (s) { return [x, y + 3.6 + s * 9, -5.3]; }, .45, 2, 6, M.objwarm); rbox(x - 1.1, y + 12.4, -5.9, x + 1.1, y + 15.8, -4.9, .3, M.objwarm, 4); });
    stack(40, 0, 12, [2, 1.8]); books(8, 0, 6, 12, 2);
  }

  /* ================================================================ the two pictures */
  function pictures(K) {
    var rbox = K.rbox, flat = K.flat, group = K.group;
    var x0 = 97, x1 = 144.3, y0 = 43.8, y1 = 111.8;
    group('wallB');
    rbox(x0, y0, .05, x1, y1, 1.5, .25, M.objpale, 12, 'Z');
    flat([x0 + .15, y0 + .15, 1.52], [x1 - x0 - .3, 0, 0], [0, y1 - y0 - .3, 0], [0, 0, 1], M.art1, .8, function (s, t) { return [s, 1 - t]; });
    group('wallD');
    rbox(x0, y0, L - 1.5, x1, y1, L - .05, .25, M.objpale, 12, 'z');
    flat([x1 - .15, y0 + .15, L - 1.52], [-(x1 - x0 - .3), 0, 0], [0, y1 - y0 - .3, 0], [0, 0, -1], M.art2, .8, function (s, t) { return [s, 1 - t]; });
  }

  /* ================================================================ bamboo in black pots */
  function plants(K) {
    var lathe = K.lathe, tube = K.tube, spline = K.spline, surf = K.surf, rnd = K.rnd, group = K.group, probe = K.probe, norm = K.norm, cross = K.cross, add = K.add, mul = K.mul;
    var list = [[19.5, 181, 1.0, 21], [15.5, 35, .92, 21], [163.5, 46, 1.0, 20], [161.5, 17.5, .95, 20], [163, 215, 1.06, 22]];
    list.forEach(function (pl, which) {
      var x = pl[0], z = pl[1], k = pl[2], hp = pl[3];
      /* two of the pots stand where a viewpoint stands: they get groups of their own, to leave out */
      var own = which === 1 ? 'plant1' : which === 4 ? 'plant4' : null;
      group(own || 'furn');
      lathe(x, z, [[0, .02], [5.1, .02], [5.9, 1.2], [7.35, hp * .62], [7.55, hp - .5], [7.25, hp], [6.7, hp - .15], [6.5, hp - 1.6]], 28, M.matte, { step: 4 });
      K.disc([x, hp - 1.5, z], 0, 6.55, [0, 1, 0], M.soil, 20);
      group(own || 'detail');
      var canes = 19;
      for (var c = 0; c < canes; c++) {
        var a = c / canes * 2 * PI + rnd(), spread = (c % 3 === 0 ? 2.5 : 5.5 + rnd() * 6.5) * k;
        var top = hp + (13 + rnd() * 15) * k;
        var tipx = x + Math.cos(a) * spread, tipz = z + Math.sin(a) * spread;
        tipx = Math.max(which < 2 ? 3.6 : 130, Math.min(which < 2 ? 60 : 176.5, tipx));
        tipz = Math.max(3, tipz);
        var path = spline([[x + Math.cos(a) * 2, hp - 1.5, z + Math.sin(a) * 2], [x + (tipx - x) * .3, hp + (top - hp) * .55, z + (tipz - z) * .3], [tipx, top, tipz]]);
        tube(path, function (s) { return .2 - s * .13; }, 7, 4, M.stem, { probe: probe([x + (tipx - x) * .5, (hp + top) / 2, z + (tipz - z) * .5], [Math.cos(a), .5, Math.sin(a)], 1.2) });
        var clusters = 7;
        for (var q = 0; q < clusters; q++) {
          var s = .28 + q / (clusters - 1) * .72, p = path(s);
          var pr = probe([p[0] + Math.cos(a) * 1.5, p[1] + .8, p[2] + Math.sin(a) * 1.5], norm([Math.cos(a) * .7, .75, Math.sin(a) * .7]), 1.6);
          for (var f = 0; f < 8; f++) {
            var dir = rnd() * 2 * PI, droop = -.75 + rnd() * 1.25;
            var d = norm([Math.cos(dir), droop, Math.sin(dir)]);
            var side = norm(cross(d, [0, 1, 0])), up = norm(cross(side, d));
            var r1 = rnd(), ln = (3.9 + r1 * 3.0) * k, wd = (.48 + rnd() * .22) * k;
            var base = add(p, mul(d, .3 + rnd() * .9));
            var end = add(base, mul(d, (4.2 + r1 * 3.2) * k));       // the baked length: keeps what follows in place
            if (end[0] < (which < 2 ? 3 : 4) || end[0] > 178.6 || end[2] < 2.4) continue;
            (function (base, d, side, up, ln, wd, shade) {
              surf([0, .45, 1], [0, .5, 1], function (s, t) {
                // the viewer gets a wide card and cuts leaflets out of it; the bake, which cannot cut, gets one narrow leaf of about the same area
                var half = K.forBake ? wd * Math.pow(Math.sin(PI * Math.min(.97, s * .86 + .08)), .85) * (1 - s * s * .5)
                  : wd * 2.7 * (.42 + .58 * Math.sin(PI * Math.min(.9, s * .75 + .12)));
                var cur = add(base, mul(d, ln * s)); cur[1] -= s * s * ln * .34;
                var fold = Math.abs(t - .5) * 2;
                return add(add(cur, mul(side, (t - .5) * 2 * half)), mul(up, fold * half * .45));
              }, M.leaf, { n: (function () { return function () { return up; }; })(), probe: pr, uv: function (s, t) { return [s, 2 * Math.floor(shade * 20) + t]; } });
            })(base, d, side, up, ln, wd, rnd());
          }
        }
      }
    });
  }

  /* ================================================================ the chandelier */
  function chandelier(K) {
    var tube = K.tube, spline = K.spline, ball = K.ball, surf = K.surf, rnd = K.rnd, group = K.group, probe = K.probe, norm = K.norm, cross = K.cross, add = K.add, mul = K.mul, sub = K.sub;
    group('chand');
    var C = [91.4, 82.3, 121], RX = 13.6, RY = 12.8, RZ = 47;
    var branches = [];
    function point(u, a, r) {                                      // u along the length, a round it
      var swell = .55 + .45 * Math.sin(PI * K.clamp(u, .06, .94));
      return [C[0] + Math.cos(a) * RX * r * swell, C[1] + Math.sin(a) * RY * r * swell, C[2] + (u - .5) * 2 * RZ];
    }
    for (var i = 0; i < 21; i++) {
      var u0 = (i % 6) / 9 + rnd() * .16, u1 = Math.min(1, u0 + .32 + rnd() * .34), a0 = i * 2.4 + rnd(), turnBy = (rnd() - .5) * 3.6;
      var pts = [];
      /* some run round the outside, some through the middle: seen end on it reads as a full cluster */
      var reach = [1, .72, .36, .92, .56, .80, .12][i % 7];
      for (var k = 0; k <= 4; k++) { var t = k / 4; pts.push(point(u0 + (u1 - u0) * t, a0 + turnBy * t, reach * (.55 + .45 * Math.sin(PI * (.12 + .76 * t))) + (rnd() - .5) * .22)); }
      branches.push(spline(pts));
    }
    branches.forEach(function (b) {
      var m = b(.5);
      tube(b, .21, 22, 4, M.chandm, { probe: probe([m[0], m[1] + 1, m[2]], [0, 1, 0], 2) });
    });
    function flower(at, dir, size) {
      var pr = probe(add(at, mul(dir, size)), dir, .6);
      var side = norm(cross(dir, Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, dir);
      var petals = 5, spin = rnd() * 6;
      for (var p = 0; p < petals; p++) {
        var a = spin + p / petals * 2 * PI;
        var radial = add(mul(side, Math.cos(a)), mul(up, Math.sin(a))), tang = add(mul(side, -Math.sin(a)), mul(up, Math.cos(a)));
        (function (radial, tang) {
          surf([0, .55, 1], [0, .5, 1], function (s, t) {
            var half = size * .34 * Math.sin(PI * Math.min(.93, s * .9 + .07));
            var c = add(add(at, mul(dir, size * s * 1.05)), mul(radial, size * (.12 + .5 * s * s)));
            return add(c, mul(tang, (t - .5) * 2 * half));
          }, M.petal, { out: function () { return radial; }, probe: pr });
        })(radial, tang);
      }
    }
    branches.forEach(function (b, bi) {
      for (var k = 0; k < 12; k++) {
        var s = (k + rnd() * .8) / 12, p = b(s), q = b(Math.min(1, s + .02));
        var out = norm([p[0] - C[0] + (rnd() - .5) * 9, p[1] - C[1] + (rnd() - .5) * 9, (rnd() - .5) * 11]);
        var tip = add(p, mul(out, .8 + rnd() * 1.9));
        tube(function (v) { return add(p, mul(sub(tip, p), v)); }, .08, 1, 3, M.chandm, { probe: probe(tip, out, .5) });
        flower(tip, out, 1.35 + rnd() * .75);
      }
      for (k = 0; k < 2; k++) {
        var s2 = .18 + k * .5 + rnd() * .2, c = b(s2);
        var o = norm([c[0] - C[0] + (rnd() - .5) * 8, c[1] - C[1] + (rnd() - .5) * 8, (rnd() - .5) * 8]);
        ball(add(c, mul(o, 1.1)), .58, M.chandbulb, 7);
      }
    });
    /* the wires it hangs from */
    for (i = 0; i < 12; i++) {
      var b = branches[i % branches.length], p = b(.35 + rnd() * .3);
      var pr = probe([p[0], 105, p[2]], [1, 0, 0], .3);
      tube((function (p) { return function (s) { return [p[0], K.lerp(p[1], H - .2, s), p[2]]; }; })(p), .05, 1, 3, M.chandm, { probe: pr });
      tube((function (p) { return function (s) { return [p[0], H - 1.4 + s * 1.3, p[2]]; }; })(p), .3, 1, 5, M.chandm, { probe: pr });
    }
  }

  /* ================================================================ glasses and candles */
  function setting(K) {
    var lathe = K.lathe, group = K.group, probe = K.probe;
    var y = ROOM.table.y;
    group('glass');
    function wine(x, z, k) {
      var pr = probe([x, y + 8, z], [0, 1, 0]);
      lathe(x, z, [[1.45, y + .06], [1.5, y + .14], [.32, y + .35], [.13, y + 1.1], [.13, y + 4.1 * k], [.5, y + 4.7 * k], [1.45, y + 5.5 * k], [1.82, y + 6.7 * k], [1.68, y + 8 * k], [1.32, y + 9.4 * k]], 28, M.glass, { probe: pr, step: 3 });
    }
    function tumbler(x, z) {
      var pr = probe([x, y + 4, z], [0, 1, 0]);
      lathe(x, z, [[0, y + .55], [1.25, y + .55], [1.4, y + .06], [1.5, y + 5.6]], 28, M.glass, { probe: pr, step: 6 });
    }
    [[80.5, 177, 1.02], [84.6, 181, .98], [104.5, 178, 1.0], [102, 171, .92], [79, 154, 1], [105.5, 152, .96], [80, 128, 1], [106, 124, 1.02], [78.5, 103, .94], [105, 99, 1], [81, 70, 1], [103, 68, .95], [92, 61.5, 1], [99.5, 160, .88]].forEach(function (g) { wine(g[0], g[1], g[2]); });
    [[87, 133], [97.5, 119], [86, 112], [98, 138], [92, 143], [84.5, 98]].forEach(function (g) { tumbler(g[0], g[1]); });
    /* two carafes */
    [[96, 131, 1], [88.5, 105, .92]].forEach(function (c) {
      var pr = probe([c[0], y + 6, c[1]], [0, 1, 0]);
      lathe(c[0], c[1], [[2.1, y + .06], [2.3, y + .6], [1.85, y + 5.5], [1.2, y + 8.2], [1.15, y + 9.6], [1.55, y + 10.8]], 24, M.glass, { probe: pr });
      group('detail');
      lathe(c[0], c[1], [[0, y + .5], [2.05, y + .6], [1.72, y + 5.2], [1.2, y + 7], [0, y + 7]], 14, M.objdark);
      group('glass');
    });
    /* three candles on clear holders */
    [[91, 124, 11.5], [93.5, 116.5, 13], [88.8, 117, 10]].forEach(function (c) {
      var x = c[0], z = c[1], h = c[2];
      var pr = probe([x, y + 5, z], [0, 1, 0]);
      group('glass');
      lathe(x, z, [[1.8, y + .06], [1.7, y + .5], [.45, y + 1.1], [.75, y + 3.5], [.4, y + 5], [1.1, y + h - 5], [1.05, y + h - 4]], 14, M.glass, { probe: pr });
      group('detail');
      lathe(x, z, [[.62, y + h - 4.6], [.66, y + h + 5.6], [.5, y + h + 5.9], [0, y + h + 5.9]], 14, M.wax, { step: 4 });
      lathe(x, z, [[0, y + h - 5.2], [.95, y + h - 5.1], [.95, y + h - 4.4], [.6, y + h - 4.2]], 14, M.metal);
    });
    /* something sculptural in the middle */
    group('detail');
    K.tube(K.spline([[92.5, y + .6, 108], [93.5, y + 3.5, 110], [90.5, y + 5.5, 111.5], [91.5, y + 8.5, 110.5]]), function (s) { return 1.25 - s * .85; }, 18, 8, M.objdark);
    lathe(92.5, 108, [[0, y + .05], [2.4, y + .05], [1.5, y + .9], [0, y + 1]], 14, M.objdark);
  }

  var api = { build: build, MATS: MATS, M: M, GROUPS: GROUPS, ROOM: ROOM };
  host.MeetingGeo = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
