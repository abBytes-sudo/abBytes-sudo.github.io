/* The model library rooms as models to turn round and walk into: living & dining, bedroom and study. One file serves
   any room built on geo.js. It mounts on [data-model="living|bedroom|study"] (class "bv"), and for each room reads
   <room>.js (the room as a spec), <room>-light.webp (the light baked on every vertex by tools/bake.js) and atlas.webp
   (the pictures, rugs and prints). The room is built here exactly as the bake builds it, so the baked light fits vertex
   for vertex. What is added is the outside of the model: wall thickness, cut edges and a base. No libraries. If WebGL2
   is missing or anything fails, the still picture stays. Add ?flat to the page address to see plain light. */
(function () {
  'use strict';

  var script = document.currentScript;
  var BASE = script && script.src ? script.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') : '';      // this file lives beside the rooms
  var VER = script && script.src ? (script.src.match(/\?[^#]*/) || [''])[0] : '';
  var FLAT = /[?&]flat\b/.test(location.search);

  var PI = Math.PI, RAD = PI / 180;
  var THICK = 6, SLAB = 7, STUB = 5.2;              // wall, base, and how much of a wall is left when cut
  var EYE = 61;
  var FOV = 25 * RAD, ZOOMS = [1, 1.3, 1.7, 2.25];
  var NIGHT = [14 / 255, 12 / 255, 10 / 255];
  /* the finishing pipeline (models/upgrade.js: a half-float picture, frames averaged while still, bloom, a soft shoulder)
     is used by a room whose view asks for it with hdr; ?hdr=0 or ?hdr=1 in the address overrides that, to compare */
  var UP_TONE = { exposure: 1, saturation: 1.2, vignette: .15, glow: .3, cut: 1.25, knee: .42, grade: .75 }, upGlow = .55, UP_Q = {};          // grade and knee keep the blacks deep: on must look richer, not greyer
  (function () {                                            // ?uptone=exposure:1.1,knee:.5 tries other tone settings
    var q = /[?&]uptone=([^&#]+)/.exec(location.search || '');
    if (q) decodeURIComponent(q[1]).split(',').forEach(function (kv) { kv = kv.split(':'); if (kv[0] === 'lamps') upGlow = +kv[1]; else UP_Q[kv[0]] = +kv[1]; });
  })();
  var UP_ON = true;             // on for every room whose view has hdr (?hdr=0 turns it off, to compare)
  function hdrWanted(V) {
    var q = /[?&]hdr=([01])/.exec(location.search || '');
    if (q) return q[1] === '1' && !!(V && V.hdr);
    return UP_ON && !!(V && V.hdr);
  }
  /* layered light (tools/bake.js ... layers): the window light and the lamp light baked apart and mixed here, so night is
     the same bake as day with the sky down and the lamps up. Only with the pipeline, and only for a room whose view.hdr says layers */
  function layersWanted(V, key) {          // view.hdr.layers: true, or the keys of the looks whose layered light is baked (so no look asks for a file that is not there)
    var q = /[?&]layers=([01])/.exec(location.search || '');
    if (q) return q[1] === '1' && hdrWanted(V);
    var l = V && V.hdr && V.hdr.layers;
    return hdrWanted(V) && (l === true || !!(l && l.indexOf && l.indexOf(key) >= 0));
  }
  var LAYER_DAY = [1, 1, 1, .28, 1], LAYER_NIGHT = [.004, .004, .006, 1, 1.3];          // window light (rgb), lamp light, and a power on the lamp light (above 1: pools stay, the bounce between them falls away)          // window light (rgb) and lamp light, by day and by night
  var KINDS = ['matte', 'satin', 'metal', 'floor', 'fabric', 'velvet', 'glass', 'emit', 'tex', 'stone', 'wood', 'cane', 'weave', 'shade', 'sheer', 'leaf', 'screen', 'glassy', 'zebra', 'voile', 'sky', 'marble', 'limewash', 'oakfloor', 'stonefloor', 'boardsX', 'boardsU', 'boardsV', 'boucle'];

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var mix3 = function (a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  var glide = function (v) { v = clamp(v, 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var norm = function (a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  var wrapAngle = function (a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  function times(a, b) {                                   // column-major 4x4
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  }
  var IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  /* ============ the model, loaded once per room for the whole page ============ */
  var cache = {};
  function addScript(url, there) {
    if (there()) return Promise.resolve();
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = url;
      s.onload = function () { if (there()) ok(); else no(new Error(url)); };
      s.onerror = function () { s.remove(); no(new Error(url)); };
      document.head.appendChild(s);
    });
  }
  function image(url) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(url)); }; im.src = url; });
  }
  /* How much of a room has arrived, for the loading pill. Each file is first pulled through fetch, which counts its bytes and
     fills the browser's cache; the script or picture is then loaded from there as before. A pull that fails is ignored. */
  var pulls = {}, watchers = [], drawnOnce = false, GUESS = 150000;
  function told() { watchers.forEach(function (fn) { fn(); }); }
  function pull(url) {
    if (pulls[url]) return pulls[url].done;
    var p = pulls[url] = { got: 0, all: 0, over: false };
    p.done = (window.fetch && window.ReadableStream ? fetch(url) : Promise.reject(new Error('no fetch'))).then(function (r) {
      if (!r.ok || !r.body) throw new Error(url);
      p.all = +r.headers.get('content-length') || 0;
      var reader = r.body.getReader();
      return (function next() { return reader.read().then(function (x) { if (x.done) return; p.got += x.value.length; told(); return next(); }); })();
    }).catch(function () { /* the plain load that follows decides */ }).then(function () { p.over = true; told(); });
    return p.done;
  }
  function received(list) {                                 // 0 to 1 of the listed files
    var got = 0, all = 0;
    list.forEach(function (u) {
      var p = pulls[u], a = !p ? GUESS : p.over ? Math.max(p.got, 1) : Math.max(p.all, p.got * 1.25, 1);
      all += a; got += !p ? 0 : p.over ? a : Math.min(p.got, a);
    });
    return all ? got / all : 0;
  }
  function files(urls) { return [urls.geo, urls.looks, urls.atlasjs, urls.room, urls.atlas].concat(FLAT ? [] : [urls.light]); }
  /* everything the viewer needs to know about a room that is not geometry */
  function params(spec) {
    var V = spec.view;
    return { W: spec.size[0], L: spec.size[1], HIGH: spec.H, START: V.start, CENTRE: V.centre, ENTRY: V.entry, LOOK: V.look, VIEW: V,
      CROWN: V.crown || null, SKIRT: V.skirt || null, solid: ['furn'].concat(Object.keys(spec.attach || {})), NAME: spec.name };
  }
  function load(room, urls, look, night, colour) {
    var key = room + '|' + look + '|' + colour + '|' + (night ? 'n' : 'd');           // one loaded model per room, look and time of day
    if (cache[key]) return cache[key];
    files(urls).forEach(pull);                               // all at once, so the pill has the whole size early
    cache[key] = pull(urls.geo).then(function () { return addScript(urls.geo, function () { return !!window.LibGeo; }); })
      .then(function () { return pull(urls.looks); }).then(function () { return addScript(urls.looks, function () { return !!window.LibLooks; }); })
      .then(function () { return pull(urls.atlasjs); }).then(function () { return addScript(urls.atlasjs, function () { return !!window.LibAtlas; }); })
      .then(function () { return pull(urls.room); }).then(function () { return addScript(urls.room, function () { return !!(window.LibRooms && window.LibRooms[room]); }); })
      .then(function () {
        var R0 = window.LibRooms[room], lay = !FLAT && layersWanted(R0 && R0.view, window.LibLooks.key(room, look, colour)) ? urls.light.replace(/-light\.webp/, '-layers-light.webp').replace(/-night-layers-/, '-layers-') : null;
        var plain = function () { return Promise.all([FLAT ? null : pull(urls.light), pull(urls.atlas)]).then(function () { return Promise.all([FLAT ? null : image(urls.light), image(urls.atlas)]); }); };
        if (!lay) return plain();
        return pull(lay).then(function () { return Promise.all([image(lay), pull(urls.atlas).then(function () { return image(urls.atlas); })]); }).then(function (g) { g.layers = true; return g; }, plain);
      })
      .then(function (got) {
        var G = window.LibGeo, spec = window.LibLooks.variant(G.MATS, window.LibRooms[room], look, night, colour);
        var geo = G.build(false, spec), P = params(spec), rows = Math.ceil((geo.count + 1) / 512);
        if (got[0] && (got[0].naturalWidth !== 512 || got[0].naturalHeight !== rows * (got.layers ? 2 : 1))) throw new Error('the light does not match the model');
        return { G: G, spec: spec, R: { WALLS: spec.WALLS, albedo: spec.albedo || {}, emit: spec.emit || {}, view: spec.view }, P: P, geo: geo, light: got[0], atlas: got[1], layers: got.layers ? rows : 0, night: !!night,
          walk: walkMap(geo, P), shell: shellData({ WALLS: spec.WALLS }, P) };
      })
      .catch(function (e) { delete cache[key]; throw e; });
    return cache[key];
  }

  /* ============ where a visitor can stand (the meeting room's method, for this room) ============ */
  function walkMap(geo, P) {
    var W = P.W, L = P.L, ENTRY = P.ENTRY;
    var CELL = 3, BODY = 7, WALL = 13;
    var nx = Math.ceil(W / CELL), nz = Math.ceil(L / CELL), n = nx * nz;
    var hit = new Uint8Array(n), top = new Float32Array(n);
    var pos = geo.pos, index = geo.index;

    function solid(name, place) {
      var r = geo.groups[name];
      for (var i = r[0]; i < r[0] + r[1]; i += 3) {
        var p = [0, 1, 2].map(function (j) {
          var a = index[i + j] * 3, q = [pos[a], pos[a + 1], pos[a + 2]];
          return place ? place(q) : q;
        });
        var y0 = Math.min(p[0][1], p[1][1], p[2][1]), y1 = Math.max(p[0][1], p[1][1], p[2][1]);
        if (y1 < 3 || y0 > 66) continue;
        var ax = p[0][0], az = p[0][2], bx = p[1][0], bz = p[1][2], cx = p[2][0], cz = p[2][2];
        var mark = function (u, v) { if (u >= 0 && v >= 0 && u < nx && v < nz) { var k = v * nx + u; hit[k] = 1; if (y1 > top[k]) top[k] = y1; } };
        p.forEach(function (q) { mark(Math.floor(q[0] / CELL), Math.floor(q[2] / CELL)); });
        var area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(area) < 1e-3) continue;
        var i0 = Math.floor(Math.min(ax, bx, cx) / CELL), i1 = Math.floor(Math.max(ax, bx, cx) / CELL);
        var j0 = Math.floor(Math.min(az, bz, cz) / CELL), j1 = Math.floor(Math.max(az, bz, cz) / CELL);
        for (var v = j0; v <= j1; v++) for (var u = i0; u <= i1; u++) {
          var x = (u + .5) * CELL, z = (v + .5) * CELL;
          var w0 = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area, w1 = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area;
          if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) mark(u, v);
        }
      }
    }
    P.solid.forEach(function (g) { if (geo.groups[g]) solid(g); });

    var blocked = new Uint8Array(n), reach = Math.ceil(BODY / CELL);
    for (var v = 0; v < nz; v++) for (var u = 0; u < nx; u++) {
      var x = (u + .5) * CELL, z = (v + .5) * CELL;
      if (x < WALL || x > W - WALL || z < WALL || z > L - WALL) blocked[v * nx + u] = 1;
      if (!hit[v * nx + u]) continue;
      for (var dv = -reach; dv <= reach; dv++) for (var du = -reach; du <= reach; du++) {
        var p = u + du, q = v + dv;
        if (p >= 0 && q >= 0 && p < nx && q < nz && (du * du + dv * dv) * CELL * CELL <= BODY * BODY) blocked[q * nx + p] = 1;
      }
    }
    var cellOf = function (x, z) { return clamp(Math.floor(z / CELL), 0, nz - 1) * nx + clamp(Math.floor(x / CELL), 0, nx - 1); };
    var centre = function (k) { return [(k % nx + .5) * CELL, (Math.floor(k / nx) + .5) * CELL]; };
    /* only what can be walked to from where the visitor steps in */
    var open = new Uint8Array(n), first = cellOf(ENTRY[0], ENTRY[1]);
    for (var r = 0; blocked[first] && r < n; r++) if (!blocked[r]) first = r;
    var stack = [first]; open[first] = 1;
    while (stack.length) {
      var c = stack.pop(), cu = c % nx, cv = (c - cu) / nx;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var a = cu + d[0], b = cv + d[1], k = b * nx + a;
        if (a >= 0 && b >= 0 && a < nx && b < nz && !blocked[k] && !open[k]) { open[k] = 1; stack.push(k); }
      });
    }
    var free = function (x, z) { return x >= 0 && z >= 0 && x < W && z < L && open[cellOf(x, z)] === 1; };
    function nearest(x, z) {
      if (free(x, z)) return [x, z];
      var best = null, bd = 1e18;
      for (var k = 0; k < n; k++) {
        if (!open[k]) continue;
        var p = centre(k), d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z);
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    }
    function clear(a, b) {
      var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL * .5)));
      for (var s = 0; s <= steps; s++) if (!free(mix(a[0], b[0], s / steps), mix(a[1], b[1], s / steps))) return false;
      return true;
    }
    /* a route of straight legs: breadth first over the cells, then the string pulled tight */
    function path(a, b) {
      a = nearest(a[0], a[1]); b = nearest(b[0], b[1]);
      if (clear(a, b)) return [a, b];
      var from = cellOf(a[0], a[1]), to = cellOf(b[0], b[1]);
      var back = new Int32Array(n).fill(-1), queue = [from];
      back[from] = from;
      for (var h = 0; h < queue.length && back[to] < 0; h++) {
        var c = queue[h], cu = c % nx, cv = (c - cu) / nx;
        [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) {
          var p = cu + d[0], q = cv + d[1], k = q * nx + p;
          if (p < 0 || q < 0 || p >= nx || q >= nz || !open[k] || back[k] >= 0) return;
          if (d[0] && d[1] && (!open[cv * nx + p] || !open[q * nx + cu])) return;
          back[k] = c; queue.push(k);
        });
      }
      if (back[to] < 0) return [a, a];
      var cells = [];
      for (var k = to; k !== from; k = back[k]) cells.push(centre(k));
      cells.reverse(); cells.pop(); cells.push(b);
      var out = [a], i = 0;
      while (i < cells.length) {
        var j = cells.length - 1;
        while (j > i && !clear(out[out.length - 1], cells[j])) j--;
        out.push(cells[j]); i = j + 1;
      }
      return out;
    }
    /* how tall the thing at this spot is, for finding what a click landed on */
    var height = function (x, z) { return top[cellOf(x, z)]; };
    return { free: free, nearest: nearest, path: path, height: height };
  }

  /* ============ the outside of the model ============
     Vertex: x y z, top (take the wall's present height), inward x z (times the overhang), normal, tone.
     Tones: 0 outer face, 1 cut edge, 2 base, 3 the end of a moulding. */
  function shellData(R, P) {
    var W = P.W, L = P.L, VIEW = P.VIEW, CROWN = P.CROWN || [[0, 0]], SKIRT = P.SKIRT || [[0, 0]];
    var V = [], parts = {};
    function part(name, fn) { var from = V.length / 10; fn(); parts[name] = [from, V.length / 10 - from]; }
    function vert(p, n, tone) { V.push(p[0], p[1], p[2], p[3] || 0, p[4] || 0, p[5] || 0, n[0], n[1], n[2], tone); }
    function quad(a, b, c, d, n, tone) { [a, b, c, a, c, d].forEach(function (p) { vert(p, n, tone); }); }
    var UP = [0, 1, 0];
    ['A', 'B', 'C', 'D'].forEach(function (k) {
      var w = R.WALLS[k], U = w.U, N = w.N, len = w.len;
      /* a point of this wall: u along, y up (or 'top'), d into the room */
      var at = function (u, y, d, none, inD) {
        var top = y === 'top';
        return [w.o[0] + U[0] * u + N[0] * d, top ? .06 : y, w.o[2] + U[2] * u + N[2] * d, top ? 1 : 0,
          (inD || 0) * N[0], (inD || 0) * N[2]];
      };
      part('wall' + k, function () {
        quad(at(0, 0, -THICK), at(len, 0, -THICK), at(len, 'top', -THICK), at(0, 'top', -THICK), [-N[0], 0, -N[2]], 0);
        [[0, -1], [len, 1]].forEach(function (e) {
          quad(at(e[0], 0, -THICK), at(e[0], 0, 0), at(e[0], 'top', 0), at(e[0], 'top', -THICK), [U[0] * e[1], 0, U[2] * e[1]], 5);
        });
        quad(at(0, 'top', -THICK), at(len, 'top', -THICK), at(len, 'top', 0), at(0, 'top', 0), UP, 1);
        /* the edge reaches into the room far enough to close the mouldings under it */
        quad(at(0, 'top', 0), at(len, 'top', 0), at(len, 'top', 0, 0, 1), at(0, 'top', 0, 0, 1), UP, 1);
        /* the open ends of the crown and (where it reaches the corner) the skirting */
        [[0, -1], [len, 1]].forEach(function (e) {
          var n = [U[0] * e[1], 0, U[2] * e[1]], u = e[0] === 0 ? .02 : len - .02;
          for (var i = 0; i < CROWN.length - 1; i++) {
            quad(at(u, CROWN[i][0], 0), at(u, CROWN[i][0], CROWN[i][1]), at(u, CROWN[i + 1][0], CROWN[i + 1][1]), at(u, CROWN[i + 1][0], 0), n, 3);
          }
          if ((VIEW.skirtEnds && VIEW.skirtEnds[k] || []).indexOf(e[0]) < 0) return;
          for (i = 0; i < SKIRT.length - 1; i++) {
            quad(at(u, SKIRT[i][0], 0), at(u, SKIRT[i][0], SKIRT[i][1]), at(u, SKIRT[i + 1][0], SKIRT[i + 1][1]), at(u, SKIRT[i + 1][0], 0), n, 3);
          }
        });
        /* the pilasters stand further out than the edge reaches when the wall is low: close their tops */
        (VIEW.pilasters && VIEW.pilasters[k] || []).forEach(function (p) {
          quad(at(p[0], 'top', 0), at(p[1], 'top', 0), at(p[1], 'top', 3.2), at(p[0], 'top', 3.2), UP, 1);
        });
      });
    });
    function post(x0, z0, x1, z1) {
      var side = function (ax, az, bx, bz, n) {                 // outward faces are outside, the rest sawn
        var out = n[0] * (x0 + x1 - W) + n[2] * (z0 + z1 - L) > 0;
        quad([ax, 0, az], [bx, 0, bz], [bx, .06, bz, 1], [ax, .06, az, 1], n, out ? 0 : 5);
      };
      side(x0, z0, x1, z0, [0, 0, -1]); side(x1, z0, x1, z1, [1, 0, 0]); side(x1, z1, x0, z1, [0, 0, 1]); side(x0, z1, x0, z0, [-1, 0, 0]);
      quad([x0, .06, z0, 1], [x1, .06, z0, 1], [x1, .06, z1, 1], [x0, .06, z1, 1], UP, 1);
    }
    /* corners: A runs along z = 0, B along x = W, C along z = L, D along x = 0 */
    part('AD', function () { post(-THICK, -THICK, 0, 0); });
    part('AB', function () { post(W, -THICK, W + THICK, 0); });
    part('BC', function () { post(W, L, W + THICK, L + THICK); });
    part('CD', function () { post(-THICK, L, 0, L + THICK); });
    part('base', function () {
      var a = -THICK, b = W + THICK, c = -THICK, d = L + THICK;
      var side = function (x0, z0, x1, z1, n) { quad([x0, -SLAB, z0], [x1, -SLAB, z1], [x1, 0, z1], [x0, 0, z0], n, 2); };
      side(a, c, b, c, [0, 0, -1]); side(b, c, b, d, [1, 0, 0]); side(b, d, a, d, [0, 0, 1]); side(a, d, a, c, [-1, 0, 0]);
    });
    /* a soft pool of light on whatever the model stands on */
    part('pool', function () {
      var r = 235, y = -SLAB - .2;
      quad([W / 2 - r, y, L / 2 - r], [W / 2 + r, y, L / 2 - r], [W / 2 + r, y, L / 2 + r], [W / 2 - r, y, L / 2 + r], UP, 4);
    });
    return { data: new Float32Array(V), parts: parts };
  }

  /* ============ one view on the page ============ */
  function Bedroom(root) {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var key = root.getAttribute('data-model');
    var W = 0, L = 0, HIGH = 132, START = null, CENTRE = [0, 0, 0], ENTRY = null, LOOK = [0, 0, 0], VIEW = null, NAME = 'room';
    var url = function (attr, fallback) { return root.getAttribute(attr) || BASE + fallback + VER; };
    var urls = {
      geo: url('data-geo', 'geo.js'), atlasjs: url('data-atlasjs', 'atlas.js'), room: url('data-room', key + '.js'),
      light: url('data-light', key + '-light.webp'), atlas: url('data-atlas', 'atlas.webp'), looks: url('data-looks', 'looks.js')
    };
    /* the look and the time of day come from data-look and data-night on the frame (js/looks.js sets them from the address) */
    function lookNow() { return root.getAttribute('data-look') || ''; }
    function nightNow() { return root.getAttribute('data-night') === '1'; }
    function colourNow() { return root.getAttribute('data-colour') || ''; }
    function lightUrl() {
      var lk = lookNow(), nt = nightNow(), cl = colourNow();
      if ((!lk && !nt && !cl) || root.getAttribute('data-light') || !window.LibLooks) return urls.light;
      return BASE + window.LibLooks.lightName(key, lk, nt, cl) + VER;
    }

    var box = root.querySelector('.bv-box');
    var canvas = null, gl = null, M = null, S = null;     // the drawing surface, and the loaded model
    var UPG = null, accum = false, upMore = false, surfacesIn = 0;          // the finishing pipeline when the room asks for it (hdr), and its settling frames
    var main, shellProg, glowProg, vao, shellVao, quadVao, texRug, env, refl = {}, depthT = null, sized = '', pace = 0, hurry = false;
    var Wd = 1, Ht = 1, raf = 0, last = 0, seen = false, near = false, busy = false, broken = false, retries = 0;
    var full = false, ready = false;

    NAME = root.getAttribute('data-name') || 'room';
    var state;
    function reset() {
      state = {
        mode: 'out', yaw: START ? START.yaw : 0, yawTo: START ? START.yaw : 0, pitch: START ? START.pitch : .6, zoom: 1, zoomAt: 0,
        x: ENTRY ? ENTRY[0] : 0, z: ENTRY ? ENTRY[1] : 0, eyeY: 0, fov: 0, head: 0, tilt: 0, headTo: null,
        move: null, walk: null, cut: null, keys: {}
      };
    }
    reset();

    /* ---------------- controls ---------------- */
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    function button(cls, text, label, fn) {
      var b = el('button', cls, text); b.type = 'button';
      if (label) b.setAttribute('aria-label', label);
      b.addEventListener('click', fn);
      return b;
    }
    var bar = el('div', 'bv-bar'), hint = el('p', 'bv-hint'), ring = el('span', 'bv-ring'), say = el('p', 'bv-say');
    say.setAttribute('aria-live', 'polite'); hint.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    var inBtn = button('bv-go', 'Step inside', null, function () { stepIn(); });
    var outBtn = button('bv-go', 'See the whole room', null, function () { stepOut(); });
    var minus = button('bv-sq', '−', 'Zoom out', function () { zoom(-1); });
    var plus = button('bv-sq', '+', 'Zoom in', function () { zoom(1); });
    var fullBtn = button('bv-sq', '', 'Full screen', function () { setFull(!full); });
    fullBtn.appendChild(icon());
    [inBtn, outBtn, minus, plus, fullBtn].forEach(function (b) { bar.appendChild(b); });
    outBtn.hidden = true; bar.hidden = true;
    [hint, ring, bar, say].forEach(function (e) { box.appendChild(e); });

    /* ---------------- loading: a pill while a room arrives, a note when only the picture can be shown ---------------- */
    var SHOT = /[?&]shot\b/.test(location.search);
    var pill = el('p', 'bv-load'), pillText = el('span', 'bv-load-t'), pillPct = el('span', 'bv-load-n'), note = el('p', 'bv-note', 'Showing a picture while this room updates');
    var spin = el('span', 'bv-spin'); spin.setAttribute('aria-hidden', 'true'); pillPct.setAttribute('aria-hidden', 'true');
    pill.setAttribute('role', 'status'); note.setAttribute('role', 'status');
    [spin, pillText, pillPct].forEach(function (e) { pill.appendChild(e); });
    box.appendChild(pill); box.appendChild(note);
    var loading = '', pct = 0, wanted = [], switchText = '', old = null, fading = false;
    var RL = window.RoomLoader ? window.RoomLoader(box, NAME) : null;     // loader/loader.js: the room draws itself
    function percent() {
      if (loading !== 'first') return;
      pct = Math.max(pct, Math.min(99, Math.round(received(wanted) * 100)));
      pillPct.textContent = pct ? pct + '%' : '';
      if (RL) RL.first(pillText.textContent + ' ' + pillPct.textContent);
    }
    watchers.push(percent);
    function showLoad(kind, text) {
      loading = kind; pct = 0; pillPct.textContent = '';
      pillText.textContent = text;
      note.classList.remove('on');
      if (RL) { if (kind === 'first') RL.first(text); else RL.swap(/ by (day|night)$/.test(switchText) ? 'Changing the light\u2026' : switchText && 'Trying ' + switchText + '\u2026'); return; }
      pill.className = 'bv-load on ' + (kind === 'first' ? 'is-first' : 'is-switch');
    }
    function hideLoad() { loading = ''; pill.classList.remove('on'); if (RL) RL.done(); }
    /* what a switch is called on the pill: the theme if that changed, else the colour, else the time of day */
    function nameOf(a, night, c, was) {
      var LL = window.LibLooks, now = LL && LL.resolve(key, a, c), then = LL && LL.resolve(key, was[0], was[2]);
      if (!now) return '';
      if (then && then.key === now.key && !!was[1] !== !!night) return (now.colour.label || now.theme.label) + (night ? ' by night' : ' by day');
      return then && then.theme.id !== now.theme.id ? now.theme.label : (now.colour.label || now.theme.label);
    }
    /* a switch: the picture on screen stays, frozen, until the new room fades in over it */
    function hold() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; ready = false;
      dropOld();
      old = { canvas: canvas, gl: gl };
      if (canvas === document.activeElement) canvas.blur();
      canvas.classList.remove('is-drag'); canvas.classList.add('bv-old'); canvas.tabIndex = -1;
      UPG = null;
      canvas = null; gl = null; refl = {}; depthT = null; sized = '';
      bar.hidden = true; hint.classList.remove('on'); ring.classList.remove('on');
      root.classList.remove('is-ready'); box.classList.remove('is-ready');
    }
    function dropOld() {
      if (!old) return;
      var had = old.canvas, g = old.gl; old = null;
      had.remove();
      if (g && !g.isContextLost()) { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    }
    /* the first frame of a room is drawn: the pill goes, and the room fades in over the still or the last room */
    function reveal() {
      var c = canvas;
      drawnOnce = true; hideLoad();
      if (calm || SHOT) { dropOld(); return; }
      c.classList.add('bv-new'); fading = true;
      requestAnimationFrame(function () { requestAnimationFrame(function () { c.classList.add('on'); }); });
      setTimeout(function () { fading = false; c.classList.remove('bv-new', 'on'); if (c === canvas) dropOld(); }, 460);
    }
    function icon() {
      var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('width', '18'); s.setAttribute('height', '18'); s.setAttribute('aria-hidden', 'true');
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.7');
      s.appendChild(p); s.setCorners = function (closing) {
        p.setAttribute('d', closing ? 'M7 2v5H2M13 2v5h5M18 13h-5v5M2 13h5v5' : 'M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5');
      };
      s.setCorners(false);
      return s;
    }
    var hintTimer = 0, hinted = {};
    function tip(mode) {
      clearTimeout(hintTimer);
      if (hinted[mode]) { hint.classList.remove('on'); return; }
      hint.textContent = mode === 'in' ? 'Drag to look. ' + (coarse ? 'Tap' : 'Click') + ' the floor to walk' : 'Drag sideways to turn';
      hint.classList.add('on');
      hintTimer = setTimeout(function () { hint.classList.remove('on'); }, 6000);
    }
    function used() { hinted[state.mode === 'in' ? 'in' : 'out'] = true; hint.classList.remove('on'); }

    function labels() {
      var inside = state.mode === 'in' || (state.move && state.move.to === 'in');
      inBtn.hidden = inside; outBtn.hidden = !inside; minus.hidden = plus.hidden = inside;
      minus.setAttribute('aria-disabled', state.zoomAt === 0 ? 'true' : 'false');
      plus.setAttribute('aria-disabled', state.zoomAt === ZOOMS.length - 1 ? 'true' : 'false');
      if (canvas) canvas.setAttribute('aria-label', inside ?
        'Inside the ' + NAME + ', 3D view. Arrow keys or W A S D walk and turn, R and F look up and down, Escape goes back out.' :
        'The whole ' + NAME + ', 3D view. Left and right arrows turn it, plus and minus zoom, Enter steps inside.');
    }

    function zoom(d) { state.zoomAt = clamp(state.zoomAt + d, 0, ZOOMS.length - 1); if (calm) state.zoom = ZOOMS[state.zoomAt]; labels(); used(); paint(); }

    /* ---------------- cameras ---------------- */
    /* how far off the model must be so that it fits all the way round, in a frame of this shape */
    var fits = {};
    function fit(aspect, pitch) {
      var key = aspect.toFixed(2) + ':' + pitch.toFixed(2);
      if (fits[key]) return fits[key];
      var tv = Math.tan(FOV / 2), th = tv * aspect, TOP = .94, BOT = -.74;
      var measure = function (dist) {
        var x = 0, lo = 1e9, hi = -1e9;
        for (var i = 0; i < 36; i++) {
          var yaw = i * PI / 18, eye = orbitEye(yaw, pitch, dist);
          var back = norm(sub(eye, CENTRE)), right = norm(cross([0, 1, 0], back)), up = cross(back, right);
          var pts = [];
          [-THICK, W + THICK].forEach(function (px) { [-THICK, L + THICK].forEach(function (pz) { pts.push([px, -SLAB, pz], [px, STUB, pz]); }); });
          standing(eye, null).forEach(function (on, k) {
            if (!on) return;
            var w = WALLS[k];
            [0, w.len].forEach(function (u) { pts.push([w.o[0] + w.U[0] * u - w.N[0] * THICK, HIGH, w.o[2] + w.U[2] * u - w.N[2] * THICK]); });
          });
          pts.forEach(function (p) {
            var d = sub(p, eye), z = -dot(d, back);
            var sx = dot(d, right) / z / th, sy = dot(d, up) / z / tv;
            x = Math.max(x, Math.abs(sx)); lo = Math.min(lo, sy); hi = Math.max(hi, sy);
          });
        }
        return { x: x, lo: lo, hi: hi };
      };
      var a = 260, b = 2600;
      for (var it = 0; it < 22; it++) {
        var m = (a + b) / 2, r = measure(m);
        if (r.x > .96 || r.hi - r.lo > TOP - BOT) a = m; else b = m;
      }
      var got = measure(b);
      return (fits[key] = { dist: b, mid: (got.lo + got.hi) / 2, centre: (TOP + BOT) / 2 });
    }
    var WALLS = null;                                    // set when the model is in
    function orbitEye(yaw, pitch, dist) {
      return [CENTRE[0] + dist * Math.cos(pitch) * Math.sin(yaw), CENTRE[1] + dist * Math.sin(pitch), CENTRE[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
    }
    function orbitCam(yaw) {
      var fill = (VIEW && VIEW.fill) || 1;                 // a room may open closer than the fit-all-round distance
      var aspect = Wd / Ht, f = fit(aspect, state.pitch), p11 = state.zoom * fill / Math.tan(FOV / 2);
      return { eye: orbitEye(yaw === undefined ? state.yaw : yaw, state.pitch, f.dist), at: CENTRE.slice(),
        p00: p11 / aspect, p11: p11, sx: 0, sy: f.centre - f.mid * state.zoom * fill };
    }
    function lensIn() {
      if (state.fov) return state.fov;
      var aspect = Wd / Ht;
      return Math.min(78 * RAD, 2 * Math.atan(Math.tan(41 * RAD) / aspect));
    }
    function insideCam() {
      var ey = state.eyeY || EYE, eye = [state.x, ey, state.z], c = Math.cos(state.tilt), p11 = 1 / Math.tan(lensIn() / 2);
      return { eye: eye, at: [eye[0] + 110 * c * Math.sin(state.head), eye[1] + 110 * Math.sin(state.tilt), eye[2] + 110 * c * Math.cos(state.head)],
        p00: p11 * Ht / Wd, p11: p11, sx: 0, sy: 0 };
    }
    function camera() {
      var m = state.move;
      if (!m) return state.mode === 'in' ? insideCam() : orbitCam();
      /* go round the model to the side you will be facing from, and only then come down (and the
         other way about on the way out): otherwise the room spins under you as you cross it */
      var via = state.head + PI, into = m.to === 'in';
      var turned = into ? state.yaw + wrapAngle(via - state.yaw) * glide(m.t / .65)
        : via + wrapAngle(state.yaw - via) * glide((m.t - .35) / .65);
      var a = into ? orbitCam(turned) : insideCam(), b = into ? insideCam() : orbitCam(turned);
      var k = glide(into ? (m.t - .12) / .88 : m.t / .88), inEye = (into ? b : a).eye;
      var lift = [inEye[0], 285, inEye[2]];                  // up and over the walls, then down
      var q = 1 - k;
      var eye = [0, 1, 2].map(function (i) { return q * q * a.eye[i] + 2 * q * k * lift[i] + k * k * b.eye[i]; });
      var j = glide(clamp(into ? k * 1.1 : k * 1.1 - .1, 0, 1));
      var p11 = 1 / mix(1 / a.p11, 1 / b.p11, k);
      return { eye: eye, at: mix3(a.at, b.at, j), p00: p11 * Ht / Wd, p11: p11, sx: 0, sy: mix(a.sy, b.sy, k) };
    }

    /* which walls stand: those you look at from inside. A little give, so none flutters */
    function standing(eye, was) {
      return ['A', 'B', 'C', 'D'].map(function (n, k) {
        var w = WALLS[k], d = dot(sub(eye, w.o), w.N);
        return d > (was && !was[k] ? 12 : 3);
      });
    }

    function stepIn() {
      if (!ready || state.mode === 'in' || state.move) return;
      var at = S.walk.nearest(ENTRY[0], ENTRY[1]);
      state.x = at[0]; state.z = at[1];
      state.head = Math.atan2(LOOK[0] - at[0], LOOK[2] - at[1]);
      state.tilt = Math.atan2(LOOK[1] - EYE, Math.hypot(LOOK[0] - at[0], LOOK[2] - at[1]));
      travel('in');
      say.textContent = 'You are inside the ' + NAME + '.';
    }
    function stepOut() {
      if (!ready || state.mode !== 'in' || state.move) return;
      state.walk = null; state.keys = {};
      travel('out');
      say.textContent = 'The whole ' + NAME + '.';
    }
    function travel(to) {
      var focus = document.activeElement === inBtn || document.activeElement === outBtn;
      used();
      if (calm) { state.mode = to; arrived(); }
      else state.move = { to: to, t: 0 };
      labels();
      if (focus) (to === 'in' ? outBtn : inBtn).focus({ preventScroll: true });
      paint();
    }
    function arrived() { tip(state.mode); labels(); }

    /* ---------------- walking ---------------- */
    function walkTo(x, z) {
      var route = S.walk.path([state.x, state.z], [x, z]), len = 0, i;
      for (i = 1; i < route.length; i++) len += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
      if (len < 2) return;
      state.walk = { route: route, len: len, t: 0, ms: clamp(len * 16, 500, 2600) };
      state.headTo = null;
      if (calm) { var end = route[route.length - 1], prev = route[route.length - 2]; state.x = end[0]; state.z = end[1]; state.head = Math.atan2(end[0] - prev[0], end[1] - prev[1]); settle(); state.walk = null; if (state.headTo !== null) { state.head = state.headTo; state.headTo = null; } }
      paint();
    }
    /* arriving with your nose to a wall shows nothing: turn to the room */
    function settle() {
      var dx = Math.sin(state.head), dz = Math.cos(state.head), d = 1e9;
      if (dx > 1e-4) d = Math.min(d, (W - state.x) / dx); if (dx < -1e-4) d = Math.min(d, -state.x / dx);
      if (dz > 1e-4) d = Math.min(d, (L - state.z) / dz); if (dz < -1e-4) d = Math.min(d, -state.z / dz);
      if (d < 46) state.headTo = Math.atan2(W * .45 - state.x, L * .47 - state.z);
    }
    function along(w, s) {
      var left = s * w.len, i = 1;
      for (; i < w.route.length - 1; i++) {
        var l = Math.hypot(w.route[i][0] - w.route[i - 1][0], w.route[i][1] - w.route[i - 1][1]);
        if (left <= l) break;
        left -= l;
      }
      var a = w.route[i - 1], b = w.route[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = clamp(left / len, 0, 1);
      return { x: mix(a[0], b[0], k), z: mix(a[1], b[1], k), head: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    /* one step by key, sliding round what is in the way */
    function moveBy(dist, dir) {
      var tries = [0, .5, -.5, 1, -1, 1.45, -1.45];
      for (var i = 0; i < tries.length; i++) {
        var a = dir + tries[i], k = Math.cos(tries[i]);
        var x = state.x + Math.sin(a) * dist * k, z = state.z + Math.cos(a) * dist * k;
        if (S.walk.free(x, z)) { state.x = x; state.z = z; return true; }
      }
      return false;
    }
    /* what a click in the view landed on: follow the ray until it meets the floor or a thing */
    function floorAt(px, py) {
      var c = camera(), m = matrices(c), nx = px / Wd * 2 - 1, ny = 1 - py / Ht * 2;
      var vx = (nx - c.sx) / c.p00, vy = (ny - c.sy) / c.p11;
      var d = [0, 1, 2].map(function (i) { return m.right[i] * vx + m.up[i] * vy - m.back[i]; });
      d = norm(d);
      for (var s = 4; s < 420; s += 1.5) {
        var x = c.eye[0] + d[0] * s, y = c.eye[1] + d[1] * s, z = c.eye[2] + d[2] * s;
        if (y > HIGH) return null;
        if (x < 1 || x > W - 1 || z < 1 || z > L - 1 || y <= 0 || y <= S.walk.height(x, z)) return [x, z];
      }
      return null;
    }

    /* ---------------- shaders ---------------- */
    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function program(vs, fs, names) {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      return { p: p, u: u };
    }
    /* the surfaces are shaded by kind (geo.js gives every material one); the light is the baked light */
    function programs() {
      var G = S.G, V = VIEW, mats = G.MATS, n = mats.length, k = {};
      KINDS.forEach(function (name, i) { k[name] = i; });
      var num = function (v) { return v.toFixed(8); };
      var VS = '#version 300 es\n' +
        'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec2 aUv;layout(location=3)in float aMat;uniform sampler2D uLight;' +
        'uniform mat4 uVP,uModel,uMirror;out vec3 vN,vW,vG;out float vY;out vec2 vUv;flat out int vMat;uniform float uFlat;uniform int uRows;uniform vec4 uLay;uniform float uLayP;' +
        'void main(){vec4 w=uModel*vec4(aPos,1.);vW=w.xyz;vY=aPos.y;vN=mat3(uModel)*aNrm;vUv=aUv;' +
        'vec3 L=uFlat>.5?vec3(.3):texelFetch(uLight,ivec2(gl_VertexID%512,gl_VertexID/512),0).rgb;vG=L*L*6.;' +
        'if(uRows>0&&uFlat<.5){vec3 B=texelFetch(uLight,ivec2(gl_VertexID%512,gl_VertexID/512+uRows),0).rgb;vG=vG*uLay.rgb+pow(B*B*6.,vec3(uLayP))*uLay.a;}vMat=int(aMat+.5);' +
        'gl_Position=uVP*(uMirror*w);}';
      var FS = '#version 300 es\nprecision highp float;precision highp int;' +
        'in vec3 vN,vW,vG;in float vY;in vec2 vUv;flat in int vMat;' +
        'uniform vec3 uAlb[' + n + '],uEm[' + n + '],uP[' + n + '],uEye;uniform int uKind[' + n + '];uniform sampler2D uAtlas,uRefl;uniform samplerCube uEnv;' +
        'uniform vec2 uRes;uniform vec4 uClip;uniform float uCut,uAlpha,uPass,uExp,uBack,uStep,uFlat;out vec4 o;' +
        'uniform sampler2D uDepth;uniform mat4 uIVP;uniform vec3 uBox,uAO;uniform vec4 uLamp[20],uAim[20];uniform int uLampN;' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}' +
        'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
        'vec3 env(vec3 r,float lod){vec3 c=textureLod(uEnv,r,lod).rgb;return c*c*4.;}' + (UPG ? 'uniform sampler2D uTexS,uTexT,uTexV,uTexB,uTexL;' + window.Upgrade.GLSL +
          /* the floor's own reflection, blurred: polished, honed or oiled by gloss */
          'vec3 flr(vec3 r,vec2 w){if(uPass<.5){vec2 s=gl_FragCoord.xy/uRes+w*.004;vec3 rf=textureLod(uRefl,s,1.6).rgb*.55+textureLod(uRefl,s,3.4).rgb*.45;return rf*rf*4.;}return env(r,3.);}' +
          /* boards: grain along u (inches), each board its own cut of the log; w is the board width across v */
          'float grain(vec2 g,float w){float row=floor(g.y/w),h=fract(sin(row*91.7+7.)*4375.5);vec2 tq=vec2(g.x/72.+h*5.3,g.y/30.+h*2.1);return mix(texture(uTexT,tq).r,texture(uTexT,tq*vec2(.47,.29)+.61).r,.3);}' +
          'float seam(float d,float w){return 1.-smoothstep(0.,w,d);}' : '') +
        (UPG ? 'vec3 tone(vec3 x){return x*uExp*vec3(' + (V.balance || [1, 1, 1]).map(num).join(',') + ');}vec3 toneSdr(vec3 x){x*=uExp*vec3(' : 'vec3 tone(vec3 x){x*=uExp*vec3(') + (V.balance || [1, 1, 1]).map(num).join(',') + ');x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1.07);x=clamp(mix(x,x*x*(3.-2.*x),.24),0.,1.);' + (V.lift ? 'x+=' + num(V.lift) + '*x*(1.-x)*(1.-x);' : '') + 'return x;}' +
        /* plaster: soft clouds, the sweep of the trowel and a fine relief lit from one side */
        'float fb3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
        'float relief(vec2 q){return fb3(q*.16)+.35*noise(q*.9)+.12*noise(q*3.1);}' +
        'float plaster(vec2 q,float k){float cloud=fb3(q*.03+3.)-.44,sweep=noise(vec2(q.x*.045+q.y*.02,q.y*.22+2.))-.5,e=relief(q)-relief(q+vec2(.7,.5));return 1.+k*(.16*cloud+.05*sweep+.44*k*e);}' +
        /* shade where things meet: the room in front of this point, read back from the depth of the frame */
        'float shade(vec3 n){vec2 uv=gl_FragCoord.xy/uRes;vec2 rad=uAO.xy*gl_FragCoord.w;float a=.6,acc=0.;' +
        'for(int i=0;i<14;i++){float t=(float(i)+.5)/14.;float an=a+float(i)*2.39996;vec2 suv=(floor((uv+vec2(cos(an),sin(an))*rad*sqrt(t))*uRes)+.5)/uRes;float d=texture(uDepth,suv).r;' +
        'vec4 h=uIVP*vec4(suv*2.-1.,d*2.-1.,1.);vec3 dv=h.xyz/h.w-vW;float l2=dot(dv,dv);acc+=max(dot(n,dv)*inversesqrt(l2+.01)-.16,0.)*(1.-smoothstep(uAO.z*uAO.z*.3,uAO.z*uAO.z*2.6,l2));}' +
        'return 1.-min(.72,acc/14.*1.9);}' +
        'void main(){' +
        'if(vY>uCut||dot(vW,uClip.xyz)<uClip.w)discard;if(uPass>2.5){if(uKind[vMat]==' + k.voile + ')discard;o=vec4(0.);return;}' +
        'vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);vec3 r=reflect(-v,n);' +
        'float fres=pow(1.-nv,5.);vec3 G=vG,alb=uAlb[vMat],em=uEm[vMat],P=uP[vMat],c;int k=uKind[vMat];vec3 an=abs(n);' +
        'vec2 q=an.x>.6?vW.zy:(an.z>.6?vW.xy:vW.xz);' +
        'if(uFlat>.5)G=vec3(.34+.5*max(dot(n,normalize(vec3(-.4,.8,.45))),0.))*vec3(1.,.93,.82);' +
        /* something near a wall, seen from the wall's side: it was baked in that wall's shadow */
        'float back=max(max(step(vW.z,20.)*-n.z,step(' + num(S.P.L - 20) + ',vW.z)*n.z),max(step(vW.x,16.)*-n.x,step(' + num(S.P.W - 18) + ',vW.x)*n.x));' +
        'if(uBack>.5&&uFlat<.5)G=mix(G,max(G,vec3(.50,.43,.35)*(.8+.2*clamp(vW.y/60.,0.,1.))),smoothstep(.15,.6,back));' +
        /* corners and edges of the room gather shade */
        'vec3 lo=max(vW,0.),hi=max(uBox-vW,0.);vec3 e3=exp(-vec3(min(lo.x,hi.x),lo.y,min(lo.z,hi.z))/vec3(13.,7.,13.)),wn=1.-abs(n);' +
        'G*=(1.-.24*wn.x*e3.x)*(1.-.2*wn.y*e3.y)*(1.-.24*wn.z*e3.z);' +
        /* each downlight and spot throws a pool of light on the wall it is near */
        'if(uLampN>0&&n.y<.5&&uFlat<.5){vec3 acc=vec3(0.);for(int i=0;i<20;i++){if(i>=uLampN)break;vec3 d=vW-uLamp[i].xyz;float d2=dot(d,d),inv=inversesqrt(d2),ca=dot(d,uAim[i].xyz)*inv;' +
        'acc+=smoothstep(uAim[i].w,uAim[i].w+.26,ca)*max(dot(n,-d)*inv,0.)*uLamp[i].w/(d2+90.);}G+=vec3(1.,.86,.66)*min(acc,vec3(1.6));}' +
        'if(uAO.z>0.&&uPass<.5)G*=shade(n);' +
        'vec2 wq=an.y>.6?vW.xz:vec2(vW.x+vW.z,vW.y);' +
        (UPG ? /* with the finishing pipeline: image textures for stone, timber, velvet and boucle, and the material functions */
          'if(k==' + k.marble + '){vec2 mq=q/30.;vec3 t=texture(uTexS,mq).rgb,t2=texture(uTexS,mq*.43+.27).rgb;alb*=.93+.12*t.r;' +
            'float vn=max(smoothstep(.18,.72,t.g),.7*smoothstep(.3,.8,t2.g));alb=mix(alb,alb*vec3(.34,.33,.33),.85*vn);alb=mix(alb,alb*vec3(1.05,1.,.93),.35*t2.r);c=upLacquer(alb,G,nv,env(r,1.4),.75);}' +
          'else if(k==' + k.limewash + '){float a=texture(uTexL,q/96.).r,b=texture(uTexL,q/37.+.31).r,d=texture(uTexL,vec2(q.x/14.,q.y/55.)+.7).r;' +
            'float m=(a-.5)*1.4+(b-.5)*.6+(d-.5)*.08;alb*=clamp(1.+1.7*m,.7,1.3);c=alb*G+env(r,6.)*(.008+.04*fres);}' +
          'else if(k==' + k.oakfloor + '||k==' + k.stonefloor + '||k==' + k.boardsX + '||k==' + k.boardsU + '||k==' + k.boardsV + '){' +
            'vec2 f=vW.xz;float gl;' +
            'if(k==' + k.oakfloor + '){float row=floor(f.y/8.),off=fract(sin(row*12.99)*437.58)*96.,u=f.x+off,col=floor(u/96.),id=fract(sin(row*78.23+col*37.72)*4375.85);' +
              'float gr=grain(vec2(u+id*61.,f.y),8.);alb=vec3(.37,.245,.14)*(.8+.34*id)*(.4+1.1*gr);' +
              'float dy=min(fract(f.y/8.),1.-fract(f.y/8.))*8.,dx=min(fract(u/96.),1.-fract(u/96.))*96.;alb*=1.-.5*seam(min(dx,dy),.16);gl=.32;}' +
            'else if(k==' + k.stonefloor + '){vec3 t=texture(uTexS,f/44.).rgb,t2=texture(uTexS,f/101.+.4).rgb;alb*=.82+.36*mix(t.r,t2.r,.4);' +
              'float vn=max(smoothstep(.05,.38,t.g),.8*smoothstep(.08,.45,t2.g));alb=mix(alb,P,.9*vn);alb*=.96+.08*t.b;' +
              'vec2 tf=fract(f/vec2(48.,24.)),dd=min(tf,1.-tf)*vec2(48.,24.);alb*=1.-.45*seam(min(dd.x,dd.y),.12);gl=.22;}' +
            'else{vec2 g=k==' + k.boardsX + '?f:(k==' + k.boardsU + '?vec2(f.x+f.y,f.y-f.x)*.7071:vec2(f.y-f.x,f.x+f.y)*.7071);' +
              'alb*=(.38+1.12*grain(g,k==' + k.boardsX + '?6.8:4.5))*(k==' + k.boardsX + '?vec3(.84,.74,.62):vec3(1.));gl=.3;}' +
            'c=upLacquer(alb,G,nv,flr(r,f*.01),gl);}' +
          'else if(k==' + k.boucle + '){vec2 bq=q/15.;vec4 px=texture(uTexB,bq);float cl=texture(uTexB,q/41.+.5).b;vec3 nb=upBump(n,vW,bq,upSlope(px,.9));float nb2=clamp(dot(nb,v),0.,1.);' +
            'c=upCloth(alb*(.9+.16*cl),G*(1.+.35*pow(1.-nb2,3.)),nb2,.3+.7*px.b);}' +
          'else if(k==' + k.stone + '){vec2 sq=q/48.;vec3 t=texture(uTexS,sq).rgb,t2=texture(uTexS,sq*.41+.37).rgb;float cl=mix(t.r,t2.r,.35);' +
          'alb*=.88+.24*cl;alb=mix(alb,alb*vec3(1.08,1.01,.92),.4*t2.b);alb=mix(alb,alb*.62,.55*t.g);c=upLacquer(alb,G,nv,env(r,2.),.3);}' +
          'else if(k==' + k.wood + '){vec2 g=an.y>.6?vec2(vW.x,vW.z):vec2(vW.y,vW.x+vW.z);vec2 tq=vec2(g.x/72.,g.y/36.);float l=texture(uTexT,tq).r,l2=texture(uTexT,tq*vec2(.5,.31)+.43).r;' +
          'float gr=mix(l,l2,.3);alb*=.7+.55*gr;c=upLacquer(alb,G,nv,env(r,3.),.3);}' +
          'else if(k==' + k.velvet + '){vec2 vq=q/16.;vec4 px=texture(uTexV,vq);float cr=texture(uTexV,q/57.+.3).b;vec3 nb=upBump(n,vW,vq,upSlope(px,.85));float nb2=clamp(dot(nb,v),0.,1.);c=upVelvet(alb*clamp(1.+3.6*(cr-.5),.62,1.38),G,nb2,px.b,1.6)+env(r,5.)*.012;}' +
          'else if(k==' + k.fabric + '){float wv=noise(vec2(q.x*6.,q.y*58.))*.5+noise(vec2(q.x*58.,q.y*6.))*.5;alb*=.88+.2*wv+.06*noise(q*.5+3.);c=upCloth(alb,G*(1.+.3*pow(1.-nv,3.)),nv,.8+.2*wv);}' +
          'else if(k==' + k.metal + '){c=upMetal(P,nv,env(r,1.2),G,.7)+P*pow(max(dot(r,normalize(vec3(-.5,.65,.4))),0.),24.)*.22*G;}' +
          'else if(k==' + k.satin + '){c=upLacquer(alb,G,nv,env(r,3.),.45);}' +
          'else ' : '') +
        'if(k==' + k.matte + '){alb*=plaster(wq,.17)*(.992+.016*noise(wq*5.));c=alb*G+env(r,6.)*(.01+.08*fres);}' +
        'else if(k==' + k.satin + '){c=alb*G+env(r,3.)*(.03+.3*fres);}' +
        'else if(k==' + k.metal + '){vec3 F=mix(P,vec3(1.,.9,.7),fres);c=F*(env(r,1.2)*.72+G*.17)+F*pow(max(dot(r,normalize(vec3(-.5,.65,.4))),0.),24.)*.22*G;}' +
        'else if(k==' + k.floor + '){vec2 q2=vW.xz/34.;vec2 warp=vec2(fbm(q2*1.3),fbm(q2*1.3+5.2));' +
        'float a=abs(fbm(q2+warp*2.2)-.5),b=abs(fbm(q2*2.6+warp*3.1+9.)-.5);float vein=smoothstep(.05,0.,a),fine=smoothstep(.022,0.,b);' +
        'alb=mix(alb,P,vein*.55);alb=mix(alb,P*.85,fine*.35);alb*=.94+.1*fbm(q2*3.);' +
        'vec2 tile=abs(fract(vW.xz/48.)-.5);float joint=smoothstep(.4965,.4995,max(tile.x,tile.y));alb*=1.-.26*joint;' +
        'vec3 rf;if(uPass<.5){vec2 s=gl_FragCoord.xy/uRes+(warp-.5)*.004;rf=textureLod(uRefl,s,1.4).rgb*.6+textureLod(uRefl,s,3.2).rgb*.4;rf=rf*rf*4.;}else rf=env(r,3.);' +
        'c=alb*G+rf*(.06+.7*fres);}' +
        'else if(k==' + k.fabric + '){alb*=.95+.07*noise(q*3.1)+.04*noise(q*.6+5.);c=alb*G*(1.+.4*pow(1.-nv,3.));}' +
        'else if(k==' + k.velvet + '){alb*=.93+.1*noise(q*2.6);c=alb*G*(1.+1.7*pow(1.-nv,3.))+env(r,5.)*(.012+.05*fres);}' +
        'else if(k==' + k.glass + '){c=em*(.10+.30*pow(nv,2.))+env(r,1.)*(.12+.5*fres)+alb*G*.25;}' +
        'else if(k==' + k.emit + '){vec3 e=em/(1.+.34*max(em.r,max(em.g,em.b)));c=e*.42+alb*G;}' +
        'else if(k==' + k.tex + '){vec3 t=pow(texture(uAtlas,vUv).rgb,vec3(2.2));c=t*G*.92+env(r,4.)*.012;}' +
        'else if(k==' + k.stone + '){float a=fbm(q*.045+2.),b=fbm(vec2(q.x*.5,q.y*.035)+7.),f=fbm(vec2(q.x*2.6,q.y*.2)+3.);alb*=.84+.3*a;alb=mix(alb,alb*vec3(1.12,1.02,.9),b);alb*=.955+.09*f;alb*=1.-.1*smoothstep(.62,.9,noise(vec2(q.x*1.6,q.y*.45)));c=alb*G+env(r,2.)*(.04+.26*fres);}' +
        'else if(k==' + k.wood + '){vec2 g=an.y>.6?vec2(vW.x*.2,vW.z*2.3):vec2(vW.y*.16,(vW.x+vW.z)*2.3);float gr=fbm(g)*.6+.4*noise(g*vec2(.6,5.)),fig=fbm(g*vec2(.35,.12)+9.);alb*=(.8+.34*gr)*(.93+.14*fig);c=alb*G+env(r,3.)*(.03+.26*fres);}' +
        'else if(k==' + k.cane + '){vec2 w=q*1.15;float a=abs(sin((w.x+w.y)*3.4)),b=abs(sin((w.x-w.y)*3.4));float st=max(smoothstep(.3,.7,a),smoothstep(.3,.7,b));alb*=mix(.2,1.05,st);c=alb*G+env(r,4.)*.02;}' +
        'else if(k==' + k.weave + '){alb*=.84+.24*(noise(vec2(q.x*5.,q.y*85.))*.6+noise(vec2(q.x*85.,q.y*5.))*.4);alb*=.96+.06*fbm(q*.06);c=alb*G+env(r,6.)*(.008+.08*fres);}' +
        'else if(k==' + k.shade + '){vec3 e=em/(1.+.45*max(em.r,max(em.g,em.b)));c=e*(.3+.55*pow(nv,1.6))+alb*G*.3;c/=1.+.9*max(c.r,max(c.g,c.b));}' +
        'else if(k==' + k.sheer + '){vec3 e=em/(1.+.45*max(em.r,max(em.g,em.b)));c=e*(.36+.4*pow(nv,2.))*(.82+.18*smoothstep(0.,96.,vW.y))+alb*G*.4;}' +
        /* a sheer curtain: lit from behind; it is drawn last and blended, so the window shows through it */
        'else if(k==' + k.voile + '){c=alb*(G*.6+em*1.15)*(.66+.34*pow(nv,1.5));}' +
        /* what is outside the glass: a pale sky, warmer and hazier low down, over a soft line of trees */
        'else if(k==' + k.sky + '){float hgt=clamp(q.y/104.,0.,1.);vec3 e=em/(1.+.45*max(em.r,max(em.g,em.b)));vec3 sk=mix(vec3(1.,.94,.84),vec3(.88,.94,1.),smoothstep(.2,.95,hgt))*(.36+.3*hgt);' +
        'float tl=.24+.11*fbm(vec2(q.x*.035,2.))+.035*noise(vec2(q.x*.33,5.));sk=mix(sk,vec3(.19,.25,.16),.62*(1.-smoothstep(tl-.05,tl+.05,hgt)));c=e*sk;}' +
        'else if(k==' + k.leaf + '){alb*=.55+.9*noise(q*.9+3.);c=alb*G*(1.+.3*pow(1.-nv,2.))+vec3(.02,.03,.008)*G+env(r,3.)*.03;}' +
        'else if(k==' + k.screen + '){c=env(r,1.)*(.035+.4*fres*(1.-.93*uStep))+.002;}' +
        'else if(k==' + k.glassy + '){c=alb*G*.6+env(r,1.)*(.2+.55*fres)+pow(fres,.5)*vec3(.03);}' +
        'else if(k==' + k.zebra + '){float st=smoothstep(.32,.68,fract(vW.y/7.5));c=mix(alb*G*.55,em*.95+alb*G*.3,st);}' +
        'else c=em*.5+alb*G;' +
        'if(uPass>.5){o=vec4(sqrt(clamp(c/4.,0.,1.)),1.);return;}' +
        (UPG ? 'o=vec4(tone(c)*uAlpha,uAlpha);}' : 'vec3 col=tone(c);col+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(col*uAlpha,uAlpha);}');
      main = program(VS, FS, ['uVP', 'uModel', 'uMirror', 'uAlb', 'uEm', 'uP', 'uKind', 'uEye', 'uAtlas', 'uRefl', 'uEnv', 'uRes', 'uCut', 'uAlpha', 'uPass', 'uExp', 'uLight', 'uClip', 'uBack', 'uStep', 'uFlat', 'uDepth', 'uIVP', 'uBox', 'uAO', 'uLamp', 'uAim', 'uLampN', 'uTexS', 'uTexT', 'uTexV', 'uTexB', 'uTexL', 'uRows', 'uLay', 'uLayP']);

      shellProg = program('#version 300 es\n' +
        'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aEdge;layout(location=2)in vec3 aNrm;layout(location=3)in float aTone;' +
        'uniform mat4 uVP;uniform float uTop,uOver;out vec3 vW,vN;flat out int vTone;' +
        'void main(){vec3 p=aPos;if(aEdge.x>.5)p.y+=uTop;else if(aTone>2.5&&aTone<3.5)p.y=min(p.y,uTop);p.xz+=aEdge.yz*uOver;' +
        'vW=p;vN=aNrm;vTone=int(aTone+.5);gl_Position=uVP*vec4(p,1.);}',
        '#version 300 es\nprecision highp float;precision highp int;in vec3 vW,vN;flat in int vTone;out vec4 o;' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'void main(){' +
        'if(vTone==4){float d=length((vW.xz-vec2(' + num(S.P.W / 2) + ',' + num(S.P.L / 2) + '))/' + num(Math.max(S.P.W, S.P.L) * .62 + 70) + ');float a=pow(max(0.,1.-d),2.2);o=vec4(' + (UPG ? 'pow(vec3(.105,.074,.036)*a,vec3(2.2))' : 'vec3(.105,.074,.036)*a+(hash(gl_FragCoord.xy)-.5)/255.*step(.001,a)') + ',0.);return;}' +
        'float lit=max(0.,dot(vN,normalize(vec3(-.45,.8,.42))));vec3 c;' +
        'if(vTone==1)c=vec3(.775,.71,.59);' +
        'else if(vTone==3)c=vec3(.70,.64,.53);' +
        'else if(vTone==5)c=vec3(.56,.505,.41)*(.86+.24*lit);' +
        'else if(vTone==2)c=vec3(.165,.137,.112)*(.78+.45*lit);' +
        'else c=vec3(.265,.222,.178)*(.72+.5*lit)*(.86+.14*clamp(vW.y/' + num(S.P.HIGH) + ',0.,1.));' +
        (UPG ? 'o=vec4(pow(max(c,0.),vec3(2.2)),1.);}' : 'o=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);}'), ['uVP', 'uTop', 'uOver']);

      glowProg = program('#version 300 es\nlayout(location=0)in vec2 a;uniform vec4 uRect;out vec2 q;void main(){q=a;gl_Position=vec4(uRect.xy+a*uRect.zw,0.,1.);}',
        '#version 300 es\nprecision highp float;uniform vec3 uTint;in vec2 q;out vec4 o;void main(){float d=length(q);float a=pow(max(0.,1.-d),2.4);o=vec4(uTint*a,0.);}', ['uRect', 'uTint']);

      gl.useProgram(main.p);
      var alb = [], em = [], pp = [], kind = [], hk = UPG && V.hdr && V.hdr.kinds || {}, upKinds = Object.assign({}, hk['*'], hk[S.spec.look] || hk[''] || {});          // with the pipeline: the look's surfaces
      mats.forEach(function (mm) {
        alb.push.apply(alb, S.R.albedo[mm.name] || mm.albedo); em.push.apply(em, S.R.emit[mm.name] || mm.emit);
        pp.push.apply(pp, (S.spec.p && S.spec.p[mm.name]) || mm.p); kind.push(k[(UPG && upKinds[mm.name]) || (S.spec.kind && S.spec.kind[mm.name]) || mm.kind]);
      });
      gl.uniform3fv(main.u.uAlb, alb); gl.uniform3fv(main.u.uEm, em); gl.uniform3fv(main.u.uP, pp); gl.uniform1iv(main.u.uKind, kind);
      gl.uniform1i(main.u.uAtlas, 1); gl.uniform1i(main.u.uRefl, 2); gl.uniform1i(main.u.uEnv, 3); gl.uniform1i(main.u.uLight, 4);
      gl.uniform1f(main.u.uExp, V.exposure); gl.uniform1f(main.u.uStep, 0); gl.uniform1f(main.u.uFlat, FLAT ? 1 : 0);
      gl.uniform1i(main.u.uDepth, 5); gl.uniform3f(main.u.uBox, S.P.W, S.P.HIGH, S.P.L); gl.uniform3f(main.u.uAO, 0, 0, 0);
      var hl = V.hdr && V.hdr[S.night ? 'night' : 'day'], lay = hl && hl.layers || (S.night ? LAYER_NIGHT : LAYER_DAY);          // view.hdr.day / .night may carry their own layers
      gl.uniform1i(main.u.uRows, S.layers || 0); gl.uniform4f(main.u.uLay, lay[0], lay[1], lay[2], lay[3]); gl.uniform1f(main.u.uLayP, S.layers && (UP_Q.layp || S.night && nightLook().layp || lay[4]) || 1);
      if (UPG) { gl.uniform1i(main.u.uTexS, 6); gl.uniform1i(main.u.uTexT, 7); gl.uniform1i(main.u.uTexV, 8); gl.uniform1i(main.u.uTexB, 9); gl.uniform1i(main.u.uTexL, 10); surfaces(); }
      /* the lamps that throw pools on the walls: every round downlight in the ceiling, and the room's own spots [x, y, z, aim x, y, z] */
      var lamps = [], seenAt = {}, gp = S.geo.pos, gm = S.geo.mat, dl = G.M.downlight, pool = (V.pool === undefined ? 1 : V.pool) * (UPG && S.night && S.layers && V.hdr.night && V.hdr.night.pool || 1);
      for (var vi = 0; vi < S.geo.count; vi++) {
        if (gm[vi] !== dl) continue;
        var key = Math.round(gp[vi * 3] / 8) + ',' + Math.round(gp[vi * 3 + 2] / 8), c = seenAt[key] || (seenAt[key] = [0, 0, 0, 0]);
        c[0] += gp[vi * 3]; c[1] += gp[vi * 3 + 1]; c[2] += gp[vi * 3 + 2]; c[3]++;
      }
      Object.keys(seenAt).forEach(function (kk) { var c = seenAt[kk]; lamps.push([c[0] / c[3], c[1] / c[3], c[2] / c[3], 0, -1, 0, .7, 300 * pool]); });
      (V.spots || []).forEach(function (sp) { var d = norm([sp[3] - sp[0], sp[4] - sp[1], sp[5] - sp[2]]); lamps.push([sp[0], sp[1], sp[2], d[0], d[1], d[2], .72, (sp[6] || 1) * 620 * pool]); });
      lamps = lamps.slice(0, 20);
      var lampF = new Float32Array(80), aimF = new Float32Array(80);
      lamps.forEach(function (l, i) { lampF.set([l[0], l[1], l[2], l[7]], i * 4); aimF.set([l[3], l[4], l[5], l[6]], i * 4); });
      gl.uniform4fv(main.u.uLamp, lampF); gl.uniform4fv(main.u.uAim, aimF); gl.uniform1i(main.u.uLampN, lamps.length);
    }

    function buffers() {
      var geo = S.geo;
      var attr = function (i, data, size, type, stride, offset) {
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, false, stride || 0, offset || 0);
      };
      var buffer = function (data, target) { var b = gl.createBuffer(); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
      vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      buffer(geo.pos); attr(0, geo.pos, 3, gl.FLOAT);
      buffer(geo.nrm); attr(1, geo.nrm, 3, gl.FLOAT);
      buffer(geo.uv); attr(2, geo.uv, 2, gl.FLOAT);
      buffer(geo.mat); attr(3, geo.mat, 1, gl.UNSIGNED_BYTE);
      buffer(geo.index, gl.ELEMENT_ARRAY_BUFFER);

      shellVao = gl.createVertexArray(); gl.bindVertexArray(shellVao);
      buffer(S.shell.data);
      attr(0, null, 3, gl.FLOAT, 40, 0); attr(1, null, 3, gl.FLOAT, 40, 12); attr(2, null, 3, gl.FLOAT, 40, 24); attr(3, null, 1, gl.FLOAT, 40, 36);

      quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
      buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, null, 2, gl.FLOAT);
      gl.bindVertexArray(null);
    }

    function textures() {
      gl.activeTexture(gl.TEXTURE1);
      texRug = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texRug);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      /* one pixel of light per vertex, kept byte for byte */
      gl.activeTexture(gl.TEXTURE4);
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (S.light) {
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.light);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }

    function target(w, h) {
      var t = gl.createTexture(), d = gl.createRenderbuffer(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { f: f, t: t, d: d, w: w, h: h };
    }

    function depthTarget(w, h) {
      var t = gl.createTexture(), f = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { gl.deleteFramebuffer(f); gl.deleteTexture(t); return null; }
      return { f: f, t: t, w: w, h: h };
    }
    function inverse(m) {                                   // of a column-major 4x4
      var a = new Float64Array(32), i, j, k, o = new Float32Array(16);
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { a[i * 8 + j] = m[j * 4 + i]; a[i * 8 + 4 + j] = i === j ? 1 : 0; }
      for (i = 0; i < 4; i++) {
        var p = i; for (k = i + 1; k < 4; k++) if (Math.abs(a[k * 8 + i]) > Math.abs(a[p * 8 + i])) p = k;
        if (Math.abs(a[p * 8 + i]) < 1e-12) return null;
        if (p !== i) for (j = 0; j < 8; j++) { var sw = a[i * 8 + j]; a[i * 8 + j] = a[p * 8 + j]; a[p * 8 + j] = sw; }
        var d = a[i * 8 + i]; for (j = 0; j < 8; j++) a[i * 8 + j] /= d;
        for (k = 0; k < 4; k++) if (k !== i) { var f = a[k * 8 + i]; if (f) for (j = 0; j < 8; j++) a[k * 8 + j] -= f * a[i * 8 + j]; }
      }
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i * 8 + 4 + j];
      return o;
    }

    /* the surface pictures (tools/surfaces.js): stone, timber grain, velvet and boucle pile, mapped in inches and repeated */
    function surfaces() {
      [['marble', 6], ['timber', 7], ['velvet', 8], ['boucle', 9], ['limewash', 10]].forEach(function (f) {
        var t = gl.createTexture(), g = gl;
        gl.activeTexture(gl.TEXTURE0 + f[1]); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
        var img = new Image();
        img.onload = function () {
          if (gl !== g || g.isContextLost()) return;
          g.activeTexture(g.TEXTURE0 + f[1]); g.bindTexture(g.TEXTURE_2D, t);
          g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
          g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.BROWSER_DEFAULT_WEBGL);
          g.generateMipmap(g.TEXTURE_2D);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT);
          var an = g.getExtension('EXT_texture_filter_anisotropic');
          if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
          surfacesIn++;
          if (UPG) UPG.reset();
          if (ready) paint();
        };
        img.src = BASE + 'surfaces/' + f[0] + '.webp' + VER;
      });
    }

    /* a look's own night with the pipeline (view.hdr.night.looks[look]): a darker room keeps more of its bounce */
    function nightLook() { var N = S && S.P.VIEW.hdr && S.P.VIEW.hdr.night; return N && N.looks && N.looks[S.spec.look] || {}; }

    function size() {
      if (!gl) return;
      var w = box.clientWidth || 1, h = box.clientHeight || 1;
      Wd = w; Ht = h;
      var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((SHOT ? 6400000 : 2600000) / (w * h)));          // ?shot (the picture tools) may draw a larger picture
      var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (UPG) { var got = UPG.size(w, h); cw = got[0]; ch = got[1]; }
      if (cw + 'x' + ch === sized) return;
      sized = cw + 'x' + ch;
      if (!UPG) { canvas.width = cw; canvas.height = ch; }
      ['floor'].forEach(function (k) {
        if (refl[k]) { gl.deleteFramebuffer(refl[k].f); gl.deleteTexture(refl[k].t); gl.deleteRenderbuffer(refl[k].d); }
        gl.activeTexture(gl.TEXTURE2);
        refl[k] = target(Math.max(2, cw >> 1), Math.max(2, ch >> 1));
      });
      if (depthT) { gl.deleteFramebuffer(depthT.f); gl.deleteTexture(depthT.t); }
      depthT = FLAT ? null : depthTarget(cw, ch);
      if (ready) draw();
    }

    /* ---------------- drawing ---------------- */
    function matrices(c) {
      var back = norm(sub(c.eye, c.at)), right = norm(cross([0, 1, 0], back)), up = cross(back, right), e = c.eye;
      var gap = Math.hypot(Math.max(0, -THICK - e[0], e[0] - W - THICK), Math.max(0, -SLAB - e[1], e[1] - HIGH), Math.max(0, -THICK - e[2], e[2] - L - THICK));
      var near = Math.max(2, gap * .8), far = gap + 700;
      var P = new Float32Array([c.p00, 0, 0, 0, 0, c.p11, 0, 0, -c.sx, -c.sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
      var V = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, e), -dot(up, e), -dot(back, e), 1]);
      return { vp: times(P, V), right: right, up: up, back: back };
    }
    function part(r) { gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); }
    var wallMatrix = [];
    var KEYS = ['A', 'B', 'C', 'D'];

    /* everything of the room, as seen from `eye`. o.cut: wall heights; o.ceil: how solid the ceiling is */
    function scene(vp, eye, o) {
      var u = main.u, g = S.geo.groups, attach = S.spec.attach || {};
      gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uMirror, false, o.mirror || IDENT);
      gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uPass, o.pass || 0); gl.uniform1f(u.uAlpha, 1);
      gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4);
      if (!o.noFloor) part(g.floor);
      part(g.furn);
      /* what stands against a wall goes down with it */
      Object.keys(attach).forEach(function (name) {
        if (!g[name]) return;
        var cw = o.cut ? o.cut[attach[name]] : HIGH;
        if (cw <= STUB + 1) return;
        gl.uniform1f(u.uCut, cw >= HIGH ? 1e4 : (cw - STUB) * HIGH / (HIGH - STUB));
        part(g[name]);
      });
      KEYS.forEach(function (k, i) {
        var w = WALLS[i];
        gl.uniformMatrix4fv(u.uModel, false, wallMatrix[i]);
        if (o.pass !== 2 && !o.cut && dot(sub(eye, w.o), w.N) <= 0) return;      // nothing between a mirror's eye and the room
        gl.uniform1f(u.uCut, o.cut && o.cut[i] < HIGH ? o.cut[i] : 1e4);
        part(g['wall' + k]);
      });
      gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4);
      if (o.ceil > .01) {
        var thin = o.ceil < .99;
        if (thin) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uAlpha, o.ceil); }
        part(g.ceil);
        if (thin) { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uAlpha, 1); }
      }
      /* sheer curtains last, over whatever is behind them */
      if (g.sheer && o.pass !== 3) {
        var sw = S.spec.sheer, sc = o.cut && sw != null ? o.cut[sw] : HIGH;
        if (sc > STUB + 1) {
          gl.uniform1f(u.uCut, sc >= HIGH ? 1e4 : (sc - STUB) * HIGH / (HIGH - STUB));
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uAlpha, S.spec.sheerAlpha || .58);
          part(g.sheer);
          gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uCut, 1e4);
        }
      }
    }

    var CUBE = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
    /* what gold and lacquer reflect: the room itself, seen from its middle */
    function captureEnv() {
      var px = 128, eye = VIEW.env, depth = gl.createRenderbuffer(), fb = gl.createFramebuffer();
      var blank = gl.createTexture(), i;
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);
      for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([100, 80, 60, 255]));
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      env = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
      for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, px, px, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, px, px);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);                // never read the map being written
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.viewport(0, 0, px, px); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      CUBE.forEach(function (face, n) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + n, env, 0);
        gl.clearColor(.2, .16, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        var f = face[0], up = face[1], back = [-f[0], -f[1], -f[2]], right = cross(up, back), u2 = cross(back, right);
        var P = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.004, -1, 0, 0, -4.008, 0]);
        var V = new Float32Array([right[0], u2[0], back[0], 0, right[1], u2[1], back[1], 0, right[2], u2[2], back[2], 0, -dot(right, eye), -dot(u2, eye), -dot(back, eye), 1]);
        scene(times(P, V), eye, { pass: 2, ceil: 1, cut: [HIGH, HIGH, HIGH, HIGH] });
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(depth); gl.deleteTexture(blank);
    }

    function onScreen(vp, points) {
      return points.some(function (p) {
        var w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
        return w > 0 && Math.abs(vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) < w * 1.15 && Math.abs(vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) < w * 1.15;
      });
    }
    function mirrorMatrix(p, n) {
      var a = n[0], b = n[1], c = n[2], d = 2 * dot(p, n);
      return new Float32Array([1 - 2 * a * a, -2 * a * b, -2 * a * c, 0, -2 * a * b, 1 - 2 * b * b, -2 * b * c, 0, -2 * a * c, -2 * b * c, 1 - 2 * c * c, 0, d * a, d * b, d * c, 1]);
    }

    function glows(m, c, ceil) {
      gl.useProgram(glowProg.p); gl.bindVertexArray(quadVao);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      var vp = m.vp, tall = function (i) { return clamp((state.cut[i] - (HIGH - 42)) / 40, 0, 1); };
      (VIEW.glows || []).forEach(function (g) {
        /* each glow goes when what makes it is not there: [x, y, z, size, strength, wall it is on] */
        var k = g[4];
        if (g[1] > HIGH - 30) k *= ceil;                 // lights hung from the ceiling go with it
        if (g[5] !== undefined) k *= tall(g[5]);
        if (k < .005) return;
        var to = norm(sub(c.eye, [g[0], g[1], g[2]])), at = [g[0] + to[0] * 9, g[1] + to[1] * 9, g[2] + to[2] * 9];
        var x = vp[0] * at[0] + vp[4] * at[1] + vp[8] * at[2] + vp[12], y = vp[1] * at[0] + vp[5] * at[1] + vp[9] * at[2] + vp[13];
        var w = vp[3] * at[0] + vp[7] * at[1] + vp[11] * at[2] + vp[15];
        if (w < 12) return;
        gl.uniform4f(glowProg.u.uRect, x / w, y / w, g[3] * c.p00 / w, g[3] * c.p11 / w);
        if (UPG) k *= upGlow;
        gl.uniform3f(glowProg.u.uTint, k, k * .78, k * .46);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disable(gl.BLEND); gl.depthMask(true);
    }

    function shell(m, eye) {
      var parts = S.shell.parts, cut = state.cut, u = shellProg.u;
      var draw1 = function (name, top) {
        gl.uniform1f(u.uTop, top);
        gl.uniform1f(u.uOver, top < HIGH - 40 ? 1.8 : 5.6);    // over the skirting low, the crown high
        gl.drawArrays(gl.TRIANGLES, parts[name][0], parts[name][1]);
      };
      KEYS.forEach(function (k, i) { draw1('wall' + k, cut[i]); });
      draw1('AB', Math.max(cut[0], cut[1])); draw1('AD', Math.max(cut[0], cut[3]));
      draw1('CD', Math.max(cut[2], cut[3])); draw1('BC', Math.max(cut[1], cut[2]));
      draw1('base', 0);
    }

    function draw() {
      if (!gl || gl.isContextLost()) return;
      var c = camera(), m = matrices(c), u = main.u, e = c.eye;
      if (UPG) { var jo = UPG.offset(), jv = m.vp; for (var jk = 0; jk < 4; jk++) { jv[jk * 4] += jo[0] * jv[jk * 4 + 3]; jv[jk * 4 + 1] += jo[1] * jv[jk * 4 + 3]; } }
      if (!state.cut) state.cut = standing(e, null).map(function (on) { return on ? HIGH : STUB; });
      var inside = e[0] > 0 && e[0] < W && e[2] > 0 && e[2] < L && e[1] < HIGH;
      var ceil = e[0] > -40 && e[0] < W + 40 && e[2] > -40 && e[2] < L + 40 && e[1] < HIGH ? clamp((HIGH - 10 - e[1]) / 34, 0, 1) : 0;
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.uniform1f(u.uStep, inside ? clamp((HIGH - e[1]) / 50, 0, 1) : 0);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texRug);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
      gl.uniform4f(u.uClip, 0, 0, 0, 0);

      /* the polished floor's reflection first */
      var t = refl.floor;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h);
      gl.clearColor(.2, .16, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      scene(m.vp, [e[0], -e[1], e[2]], { mirror: new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), pass: 1, noFloor: true, cut: state.cut, ceil: ceil > .5 ? 1 : 0 });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D);

      /* how far everything is, for the shade where things meet */
      var ivp = depthT && !hurry ? inverse(m.vp) : null;
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.uniform3f(u.uAO, 0, 0, 0);
      if (ivp) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, depthT.f); gl.viewport(0, 0, depthT.w, depthT.h);
        gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
        scene(m.vp, e, { pass: 3, cut: state.cut, ceil: ceil > .5 ? 1 : 0 });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, depthT.t);
        var reach = (VIEW.contact === undefined ? 9 : VIEW.contact);
        gl.uniformMatrix4fv(u.uIVP, false, ivp); gl.uniform3f(u.uAO, reach * c.p00 / 2, reach * c.p11 / 2, reach);
      }
      if (UPG) { UPG.begin(); gl.clearColor(Math.pow(NIGHT[0], 2.2), Math.pow(NIGHT[1], 2.2), Math.pow(NIGHT[2], 2.2), 1); }
      else { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(NIGHT[0], NIGHT[1], NIGHT[2], 1); }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shellProg.p); gl.bindVertexArray(shellVao);
      gl.uniformMatrix4fv(shellProg.u.uVP, false, m.vp);
      if (!inside) {                                       // the pool of light under the model
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES, S.shell.parts.pool[0], S.shell.parts.pool[1]);
        gl.disable(gl.BLEND); gl.depthMask(true);
        shell(m, e);
      }
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uBack, inside ? 0 : 1);
      scene(m.vp, e, { cut: state.cut, ceil: ceil });
      gl.uniform1f(u.uBack, 0);
      glows(m, c, ceil);
      upMore = UPG ? UPG.end() : false;
      marker(m);
    }

    /* the ring where a walk will end */
    function marker(m) {
      var w = state.walk;
      if (!w || state.mode !== 'in') { ring.classList.remove('on'); return; }
      var p = w.route[w.route.length - 1], v = m.vp;
      var x = v[0] * p[0] + v[4] * .6 + v[8] * p[1] + v[12], y = v[1] * p[0] + v[5] * .6 + v[9] * p[1] + v[13], q = v[3] * p[0] + v[7] * .6 + v[11] * p[1] + v[15];
      if (q < 8 || Math.abs(x) > q || Math.abs(y) > q) { ring.classList.remove('on'); return; }
      ring.style.left = ((x / q + 1) * Wd / 2).toFixed(1) + 'px';
      ring.style.top = ((1 - y / q) * Ht / 2).toFixed(1) + 'px';
      ring.classList.add('on');
    }

    /* ---------------- time ---------------- */
    function advance(ms) {
      var more = false, dt = ms / 1000;
      if (state.move) {
        state.move.t = Math.min(1, state.move.t + ms / 2100);
        if (state.move.t >= 1) { state.mode = state.move.to; state.move = null; arrived(); }
        more = true;
      }
      var z = ZOOMS[state.zoomAt] - state.zoom;
      if (Math.abs(z) > .002) { state.zoom += z * (1 - Math.exp(-dt * 12)); more = true; } else state.zoom = ZOOMS[state.zoomAt];
      var y = state.yawTo - state.yaw;
      if (Math.abs(y) > .001) { state.yaw += y * (calm ? 1 : 1 - Math.exp(-dt * 14)); more = true; } else state.yaw = state.yawTo;
      if (state.mode === 'in' && !state.move) {
        var w = state.walk;
        if (w) {
          w.t = Math.min(1, w.t + ms / w.ms);
          var s = w.t * w.t * (3 - 2 * w.t), at = along(w, s), ahead = along(w, Math.min(1, s + 12 / w.len));
          state.x = at.x; state.z = at.z;
          if (!w.turned && w.t < .82) state.head += wrapAngle(ahead.head - state.head) * (1 - Math.exp(-dt * 5));
          state.tilt += (-.12 - state.tilt) * (1 - Math.exp(-dt * 2));
          if (w.t >= 1) { state.walk = null; settle(); }
          more = true;
        }
        if (state.headTo !== null) {
          var d = wrapAngle(state.headTo - state.head);
          if (Math.abs(d) < .01) { state.head = state.headTo; state.headTo = null; }
          else { state.head += d * (1 - Math.exp(-dt * 5)); more = true; }
        }
        var k = state.keys, go = (k.fwd ? 1 : 0) - (k.back ? 1 : 0), turn = (k.left ? 1 : 0) - (k.right ? 1 : 0), side = (k.sl ? 1 : 0) - (k.sr ? 1 : 0), look = (k.up ? 1 : 0) - (k.down ? 1 : 0);
        if (go || turn || side || look) {
          state.head += turn * dt * 1.7;
          state.tilt = clamp(state.tilt + look * dt * 1.1, -.62, .5);
          if (go) moveBy(46 * dt, state.head + (go < 0 ? PI : 0));
          if (side) moveBy(40 * dt, state.head + side * PI / 2);
          more = true;
        }
      }
      /* walls rise and fall as you go round */
      var want = standing(camera().eye, state.cut && state.cut.map(function (h) { return h > (HIGH + STUB) / 2; }));
      want.forEach(function (on, i) {
        var to = on ? HIGH : STUB;
        if (!state.cut) return;
        var d = to - state.cut[i];
        if (Math.abs(d) < .4 || calm) state.cut[i] = to;
        else { state.cut[i] += d * (1 - Math.exp(-dt * 13)); more = true; }
      });
      return more;
    }
    function step(now) {
      raf = 0;
      if (!ready) return;
      var ms = last ? Math.min(50, now - last) : 16;
      if (last) pace += (Math.min(250, now - last) - pace) * .15;
      var more = advance(ms);
      if (UPG) {
        if (more || !accum) UPG.reset();
        if (more && last && UPG.sample(now - last)) { sized = ''; size(); }
      }
      accum = false;
      hurry = more && pace > 70;             // a slow device: no contact shade while moving; it comes back when the view rests
      draw();
      last = more ? now : 0;
      if (more && seen) paint();
      else if (upMore && seen && !raf) { accum = true; raf = requestAnimationFrame(step); }
    }
    function paint() { accum = false; if (!raf && ready) raf = requestAnimationFrame(step); }

    /* ---------------- pointer and keys ---------------- */
    function wire() {
      var down = null, pointers = {}, pinch = 0;
      var where = function (ev) { var r = box.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
      canvas.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0) return;
        pointers[ev.pointerId] = [ev.clientX, ev.clientY];
        if (Object.keys(pointers).length > 1) { down = null; pinch = 0; return; }
        down = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: state.yaw, pitch: state.pitch, head: state.head, tilt: state.tilt, drag: false, scrolls: false, t: ev.timeStamp };
      });
      canvas.addEventListener('pointermove', function (ev) {
        if (pointers[ev.pointerId]) pointers[ev.pointerId] = [ev.clientX, ev.clientY];
        var ids = Object.keys(pointers);
        if (ids.length === 2 && full && state.mode === 'out' && !state.move) {      // two fingers zoom, full screen only
          var a = pointers[ids[0]], b = pointers[ids[1]], gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (!pinch) pinch = gap;
          else if (gap > pinch * 1.25) { zoom(1); pinch = gap; } else if (gap < pinch * .8) { zoom(-1); pinch = gap; }
          return;
        }
        if (!down || ev.pointerId !== down.id || down.scrolls) return;
        var dx = ev.clientX - down.x, dy = ev.clientY - down.y;
        if (!down.drag) {
          if (Math.hypot(dx, dy) < 6) return;
          if (!full && ev.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) { down.scrolls = true; return; }
          down.drag = true; used();
          try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* gone already */ }
          canvas.classList.add('is-drag');
        }
        if (state.move) return;
        if (state.mode === 'out') {
          state.yaw = state.yawTo = down.yaw - dx * 5.2 / Math.max(340, Wd);
          if (full) state.pitch = clamp(down.pitch + dy * 3 / Math.max(400, Ht), 16 * RAD, 72 * RAD);
        } else {
          /* the picture follows the hand */
          state.walk = null; state.headTo = null;
          state.head = down.head + dx * 2.2 / Math.max(340, Wd);
          if (full || ev.pointerType !== 'touch') state.tilt = clamp(down.tilt + dy * 1.4 / Math.max(260, Ht), -.62, .5);
        }
        paint();
      });
      var end = function (ev) {
        delete pointers[ev.pointerId];
        canvas.classList.remove('is-drag');
        if (!down || ev.pointerId !== down.id) return;
        var tap = ev.type === 'pointerup' && !down.drag && !down.scrolls && ev.timeStamp - down.t < 700;
        down = null;
        if (!tap || state.mode !== 'in' || state.move) return;
        var p = where(ev), at = floorAt(p[0], p[1]);
        if (at) { used(); walkTo(at[0], at[1]); }
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('lostpointercapture', function (ev) { if (down && ev.pointerId === down.id) { down = null; canvas.classList.remove('is-drag'); } });
      canvas.addEventListener('pointerleave', function (ev) { if (!canvas.hasPointerCapture(ev.pointerId)) delete pointers[ev.pointerId]; });
      /* the wheel scrolls the page; only in full screen, where there is no page, does it zoom */
      var wheeled = 0;
      canvas.addEventListener('wheel', function (ev) {
        if (!full) return;
        ev.preventDefault();
        if (state.mode !== 'out' || state.move || ev.timeStamp - wheeled < 220 || Math.abs(ev.deltaY) < 4) return;
        wheeled = ev.timeStamp; zoom(ev.deltaY < 0 ? 1 : -1);
      }, { passive: false });

      var WALK = { ArrowUp: 'fwd', w: 'fwd', ArrowDown: 'back', s: 'back', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', q: 'sl', e: 'sr', r: 'up', f: 'down' };
      canvas.addEventListener('keydown', function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        var key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
        if (state.mode === 'out' && !state.move) {
          if (key === 'ArrowLeft' || key === 'ArrowRight') { ev.preventDefault(); state.yawTo += (key === 'ArrowLeft' ? -1 : 1) * 15 * RAD; used(); paint(); }
          else if (key === '+' || key === '=') { ev.preventDefault(); zoom(1); }
          else if (key === '-' || key === '_') { ev.preventDefault(); zoom(-1); }
          else if (key === 'Enter' && !ev.repeat) { ev.preventDefault(); stepIn(); }
        } else if (state.mode === 'in' && WALK[key]) {
          ev.preventDefault(); used();
          state.walk = null; state.headTo = null; state.keys[WALK[key]] = true; paint();
        }
      });
      canvas.addEventListener('keyup', function (ev) { var key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; if (WALK[key]) delete state.keys[WALK[key]]; });
      canvas.addEventListener('blur', function () { state.keys = {}; });
      canvas.addEventListener('webglcontextlost', function (ev) {
        if (!canvas || ev.target !== canvas) return;
        release();
        if (++retries > 2) broken = true;
      });
    }
    box.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (full) { ev.preventDefault(); setFull(false); }
      else if (state.mode === 'in') { ev.preventDefault(); stepOut(); if (canvas) canvas.focus({ preventScroll: true }); }
    });
    document.addEventListener('keydown', function (ev) { if (full && ev.key === 'Escape' && !box.contains(ev.target)) setFull(false); });

    /* full screen is a layer over the page: the same in every browser, and the frame keeps its size */
    function setFull(on) {
      if (on === full) return;
      var held = box.contains(document.activeElement) ? document.activeElement : null;
      full = on;
      (on ? document.body : root).appendChild(box);
      box.classList.toggle('is-full', on);
      document.documentElement.classList.toggle('bv-lock', on);
      fullBtn.setAttribute('aria-label', on ? 'Close full screen' : 'Full screen');
      fullBtn.firstChild.setCorners(on);
      if (on) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', NAME.charAt(0).toUpperCase() + NAME.slice(1) + ', 3D view, full screen'); }
      else { box.removeAttribute('role'); box.removeAttribute('aria-modal'); box.removeAttribute('aria-label'); state.pitch = START.pitch; }
      if (held) held.focus({ preventScroll: true });
      size(); paint();
    }
    box.addEventListener('keydown', function (ev) {          // keep Tab inside the layer
      if (!full || ev.key !== 'Tab') return;
      var list = [canvas].concat(Array.prototype.slice.call(bar.querySelectorAll('button'))).filter(function (b) { return b && !b.hidden; });
      var i = list.indexOf(document.activeElement);
      ev.preventDefault();
      list[(i + (ev.shiftKey ? list.length - 1 : 1)) % list.length].focus();
    });

    /* ---------------- start and stop ---------------- */
    function start() {
      if (busy || ready || broken) return;
      busy = true;
      var wantLook = lookNow(), wantNight = nightNow(), wantColour = colourNow();
      wanted = files(urls);
      if (!drawnOnce && !old) showLoad('first', 'Loading 3D room\u2026');
      else showLoad('switch', 'Loading ' + (switchText || NAME) + '\u2026');
      pull(urls.looks).then(function () { return addScript(urls.looks, function () { return !!window.LibLooks; }); }).then(function () {
        var all = { geo: urls.geo, atlasjs: urls.atlasjs, room: urls.room, looks: urls.looks, atlas: urls.atlas, light: lightUrl() };
        wanted = files(all); percent();
        return load(key, all, wantLook, wantNight, wantColour);
      }).then(function (got) {
        busy = false;
        if (wantLook !== lookNow() || wantNight !== nightNow() || wantColour !== colourNow()) { start(); return; }       // the look changed while this one was loading
        if (!near && !full) { hideLoad(); dropOld(); return; }
        S = got;
        W = S.P.W; L = S.P.L; HIGH = S.P.HIGH; START = S.P.START; CENTRE = S.P.CENTRE; ENTRY = S.P.ENTRY; LOOK = S.P.LOOK; VIEW = S.P.VIEW;
        NAME = root.getAttribute('data-name') || S.P.NAME || NAME;
        fits = {};
        reset();
        WALLS = KEYS.map(function (k) { return S.spec.WALLS[k]; });
        wallMatrix = WALLS.map(function (w) { return new Float32Array([w.U[0], 0, w.U[2], 0, 0, 1, 0, 0, w.N[0], 0, w.N[2], 0, w.o[0], 0, w.o[2], 1]); });
        canvas = el('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'application');
        var wantHdr = hdrWanted(VIEW);
        gl = canvas.getContext('webgl2', { antialias: !wantHdr, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]shot\b/.test(location.search) });
        if (!gl) throw new Error('no WebGL2');
        UPG = null; surfacesIn = 0;
        if (wantHdr && window.Upgrade && window.Upgrade.supported(gl)) { UPG = window.Upgrade.create(gl, { canvas: canvas }); if (UPG) UPG.tone(Object.assign({}, UP_TONE, VIEW.hdr && VIEW.hdr.tone || {}, S.night && S.layers && VIEW.hdr.night && VIEW.hdr.night.tone || {}, S.night && S.layers && nightLook() || {}, UP_Q)); }          // layered night: its own tone (exposure opened over the lamp pools)
        box.insertBefore(canvas, hint);
        programs(); buffers(); textures(); captureEnv();
        wire();
        sized = ''; size();
        ready = true;
        state.cut = null;
        draw();
        bar.hidden = false; labels();
        root.classList.add('is-ready'); box.classList.add('is-ready');
        switchText = '';
        reveal();
        tip('out');
        paint();
      }).catch(function (e) {
        busy = false; broken = true; release();
        note.classList.add('on');
        if (window.console) console.warn(key + ' room: ' + e.message);
      });
    }
    /* give the graphics back; the still picture returns, and so does the first view */
    function release() {
      if (full) setFull(false);
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; ready = false;
      var had = canvas, g = gl;
      hideLoad(); dropOld(); fading = false;
      var focused = box.contains(document.activeElement);
      if (UPG) { try { UPG.destroy(); } catch (x) { /* the context is going anyway */ } UPG = null; }
      canvas = null; gl = null; refl = {}; depthT = null; sized = '';
      if (had) had.remove();
      if (g && !g.isContextLost()) { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      if (focused && document.activeElement) document.activeElement.blur();
      bar.hidden = true; hint.classList.remove('on'); ring.classList.remove('on');
      root.classList.remove('is-ready'); box.classList.remove('is-ready');
      reset(); labels();
    }

    if (window.ResizeObserver) new ResizeObserver(function () { size(); paint(); }).observe(box);
    else window.addEventListener('resize', function () { size(); paint(); });
    new IntersectionObserver(function (hit) {
      near = hit[hit.length - 1].isIntersecting;
      if (near) start();
    }, { rootMargin: '100% 0px' }).observe(root);
    new IntersectionObserver(function (hit) {
      if (!hit[hit.length - 1].isIntersecting && ready && !full) release();
    }, { rootMargin: '260% 0px' }).observe(root);
    new IntersectionObserver(function (hit) {
      seen = hit[hit.length - 1].isIntersecting;
      if (seen) { last = 0; paint(); } else { state.keys = {}; }
    }).observe(root);

    /* for checking from outside, and for the little plan (plan.js) */
    root.bedroom = {
      state: function () { return state; }, ready: function () { return ready; }, camera: function () { return camera(); },
      settled: function () { return ready && !raf && !fading && !state.move && !state.walk && state.headTo === null && !upMore && (!UPG || surfacesIn >= 5); },
      /* change the look or the time of day: the room is rebuilt with that look's furniture, colours and baked light */
      look: function (id, night, colour) {
        var a = id || '', b = night ? '1' : '', c = colour || '';
        if (lookNow() === a && (root.getAttribute('data-night') || '') === b && colourNow() === c) return;
        switchText = nameOf(a, !!night, c, [lookNow(), nightNow(), colourNow()]);
        if (busy && loading === 'switch') showLoad('switch', 'Loading ' + (switchText || NAME) + '\u2026');
        if (c) root.setAttribute('data-colour', c); else root.removeAttribute('data-colour');
        if (a) root.setAttribute('data-look', a); else root.removeAttribute('data-look');
        if (b) root.setAttribute('data-night', b); else root.removeAttribute('data-night');
        broken = false; note.classList.remove('on');
        if (ready && (near || full)) hold(); else if (ready) release();
        if (near || full) start();
      },
      walk: function () { return S && S.walk; }, walkTo: walkTo, room: function () { return S && S.P; },
      set: function (o) { for (var k in o) state[k] = o[k]; if (o.yaw !== undefined) state.yawTo = o.yaw; if (o.zoomAt !== undefined) state.zoom = ZOOMS[o.zoomAt]; if (o.snap) state.cut = null; labels(); draw(); paint(); }
    };
  }

  function boot() {
    if (!window.WebGL2RenderingContext || !window.IntersectionObserver || !window.Promise) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-model] .bv-box'), function (box) {
        if (box.querySelector('.bv-note')) return;
        var n = document.createElement('p'); n.className = 'bv-note on'; n.textContent = 'Showing a picture while this room updates'; box.appendChild(n);
      });
      return;
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-model]'), function (root) {
      if (!root.bedroom && root.querySelector('.bv-box')) Bedroom(root);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
