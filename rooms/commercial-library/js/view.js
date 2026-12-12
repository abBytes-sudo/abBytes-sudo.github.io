/* The 3D room view: a room from js/room-<id>.js (built with js/kit.js) as a model to turn round,
   zoom, and step into and walk about, with its baked light from light/<id>.webp. Mounted on every
   [data-room-view] element: data-room names the room, data-light the light file.
   Colours change while it runs: root.setLook(look) fades the room into a new look (see
   js/configurator.js for what a look holds). The baked light is light only, so a new albedo
   recolours a surface and the light stays right. No libraries. If WebGL2 is missing or anything
   fails, the still picture stays. */
(function () {
  'use strict';

  var PI = Math.PI, RAD = PI / 180;
  var THICK = 6, SLAB = 7, STUB = 5.2, EYE = 62;
  var FOV = 25 * RAD, ZOOMS = [1.12, 1.42, 1.82, 2.4];
  var NIGHT = [16 / 255, 19 / 255, 17 / 255];
  /* the finishing pipeline (js/upgrade.js: a half-float picture, settling frames, bloom, a soft shoulder) and the
     generated surface pictures are used by a room whose view asks for them with hdr; ?hdr=0 or ?hdr=1 overrides that */
  var UP_TONE = { exposure: 1.1, saturation: 1.16, vignette: .16, glow: .32, cut: 1.25, knee: .5, grade: .5 }, upGlow = .55;
  (function () {                                            // ?uptone=exposure:1.1,knee:.5 tries other tone settings
    var q = /[?&]uptone=([^&#]+)/.exec(window.location.search || '');
    if (q) decodeURIComponent(q[1]).split(',').forEach(function (kv) { kv = kv.split(':'); if (kv[0] === 'lamps') upGlow = +kv[1]; else UP_TONE[kv[0]] = +kv[1]; });
  })();
  function hdrWanted(S) {
    var q = /[?&]hdr=([01])/.exec(window.location.search || '');
    if (q) return q[1] === '1';
    return !!(S && S.view && S.view.hdr && !S.view.hdr.off);        // hdr {off: true, ...}: ready, but only with ?hdr=1
  }
  /* the surface pictures, each on its own texture unit: stone (travertine or marble), timber grain, velvet pile, carpet pile */
  var UP_TEX = [['stone', 6], ['timber', 7], ['velvet', 8], ['carpet', 9], ['boucle', 10]];
  /* rooms whose own file has no view.hdr yet can take their settings from here (other builders own those files);
     off: true keeps a room as it was unless the address has ?hdr=1 */
  /* light maps on the flat surfaces (hdr.flat): the charts in light/<id>-<look>-flat.webp, laid out as tools/bake.js
     lays them out: floor, ceiling, then the walls in WALLS order, stacked, texel T inches */
  function flatCharts(R, T) {
    var W = R.size[0], L = R.size[1], H = R.Hc || R.H, list = [], y = 0, AW = 0;
    var add = function (kind, a, b, f) { var w = Math.ceil(a / T), h = Math.ceil(b / T); list.push({ kind: kind, x: 0, y: y, w: w, h: h, f: f }); y += h + 2; AW = Math.max(AW, w); };
    add('floor', W, L); add('ceil', W, L);
    Object.keys(R.WALLS).forEach(function (k) { add('wall', R.WALLS[k].len, H, R.WALLS[k]); });
    return { list: list, w: AW, h: y, T: T };
  }
  var HDR_ROOMS = {
    restaurant: { stone: 'marble', drawnTops: true, materials: { stone: .4, wood: .5, sofa: 'auto', metal: 1, carpet: 1 }, tone: { exposure: 1.2 } },
    jewellery: { stone: 'marble', materials: { stone: .6, sofa: 'auto', fabric: .6, feature: .75, metal: 1, carpet: 1 }, tone: { exposure: 1.2 } },
    clinic: { stone: 'marble', materials: { stone: .5, sofa: 'auto', fabric: 'boucle', metal: 1 } },
    lobby: { stone: 'travertine', materials: { stone: .25, wood: .5, sofa: 'auto', fabric: 'boucle', metal: 1 }, tone: { exposure: 1.2 } }
  };

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var mix3 = function (a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  var glide = function (v) { v = clamp(v, 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var norm = function (a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  var wrapAngle = function (a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  function times(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  }
  var IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  var KEYS = ['A', 'B', 'C', 'D'];

  /* ============ the model, built once per room ============ */
  var cache = {}, kept = [], shells = {};
  function image(url, progress) {
    var plain = function () { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(url)); }; im.src = url; }); };
    if (!progress || !window.fetch || !window.ReadableStream || location.protocol === 'file:') return plain();
    /* fetched in pieces so the viewer can say how far along it is */
    return fetch(url).then(function (res) {
      if (!res.ok || !res.body) throw new Error(url);
      var total = +res.headers.get('content-length') || 0, got = 0, parts = [], rd = res.body.getReader();
      var pump = function () {
        return rd.read().then(function (r) {
          if (r.done) return;
          parts.push(r.value); got += r.value.length;
          if (total) progress(Math.min(1, got / total));
          return pump();
        });
      };
      return pump().then(function () {
        /* as a data: address, which the page's content policy allows for pictures (a blob: one it does not) */
        return new Promise(function (ok, no) {
          var fr = new FileReader();
          fr.onerror = function () { no(new Error(url)); };
          fr.onload = function () { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(url)); }; im.src = fr.result; };
          fr.readAsDataURL(new Blob(parts, { type: res.headers.get('content-type') || 'image/webp' }));
        });
      });
    }).catch(function () { return plain(); });
  }
  /* let the page paint (the loading pill, the last per cent) before a long piece of work */
  function breathe(v) {
    return new Promise(function (ok) {
      var done = false, go = function () { if (!done) { done = true; ok(v); } };
      if (window.requestAnimationFrame) requestAnimationFrame(function () { setTimeout(go, 0); });
      setTimeout(go, 80);
    });
  }
  var shownOnce = false;                                   // after the first room is drawn, later loads get the small pill
  /* A room, or one style of it: its model, its baked light, where you can walk. A room with styles
     (room.styles) keeps its light in light/<id>-<style>.webp; the last few are kept ready. */
  function load(id, lightUrl, style, progress) {
    var key = id + (style ? ':' + style : '');
    if (cache[key]) return cache[key];
    var R = window.Rooms && window.Rooms[id], G = window.RoomKit;
    if (!R || !G) return Promise.reject(new Error('the room ' + id + ' is not loaded'));
    var url = style ? lightUrl.replace(/(\.\w+)$/, '-' + style + '$1') : lightUrl;
    cache[key] = image(url, progress).then(breathe).then(function (light) {
      var geo = G.build(false, R, style);
      var rows = Math.ceil((geo.count + 1) / 512);
      if (light.naturalWidth !== 512 || (light.naturalHeight !== 2 * rows && light.naturalHeight !== 3 * rows)) throw new Error('the light does not match the model: run tools/bake.js ' + id);
      var view = {}, k;
      for (k in R.view) view[k] = R.view[k];
      for (k in geo.view) view[k] = geo.view[k];
      if (!view.hdr && HDR_ROOMS[id]) view.hdr = HDR_ROOMS[id];
      var got = { G: G, R: R, geo: geo, light: light, style: style || '', view: view, walk: walkMap(geo, R), shell: shells[id] || (shells[id] = shellData(R, G)), flat: null };
      var H = view.hdr && typeof view.hdr === 'object' ? view.hdr : null;
      var forceFlat = /[?&]flat=1/.test(window.location.search || '');      // ?flat=1 tries the light maps on a room not yet switched to them
      if (!H || !(H.flat || forceFlat) || !R.WALLS) return got;
      var ch = flatCharts(R, H.texel || 2), layers = light.naturalHeight / rows;
      return image(url.replace(/(\.\w+)$/, '-flat$1')).then(function (f) {
        if (f.naturalWidth === ch.w && f.naturalHeight === ch.h * layers) { got.flat = f; got.charts = ch; }
        else if (window.console) console.warn('room view: the light maps do not match the room: run FLAT=1 tools/bake.js ' + id);
        return got;
      }, function () { return got; });
    }).catch(function (e) { cache[key] = null; throw e; });
    kept = kept.filter(function (k) { return k !== key; }); kept.push(key);
    while (kept.length > 5) cache[kept.shift()] = null;
    return cache[key];
  }

  function walkMap(geo, R) {
    var CELL = 3, BODY = 7, WALL = 13, W = R.size[0], L = R.size[1], V = R.view;
    var nx = Math.ceil(W / CELL), nz = Math.ceil(L / CELL), n = nx * nz;
    var hit = new Uint8Array(n), top = new Float32Array(n);
    var pos = geo.pos, index = geo.index;
    function solid(name) {
      var r = geo.groups[name];
      if (!r) return;
      for (var i = r[0]; i < r[0] + r[1]; i += 3) {
        var p = [0, 1, 2].map(function (j) { var a = index[i + j] * 3; return [pos[a], pos[a + 1], pos[a + 2]]; });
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
    solid('furn'); solid('mirror'); solid('clear');
    Object.keys(R.tall || {}).forEach(solid);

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
    var open = new Uint8Array(n), first = cellOf(V.entry[0], V.entry[1]);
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
    var height = function (x, z) { return top[cellOf(x, z)]; };
    return { free: free, nearest: nearest, path: path, height: height };
  }

  /* ============ the outside of the model ============
     Vertex: x y z, top (take the wall's present height), inward x z (times the overhang), normal, tone.
     Tones: 0 outer face, 1 cut edge, 2 base, 3 the end of a moulding, 4 the pool of light, 5 sawn end. */
  function shellData(R, G) {
    var V = [], parts = {}, W = R.size[0], L = R.size[1], HIGH = R.Hc;
    function part(name, fn) { var from = V.length / 10; fn(); parts[name] = [from, V.length / 10 - from]; }
    function vert(p, n, tone) { V.push(p[0], p[1], p[2], p[3] || 0, p[4] || 0, p[5] || 0, n[0], n[1], n[2], tone); }
    function quad(a, b, c, d, n, tone) { [a, b, c, a, c, d].forEach(function (p) { vert(p, n, tone); }); }
    var UP = [0, 1, 0];
    KEYS.forEach(function (k) {
      var w = R.WALLS[k], U = w.U, N = w.N, len = w.len;
      var at = function (u, y, d, none, inD) {
        var top = y === 'top';
        return [w.o[0] + U[0] * u + N[0] * d, top ? .06 : y, w.o[2] + U[2] * u + N[2] * d, top ? 1 : 0, (inD || 0) * N[0], (inD || 0) * N[2]];
      };
      part('wall' + k, function () {
        quad(at(0, 0, -THICK), at(len, 0, -THICK), at(len, 'top', -THICK), at(0, 'top', -THICK), [-N[0], 0, -N[2]], 0);
        [[0, -1], [len, 1]].forEach(function (e) {
          quad(at(e[0], 0, -THICK), at(e[0], 0, 0), at(e[0], 'top', 0), at(e[0], 'top', -THICK), [U[0] * e[1], 0, U[2] * e[1]], 5);
        });
        quad(at(0, 'top', -THICK), at(len, 'top', -THICK), at(len, 'top', 0), at(0, 'top', 0), UP, 1);
        quad(at(0, 'top', 0), at(len, 'top', 0), at(len, 'top', 0, 0, 1), at(0, 'top', 0, 0, 1), UP, 1);
        var CORN = SHAPES.cornice.map(function (p) { return [HIGH - p[0], p[1]]; }), SKIRT = SHAPES.skirt;
        if (R.trimEnds !== false) [[0, -1], [len, 1]].forEach(function (e) {
          var n = [U[0] * e[1], 0, U[2] * e[1]], u = e[0] === 0 ? .02 : len - .02;
          for (var i = 0; i < CORN.length - 1; i++) quad(at(u, CORN[i][0], 0), at(u, CORN[i][0], CORN[i][1]), at(u, CORN[i + 1][0], CORN[i + 1][1]), at(u, CORN[i + 1][0], 0), n, 3);
          for (i = 0; i < SKIRT.length - 1; i++) quad(at(u, SKIRT[i][0], 0), at(u, SKIRT[i][0], SKIRT[i][1]), at(u, SKIRT[i + 1][0], SKIRT[i + 1][1]), at(u, SKIRT[i + 1][0], 0), n, 3);
        });
      });
    });
    function post(x0, z0, x1, z1) {
      var side = function (ax, az, bx, bz, n) {
        var out = n[0] * (x0 + x1 - W) + n[2] * (z0 + z1 - L) > 0;
        quad([ax, 0, az], [bx, 0, bz], [bx, .06, bz, 1], [ax, .06, az, 1], n, out ? 0 : 5);
      };
      side(x0, z0, x1, z0, [0, 0, -1]); side(x1, z0, x1, z1, [1, 0, 0]); side(x1, z1, x0, z1, [0, 0, 1]); side(x0, z1, x0, z0, [-1, 0, 0]);
      quad([x0, .06, z0, 1], [x1, .06, z0, 1], [x1, .06, z1, 1], [x0, .06, z1, 1], UP, 1);
    }
    part('AB', function () { post(W, -THICK, W + THICK, 0); });
    part('BC', function () { post(W, L, W + THICK, L + THICK); });
    part('CD', function () { post(-THICK, L, 0, L + THICK); });
    part('AD', function () { post(-THICK, -THICK, 0, 0); });
    /* tall furniture that goes with a wall is cut with it: a lid over the cut */
    Object.keys(R.caps || {}).forEach(function (k) {
      part('cap' + k, function () { R.caps[k].forEach(function (q) { quad([q[0], .06, q[1], 1], [q[0], .06, q[3], 1], [q[2], .06, q[3], 1], [q[2], .06, q[1], 1], UP, 2); }); });
    });
    part('base', function () {
      var a = -THICK, b = W + THICK, c = -THICK, d = L + THICK;
      var side = function (x0, z0, x1, z1, n) { quad([x0, -SLAB, z0], [x1, -SLAB, z1], [x1, 0, z1], [x0, 0, z0], n, 2); };
      side(a, c, b, c, [0, 0, -1]); side(b, c, b, d, [1, 0, 0]); side(b, d, a, d, [0, 0, 1]); side(a, d, a, c, [-1, 0, 0]);
    });
    part('pool', function () {
      var r = Math.max(W, L) * 1.25, y = -SLAB - .2, cx = W / 2, cz = L / 2;
      quad([cx - r, y, cz - r], [cx + r, y, cz - r], [cx + r, y, cz + r], [cx - r, y, cz + r], UP, 4);
    });
    return { data: new Float32Array(V), parts: parts };
  }
  var SHAPES = { cornice: [[6, 0], [6, .45], [5.3, .6], [5.1, 1.1], [4.3, 1.25], [3.2, 1.6], [2.1, 2.4], [1.5, 3.4], [1.3, 4.2], [.6, 4.35], [.5, 4.9], [0, 5]],
    skirt: [[0, 1.15], [4.4, 1.15], [4.6, 1.0], [5.0, 1.0], [5.25, .78], [5.5, .62], [6.1, .55], [6.35, .38], [6.6, .2], [6.8, 0]] };

  /* ============ the look ============
     What a look can set (all optional; what is left out is the kit's neutral):
     albedo {material: [r,g,b]}, emit {material: [r,g,b]}, metal, vein (the stone's veins),
     floorB (the floor's second colour), floorKind 0 marble / 1 wood planks / 2 stone tiles,
     rug {a, b, c, kind 0 bordered / 1 classic / 2 lattice / 3 abstract / 4 striped}, art [a, b, c],
     tint (on the light), mix [daylight, lamps] (how much of each baked layer), grain {wood, feature, joinery} 0..1, sofa {sheen, gloss}, metalRough, exposure. */
  var DEF = {
    metal: [.56, .40, .17], vein: [.40, .37, .33], floorB: [.30, .28, .25], rugA: [.55, .51, .46], rugB: [.30, .27, .23], rugC: [.70, .66, .60],
    artA: [.70, .64, .55], artB: [.36, .24, .16], artC: [.15, .14, .13], tint: [1, 1, 1],
    tile: [24, 48, .12, 0], tileV: [.40, .37, .33]
  };

  /* ============ one view on the page ============ */
  function View(root) {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var id = root.getAttribute('data-room'), lightUrl = root.getAttribute('data-light');
    var R0 = window.Rooms && window.Rooms[id];
    if (!R0) return;
    var V0 = R0.view, W = R0.size[0], L = R0.size[1], HIGH = R0.Hc, CEIL = R0.H;
    var CENTRE = V0.centre, ENTRY = V0.entry, LOOKAT = V0.look;
    var START = { yaw: V0.start.yaw * RAD, pitch: V0.start.pitch * RAD };
    var NAME = (R0.name || 'room').toLowerCase();
    var STYLES = R0.styles || null;
    function styleOf(o) { return !STYLES ? '' : o && STYLES.indexOf(o.style) >= 0 ? o.style : STYLES[0]; }

    var box = root.querySelector('.bv-box');
    var canvas = null, gl = null, S = null, up = null, accum = false, upMore = false, surfacesIn = 0;
    var main, shellProg, glowProg, vao, shellVao, quadVao, made = [], lightTex = null, flatTex = null, swapping = null, ghost = null, ghosting = 0, env, refl = {}, sized = '', depthT = null, pace = 0, hurry = false;
    var Wd = 1, Ht = 1, raf = 0, last = 0, seen = false, near = false, busy = false, broken = false, retries = 0;
    var full = false, ready = false;

    /* ---------------- the look: colours that fade from one to the next ---------------- */
    var look = {};
    var shown = null, fade = null, envStale = false, kinds = { floor: [0, 0], rug: [0, 0], tileA: [0, 0], tileB: [0, 0] }, kmix = 1;
    var EM = R0.edgeMat || 'paint', EDGE = { 1: [[.78, .76, .72], EM], 3: [[.72, .70, .66], 'trim'], 5: [[.58, .56, .52], EM] };
    function given(c) { return c && c.length === 3 && c.every(function (v) { return typeof v === 'number' && isFinite(v); }) ? c.map(function (v) { return clamp(v, 0, 64); }) : null; }
    function colours() {
      var G = S.G, out = [], a = look.albedo || {}, e = look.emit || {}, rug = look.rug || {}, art = look.art || [];
      var albOf = function (mm) { return given(a[mm.name]) || mm.albedo; };
      G.MATS.forEach(function (mm) { out.push.apply(out, albOf(mm)); });
      G.MATS.forEach(function (mm) { out.push.apply(out, given(e[mm.name]) || mm.emit); });
      [given(look.metal) || DEF.metal, given(look.vein) || DEF.vein, given(look.floorB) || DEF.floorB,
       given(rug.a) || DEF.rugA, given(rug.b) || DEF.rugB, given(rug.c) || DEF.rugC,
       given(art[0]) || DEF.artA, given(art[1]) || DEF.artB, given(art[2]) || DEF.artC, given(look.tint) || DEF.tint].forEach(function (c) { out.push.apply(out, c); });
      var gr = look.grain || {}, so = look.sofa || {};
      out.push(clamp(+gr.wood || 0, 0, 1), clamp(+gr.feature || 0, 0, 1), clamp(so.sheen === undefined ? .6 : +so.sheen, 0, 4), clamp(+look.exposure || 1, .4, 2.5));
      out.push(clamp(+so.gloss || 0, 0, 1), clamp(look.metalRough === undefined ? 1.2 : +look.metalRough, 0, 6), clamp(+gr.joinery || 0, 0, 1), clamp(+look.glaze || 0, 0, 1));
      /* a cut edge is the wall's plaster seen end on: it follows the wall (or ceiling) colour */
      [1, 3, 5].forEach(function (k) {
        var q = EDGE[k], mm = G.MATS[G.M[q[1]]], now = albOf(mm);
        out.push.apply(out, q[0].map(function (v, i) { return clamp(v * Math.pow(now[i] / Math.max(mm.albedo[i], 1e-3), 1 / 2.2), 0, 1); }));
      });
      var mx = look.mix || [];
      out.push(clamp(mx[0] === undefined ? 1 : +mx[0], 0, 3), clamp(mx[1] === undefined ? 1 : +mx[1], 0, 3));
      /* the two claddings: size [w, h, joint, stagger] and their second colour (veins, chips, grout) */
      var ta = look.tileA || {}, tb = look.tileB || {}, sz = function (t) { var q = t.size || DEF.tile; return [0, 1, 2, 3].map(function (i) { return clamp(+q[i] || 0, 0, 200); }); };
      out.push.apply(out, sz(ta)); out.push.apply(out, given(ta.v) || DEF.tileV);
      out.push.apply(out, sz(tb)); out.push.apply(out, given(tb.v) || DEF.tileV);
      /* the accent layer (coves and strips, when the light has a third layer): its weight in each colour; by
         default it follows the lamps */
      var my = mx[1] === undefined ? 1 : +mx[1], ac = look.accent || [my, my, my];
      out.push(clamp(+ac[0], 0, 6), clamp(+ac[1], 0, 6), clamp(+ac[2], 0, 6));
      return out;
    }
    function kindOf() {
      return { floor: clamp(Math.round(+look.floorKind || 0), 0, 16), rug: clamp(Math.round(+(look.rug && look.rug.kind) || 0), 0, 4),
        tileA: clamp(Math.round(+((look.tileA || {}).kind) || 0), 0, 7), tileB: clamp(Math.round(+((look.tileB || {}).kind) || 0), 0, 7) };
    }
    function kindsFrom(k, prev, from) {
      var o = {};
      ['floor', 'rug', 'tileA', 'tileB'].forEach(function (n) { o[n] = prev ? [prev[n][from], k[n]] : [k[n], k[n]]; });
      return o;
    }
    function upload(v) {
      var n = S.G.MATS.length * 3, i = 2 * n, u = main.u;
      gl.useProgram(main.p);
      gl.uniform3fv(u.uAlb, v.slice(0, n)); gl.uniform3fv(u.uEm, v.slice(n, 2 * n));
      ['uMetal', 'uVein', 'uFloorB', 'uRugA', 'uRugB', 'uRugC', 'uArtA', 'uArtB', 'uArtC', 'uTint'].forEach(function (name, k) { gl.uniform3fv(u[name], v.slice(i + k * 3, i + k * 3 + 3)); });
      i += 30;
      gl.uniform4fv(u.uP, v.slice(i, i + 4)); gl.uniform4fv(u.uQ, v.slice(i + 4, i + 8));
      gl.uniform4f(u.uKind, kinds.floor[0], kinds.floor[1], kinds.rug[0], kinds.rug[1]); gl.uniform1f(u.uKmix, kmix);
      gl.uniform4f(u.uKind2, kinds.tileA[0], kinds.tileA[1], kinds.tileB[0], kinds.tileB[1]);
      i += 8;
      gl.uniform2f(u.uMixL, v[i + 9], v[i + 10]);
      var t = i + 11;
      gl.uniform4fv(u.uTileA, v.slice(t, t + 4)); gl.uniform3fv(u.uTileAv, v.slice(t + 4, t + 7));
      gl.uniform4fv(u.uTileB, v.slice(t + 7, t + 11)); gl.uniform3fv(u.uTileBv, v.slice(t + 11, t + 14));
      gl.uniform3f(u.uAcc, v[t + 14], v[t + 15], v[t + 16]);
      gl.useProgram(main.p);
      gl.useProgram(shellProg.p);
      gl.uniform3fv(shellProg.u.uE1, v.slice(i, i + 3)); gl.uniform3fv(shellProg.u.uE3, v.slice(i + 3, i + 6)); gl.uniform3fv(shellProg.u.uE5, v.slice(i + 6, i + 9));
    }
    function setLook(o) {
      look = o || {};
      if (!ready) return;
      var st = styleOf(look);
      if (st !== S.style) { swapTo(st); return; }
      swapping = null;
      var to = colours(), k = kindOf();
      if (calm || !shown) { shown = to; fade = null; kinds = kindsFrom(k); kmix = 1; upload(shown); envStale = true; }
      else {
        var from = kmix < .5 ? 0 : 1;
        kinds = kindsFrom(k, kinds, from); kmix = 0;
        fade = { from: shown.slice(), to: to, t: 0 };
      }
      paint();
    }
    /* another style of the room: its own model and light. The old picture stays on top and fades out. */
    function swapTo(st) {
      if (swapping === st) return;
      swapping = st;
      if (!cache[id + (st ? ':' + st : '')]) loading(true);  // not for a look that is already in memory
      load(id, lightUrl, st).then(function (got) {
        loaded();
        if (swapping !== st || !ready) return;
        swapping = null;
        if (!calm && ghost) {
          draw();
          ghost.width = canvas.width; ghost.height = canvas.height;
          ghost.getContext('2d').drawImage(canvas, 0, 0);
          ghost.className = 'bv-ghost on';
          clearTimeout(ghosting);
          ghosting = setTimeout(function () { ghost.className = 'bv-ghost out'; ghosting = setTimeout(function () { ghosting = 0; ghost.className = 'bv-ghost'; }, 520); }, 40);
        }
        var finWas = JSON.stringify(S.view.finish || null);
        S = got;
        /* a look with its own finish needs the main shader built again (the finish is compiled into it) */
        if (JSON.stringify(S.view.finish || null) !== finWas) { var old = [main, shellProg, glowProg]; programs(); old.forEach(function (q) { if (q) gl.deleteProgram(q.p); }); }
        buffers(); textures(); sceneUniforms();
        shown = colours(); fade = null;
        kinds = kindsFrom(kindOf()); kmix = 1;
        upload(shown); envStale = true;
        if (state.mode === 'in' && !S.walk.free(state.x, state.z)) {
          var at = S.walk.nearest(state.x, state.z) || S.walk.nearest(ENTRY[0], ENTRY[1]);
          if (at) { state.x = at[0]; state.z = at[1]; }
          state.walk = null;
        }
        root.dispatchEvent(new CustomEvent('roomview:scene', { detail: st }));
        draw(); paint();
      }).catch(function (e) {
        loaded();
        if (swapping === st) swapping = null;
        if (window.console) console.warn('room view: ' + e.message);
      });
    }
    function fading(ms) {
      if (!fade) return false;
      fade.t = Math.min(1, fade.t + ms / 520);
      var k = glide(fade.t);
      shown = fade.from.map(function (v, i) { return mix(v, fade.to[i], k); });
      kmix = k;
      upload(shown);
      if (fade.t >= 1) { fade = null; envStale = true; }
      return true;
    }

    var state;
    function reset() {
      state = {
        mode: 'out', yaw: START.yaw, yawTo: START.yaw, pitch: START.pitch, zoom: ZOOMS[0], zoomAt: 0,
        x: ENTRY[0], z: ENTRY[1], head: 0, tilt: 0, headTo: null,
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
    /* the loading pill: over the picture on the first load (with how far along), small at the top left after that */
    var pill = el('div', 'bv-load'), pillText = el('span');
    pill.setAttribute('role', 'status'); pill.setAttribute('aria-live', 'polite');
    pill.appendChild(el('i')); pill.appendChild(pillText); box.appendChild(pill);
    var lookName = function () {
      var L = R0.ui && R0.ui.looks, n = '', st = swapping || styleOf(look);
      if (L) L.forEach(function (l) { if (l.id === st) n = l.name; });
      return (R0.ui && R0.ui.tab || R0.name) + (n ? ' \u00b7 ' + n : '');
    };
    var RL = window.RoomLoader ? window.RoomLoader(box, NAME) : null;     // loader/loader.js: the room draws itself
    function loading(small, frac) {
      if (RL) { if (!small) RL.first('Loading 3D room\u2026 ' + Math.round((frac || 0) * 100) + '%'); else RL.swap(swapping && 'Trying ' + lookName().split(' \u00b7 ').pop() + '\u2026'); return; }
      pill.className = 'bv-load on' + (small ? ' small' : '');
      pillText.textContent = small ? 'Loading ' + lookName() + '\u2026' : 'Loading 3D room\u2026 ' + Math.round((frac || 0) * 100) + '%';
    }
    function loaded() { pill.classList.remove('on'); if (RL) RL.done(); }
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
      root.classList.toggle('is-inside', inside);
      if (canvas) canvas.setAttribute('aria-label', inside ?
        'Inside the ' + NAME + ', 3D view. Arrow keys or W A S D walk and turn, R and F look up and down, Escape goes back out.' :
        'The whole ' + NAME + ', 3D view. Left and right arrows turn it, plus and minus zoom, Enter steps inside.');
    }
    function zoom(d) { state.zoomAt = clamp(state.zoomAt + d, 0, ZOOMS.length - 1); if (calm) state.zoom = ZOOMS[state.zoomAt]; labels(); used(); paint(); }

    /* ---------------- cameras ---------------- */
    var fits = {}, WALLS = KEYS.map(function (k) { return R0.WALLS[k]; });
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
      var a = 260, b = 3000;
      for (var it = 0; it < 22; it++) {
        var m = (a + b) / 2, r = measure(m);
        if (r.x > .96 || r.hi - r.lo > TOP - BOT) a = m; else b = m;
      }
      var got = measure(b);
      /* in a frame narrower than 4:3 (a tall embed, a phone held upright in full screen) the width limits the
         view, so the zoom steps are scaled down until the whole room fits across */
      return (fits[key] = { dist: b, mid: (got.lo + got.hi) / 2, centre: (TOP + BOT) / 2, k: aspect < 1.2 ? Math.min(1, .98 / (got.x * ZOOMS[0])) : 1 });
    }
    function orbitEye(yaw, pitch, dist) {
      return [CENTRE[0] + dist * Math.cos(pitch) * Math.sin(yaw), CENTRE[1] + dist * Math.sin(pitch), CENTRE[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
    }
    function orbitCam(yaw) {
      var aspect = Wd / Ht, f = fit(aspect, state.pitch), zm = state.zoom * f.k * (S.view.frame || 1), p11 = zm / Math.tan(FOV / 2);
      return { eye: orbitEye(yaw === undefined ? state.yaw : yaw, state.pitch, f.dist), at: CENTRE.slice(),
        p00: p11 / aspect, p11: p11, sx: 0, sy: f.centre - f.mid * zm };
    }
    function lensIn() { return Math.min(78 * RAD, 2 * Math.atan(Math.tan(41 * RAD) / (Wd / Ht))); }
    function insideCam() {
      var eye = [state.x, eyeH(), state.z], c = Math.cos(state.tilt), p11 = 1 / Math.tan(lensIn() / 2);
      return { eye: eye, at: [eye[0] + 110 * c * Math.sin(state.head), eye[1] + 110 * Math.sin(state.tilt), eye[2] + 110 * c * Math.cos(state.head)],
        p00: p11 * Ht / Wd, p11: p11, sx: 0, sy: 0 };
    }
    function camera() {
      var m = state.move;
      if (!m) return state.mode === 'in' ? insideCam() : orbitCam();
      var via = state.head + PI, into = m.to === 'in';
      var turned = into ? state.yaw + wrapAngle(via - state.yaw) * glide(m.t / .65)
        : via + wrapAngle(state.yaw - via) * glide((m.t - .35) / .65);
      var a = into ? orbitCam(turned) : insideCam(), b = into ? insideCam() : orbitCam(turned);
      var k = glide(into ? (m.t - .12) / .88 : m.t / .88), inEye = (into ? b : a).eye;
      var lift = [inEye[0], CEIL * 2.3, inEye[2]];
      var q = 1 - k;
      var eye = [0, 1, 2].map(function (i) { return q * q * a.eye[i] + 2 * q * k * lift[i] + k * k * b.eye[i]; });
      var j = glide(clamp(into ? k * 1.1 : k * 1.1 - .1, 0, 1));
      var p11 = 1 / mix(1 / a.p11, 1 / b.p11, k);
      return { eye: eye, at: mix3(a.at, b.at, j), p00: p11 * Ht / Wd, p11: p11, sx: 0, sy: mix(a.sy, b.sy, k) };
    }
    /* which walls stand: those you look at from inside. A little give, so none flutters */
    function standing(eye, was) {
      return KEYS.map(function (n, k) {
        var w = WALLS[k], d = dot(sub(eye, w.o), w.N);
        return d > (was && !was[k] ? 12 : 3);
      });
    }

    /* eye height inside: the room's view.eye (or a style's own), else 5 ft 2 in */
    function eyeH() { return (S && S.view.eye) || V0.eye || EYE; }
    /* where the walk begins: the room's (or the style's) entry, looking at its look point */
    function placeIn() {
      var E = S.view.entry || ENTRY, LK = S.view.look || LOOKAT;          // a style may have its own place to stand
      var at = S.walk.nearest(E[0], E[1]) || S.walk.nearest(ENTRY[0], ENTRY[1]);
      state.x = at[0]; state.z = at[1];
      state.head = Math.atan2(LK[0] - at[0], LK[2] - at[1]);
      state.tilt = Math.atan2(LK[1] - eyeH(), Math.hypot(LK[0] - at[0], LK[2] - at[1]));
    }
    /* view.start.mode 'in' (the room's, or a style's): open standing at the entry, not in the overview */
    function opensIn() { var st = (S && S.view.start) || V0.start || {}; return st.mode === 'in'; }
    function stepIn() {
      if (!ready || state.mode === 'in' || state.move) return;
      placeIn();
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
    function arrived() { tip(state.mode); labels(); root.dispatchEvent(new CustomEvent('roomview:mode', { detail: state.mode })); }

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
    function settle() {
      var dx = Math.sin(state.head), dz = Math.cos(state.head), d = 1e9;
      if (dx > 1e-4) d = Math.min(d, (W - state.x) / dx); if (dx < -1e-4) d = Math.min(d, -state.x / dx);
      if (dz > 1e-4) d = Math.min(d, (L - state.z) / dz); if (dz < -1e-4) d = Math.min(d, -state.z / dz);
      if (d < 46) state.headTo = Math.atan2(CENTRE[0] - state.x, CENTRE[2] - state.z);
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
    function moveBy(dist, dir) {
      var tries = [0, .5, -.5, 1, -1, 1.45, -1.45];
      for (var i = 0; i < tries.length; i++) {
        var a = dir + tries[i], k = Math.cos(tries[i]);
        var x = state.x + Math.sin(a) * dist * k, z = state.z + Math.cos(a) * dist * k;
        if (S.walk.free(x, z)) { state.x = x; state.z = z; return true; }
      }
      return false;
    }
    function floorAt(px, py) {
      var c = camera(), m = matrices(c), nx = px / Wd * 2 - 1, ny = 1 - py / Ht * 2;
      var vx = (nx - c.sx) / c.p00, vy = (ny - c.sy) / c.p11;
      var d = norm([0, 1, 2].map(function (i) { return m.right[i] * vx + m.up[i] * vy - m.back[i]; }));
      for (var s = 4; s < 480; s += 1.5) {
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
    function programs() {
      var G = S.G, V = S.view, m = G.M, n = G.MATS.length;
      /* view.hdr as an object picks the surface pictures and material functions: materials {stone, wood, leather: clear-coat
         gloss 0..1; fabric: velvet sheen; metal, carpet: on}, stone 'travertine' or 'marble', drawnTops (the drawn veins on
         free-standing stone, the picture on floors and walls), tone {...} */
      var UH = up && V.hdr && typeof V.hdr === 'object' ? V.hdr : {}, UP_MAT = UH.materials || {}, UP_STONE = UH.stone || 'travertine', UPF = !!(up && (UH.flat || /[?&]flat=1/.test(window.location.search || '')) && S.R.WALLS);
      var num = function (v) { return (+v).toFixed(6); };
      /* ported from room-configurator/js/view.js (the home rooms' finish), unchanged but for the day colour */
      /* finish (a room's view.finish turns it on): ambient occlusion from a few boxes, pools of light from
         the room's lamps with box shadows, trowelled plaster, crisp trim, fine grain and a filmic grade */
      var F = V.finish, gN = F ? 'grainF' : 'grain', FIN = '', v3 = function (a) { return 'vec3(' + a.map(num).join(',') + ')'; };
      if (F) {
        var T = F.tray || [0, 0, 0, 0], ch = 'p.x>' + num(T[0]) + '&&p.x<' + num(T[2]) + '&&p.z>' + num(T[1]) + '&&p.z<' + num(T[3]) + '?' + num(S.R.H) + ':' + num(HIGH);
        FIN = 'float sdB(vec3 p,vec3 a,vec3 b){vec3 q=abs(p-(a+b)*.5)-(b-a)*.5;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}' +
          'float scn(vec3 p){float c=' + ch + ';float d=min(min(min(abs(p.x),abs(ROOM.x-p.x)),min(abs(p.z),abs(ROOM.y-p.z))),min(abs(p.y),abs(c-p.y)));' +
          (F.boxes || []).map(function (b) { return 'd=min(d,sdB(p,' + v3(b[0]) + ',' + v3(b[1]) + '));'; }).join('') + 'return d;}' +
          'float aoK(vec3 p,vec3 n){float o=0.;' + [[2, .3], [6, .3], [14, .25], [30, .15]].map(function (h) { return 'o+=' + num(h[1]) + '*clamp((' + num(h[0]) + '-scn(p+n*' + num(h[0]) + '))/' + num(h[0]) + ',0.,1.);'; }).join('') +
          'return clamp(1.-' + num(F.ao) + '*o,.2,1.);}' +
          /* each lamp that casts gets its own shadow march over only the boxes near it */
          (F.spots || []).map(function (q, i) {
            if (!q[6]) return '';
            var near = (F.casters || []).filter(function (b) { var dx = Math.max(b[0][0] - q[0], 0, q[0] - b[1][0]), dz = Math.max(b[0][2] - q[2], 0, q[2] - b[1][2]); return Math.hypot(dx, dz) < 60; });
            if (!near.length) { q[6] = 0; return ''; }
            return 'float sdC' + i + '(vec3 p){float d=1e5;' + near.map(function (b) { return 'd=min(d,sdB(p,' + v3(b[0]) + ',' + v3(b[1]) + '));'; }).join('') + 'return d;}' +
              'float soft' + i + '(vec3 o,vec3 L){vec3 rd=L-o;float tm=length(rd),res=1.,t=.4;rd/=tm;for(int i=0;i<18;i++){float h=sdC' + i + '(o+rd*t);res=min(res,7.*h/t);if(res<.01||t>tm)break;t+=clamp(h,.6,12.);}return smoothstep(0.,1.,clamp(res,0.,1.));}';
          }).join('') +
          'float spotK(vec3 p,vec3 n,vec3 L,float co,float ci){vec3 l=L-p;float dd=dot(l,l),q=inversesqrt(dd);return max(dot(n,l)*q,0.)*smoothstep(co,ci,l.y*q)/(dd+' + num(F.soft || 6) + ');}' +
          'float strip(vec3 p,vec3 n,vec3 a,vec3 b){float s=0.;for(int i=0;i<4;i++){vec3 l=mix(a,b,(float(i)+.5)/4.)-p;float dd=dot(l,l),q=inversesqrt(dd);s+=max(dot(n,l)*q,0.)*max(l.y*q,0.)/(dd+3.);}return s*length(b-a)/4.;}' +
          'vec3 lampK(vec3 p,vec3 n){float s=0.,t=0.,k;' +
          (F.spots || []).map(function (q, i) {
            var c = 'k=' + num(q[3]) + '*spotK(p,n,' + v3(q.slice(0, 3)) + ',' + num(q[4]) + ',' + num(q[5]) + ');';
            return c + (q[6] ? 'if(k>.0015)k*=soft' + i + '(p+n*.3,' + v3(q.slice(0, 3)) + ');' : '') + 's+=k;';
          }).join('') +
          (F.lines || []).map(function (q) { return 't+=' + num(q[6]) + '*strip(p,n,' + v3(q.slice(0, 3)) + ',' + v3(q.slice(3, 6)) + ');'; }).join('') +
          'return vec3(1.,.82,.64)*(s+t)*uMixL.y*' + num(F.lamp) + ';}' +
          'float grainF(float a,float b){float w=fbm(vec2(a*2.2+fbm(vec2(a*.3,b*.03))*1.6,b*.05));return .9+.16*w+.07*(noise(vec2(a*9.,b*.22))-.5);}' +
          'float blob(vec3 p,vec3 n){if(n.y<.9||p.y>.6)return 1.;float b=1.;' + (F.blobs || []).map(function (q) { return 'b*=1.-' + num(q[3]) + '*smoothstep(' + num(q[2]) + ',0.,length(p.xz-vec2(' + num(q[0]) + ',' + num(q[1]) + ')));'; }).join('') + 'return b;}' +
          /* daylight from each window: a few points over its glass, each lighting what faces it */
          'vec3 washK(vec3 p,vec3 n){float s=0.,dd,q;vec3 l;' + (S.R.openings || []).filter(function (o) { return o.kind === 'window' && o.y; }).map(function (o) {
            var w = S.R.WALLS[o.wall], du = (o.u[1] - o.u[0]) / 3, dy = (o.y[1] - o.y[0]) / 2, a = du * dy, out = '';
            for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) {
              var u = o.u[0] + du * (i + .5), y = o.y[0] + dy * (j + .5), P = [w.o[0] + w.U[0] * u + w.N[0] * 1.5, y, w.o[2] + w.U[2] * u + w.N[2] * 1.5];
              out += 'l=' + v3(P) + '-p;dd=dot(l,l);q=inversesqrt(dd);s+=max(dot(n,l)*q,0.)*max(-dot(' + v3([w.N[0], 0, w.N[2]]) + ',l)*q,0.)*' + num(a) + '/(dd+500.);';
            }
            /* the reveal and the sill, which the sky washes from close by */
            out += '{vec3 w=p-' + v3([w.o[0], 0, w.o[2]]) + ';float uu=dot(w,' + v3(w.U) + '),dn=dot(w,' + v3([w.N[0], 0, w.N[2]]) + ');' +
              'bool jb=uu>' + num(o.u[0] - 1.5) + '&&uu<' + num(o.u[1] + 1.5) + '&&p.y>' + num(o.y[0] - .1) + '&&p.y<' + num(o.y[1] + 1.5) + ',sl=uu>' + num(o.u[0] - 3.1) + '&&uu<' + num(o.u[1] + 3.1) + '&&p.y>' + num(o.y[0] - 1.5) + '&&p.y<' + num(o.y[0] + .1) + ';' +
              'if((jb||sl)&&dn>.05&&dn<6.4)s+=.45*(1.-dn/7.);}';
            return out;
          }).join('') + 'return vec3(.88,.96,1.08)*s*uMixL.x*vec3(1.)*' + num(F.wash === undefined ? 1 : F.wash) + ';}' +
          /* a soft patch of sun on what faces up: traced back to the window along the sun, with the bars' shadows */
          'vec3 sunK(vec3 p,vec3 n){float s=0.;' + (F.sun ? (S.R.openings || []).filter(function (o) { return o.kind === 'window' && o.y; }).map(function (o) {
            var w = S.R.WALLS[o.wall], D = F.sunDir || [w.N[0], -.8, w.N[2]], dl = Math.hypot(D[0], D[1], D[2]), d = D.map(function (v) { return v / dl; }), cw = (o.u[1] - o.u[0]) / (o.cols || 3);
            return '{vec3 d=' + v3(d) + ',N=' + v3([w.N[0], 0, w.N[2]]) + ',o=' + v3(w.o) + ';float t=dot(p-o,N)/' + num(Math.max(.05, d[0] * w.N[0] + d[2] * w.N[2])) + ';vec3 h=p-d*t;float u=dot(h-o,' + v3(w.U) + '),y=h.y;' +
              'float k=smoothstep(' + num(o.u[0]) + ',' + num(o.u[0] + 7) + ',u)*smoothstep(' + num(o.u[1]) + ',' + num(o.u[1] - 7) + ',u)*smoothstep(' + num(o.y[0]) + ',' + num(o.y[0] + 7) + ',y)*smoothstep(' + num(o.y[1]) + ',' + num(o.y[1] - 7) + ',y);' +
              'float b=abs(fract((u-' + num(o.u[0]) + ')/' + num(cw) + '+.5)-.5)*' + num(cw) + ';k*=1.-.6*smoothstep(1.6,.5,b);s+=k*max(dot(n,-d),0.)*step(.5,n.y);}';
          }).join('') : '') + 'return vec3(1.,.9,.74)*s*uMixL.x*vec3(1.)*' + num(F.sun || 0) + ';}';
      }
      var VS = '#version 300 es\n' +
        'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec2 aUv;layout(location=3)in float aMat;uniform sampler2D uLight;' +
        'uniform mat4 uVP,uModel,uMirror;uniform vec2 uMixL;uniform int uRows,uLayers;uniform vec3 uAcc;out vec3 vN,vW,vG;out float vY;out vec2 vUv;flat out int vMat;' +
        'void main(){vec4 w=uModel*vec4(aPos,1.);vW=w.xyz;vY=aPos.y;vN=mat3(uModel)*aNrm;vUv=aUv;ivec2 at=ivec2(gl_VertexID%512,gl_VertexID/512);vec3 L=texelFetch(uLight,at,0).rgb,L2=texelFetch(uLight,at+ivec2(0,uRows),0).rgb;vec3 lp=L2*L2*uMixL.y*6.;float ll=dot(lp,vec3(.3,.5,.2));lp=mix(lp,vec3(ll)*vec3(1.,.96,.9),.5-.42*smoothstep(.06,.7,ll));vG=L*L*uMixL.x*vec3(.93,.98,1.07)*6.+lp;if(uLayers>2){vec3 L3=texelFetch(uLight,at+ivec2(0,2*uRows),0).rgb;vG+=L3*L3*6.*uAcc;}vMat=int(aMat+.5);gl_Position=uVP*(uMirror*w);}';
      var FS = '#version 300 es\nprecision highp float;precision highp int;' +
        'in vec3 vN,vW,vG;in float vY;in vec2 vUv;flat in int vMat;' +
        'uniform vec3 uAlb[' + n + '],uEm[' + n + '],uEye,uMetal,uVein,uFloorB,uRugA,uRugB,uRugC,uArtA,uArtB,uArtC,uTint;uniform vec4 uP,uQ,uKind;uniform float uKmix;uniform vec2 uRugS;\n#define RUG uRugS\n' +
        'uniform sampler2D uRefl;uniform samplerCube uEnv;uniform vec2 uRes;uniform vec4 uClip;uniform float uCut,uAlpha,uPass,uExp,uBack;out vec4 o;' +
        'uniform vec4 uTileA,uTileB,uKind2;uniform vec3 uTileAv,uTileBv;' +
        'uniform highp sampler2D uDepth;uniform mat4 uIVP;uniform vec3 uAO;uniform vec4 uLamp[16],uAim[16];uniform int uLampN;uniform vec2 uMixL;uniform float uBlend;' +
        'const float SLAB=' + num(V.slab === undefined ? -1e4 : V.slab) + ';const vec2 ROOM=vec2(' + num(W) + ',' + num(L) + ');const float HC=' + num(HIGH) + ';' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}' +
        'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
        'float fb3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
        /* plaster: a faint cloud, trowel sweeps and a fine relief, as a multiplier on the paint */
        'float relief(vec2 q){return fb3(q*.16)+.35*noise(q*.9)+.12*noise(q*3.1);}' +
        'float plaster(vec2 q,float k){float cloud=fb3(q*.03+3.)-.44,sweep=noise(vec2(q.x*.045+q.y*.02,q.y*.22+2.))-.5,e=relief(q)-relief(q+vec2(.7,.5));return 1.+k*(.16*cloud+.05*sweep+.44*k*e);}' +
        /* lamps past a soft knee, so bright shades and strips keep their colour instead of clipping */
        'vec3 knee(vec3 e){return e/(1.+.45*max(e.r,max(e.g,e.b)));}' +
        /* shade where things meet: the room in front of this point, read back from the depth of the frame (a fixed 14-tap spiral) */
        'float shade(vec3 n,vec3 p){vec2 uv=gl_FragCoord.xy/uRes;vec2 rad=uAO.xy*gl_FragCoord.w;float a=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),acc=0.;' +
        'for(int i=0;i<14;i++){float t=(float(i)+.5)/14.;float an=a+float(i)*2.39996;vec2 suv=(floor((uv+vec2(cos(an),sin(an))*rad*sqrt(t))*uRes)+.5)/uRes;float d=texture(uDepth,suv).r;' +
        'vec4 h=uIVP*vec4(suv*2.-1.,d*2.-1.,1.);vec3 dv=h.xyz/h.w-p;float l2=dot(dv,dv);acc+=max(dot(n,dv)*inversesqrt(l2+.01)-.26,0.)*(1.-smoothstep(uAO.z*uAO.z*.3,uAO.z*uAO.z*2.6,l2));}' +
        'return 1.-min(.55,acc/14.*1.35)*(1.-smoothstep(260.,620.,length(p-uEye)));}' +
        'vec3 env(vec3 r,float lod){vec3 c=textureLod(uEnv,r,lod).rgb;return c*c*4.;}' + FIN +
        (up ? 'uniform sampler2D uTexS,uTexT,uTexV,uTexC,uTexB;' + window.Upgrade.GLSL : '') +
        (UPF ? 'uniform sampler2D uFlat;uniform vec4 uFlA,uFc[10],uWo[8],uWU[8],uWN[8];uniform int uWn,uLayers;uniform vec3 uAcc;uniform float uFlOn;' +
          /* the light maps mixed as the vertex light is: day, lamps (softened when weak), the accent lines; alpha says the texel saw the room */
          'vec4 flatAt(vec2 t,vec4 rc){t=clamp(t,vec2(.5),rc.zw-.5);vec2 p=(t+rc.xy)/uFlA.xy;float ly=uFlA.z/uFlA.y;vec4 a=texture(uFlat,p);vec3 L=a.rgb,L2=texture(uFlat,p+vec2(0.,ly)).rgb;' +
          'vec3 lp=L2*L2*uMixL.y*6.;float ll=dot(lp,vec3(.3,.5,.2));lp=mix(lp,vec3(ll)*vec3(1.,.96,.9),.5-.42*smoothstep(.06,.7,ll));vec3 g=L*L*uMixL.x*vec3(.93,.98,1.07)*6.+lp;' +
          'if(uLayers>2){vec3 L3=texture(uFlat,p+vec2(0.,2.*ly)).rgb;g+=L3*L3*6.*uAcc;}return vec4(g,a.a);}' : '') +
        (up ? 'vec3 tone(vec3 x){return x*uExp*uP.w*vec3(' + V.balance.map(num).join(',') + ');}' : '') +
        (up ? 'vec3 toneOld' : 'vec3 tone') + '(vec3 x){x*=uExp*uP.w*vec3(' + V.balance.map(num).join(',') + ');x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));float l=dot(x,vec3(.2126,.7152,.0722));return clamp(mix(vec3(l),x,1.08),0.,1.);}' +
        /* stone: veins over a warm ground */
        'vec3 marble(vec2 p,vec3 base,vec3 vein,float s,float k){vec2 q=p/s;q=vec2(q.x*.82+q.y*.57,-q.x*.57+q.y*.82);vec2 w=vec2(fbm(q*.9+1.7),fbm(q*.9+7.3))-.5;' +
        'vec2 g=vec2(q.x*.55,q.y*1.5)+w*1.5;float a=abs(fbm(g)-.5),b=abs(fbm(g*2.3+w*1.2+9.)-.5),d=abs(fbm(g*5.1+4.)-.5);float m=smoothstep(.35,.65,fbm(q*.45+3.));' +
        'float v=smoothstep(.035,0.,a)*(.3+.7*m),halo=smoothstep(.14,0.,a)*(.1+.25*m),f=smoothstep(.016,0.,b)*(.2+.5*m),h=smoothstep(.01,0.,d)*.22*m;' +
        'vec3 c=mix(base,mix(base,vein,.35),halo*k*1.4);c=mix(c,vein,clamp(v*k+f*k*.6+h*k*.5,0.,1.));c=mix(c,mix(base,vein,.1),smoothstep(.4,.75,fbm(q*.6+w))*.45);return c*(.97+.06*fbm(q*3.));}' +
        /* wood grain as a multiplier: a runs across the grain, b along it */
        (up ? 'float grain(float a,float b){vec2 q=vec2(b/72.,a/36.);float l=texture(uTexT,q).r,l2=texture(uTexT,q*vec2(.5,.31)+.43).r;return .76+.44*mix(l,l2,.3);}' +
          /* the stone picture: travertine (bands, pores, tone) or marble (cloud, vein, fleck), recoloured by the look */
          'vec3 stoneT(vec2 p,vec3 a,vec3 b){' + (UP_STONE === 'marble' ?
            'vec2 q=p/96.;q=vec2(q.x*.82+q.y*.57,-q.x*.57+q.y*.82);vec3 t=texture(uTexS,q).rgb;return mix(mix(a,mix(a,b,.45),t.r*.6)*(.97+.06*t.b),b,t.g*.85);}' :
            'vec2 q=vec2(p.x*.8+p.y*.6,-p.x*.6+p.y*.8)/54.;vec3 t=texture(uTexS,q).rgb,t2=texture(uTexS,q*.41+.37).rgb;float band=mix(t.r,t2.r,.5);vec3 c=mix(a,mix(a,b,.4),band*.3)*(.97+.06*t.b);return mix(c,mix(a,b,.3),.4*t.g);}') : '') +
        'float ' + (up ? 'grainP' : 'grain') + '(float a,float b){float d=fbm(vec2(a*.25,b*.04))*2.5;float w=fbm(vec2(a*1.4+d,b*.045));float f=noise(vec2(a*11.+d*6.,b*.22));float p=step(.83,noise(vec2(a*23.,b*.9)));return .8+.36*w+.07*f-.05*p;}' +
        /* the floor: 0 marble in big slabs, 1 planks, 2 stone tiles. returns albedo, gloss in .a */
        'vec4 floorK(float k,vec2 p,vec3 A,vec3 B){' +
        'if(k<.5){vec2 id=floor(p/48.);vec3 c=marble(p+vec2(hash(id),hash(id+7.3))*400.,A,B,40.,.55);c*=.975+.05*hash(id+3.1);vec2 t=abs(fract(p/vec2(48.,48.))-.5);c*=1.-.25*smoothstep(.4965,.4995,max(t.x,t.y));return vec4(c,1.);}' +
        'if(k<1.5){float row=floor(p.y/7.5);float off=hash(vec2(row,3.))*96.;float x=p.x+off;float id=floor(x/84.);float h=hash(vec2(id,row));' +
        'vec3 c=mix(A,B,.18+.3*h)*grain(p.y*1.1+h*9.,x*.9+h*40.);float seam=max(smoothstep(.47,.5,abs(fract(p.y/7.5)-.5)),smoothstep(.494,.499,abs(fract(x/84.)-.5)));c*=1.-.35*seam;return vec4(c,.42);}' +
        'if(k<2.5){vec2 t=abs(fract(p/24.)-.5);float h=hash(floor(p/24.));vec3 c=mix(A,B,.25*fbm(p*.35)+.35*step(.82,noise(p*2.2)))*(.94+.1*h);c*=1.-.3*smoothstep(.488,.497,max(t.x,t.y));return vec4(c,.32);}' +
        /* 3 large-format tiles, 24 by 48; 4 terrazzo slabs; 5 deck boards */
        'if(k<3.5){vec2 s=vec2(48.,24.);float row=floor(p.y/s.y);vec2 q=vec2(p.x+mod(row,2.)*16.,p.y);vec2 id=floor(q/s);float h=hash(id);vec2 t=abs(fract(q/s)-.5)*s;' +
        'vec3 c=mix(A,B,.22*smoothstep(.3,.8,fbm(q*.04+h*9.))+.12*fbm(q*.4))*(.965+.07*h);c*=1.-.32*max(smoothstep(s.x*.5-.16,s.x*.5-.04,t.x),smoothstep(s.y*.5-.16,s.y*.5-.04,t.y));return vec4(c,.55);}' +
        'if(k<4.5){vec2 id=floor(p/36.);vec2 t=abs(fract(p/36.)-.5)*36.;vec3 c=A*(.97+.05*fbm(p*.05));' +
        'float a=step(.72,noise(p*5.+3.)),b=step(.78,noise(p*8.+11.)),d=step(.85,noise(p*13.+5.)),w=step(.8,noise(p*6.7+23.));c=mix(c,B,a*.8);c=mix(c,mix(A,B,.45),b);c=mix(c,vec3(.93,.91,.86),w*.85);c=mix(c,vec3(.72,.68,.62),d*.6);' +
        'c*=1.-.2*smoothstep(17.8,17.95,max(t.x,t.y));return vec4(c,.62);}' +
        /* the commercial floors: 6 chequered marble, 7 patterned cement tiles, 8 carpet tiles, 9 polished concrete,
           10 small mosaic (one-inch tesserae, a dark cross of four every eight) */
        'if(k>5.5){if(k>15.5){vec2 id=floor(p/4.),f=fract(p/4.),e=min(f,1.-f)*4.;float h=hash(id);vec3 c=A*(.97+.06*h)*(.99+.02*noise(p*.9+h*9.));float jn=min(e.x,e.y),j=1.-smoothstep(.04,.1,jn);c=mix(c,B*(.96+.06*noise(p*1.3)),j);return vec4(c,.7*(1.-j));}' +
        /* 16 small square glazed tile: A the tile, B the grout, 4 in (the pool cafe) */
        'if(k>14.5){vec3 c=mix(A,B,.35*fbm(p*.025)+.2*fbm(p*.18))*(.98+.03*noise(p*1.7));return vec4(c,.1);}' +
        /* 15 seamless matte resin: A clouded toward B, no joints (the clay cafe) */
        'if(k>13.5){vec2 g=p/.6,id=floor(g),f=fract(g);vec2 c0=vec2(hash(id+3.1),hash(id+7.3))*.6+.2;float r=(.075+.075*hash(id+1.7))/.6;float fl=step(length(f-c0),r)*step(hash(id),.65);vec3 c=mix(A*(.97+.04*noise(p*.5)),B*(.9+.2*hash(id+9.)),fl);vec2 t=abs(fract(p/39.4)-.5);c*=1.-.3*smoothstep(.498,.4995,max(t.x,t.y));return vec4(c,.03);}' +
        /* 14 black rubber with a coloured fleck: A the matte base, B crisp sparse flecks (about 7%), a faint joint every 39.4 in (the gym) */
        'if(k>12.5){vec2 id=floor(p/12.),f=fract(p/12.),e=min(f,1.-f)*12.;float h=hash(id);vec3 c=mix(A,B,mod(id.x+id.y,2.))*(.97+.06*h)*(.99+.02*noise(p*.7+h*9.));float jn=min(e.x,e.y),j=1.-smoothstep(.03,.09,jn);c=mix(c,vec3(.13,.12,.11),j*.85);return vec4(c,.55*(1.-j));}' +
        /* 13 flat glazed chequer: A and B in 12 in squares, plain, a thin dark joint, a little gloss */
        'if(k>11.5){float h=hash(floor(p/12.));vec3 c=mix(A,B,.35*fbm(p*.9+h*13.)+.25*step(.72,noise(p*4.1+h*7.)))*(.95+.08*h)*(.97+.06*noise(p*2.3));vec2 t=abs(fract(p/12.)-.5);c*=1.-.08*smoothstep(.493,.499,max(t.x,t.y));return vec4(c,.04);}' +
        /* 12 cork tile: matte, fine granules, 12 in tiles with faint joints (the yoga studio) */
        'if(k>10.5){vec2 q=p/2.;vec2 f=fract(q)-.5;float d=length(f),fw=max(fwidth(q.x),fwidth(q.y)),near=1.-smoothstep(.15,.5,fw);float stud=(1.-smoothstep(.27,.33,d))*near;float rim=smoothstep(.24,.3,d)*(1.-smoothstep(.3,.36,d))*near;vec3 c=A*(.94+.08*fbm(p*.05))*(1.+.12*stud-.2*rim);vec2 t=abs(fract(p/39.4)-.5);c*=1.-.25*smoothstep(.494,.499,max(t.x,t.y));return vec4(c,.12+.1*stud);}' +
        /* 11 rubber stud tile: raised round studs on a 2 in grid, 39.4 in tiles (the sneaker store) */
        'if(k>9.5){vec2 id=floor(p),f=fract(p)-.5;float fw=max(fwidth(p.x),fwidth(p.y)),near=1.-smoothstep(.22,.7,fw);float h=mix(.5,hash(id),near);vec3 c=mix(A,B,.6*h)*(.96+.08*mix(.5,hash(id+3.1),near));vec2 m8=abs(mod(id,8.)-4.);float fl=step(abs(m8.x+m8.y-1.),.1);c=mix(c,vec3(.035,.033,.03),fl*mix(.16,1.,near));float g=smoothstep(.41,.48,max(abs(f.x),abs(f.y)))*near;c=mix(c,B*.6,g);return vec4(c,.3*(1.-g));}' +
        'if(k<6.5){vec2 id=floor(p/18.);float ch=mod(id.x+id.y,2.);vec3 ba=mix(A,B,ch),ve=mix(ba,mix(B,A,ch),.45);vec3 c=marble(p+vec2(hash(id),hash(id+7.3))*300.,ba,ve,26.,.4);c*=.97+.06*hash(id+1.7);vec2 t=abs(fract(p/18.)-.5);c*=1.-.22*smoothstep(.49,.499,max(t.x,t.y));return vec4(c,.8);}' +
        'if(k<7.5){vec2 q=p/8.;vec2 id=floor(q),f=fract(q)-.5;float d=length(f);float ring=smoothstep(.035,.015,abs(d-.34));float dia=smoothstep(.015,-.015,abs(f.x)+abs(f.y)-.19);float cor=smoothstep(.015,-.015,length(abs(f)-.5)-.21);float dot2=smoothstep(.07,.05,d);' +
        'vec3 c=A;c=mix(c,B,max(dia,cor));c=mix(c,mix(A,B,.55),ring);c=mix(c,A,dot2);c*=(.93+.1*hash(id))*(.95+.08*noise(p*1.7));vec2 t=abs(f);c*=1.-.3*smoothstep(.485,.498,max(t.x,t.y));return vec4(c,.22);}' +
        'if(k<8.5){vec2 id=floor(p/24.);float h=hash(id),dir=mod(id.x+id.y,2.);float pile=noise(p*(dir>.5?vec2(9.,1.2):vec2(1.2,9.)));vec3 c=mix(A,B,.22*h+.3*step(.84,hash(id+3.)))*(.9+.14*pile)*(.95+.1*noise(p*3.));vec2 t=abs(fract(p/24.)-.5);c*=1.-.14*smoothstep(.49,.5,max(t.x,t.y));return vec4(c,0.);}' +
        '{vec3 c=A*(.9+.2*fbm(p*.02+3.))*(.97+.06*fbm(p*.3));c=mix(c,B,.3*smoothstep(.5,.8,fbm(p*.008+9.)));vec2 t=abs(fract(p/120.)-.5)*120.;c*=1.-.3*smoothstep(59.82,59.94,max(t.x,t.y));return vec4(c,.6);}}' +
        '{float col=floor(p.x/5.6);float off=hash(vec2(col,1.))*60.;float y=p.y+off;float id=floor(y/72.);float h=hash(vec2(col,id));' +
        'vec3 c=mix(A,B,.2+.35*h)*grain(p.x*1.2+h*7.,y*.9);float seam=max(smoothstep(.43,.5,abs(fract(p.x/5.6)-.5)),smoothstep(.496,.5,abs(fract(y/72.)-.5)));c*=1.-.6*seam;return vec4(c,.12);}}' +
        /* wall and floor cladding: 0 polished marble slabs, 1 honed stone or travertine, 2 handmade glazed tiles,
           3 fluted stone, 4 terrazzo, 5 small hexagons. S: width, height, joint, stagger. Gloss in .a, a nudge to the reflection in n2 */
        'float gFW;' +
        'vec4 tileK(float k,vec2 p,vec4 S,vec3 A,vec3 B,out vec2 n2){n2=vec2(0.);vec2 s=max(S.xy,vec2(.5));float row=floor(p.y/s.y);vec2 q=vec2(p.x+mod(row,2.)*S.w*s.x,p.y);' +
        'vec2 id=floor(q/s),f=fract(q/s),e=min(f,1.-f)*s;float h=hash(id),h2=hash(id+5.7);float jn=min(e.x,e.y);vec3 c;float gl;' +
        'if(k<.5){c=marble(q*vec2(.8,1.)+vec2(h,h2)*70.,A,B,22.,.5);c=mix(A*(.985+.03*h),c,.72);gl=.9;}' +
        'else if(k<1.5){float st=smoothstep(.42,.8,fbm(vec2(q.x*.05+h*7.,q.y*1.1)));c=mix(A,B,st*.3+.1*fbm(q*.6));c*=1.-.12*step(.965,noise(q*vec2(1.2,4.)))*st;c*=.975+.05*h;gl=.28;}' +
        'else if(k<2.5){c=mix(A,B,smoothstep(.35,1.,h)*.55)*(.9+.18*h2);float pil=smoothstep(0.,.7,jn);c*=.9+.1*pil;c=mix(c,c*.82,(1.-pil)*.5);c*=.96+.08*noise(q*1.3+h*20.);' +
        'n2=(f-.5)*.35*(1.-pil)+vec2(noise(q*.9+h*30.)-.5,noise(q*.9+h*40.)-.5)*.12;gl=1.;}' +
        'else if(k<3.5){float u=fract(q.x/2.4);float g=pow(sin(u*3.14159),.6);c=marble(q*vec2(1.,.4)+vec2(h,h2)*300.,A,B,36.,.45)*(.74+.26*g);n2=vec2((u-.5)*.9,0.);gl=.4;}' +
        'else if(k<4.5){c=A*(.97+.05*fbm(q*.05));float a=step(.72,noise(q*5.6+h*3.)),b=step(.77,noise(q*8.3+11.)),d=step(.84,noise(q*13.+5.)),w=step(.8,noise(q*6.9+23.));c=mix(c,B,a*.8);c=mix(c,mix(A,B,.45),b);c=mix(c,vec3(.93,.91,.86),w*.85);c=mix(c,vec3(.7,.66,.6),d*.6);gl=.55;}' +
        'else if(k<5.5){vec2 r=vec2(1.,1.732)*s.x;vec2 a=mod(q,r)-r*.5,b=mod(q-r*.5,r)-r*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 gi=q-g;float hh=hash(floor(gi*1.01));' +
        'vec2 ag=abs(g);float hx=max(dot(ag,normalize(vec2(1.,1.732))),ag.x);jn=s.x*.5-hx;c=mix(A,B,step(.78,hh)*.8)*(.93+.12*hash(gi+3.));gl=.7;}' +
        /* 6: brick in running bond, A the brick, B the mortar; 7: square glazed tile in a grid, A the tile (about 3% variation), B the grout */
        'else if(k>6.5){c=A*(.97+.06*h)*(.985+.03*noise(q*.8+h*20.));float pil=smoothstep(0.,.5,jn);n2=(f-.5)*.25*(1.-pil);gl=.95;}' +
        'else{c=A*(.74+.5*h)*(.9+.2*noise(q*.7+h*40.));c=mix(c,A*vec3(.5,.46,.48),step(.84,h2)*.65);c*=.92+.12*noise(q*3.1);n2=vec2(noise(q*2.+h*9.)-.5,noise(q*2.+h*19.)-.5)*.3;gl=.05;}' +
        'float jw=max(S.z,.02),fw=gFW;float j=1.-smoothstep(jw*.45-fw*.5,jw+fw*.5,jn);j=mix(j,clamp(.5*(jw/s.x+jw/s.y),0.,1.),smoothstep(jw*1.5,jw*4.,fw));vec3 gr=mix(A,B,.35)*.86;if(k>1.5&&k<2.5)gr=vec3(.62,.6,.56)*(A+.25)*.8;if(k>5.5)gr=B*(.88+.16*noise(q*1.7));if(k>6.5)gr=B*(.96+.06*noise(q*1.3));c=mix(c,gr,j);gl*=1.-j*.85;return vec4(c,gl);}' +
        /* the rug: 0 bordered, 1 classic with a medallion, 2 lattice, 3 abstract, 4 stripes */
        'vec3 rugK(float k,vec2 uv){vec2 p=uv*RUG,c=RUG*.5,q=abs(p-c);float e=min(min(p.x,RUG.x-p.x),min(p.y,RUG.y-p.y));vec3 col=uRugA;' +
        'if(k<.5){col=mix(uRugA,uRugB,smoothstep(6.,6.6,e)*(1.-smoothstep(11.,11.6,e)));col=mix(col,uRugC,smoothstep(14.,14.4,e)*(1.-smoothstep(15.,15.4,e)));col*=.96+.08*fbm(p*.08);}' +
        'else if(k<1.5){float b=smoothstep(4.,4.4,e)*(1.-smoothstep(14.,14.4,e)),g1=smoothstep(2.5,2.8,e)*(1.-smoothstep(3.5,3.8,e)),g2=smoothstep(14.7,15.,e)*(1.-smoothstep(15.7,16.,e));' +
        'float m=(q.x/(RUG.x*.2))+(q.y/(RUG.y*.24));float med=1.-smoothstep(.95,1.,m),ring=smoothstep(.62,.66,m)*(1.-smoothstep(.72,.76,m)),core=1.-smoothstep(.36,.4,m),field=step(16.,e);' +
        'vec2 cq=(c-vec2(16.))-q;float cm=cq.x/(RUG.x*.14)+cq.y/(RUG.y*.17);float corner=(1.-smoothstep(.95,1.,cm))*field,cring=smoothstep(.55,.6,cm)*(1.-smoothstep(.68,.73,cm))*field;' +
        'vec2 d=vec2(p.x+p.y,p.x-p.y)/11.;vec2 f=abs(fract(d)-.5);float lat=1.-smoothstep(.03,.07,min(f.x,f.y)),ros=1.-smoothstep(.1,.16,length(fract(d+.5)-.5));' +
        'float vine=1.-smoothstep(.0,.6,abs(sin((p.x+p.y)*.7)+sin((p.x-p.y)*.7)));' +
        'col=mix(uRugA,uRugC,(lat*.2+ros*.5)*field);col=mix(col,uRugB,max(med,corner));col=mix(col,uRugC,ring+core*.9+cring);' +
        'col=mix(col,uRugC,b);col=mix(col,uRugB,b*vine*.8);col=mix(col,uRugB,g1+g2);col*=.93+.12*fbm(p*.11);}' +
        'else if(k<2.5){vec2 d=vec2(p.x/14.+p.y/18.,p.x/14.-p.y/18.);vec2 f=abs(fract(d)-.5);float line=1.-smoothstep(.04,.08,min(f.x,f.y));' +
        'float cell=mod(floor(d.x)+floor(d.y),2.);col=mix(uRugA,mix(uRugA,uRugC,.55),cell*.6);col=mix(col,uRugB,line);col=mix(col,uRugB,smoothstep(5.,5.4,e)*(1.-smoothstep(8.,8.4,e)));col*=.95+.1*fbm(p*.1);}' +
        'else if(k<3.5){float a=fbm(p*.018+3.),b=fbm(p*.03+11.);col=mix(uRugA,uRugB,smoothstep(.52,.56,a));col=mix(col,uRugC,smoothstep(.6,.63,b)*.9);col*=.95+.1*fbm(p*.2);}' +
        'else{float s=fract(p.y/24.);col=mix(uRugA,uRugB,step(.72,s));col=mix(col,uRugC,step(.86,s)*step(s,.9));col*=.93+.12*noise(vec2(p.x*.6,p.y*.05));}' +
        'return col;}' +
        /* the pictures: three abstract compositions in the look's three colours */
        /* the paintings: a room whose finish names an art kind gets the home rooms' seven painted kinds */
        (F && F.art !== undefined ? (
        '\n#define SS(d) (1.-smoothstep(-.004,.004,d))\n' +
        'vec3 art(vec2 uv){float id=floor(uv.x),k=mod(id,10.),asp=floor(id/10.)/10.;if(asp<.05)asp=1.;vec2 p=vec2(fract(uv.x),uv.y),q=vec2((p.x-.5)*asp,p.y-.5);vec3 col;float t=fbm(p*vec2(9.,3.)+id*7.);int K=' + Math.round(F.art) + ';vec3 gold=min(uMetal*1.7,vec3(1.));' +
        /* 0: a large abstract, soft fields, one broad sweep and a line of gold leaf */
        'if(K==0){col=mix(uArtA,mix(uArtA,uArtB,.6),smoothstep(.36,.62,fbm(q*1.7+2.+k)));float sw=abs(q.y+.1*sin(q.x*2.6+k)+.2*(t-.5));col=mix(col,uArtB,smoothstep(.17,.09,sw)*.85);' +
        'col=mix(col,uArtC,smoothstep(.56,.66,fbm(q*2.3+9.+k*3.))*.5*smoothstep(.05,-.2,q.y));float leaf=abs(q.y-.1+.16*sin(q.x*1.9+1.+k)+.07*(fbm(q*6.)-.5));' +
        'col=mix(col,gold*(.75+.5*noise(q*70.)),smoothstep(.02,.011,leaf)*step(.3,noise(q*vec2(9.,40.)+3.)));col=mix(col,uArtA*1.04,smoothstep(.03,.0,abs(q.y+.3+.05*sin(q.x*5.)))*.6);}' +
        /* 1: a mid-century print, discs, a half disc, a block and two fine lines */
        'else if(K==1){vec3 must=mix(uArtB,vec3(.62,.42,.1),.6);float s=k<.5?1.:-1.;col=uArtA;col=mix(col,uArtB,SS(length(q-vec2(-.2*s,.13))-.19));col=mix(col,must,SS(max(abs(q.x-.22*s)-.1,abs(q.y-.16)-.17)));' +
        'col=mix(col,uArtC,SS(max(length(q-vec2(.08*s,-.08))-.25,q.y+.08)));col=mix(col,uArtA,SS(length(q-vec2(.08*s,-.2))-.07));col=mix(col,uArtC,SS(abs(q.x+.34*s)-.005)*step(-.34,q.y)*step(q.y,.36));' +
        'col=mix(col,uArtC,SS(abs(q.y+.36)-.005)*step(abs(q.x),.4*asp));col=mix(col,must,SS(length(q-vec2(-.3*s,-.25))-.045));}' +
        /* 2: a landscape in the old manner, or (the smaller frames) a botanical study */
        'else if(K==2){if(k<.5){vec3 sky=mix(mix(vec3(.50,.58,.64),uArtA,.35),mix(vec3(.86,.74,.52),uArtA,.4),smoothstep(.95,.42,p.y));float cl=smoothstep(.5,.72,fbm(vec2(p.x*3.,p.y*7.)+4.))*smoothstep(.5,.75,p.y);col=mix(sky,vec3(.9,.86,.78),cl*.6);' +
        'float h1=.44+.07*fbm(vec2(p.x*3.,1.))+.03*sin(p.x*4.);col=mix(col,mix(vec3(.34,.42,.46),sky,.35),1.-smoothstep(h1-.01,h1+.01,p.y));float h2=.34+.08*fbm(vec2(p.x*4.+3.,2.));col=mix(col,vec3(.27,.31,.2),1.-smoothstep(h2-.012,h2+.012,p.y));' +
        'float tr=smoothstep(.5,.62,fbm(vec2(p.x*9.,p.y*6.)+7.))*smoothstep(.5,.3,p.y)*step(p.y,h2+.09*smoothstep(.25,.0,abs(p.x-.24))+.06*smoothstep(.2,.0,abs(p.x-.8)));col=mix(col,vec3(.13,.17,.1),tr);' +
        'float wtr=smoothstep(.03,.0,abs(p.y-.2-.04*sin(p.x*6.)))*smoothstep(.2,.6,p.x);col=mix(col,sky*.9,wtr*.7);col=mix(col,vec3(.2,.15,.09),smoothstep(.16,.04,p.y)*.8);col*=vec3(1.02,.97,.84);}' +
        'else{col=uArtA*(.97+.05*fbm(p*5.));float sx=.035*sin(p.y*5.5+k*2.);vec3 gr=mix(vec3(.25,.33,.19),uArtC,.2);col=mix(col,gr,SS(abs(q.x-sx)-.006)*step(-.4,q.y)*step(q.y,.2));' +
        'for(int i=0;i<5;i++){float fi=float(i),sd=mod(fi+k,2.)<.5?1.:-1.,y=-.3+fi*.105;vec2 d=q-vec2(.035*sin((y+.5)*5.5+k*2.)+sd*.075,y+.03);float a=sd*.8;d=vec2(d.x*cos(a)+d.y*sin(a),-d.x*sin(a)+d.y*cos(a));col=mix(col,gr*(.85+.3*smoothstep(-.02,.02,d.y)),SS(length(d*vec2(1.,2.7))-.075));}' +
        'vec2 f=q-vec2(.035*sin(3.85+k*2.),.26);float fa=atan(f.y,f.x),fr=length(f);col=mix(col,mix(uArtB,vec3(.8,.5,.45),.35),SS(fr-.085*(.62+.38*abs(cos(fa*3.+k)))));col=mix(col,gold,SS(fr-.02));}}' +
        /* 3: an original lotus ground in the manner of a painted temple hanging: buds in rows, a gold border, a large lotus on the middle one */
        'else if(K==3){col=uArtB*(.9+.2*fbm(q*6.));vec2 g=vec2(q.x*5.+.5*mod(floor(q.y*5.),2.),q.y*5.),c=fract(g)-.5;float bud=min(length((c-vec2(0.,.04))*vec2(1.9,1.))-.17,min(length((c-vec2(-.1,.0))*vec2(1.5,1.3))-.11,length((c-vec2(.1,.0))*vec2(1.5,1.3))-.11));' +
        'col=mix(col,uArtC,SS(bud/5.));col=mix(col,uArtA,SS((length((c-vec2(0.,.08))*vec2(2.6,1.))-.1)/5.)*.8);col=mix(col,mix(vec3(.2,.42,.3),uArtB,.3),SS((abs(length(c-vec2(0.,-.02))-.24)-.018)/5.)*step(c.y,-.12));col=mix(col,gold,SS((length(c-vec2(.5,.5))-.035)/5.));' +
        'if(k>1.5){float r=length(q),a=atan(q.y,q.x);col=mix(col,uArtB*.8,SS(r-.3));col=mix(col,uArtC,SS(r-.26*(.72+.28*abs(cos(a*4.)))));col=mix(col,uArtA,SS(r-.17*(.7+.3*abs(sin(a*4.)))));col=mix(col,gold,SS(r-.065));col=mix(col,gold,SS(abs(r-.3)-.008));}' +
        'vec2 e=vec2(.5*asp,.5)-abs(q);float bd=min(e.x,e.y);col=mix(col,gold*(.8+.3*noise(q*50.)),step(bd,.05)*step(.018,bd));col=mix(col,uArtC,step(bd,.018));}' +
        /* 4: ink on paper: far hills in three washes, or one sweep of the brush */
        'else if(K==4){col=uArtA*(.96+.06*fbm(p*vec2(40.,6.)));vec3 ink=uArtC;if(k<.5||k>2.5){for(int i=0;i<3;i++){float fi=float(i),h=.56-fi*.14+.1*fbm(vec2(p.x*(2.2+fi)+fi*9.,3.))+.04*sin(p.x*(3.+fi*2.)+fi);float wsh=smoothstep(h+.012,h-.012,p.y)*smoothstep(h-.34,h,p.y);col=mix(col,ink,wsh*(.22+.24*fi)*(.8+.3*fbm(p*9.+fi)));}' +
        'col=mix(col,mix(uArtB,vec3(.7,.25,.2),.5),SS(length(q-vec2(.2*asp,.3))-.045)*.8);}' +
        'else{float r=length(q),a=atan(q.y,q.x);float th=.034*(.55+.6*sin(a*.5+1.2))+.004;float ring=SS(abs(r-.27-.012*sin(a*2.))-th)*smoothstep(-2.6,-2.1,a)*(.55+.45*smoothstep(.25,.6,noise(vec2(a*26.,r*120.))));col=mix(col,ink,ring*.92);}' +
        'col=mix(col,vec3(.62,.16,.12),SS(max(abs(q.x-.36*asp)-.022,abs(q.y+.38)-.022)));}' +
        /* 5: charcoal on white: three dragged strokes and a grey wash */
        'else if(K==5){col=uArtA*(.97+.05*fbm(p*20.));col=mix(col,uArtB,smoothstep(.45,.7,fbm(q*2.+5.+k))*.5);for(int i=0;i<3;i++){float fi=float(i);vec2 dir=normalize(vec2(.35+.3*fi,1.-.5*fi));float along=dot(q,vec2(dir.y,-dir.x)),d=abs(dot(q,dir)-(.22-.2*fi)*(k<.5?1.:-1.))-(.05+.025*fi)+(fbm(q*9.+fi*4.)-.5)*.05;' +
        'float dry=.55+.45*smoothstep(.2,.55,noise(vec2(along*5.,dot(q,dir)*90.)+fi*3.));col=mix(col,uArtC,SS(d)*dry*smoothstep(.46,.3,abs(along)));}col=mix(col,gold,SS(abs(q.y+.31)-.004)*step(abs(q.x),.2*asp));}' +
        /* 6: arches one inside another and a sun, in clay and sand, rough as plaster */
        'else if(K==6){col=uArtA;vec2 a=q-vec2(-.06*asp*(k<.5?1.:-1.),-.5);for(int i=0;i<4;i++){float fi=float(i),r=.36-fi*.085,h=.36-fi*.03;float d=a.y<h?abs(a.x)-r:length(a-vec2(0.,h))-r;vec3 bc=i==0?uArtB:i==1?mix(uArtA,vec3(.85,.62,.3),.6):i==2?uArtC:uArtA*1.03;col=mix(col,bc,SS(d));}' +
        'col=mix(col,mix(uArtB,vec3(.86,.55,.2),.55),SS(length(q-vec2(.27*asp*(k<.5?1.:-1.),.3))-.085));col=mix(col,uArtC,SS(abs(q.y+.38)-.006)*.7);col*=.88+.24*fbm(q*13.);}' +
        /* any other room: three plain compositions */
        'else{float kk=mod(k,3.);' +
        'if(kk<.5){float h1=.42+.06*sin(p.x*5.+id)+.05*t,h2=.26+.04*sin(p.x*9.+2.)+.06*t;col=mix(uArtA,mix(uArtA,uArtB,.45),smoothstep(.95,.2,p.y));col=mix(col,uArtB,1.-smoothstep(h1-.01,h1+.01,p.y));col=mix(col,uArtC,1.-smoothstep(h2-.01,h2+.01,p.y));' +
        'col=mix(col,mix(uArtB,vec3(.9,.8,.6),.5),1.-smoothstep(.085,.095,length(p-vec2(.68,.7))));}' +
        'else if(kk<1.5){vec2 w=p-vec2(.5,.36);float arch=max(abs(w.x)-.26,w.y<0.?-w.y-.36:length(vec2(w.x,w.y))-.26);col=mix(uArtA,uArtB,1.-smoothstep(-.005,.005,arch));' +
        'col=mix(col,uArtC,1.-smoothstep(.12,.13,length(p-vec2(.5,.62))));col=mix(col,mix(uArtA,uArtC,.5),step(p.y,.1));}' +
        'else{float b1=.33+.04*sin(p.y*12.)*t,b2=.68+.05*sin(p.y*7.+1.);col=p.x<b1?uArtB:p.x<b2?uArtA:uArtC;col=mix(col,mix(col,uArtC,.4),smoothstep(.55,.75,t)*.6);}}' +
        'return col*(.93+.1*noise(p*vec2(160.,120.)))*(.97+.06*t);}'
        ) : (
        'vec3 art(vec2 uv){float id=floor(uv.x),k=mod(id,3.);vec2 p=vec2(fract(uv.x),uv.y);vec3 col;float t=fbm(p*vec2(9.,3.)+id*7.);' +
        'if(k<.5){float h1=.42+.06*sin(p.x*5.+id)+.05*t,h2=.26+.04*sin(p.x*9.+2.)+.06*t;col=mix(uArtA,mix(uArtA,uArtB,.45),smoothstep(.95,.2,p.y));col=mix(col,uArtB,1.-smoothstep(h1-.01,h1+.01,p.y));col=mix(col,uArtC,1.-smoothstep(h2-.01,h2+.01,p.y));' +
        'col=mix(col,mix(uArtB,vec3(.9,.8,.6),.5),1.-smoothstep(.085,.095,length(p-vec2(.68,.7))));}' +
        'else if(k<1.5){vec2 q=p-vec2(.5,.36);float arch=max(abs(q.x)-.26,q.y<0.?-q.y-.36:length(vec2(q.x,q.y))-.26);col=mix(uArtA,uArtB,1.-smoothstep(-.005,.005,arch));' +
        'col=mix(col,uArtC,1.-smoothstep(.12,.13,length(p-vec2(.5,.62))));col=mix(col,mix(uArtA,uArtC,.5),step(p.y,.1));}' +
        'else{float b1=.33+.04*sin(p.y*12.)*t,b2=.68+.05*sin(p.y*7.+1.);col=p.x<b1?uArtB:p.x<b2?uArtA:uArtC;col=mix(col,mix(col,uArtC,.4),smoothstep(.55,.75,t)*.6);}' +
        'return col*(.92+.12*noise(p*vec2(160.,120.)))*(.96+.08*t);}'
        )) +
        'void main(){' +
        'if(vY>uCut||dot(vW,uClip.xyz)<uClip.w)discard;if(uPass>2.5){o=vec4(0.);return;}' +
        'vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);vec3 r=reflect(-v,n);' +
        'float fres=pow(1.-nv,5.);vec3 G=vG,alb=uAlb[vMat],c;' +
        (UPF ? 'float fa=0.;vec3 FG=vec3(0.);if(uFlOn>.5&&(' + ['paint', 'trim', 'floor', 'feature', 'stone', 'tile', 'tile2', 'rug', 'wood', 'joinery'].filter(function (k) { return m[k] !== undefined; }).map(function (k) { return 'vMat==' + m[k]; }).join('||') + ')){vec4 q=vec4(0.);float T=uFlA.w;' +
          'if(vW.y<1.2&&n.y>.7&&vW.x>0.&&vW.z>0.&&vW.x<ROOM.x&&vW.z<ROOM.y)q=flatAt(vW.xz/T,uFc[0]);' +
          'else if(vW.y>HC-.6&&n.y<-.7&&vW.x>0.&&vW.z>0.&&vW.x<ROOM.x&&vW.z<ROOM.y)q=flatAt(vW.xz/T,uFc[1]);' +
          'else if(abs(n.y)<.3&&vW.y>0.&&vW.y<HC)for(int k=0;k<8;k++){if(k>=uWn)break;vec3 d=vW-uWo[k].xyz;float dd=dot(d,uWN[k].xyz),u=dot(d,uWU[k].xyz);' +
          'if(dd>-.3&&dd<.7&&dot(n,uWN[k].xyz)>.7&&u>0.&&u<uWo[k].w){q=flatAt(vec2(u,vW.y)/T,uFc[2+k]);break;}}FG=q.rgb;fa=q.a;}' : '') +
        /* something near a wall, seen from the wall's side: it was baked in that wall's shadow */
        'float back=max(max(step(vW.z,18.)*-n.z,step(ROOM.y-18.,vW.z)*n.z),max(step(vW.x,18.)*-n.x,step(ROOM.x-18.,vW.x)*n.x));' +
        'if(uBack>.5)G=mix(G,max(G,vec3(.46,.44,.40)*(.8+.2*clamp(vW.y/60.,0.,1.))),smoothstep(.15,.6,back));' +
        'G*=uTint;' +
        /* a room with view.finish: occlusion from its boxes, its lamps' pools with soft shadows, the light lines,
           the windows' wash and the sun patch (as in the home rooms) */
        (F ? 'float aoF=aoK(vW,n);G=G*aoF*blob(vW,n)+lampK(vW,n)+washK(vW,n)+sunK(vW,n);' +
          'G+=vec3(1.,.86,.7)*' + num(F.nightFill === undefined ? .05 : F.nightFill) + '*smoothstep(.3,.1,uMixL.x)*aoF*(.75+.25*max(n.y,0.));' +
          'vec3 lo=max(vW,0.),hi=max(vec3(' + num(W) + ',' + num(HIGH) + ',' + num(L) + ')-vW,0.);vec3 e3=exp(-vec3(min(lo.x,hi.x),lo.y,min(lo.z,hi.z))/vec3(13.,7.,13.)),wn=1.-abs(n);G*=(1.-.24*wn.x*e3.x)*(1.-.2*wn.y*e3.y)*(1.-.24*wn.z*e3.z);' : '') +
        'vec2 flat2=abs(n.y)>.6?vW.xz:vec2(abs(vW.x+vW.z-SLAB)+31.,vW.y);' +
        /* the shell darkens into its corners: wall to wall, wall to floor, wall to ceiling */
        (F ? '' : 'if(vMat==' + m.paint + '||vMat==' + m.tile + '||vMat==' + m.tile2 + '||vMat==' + m.floor + '||vMat==' + m.trim + '||vMat==' + m.feature + '){' +
        'vec3 d=vec3(min(vW.x,ROOM.x-vW.x),min(vW.y,HC-vW.y),min(vW.z,ROOM.y-vW.z));if(min(d.x,d.z)>-1.){vec3 an=abs(n);float k=1.;' +
        'if(an.x<.5)k*=1.-.26*exp(-max(d.x,0.)/5.);if(an.y<.5)k*=1.-.22*exp(-max(d.y,0.)/5.);if(an.z<.5)k*=1.-.26*exp(-max(d.z,0.)/5.);G*=k;}}') +
        /* each downlight throws a pool on the walls and fronts near it, stronger when the lamps are up */
        'if(uLampN>0&&abs(n.y)<.5&&uPass<.5){vec3 acc=vec3(0.);for(int i=0;i<16;i++){if(i>=uLampN)break;vec3 d=vW-uLamp[i].xyz;float d2=dot(d,d),inv=inversesqrt(d2),ca=dot(d,uAim[i].xyz)*inv;' +
        'acc+=smoothstep(uAim[i].w,uAim[i].w+.26,ca)*max(dot(n,-d)*inv,0.)*uLamp[i].w/(d2+90.);}G+=vec3(1.,.86,.66)*min(acc*uMixL.y,vec3(1.4));}' +
        'if(uAO.z>0.&&uPass<.5){float sh=shade(n,vW);G*=mix(sh,1.,.45*smoothstep(.35,.8,dot(uAlb[vMat],vec3(.3,.5,.2))));}' +
        (UPF ? 'G=mix(G,max(FG*uTint,G*' + num(UH.flatFloor === undefined ? .3 : UH.flatFloor) + '),fa);' : '') +   /* never under a share of the old light: a dark carpet in deep shade still reads */             /* where a light map is, it replaces the vertex light and the painted pools */
        'vec2 tp=abs(n.y)>.6?vW.xz:vec2(vW.x+vW.z,vW.y);gFW=length(fwidth(vW));' +
        'float al=uAlpha;' +
        'if(vMat==' + m.paint + '){alb*=plaster(tp,.17)*(.994+.012*noise(tp*5.));c=alb*G+env(r,5.)*(.012+.09*fres);' +
        (F ? 'float lw=dot(alb,vec3(.2126,.7152,.0722));c+=alb*G*.8*(1.-smoothstep(.03,.16,lw));' : '') + '}' +
        'else if(vMat==' + m.tile + '||vMat==' + m.tile2 + '){bool a=vMat==' + m.tile + ';vec4 S=a?uTileA:uTileB;vec3 B=a?uTileAv:uTileBv;vec2 k2=a?uKind2.xy:uKind2.zw;vec2 nn,nb;' +
        'vec4 t0=tileK(k2.x,tp,S,alb,B,nn),t1=tileK(k2.y,tp,S,alb,B,nb);vec4 t=mix(t0,t1,uKmix);nn=mix(nn,nb,uKmix);' +
        'vec3 nt=normalize(n+(abs(n.y)>.6?vec3(nn.x,0.,nn.y):vec3(nn.x*(abs(n.z)>.5?1.:0.),nn.y,nn.x*(abs(n.x)>.5?1.:0.))));vec3 rt=reflect(-v,nt);float ft=pow(1.-clamp(dot(nt,v),0.,1.),5.);' +
        'c=t.rgb*G+env(rt,mix(5.,.6,t.a))*t.a*(.035+.55*ft);}' +
        'else if(vMat==' + m.sanitary + '){c=alb*G*(1.+.12*pow(1.-nv,2.))+env(r,3.2-2.*uQ.w)*(.012+(.26+.35*uQ.w)*fres)+alb*pow(max(dot(r,normalize(vec3(-.3,.9,.3))),0.),40.)*.25*G+pow(max(dot(r,normalize(vec3(-.3,.9,.3))),0.),60.)*.45*uQ.w*G;}' +
        'else if(vMat==' + m.clear + '){float g=pow(1.-nv,2.);c=env(r,1.)*(.04+.42*fres)+G*alb*.02+vec3(.16,.26,.21)*G*g*.35;al*=clamp(.09+.22*g+.5*fres,0.,.8);}' +
        'else if(vMat==' + m.frost + '){c=alb*(G*.6+.22*env(n,5.))+env(r,3.5)*(.03+.2*fres);al*=.88;}' +
        'else if(vMat==' + m.onyx + '){vec3 a=marble(tp*vec2(1.,.8)+9.,alb,alb*vec3(.5,.42,.3),18.,.9);c=a*(knee(uEm[vMat]*(.55+.45*fbm(tp*.07)))*1.3*mix(1.,.6,smoothstep(.2,.8,uMixL.x))+G*.35)+env(r,1.)*(.03+.4*fres);}' +
        'else if(vMat==' + m.led + '){c=knee(uEm[vMat]*.6)*1.1+alb*G;}' +
        (up && UP_MAT.fabric === 'boucle' ? 'else if(vMat==' + m.fabric + '){vec2 fq=tp/6.;vec4 px=texture(uTexB,fq);vec3 nb=upBump(n,vW,fq,upSlope(px,.7));c=upCloth(alb,G*(1.+.25*pow(1.-clamp(dot(nb,v),0.,1.),2.)),clamp(dot(nb,v),0.,1.),px.b)*1.12;}' :
        up && UP_MAT.fabric ? 'else if(vMat==' + m.fabric + '){vec2 fq=tp/24.;vec4 px=texture(uTexV,fq);vec3 nb=upBump(n,vW,fq,upSlope(px,.6));float nb2=clamp(dot(nb,v),0.,1.);c=upVelvet(alb*(.97+.05*noise(vec2(vW.x+vW.z,vW.y)*.25)),G,nb2,px.b,' + num(UP_MAT.fabric) + ');}' :
        'else if(vMat==' + m.fabric + '){alb*=(.95+.07*noise((vW.xy+vW.z)*3.1))*(.97+.05*noise(vec2(vW.x+vW.z,vW.y)*.25));c=alb*G*(1.+.45*pow(1.-nv,2.));}') +
        'else if(vMat==' + m.cane + '){vec2 w=abs(fract(vec2(tp.x+tp.y,tp.x-tp.y)*2.1)-.5);float hole=smoothstep(.2,.13,max(w.x,w.y));float x=smoothstep(.05,.2,min(w.x,w.y));c=alb*G*(.68+.32*x)*(1.-.5*hole);}' +
        'else if(vMat==' + m.feature + '){float gr=grain(vW.x+vW.z,vW.y);alb*=mix(1.,gr,uP.y);' + (up && UP_MAT.feature ? 'c=upLacquer(alb,G,nv,env(r,1.3),' + num(UP_MAT.feature) + ');}' : 'c=alb*G+env(r,3.5)*(.03+.25*fres);}') +
        'else if(vMat==' + m.trim + '){' + (F ? 'if(vY<8.||abs(n.y)<.97)G*=mix(.74,1.1,clamp(n.y*.5+.5,0.,1.));' : '') + 'c=alb*G+env(r,4.)*(.02+.2*fres);}' +
        'else if(vMat==' + m.wood + '||vMat==' + m.joinery + '){float gr=abs(n.y)>.6?grain(vW.z*1.3,vW.x):grain(vW.y*1.6+vW.z*.3,vW.x+vW.z);alb*=mix(1.,gr,vMat==' + m.wood + '?uP.x:uQ.z);' +
        (up && UP_MAT.wood ? 'c=upLacquer(alb,G,nv,env(r,2.6),' + num(UP_MAT.wood) + ')+alb*G*.04;}' : 'c=alb*G+env(r,3.)*(.035+.32*fres);}') +
        'else if(vMat==' + m.floor + '){vec4 a=floorK(uKind.x,vW.xz,alb,uFloorB),b=floorK(uKind.y,vW.xz,alb,uFloorB);vec4 f=mix(a,b,uKmix);' +
        'vec3 rf;if(uPass<.5){vec2 s=gl_FragCoord.xy/uRes+(vec2(fbm(vW.xz*.05),fbm(vW.zx*.05))-.5)*.004;rf=textureLod(uRefl,s,1.4).rgb*.6+textureLod(uRefl,s,3.2).rgb*.4;rf=rf*rf*4.;}else rf=env(r,3.);' +
        (up && UP_MAT.carpet ? 'if(uKind.x>7.5&&uKind.x<8.5){vec4 px=texture(uTexC,vW.xz/10.);f.rgb*=mix(.7,1.08,px.b)*(.94+.12*px.r);}' : '') +
        'c=f.rgb*G+rf*f.a*(.09+.62*fres);}' +
        'else if(vMat==' + m.rug + '){vec3 a=rugK(uKind.z,vUv),b=rugK(uKind.w,vUv);vec3 t=mix(a,b,uKmix);t*=(.9+.2*noise(vW.xz*2.4))*(.965+.035*sin(vW.x*7.)*sin(vW.z*7.));c=t*G*.9;}' +
        'else if(vMat==' + m.sofa + '){alb*=(.95+.07*noise(vW.xz*3.1+vW.y*2.3))*(.97+.05*noise(vW.xy*.3+vW.z*.2));' +
        (up && (UP_MAT.leather || UP_MAT.sofa === 'auto') ? (UP_MAT.sofa === 'auto' ?
          /* auto: the look's own gloss picks it: leather above .2, velvet (its sheen) below */
          'if(uQ.x<.2){vec2 fq=tp/24.;vec4 px=texture(uTexV,fq);vec3 nb=upBump(n,vW,fq,upSlope(px,.6));c=upVelvet(alb,G,clamp(dot(nb,v),0.,1.),px.b,.25+.45*uP.z);}else{' : '{') +
          'float pb=noise(vW.xz*13.+vW.y*11.)-.5;vec3 ln=normalize(n+vec3(pb,.6*pb,-pb)*.035);float lv=clamp(dot(ln,v),0.,1.);' +
          'c=upLacquer(alb*(1.+uP.z*.6*pow(1.-lv,3.)),G,lv,env(reflect(-v,ln),2.2),' + (UP_MAT.sofa === 'auto' ? 'clamp(uQ.x,0.,1.)' : num(UP_MAT.leather)) + ')+mix(alb,vec3(.9,.8,.7),.4)*G*.22*pow(1.-lv,4.);}}' :
        'c=alb*G*(1.+uP.z*pow(1.-nv,3.))+env(r,mix(5.,2.,uQ.x))*(.01+uQ.x*(.05+.5*fres));}') +
        'else if(vMat==' + m.accent + '){alb*=(.95+.07*noise(vW.xz*3.1+vW.y*2.3))*(.97+.05*noise(vW.xy*.3+vW.z*.2));c=alb*G*(1.+1.4*pow(1.-nv,3.))+env(r,5.)*(.01+.04*fres);}' +
        (up && UP_MAT.metal ? 'else if(vMat==' + m.metal + '){c=upMetal(uMetal,nv,env(r,uQ.y)*.95+env(r,uQ.y+2.)*.12,G,.9)+uMetal*pow(max(dot(r,normalize(vec3(-.5,.65,.4))),0.),28.)*.35*G;}' : '') +
        'else if(vMat==' + m.metal + '){vec3 F=uMetal;F=mix(F,vec3(.92,.88,.8),fres*.7);c=F*(env(r,uQ.y)*.95+G*.16)+F*pow(max(dot(r,normalize(vec3(-.5,.65,.4))),0.),28.)*.35*G+F*env(r,uQ.y+2.)*.12*fres;' + (F ? 'float mx=max(c.r,max(c.g,c.b));c/=1.+.45*max(mx-.8,0.);' : '') + '}' +
        'else if(vMat==' + m.stone + '){vec3 a=' + (up && UP_MAT.stone !== undefined ? (UH.drawnTops ?
          /* drawnTops: the stone picture on the floor and on the walls, the drawn veins on what stands free (a table) */
          '(vW.y<1.||min(min(vW.x,ROOM.x-vW.x),min(vW.z,ROOM.y-vW.z))<16.)?stoneT(flat2,alb,uVein):marble(flat2,alb,uVein,30.,.8)' : 'stoneT(flat2,alb,uVein)') : 'marble(flat2,alb,uVein,30.,.8)') + ';if(abs(n.y)<.6)a*=1.-.22*smoothstep(.14,.03,abs(vW.x+vW.z-SLAB));' +
        (up && UP_MAT.stone !== undefined ? 'c=upLacquer(a,G,nv,env(r,1.8),' + num(UP_MAT.stone) + ');}' : 'c=a*G+env(r,1.6)*(.04+.5*fres);}') +
        'else if(vMat==' + m.drape + '){alb*=.92+.14*noise(vW.zy*vec2(3.1,.5))*noise(vW.xy*2.);c=alb*G*(1.+.55*pow(1.-nv,3.));}' +
        'else if(vMat==' + m.linen + '){alb*=.97+.05*noise(vW.xz*2.7+vW.y);c=alb*G*(1.+.2*pow(1.-nv,3.));}' +
        'else if(vMat==' + m.leaf + '){float h=hash(floor(vW.xz*1.3)+floor(vW.y*1.1));alb*=.7+.6*h;c=alb*G*1.15+alb*.08*G;}' +
        'else if(vMat==' + m.pot + '||vMat==' + m.ceramic + '){alb*=.96+.06*noise(vW.xy*3.+vW.z);c=alb*G+env(r,2.2-1.4*uQ.w)*(.04+(.4+.35*uQ.w)*fres)+pow(max(dot(r,normalize(vec3(-.3,.9,.3))),0.),60.)*.45*uQ.w*G;}' +
        'else if(vMat==' + m.art + '){c=art(vUv)*G;}' +
        'else if(vMat==' + m.book + '){float id=floor(vUv.x*16.+.5),h=hash(vec2(id*.137,4.1)),h2=hash(vec2(id*.291,9.7));vec3 b=h<.2?uAlb[' + m.accent + ']:h<.35?vec3(.62,.58,.5):h<.5?vec3(.08,.08,.08):h<.65?uAlb[' + m.sofa + ']*.85:h<.8?vec3(.2,.24,.2):vec3(.42,.3,.2);b*=.88+.24*h2;c=b*G+env(r,4.)*.02;}' +
        'else if(vMat==' + m.mirror + '){vec3 ag=uAlb[vMat]/.45*(.9+.1*fbm(vW.zy*.09+vW.x*.09));if(uPass<.5){vec3 t=textureLod(uRefl,gl_FragCoord.xy/uRes,0.).rgb;c=t*t*4.*.74*ag;}else c=env(r,0.)*.8*ag;}' +    /* a look can age the glass: extra.mirror tints it, a faint mottle */
        'else if(vMat==' + m.screen + '){float yy=fract(vY*.9);vec2 q=vec2(vW.x+vW.z,vY);float pic=.55+.45*noise(q*.35);c=env(r,1.)*(.035+.4*fres)+vec3(.05,.065,.085)*pic*(.35+.5*clamp(uMixL.y-.6,0.,1.5))*(.85+.15*step(.08,yy));}' +
        'else if(vMat==' + m.black + '||vMat==' + m.bark + '){c=alb*G+env(r,2.5)*(.03+.25*fres);}' +
        'else if(vMat==' + m.shade + '){float k=pow(nv,1.3);c=knee(uEm[vMat]*(.3+.7*k))*mix(vec3(1.,.66,.36),vec3(1.12),k)*1.15+alb*G*.25;}' +
        'else if(vMat==' + m.daylight + '){float f=.42+.58*pow(nv,5.),up=smoothstep(10.,110.,vY);vec3 e=uEm[vMat];float day=step(.5,e.r);vec2 q=vec2(vW.x+vW.z,vY);float lit=step(.93,hash(floor(q*vec2(.45,.6))))*(1.-smoothstep(25.,60.,vY));vec3 sky=day>.5?knee(e*mix(vec3(.82,.88,.96),vec3(1.06,1.06,1.08),up)*(.97+.05*noise(vW.xz*.05+vY*.02))*.62)*1.25*mix(vec3(1.),vec3(.6,.78,1.04),smoothstep(120.,430.,vY)):mix(vec3(.006,.008,.015),vec3(.02,.027,.048),up)+vec3(.5,.32,.14)*lit*.14+e*.05;c=sky*f+alb*G*mix(.05,.25,day);}' +
        'else if(vMat==' + m.sheer + '){float f=.42+.58*pow(nv,5.);float day=step(.2,uEm[vMat].r);c=knee(uEm[vMat])*f*.95*(.92+.08*smoothstep(0.,96.,vY))+(day>.5?vec3(0.):vec3(.008,.012,.026)*(1.-.4*smoothstep(0.,96.,vY)))+alb*G*mix(.45,.55,day);if(uBlend>.5){float sh=.8+.2*pow(1.-nv,2.);c*=sh;al*=mix(.82,.58,day)*sh;}else{float hx=vW.x+vW.z,rib=.5+.5*cos(hx*5.2),up2=smoothstep(50.,96.,vY);float fol=smoothstep(.38,.72,noise(vec2(hx*.1,vY*.12)+3.))*(1.-.85*up2);vec3 dc=mix(vec3(.74,.80,.74),vec3(.93,.96,1.),up2);dc=mix(dc,vec3(.50,.63,.47),fol*.5);vec3 nc=mix(vec3(.034,.042,.085),vec3(.012,.016,.042),up2)*(1.-.35*fol);c=mix(nc,dc*.88,day)*(.84+.16*rib)*(.8+.2*f)+alb*G*mix(.08,.14,day)*(.6+.4*rib);}}' +
        'else if(vMat==' + m.glass + '){' + (F ? 'c=knee(uEm[vMat]*(.12+.30*pow(nv,2.)))' : 'c=uEm[vMat]*(.12+.30*pow(nv,2.))') + '+env(r,1.)*(.12+.5*fres)+alb*G*.25;}' +
        (m.brushed !== undefined ? 'else if(vMat==' + m.brushed + '){vec2 sq=abs(n.y)>.6?vW.xz:vec2(vW.x+vW.z,vW.y);float st=noise(vec2(sq.x*.25,sq.y*40.))*.55+noise(vec2(sq.x*1.3,sq.y*140.))*.45;vec3 F=alb*(.92+.12*st);F=mix(F,vec3(.86),fres*.5);' +
          'vec3 ev=env(r,2.8);ev=mix(vec3(dot(ev,vec3(.3,.5,.2))),ev,.25)*mix(.55,1.,clamp(uMixL.x,0.,1.));float hl=pow(max(dot(r,normalize(vec3(.15,.9,.35))),0.),3.);' +
          'c=F*(ev*.6+G*.28)+F*G*(.05*st+.16*hl*(.85+.3*st));float mx=max(c.r,max(c.g,c.b));c/=1.+.4*max(mx-1.,0.);}' : '') +
        (m.c1 !== undefined ? 'else if(vMat>=' + m.c1 + '){alb*=.97+.05*noise(vW.xz*1.7+vW.y*1.3);c=alb*G+env(r,3.5)*(.015+.14*fres);}' : '') +
        'else c=knee(uEm[vMat]*(vMat==' + m.cove + '?.55:.5))*(vMat==' + m.cove + '?1.05:1.45)+alb*G;' +
        'if(uPass>.5){o=vec4(sqrt(clamp(c/4.,0.,1.)),1.);return;}' +
        (up ? 'o=vec4(tone(c)*al,al);return;' : '') +
        'vec3 col=tone(c);float dy=smoothstep(.2,.8,uMixL.x);col=mix(col,col*col*(3.-2.*col),.26-.1*dy);col=mix(col,pow(max(col,vec3(0.)),vec3(.8)),dy*(1.-col)*(1.-col)*.85);vec2 vq=gl_FragCoord.xy/uRes-.5;col*=1.-.32*dot(vq,vq);' +
        'col+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(col*al,al);}';
      main = program(VS, FS, ['uVP', 'uModel', 'uMirror', 'uAlb', 'uEm', 'uEye', 'uRefl', 'uEnv', 'uRes', 'uCut', 'uAlpha', 'uPass', 'uExp', 'uLight', 'uClip', 'uBack',
        'uMetal', 'uVein', 'uFloorB', 'uRugA', 'uRugB', 'uRugC', 'uArtA', 'uArtB', 'uArtC', 'uTint', 'uP', 'uQ', 'uKind', 'uKmix', 'uMixL', 'uRows', 'uLayers', 'uAcc', 'uRugS',
        'uTileA', 'uTileB', 'uTileAv', 'uTileBv', 'uKind2', 'uDepth', 'uIVP', 'uAO', 'uLamp', 'uAim', 'uLampN', 'uBlend', 'uTexS', 'uTexT', 'uTexV', 'uTexC', 'uTexB', 'uFlat', 'uFlA', 'uFc', 'uWo', 'uWU', 'uWN', 'uWn', 'uFlOn']);

      var pc = [num(W / 2), num(L / 2)], pr = num(Math.max(W, L) * 1.25);
      shellProg = program('#version 300 es\n' +
        'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aEdge;layout(location=2)in vec3 aNrm;layout(location=3)in float aTone;' +
        'uniform mat4 uVP;uniform float uTop,uOver;out vec3 vW,vN;flat out int vTone;' +
        'void main(){vec3 p=aPos;if(aEdge.x>.5)p.y+=uTop;else if(aTone>2.5&&aTone<3.5)p.y=min(p.y,uTop);p.xz+=aEdge.yz*uOver;' +
        'vW=p;vN=aNrm;vTone=int(aTone+.5);gl_Position=uVP*vec4(p,1.);}',
        '#version 300 es\nprecision highp float;precision highp int;in vec3 vW,vN;flat in int vTone;uniform vec3 uE1,uE3,uE5;out vec4 o;' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'void main(){' +
        'if(vTone==4){float d=length((vW.xz-vec2(' + pc.join(',') + '))/' + pr + ');float a=pow(max(0.,1.-d),2.2);o=vec4(' + (up ? 'pow(vec3(.07,.075,.06)*a,vec3(2.2))' : 'vec3(.07,.075,.06)*a+(hash(gl_FragCoord.xy)-.5)/255.*step(.001,a)') + ',0.);return;}' +
        'float lit=max(0.,dot(vN,normalize(vec3(-.45,.8,.42))));vec3 c;' +
        'if(vTone==1)c=uE1;' +
        'else if(vTone==3)c=uE3;' +
        'else if(vTone==5)c=uE5*(.86+.24*lit);' +
        'else if(vTone==2)c=vec3(.14,.15,.135)*(.78+.45*lit);' +
        'else c=vec3(.25,.255,.235)*(.72+.5*lit)*(.86+.14*clamp(vW.y/' + num(HIGH) + ',0.,1.));' +
        (up ? 'o=vec4(pow(max(c,0.),vec3(2.2)),1.);}' : 'o=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);}'), ['uVP', 'uTop', 'uOver', 'uE1', 'uE3', 'uE5']);

      glowProg = program('#version 300 es\nlayout(location=0)in vec2 a;uniform vec4 uRect;out vec2 q;void main(){q=a;gl_Position=vec4(uRect.xy+a*uRect.zw,0.,1.);}',
        '#version 300 es\nprecision highp float;uniform vec3 uTint;in vec2 q;out vec4 o;void main(){float d=length(q);float a=pow(max(0.,1.-d),2.4);o=vec4(uTint*a,0.);}', ['uRect', 'uTint']);

      shown = colours(); fade = null;
      kinds = kindsFrom(kindOf()); kmix = 1;
      upload(shown);
      gl.useProgram(main.p);
      gl.uniform1i(main.u.uRefl, 2); gl.uniform1i(main.u.uEnv, 3); gl.uniform1i(main.u.uLight, 4); gl.uniform1i(main.u.uDepth, 5);
      if (up) { gl.uniform1i(main.u.uTexS, 6); gl.uniform1i(main.u.uTexT, 7); gl.uniform1i(main.u.uTexV, 8); gl.uniform1i(main.u.uTexC, 9); gl.uniform1i(main.u.uTexB, 10); surfaces(); }
      gl.uniform1f(main.u.uExp, V.exposure); gl.uniform3f(main.u.uAO, 0, 0, 0);
      sceneUniforms();
    }
    /* what changes with the room's style: how many rows a light layer has, the size of the rug */
    function sceneUniforms() {
      var rug = S.view.rug;
      gl.useProgram(main.p);
      gl.uniform1i(main.u.uRows, Math.ceil((S.geo.count + 1) / 512));
      gl.uniform1i(main.u.uLayers, Math.round(S.light.naturalHeight / Math.ceil((S.geo.count + 1) / 512)));
      gl.uniform2f(main.u.uRugS, rug[2] - rug[0], rug[3] - rug[1]);
      /* the lamps that throw pools on the walls: every round downlight in the ceiling (S.view.pool scales them) */
      var lamps = [], seenAt = {}, gp = S.geo.pos, gm = S.geo.mat, dl = S.G.M.downlight, k = S.view.pool === undefined ? 1 : S.view.pool;
      for (var vi = 0; vi < S.geo.count; vi++) {
        if (gm[vi] !== dl) continue;
        var key = Math.round(gp[vi * 3] / 8) + ',' + Math.round(gp[vi * 3 + 2] / 8), c = seenAt[key] || (seenAt[key] = [0, 0, 0, 0]);
        c[0] += gp[vi * 3]; c[1] += gp[vi * 3 + 1]; c[2] += gp[vi * 3 + 2]; c[3]++;
      }
      Object.keys(seenAt).forEach(function (kk) { var c = seenAt[kk]; lamps.push([c[0] / c[3], c[1] / c[3], c[2] / c[3], 0, -1, 0, .7, 300 * k]); });
      lamps = lamps.slice(0, 16);
      var lampF = new Float32Array(64), aimF = new Float32Array(64);
      lamps.forEach(function (l, i) { lampF.set([l[0], l[1], l[2], l[7]], i * 4); aimF.set([l[3], l[4], l[5], l[6]], i * 4); });
      gl.uniform4fv(main.u.uLamp, lampF); gl.uniform4fv(main.u.uAim, aimF); gl.uniform1i(main.u.uLampN, lamps.length);
    }

    function buffers() {
      var geo = S.geo;
      var attr = function (i, size, type, stride, offset) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, false, stride || 0, offset || 0); };
      var buffer = function (data, target) { var b = gl.createBuffer(); made.push(b); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
      if (vao) { [vao, shellVao, quadVao].forEach(function (v) { gl.deleteVertexArray(v); }); made.forEach(function (b) { gl.deleteBuffer(b); }); made = []; }
      vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      buffer(geo.pos); attr(0, 3, gl.FLOAT);
      buffer(geo.nrm); attr(1, 3, gl.FLOAT);
      buffer(geo.uv); attr(2, 2, gl.FLOAT);
      buffer(geo.mat); attr(3, 1, gl.UNSIGNED_BYTE);
      buffer(geo.index, gl.ELEMENT_ARRAY_BUFFER);
      shellVao = gl.createVertexArray(); gl.bindVertexArray(shellVao);
      buffer(S.shell.data);
      attr(0, 3, gl.FLOAT, 40, 0); attr(1, 3, gl.FLOAT, 40, 12); attr(2, 3, gl.FLOAT, 40, 24); attr(3, 1, gl.FLOAT, 40, 36);
      quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
      buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, 2, gl.FLOAT);
      gl.bindVertexArray(null);
    }
    /* the generated surface pictures the finishing pipeline uses (textures/), grey until each arrives */
    function surfaces() {
      var H = S.view.hdr && typeof S.view.hdr === 'object' ? S.view.hdr : {};
      surfacesIn = 0;
      UP_TEX.forEach(function (f) {
        var t = gl.createTexture(), g = gl, name = f[0] === 'stone' ? (H.stone || 'travertine') : f[0];
        gl.activeTexture(gl.TEXTURE0 + f[1]); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 20, 128, 255]));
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
          surfacesIn++; paint();
        };
        img.onerror = function () { surfacesIn++; };
        img.src = 'textures/' + name + '.webp';
      });
    }
    function textures() {
      gl.activeTexture(gl.TEXTURE4);
      if (lightTex) gl.deleteTexture(lightTex);
      var t = lightTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.light);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      flatTextures();
    }
    /* the light maps of the look (when the shader has them): unit 11, filtered, and where each chart lies */
    function flatTextures() {
      if (!main || !main.u.uFlOn) return;
      gl.useProgram(main.p);
      gl.activeTexture(gl.TEXTURE11);
      if (flatTex) { gl.deleteTexture(flatTex); flatTex = null; }
      if (!S.flat) { gl.uniform1f(main.u.uFlOn, 0); return; }
      var t = flatTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.flat);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var ch = S.charts, fc = new Float32Array(40), wo = new Float32Array(32), wu = new Float32Array(32), wn = new Float32Array(32), k = 0;
      ch.list.forEach(function (c, i) {
        if (i < 10) fc.set([c.x, c.y, c.w, c.h], i * 4);
        if (c.kind === 'wall' && k < 8) { wo.set([c.f.o[0], c.f.o[1], c.f.o[2], c.f.len], k * 4); wu.set([c.f.U[0], c.f.U[1], c.f.U[2], 0], k * 4); wn.set([c.f.N[0], c.f.N[1], c.f.N[2], 0], k * 4); k++; }
      });
      gl.uniform1i(main.u.uFlat, 11); gl.uniform4f(main.u.uFlA, ch.w, S.flat.naturalHeight, ch.h, ch.T);
      gl.uniform4fv(main.u.uFc, fc); gl.uniform4fv(main.u.uWo, wo); gl.uniform4fv(main.u.uWU, wu); gl.uniform4fv(main.u.uWN, wn);
      gl.uniform1i(main.u.uWn, k); gl.uniform1f(main.u.uFlOn, 1);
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
    /* the depth of the frame, for the shade where things meet */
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
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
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
    function size() {
      if (!gl) return;
      var w = box.clientWidth || 1, h = box.clientHeight || 1;
      Wd = w; Ht = h;
      var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (w * h)));
      var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (up) { var got = up.size(w, h); cw = got[0]; ch = got[1]; }
      if (cw + 'x' + ch === sized) return;
      sized = cw + 'x' + ch;
      if (!up) { canvas.width = cw; canvas.height = ch; }
      ['floor', 'mirror'].forEach(function (k) {
        if (refl[k]) { gl.deleteFramebuffer(refl[k].f); gl.deleteTexture(refl[k].t); gl.deleteRenderbuffer(refl[k].d); }
        gl.activeTexture(gl.TEXTURE2);
        refl[k] = target(Math.max(2, cw >> 1), Math.max(2, ch >> 1));
      });
      if (depthT) { gl.deleteFramebuffer(depthT.f); gl.deleteTexture(depthT.t); }
      depthT = depthTarget(cw, ch);
      if (ready) draw();
    }

    /* ---------------- drawing ---------------- */
    function matrices(c) {
      var back = norm(sub(c.eye, c.at)), right = norm(cross([0, 1, 0], back)), up = cross(back, right), e = c.eye;
      var gap = Math.hypot(Math.max(0, -THICK - e[0], e[0] - W - THICK), Math.max(0, -SLAB - e[1], e[1] - CEIL), Math.max(0, -THICK - e[2], e[2] - L - THICK));
      var near = Math.max(2, gap * .8), far = gap + Math.max(W, L) * 3.4;
      var P = new Float32Array([c.p00, 0, 0, 0, 0, c.p11, 0, 0, -c.sx, -c.sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
      var Vm = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, e), -dot(up, e), -dot(back, e), 1]);
      return { vp: times(P, Vm), right: right, up: up, back: back };
    }
    function part(r) { if (r) gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); }
    var wallMatrix = WALLS.map(function (w) { return new Float32Array([w.U[0], 0, w.U[2], 0, 0, 1, 0, 0, w.N[0], 0, w.N[2], 0, w.o[0], 0, w.o[2], 1]); });
    /* a wall may be low (a parapet: R.wallTop {B: 42}): standing, it stops there and cuts nothing */
    var CAP = KEYS.map(function (k) { return (R0.wallTop && R0.wallTop[k]) || HIGH; });
    var tallOf = {};                                     // 'tallB' -> 1 (the wall it goes with)
    Object.keys(R0.tall || {}).forEach(function (g) { tallOf[g] = KEYS.indexOf(R0.tall[g]); });
    var mirrorWall = V0.mirror && V0.mirror.wall ? KEYS.indexOf(V0.mirror.wall) : -1;
    function cutFor(o, i) { var h = o.cut ? o.cut[i] : HIGH; return h >= CAP[i] - .01 ? 1e4 : h; }

    /* everything of the room, as seen from `eye`. o.cut: wall heights; o.ceil: how solid the ceiling is */
    function scene(vp, eye, o) {
      var u = main.u, g = S.geo.groups;
      gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uMirror, false, o.mirror || IDENT);
      gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uPass, o.pass || 0); gl.uniform1f(u.uAlpha, 1);
      gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4);
      if (!o.noFloor) part(g.floor);
      part(g.furn);
      Object.keys(tallOf).forEach(function (name) {
        var h = cutFor(o, tallOf[name]);
        if (h > STUB + .5 || h === 1e4 || (R0.keepCut && R0.keepCut[name])) { gl.uniform1f(u.uCut, h); part(g[name]); }
      });
      if (o.inside && R0.inside) R0.inside.forEach(function (name) { if (g[name]) part(g[name]); });   // what lies outside: seen from in the room
      if (o.skip !== 'mirror' && g.mirror) { gl.uniform1f(u.uCut, mirrorWall < 0 ? 1e4 : cutFor(o, mirrorWall)); part(g.mirror); }
      KEYS.forEach(function (k, i) {
        var w = WALLS[i];
        if (o.pass !== 2 && !o.cut && dot(sub(eye, w.o), w.N) <= 0) return;
        gl.uniformMatrix4fv(u.uModel, false, wallMatrix[i]);
        gl.uniform1f(u.uCut, cutFor(o, i));
        part(g['wall' + k]);
      });
      gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4);
      if (o.ceil > .01) {
        var thin = o.ceil < .99;
        if (thin) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uAlpha, o.ceil); }
        part(g.ceil);
        if (thin) { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uAlpha, 1); }
      }
    }

    var CUBE = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
    /* what metal and lacquer reflect: the room itself, seen from its middle */
    function captureEnv() {
      var px = 128, eye = S.view.env, depth = gl.createRenderbuffer(), fb = gl.createFramebuffer();
      var blank = gl.createTexture(), i;
      if (env) gl.deleteTexture(env);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);
      for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([100, 90, 80, 255]));
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      env = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
      for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, px, px, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, px, px);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.viewport(0, 0, px, px); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      CUBE.forEach(function (face, n) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + n, env, 0);
        gl.clearColor(.2, .18, .16, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        var f = face[0], up = face[1], back = [-f[0], -f[1], -f[2]], right = cross(up, back), u2 = cross(back, right);
        var P = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.004, -1, 0, 0, -4.008, 0]);
        var Vm = new Float32Array([right[0], u2[0], back[0], 0, right[1], u2[1], back[1], 0, right[2], u2[2], back[2], 0, -dot(right, eye), -dot(u2, eye), -dot(back, eye), 1]);
        scene(times(P, Vm), eye, { pass: 2, ceil: 1, cut: [HIGH, HIGH, HIGH, HIGH], inside: true });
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
      var vp = m.vp, tall = function (i) { return clamp((state.cut[i] - (HIGH - 40)) / 40, 0, 1); };
      var em = shown ? S.G.MATS.length * 3 + S.G.M.shade * 3 : -1, warm = em >= 0 ? [shown[em], shown[em + 1], shown[em + 2]] : [1.25, .95, .55];
      var wl = Math.max(warm[0], 1e-3);
      S.view.glows.forEach(function (g) {
        var k = g[4], tag = g[5];
        if (tag === 'ceil') k *= ceil;
        else if (tag) k *= tall(KEYS.indexOf(tag));
        if (k < .005) return;
        var to = norm(sub(c.eye, [g[0], g[1], g[2]])), at = [g[0] + to[0] * 9, g[1] + to[1] * 9, g[2] + to[2] * 9];
        var x = vp[0] * at[0] + vp[4] * at[1] + vp[8] * at[2] + vp[12], y = vp[1] * at[0] + vp[5] * at[1] + vp[9] * at[2] + vp[13];
        var w = vp[3] * at[0] + vp[7] * at[1] + vp[11] * at[2] + vp[15];
        if (w < 12) return;
        gl.uniform4f(glowProg.u.uRect, x / w, y / w, g[3] * c.p00 / w, g[3] * c.p11 / w);
        if (up) k *= upGlow;
        if (tag === 'B') gl.uniform3f(glowProg.u.uTint, k * .9, k * .92, k * .95);
        else gl.uniform3f(glowProg.u.uTint, k, k * warm[1] / wl, k * warm[2] / wl);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    function shell() {
      var parts = S.shell.parts, cut = state.cut, u = shellProg.u;
      var draw1 = function (name, top) {
        gl.uniform1f(u.uTop, top);
        gl.uniform1f(u.uOver, top < HIGH - 40 ? 1.8 : 4.45);
        gl.drawArrays(gl.TRIANGLES, parts[name][0], parts[name][1]);
      };
      KEYS.forEach(function (k, i) { draw1('wall' + k, cut[i]); });
      draw1('AB', Math.max(cut[0], cut[1])); draw1('BC', Math.max(cut[1], cut[2]));
      draw1('CD', Math.max(cut[2], cut[3])); draw1('AD', Math.max(cut[0], cut[3]));
      draw1('base', 0);
      KEYS.forEach(function (k, i) { if (parts['cap' + k] && cut[i] < CAP[i] - 1) draw1('cap' + k, cut[i]); });
    }
    function draw() {
      if (!gl || gl.isContextLost()) return;
      var c = camera(), m = matrices(c), u = main.u, Mi = S.view.mirror, e = c.eye;
      if (up) { var jo = up.offset(), jv = m.vp; for (var jk = 0; jk < 4; jk++) { jv[jk * 4] += jo[0] * jv[jk * 4 + 3]; jv[jk * 4 + 1] += jo[1] * jv[jk * 4 + 3]; } }
      if (!state.cut) state.cut = standing(e, null).map(function (on, i) { return on ? CAP[i] : Math.min(STUB, CAP[i]); });
      var inside = e[0] > 0 && e[0] < W && e[2] > 0 && e[2] < L && e[1] < HIGH;
      var ceil = e[0] > -40 && e[1] < HIGH ? clamp((HIGH - 8 - e[1]) / 34, 0, 1) : 0;
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);

      var mirrorSeen = false;
      var pass = function (t, mat, eye, opt) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h);
        gl.clearColor(.2, .18, .16, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        opt.mirror = mat; opt.pass = 1;
        scene(m.vp, eye, opt);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D);
      };
      if (Mi && S.geo.groups.mirror) {
        var off = dot(sub(e, Mi.p), Mi.n);
        mirrorSeen = off > Mi.gap && (mirrorWall < 0 || state.cut[mirrorWall] >= HIGH - .5) && onScreen(m.vp, Mi.pts);
        if (mirrorSeen) {
          gl.uniform4f(u.uClip, Mi.n[0], Mi.n[1], Mi.n[2], dot(Mi.p, Mi.n));
          pass(refl.mirror, mirrorMatrix(Mi.p, Mi.n), sub(e, [2 * off * Mi.n[0], 2 * off * Mi.n[1], 2 * off * Mi.n[2]]), { skip: 'mirror', ceil: 1, cut: [HIGH, HIGH, HIGH, HIGH], inside: inside });
          gl.uniform4f(u.uClip, 0, 0, 0, 0);
        }
      }
      pass(refl.floor, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), [e[0], -e[1], e[2]], { noFloor: true, cut: state.cut, ceil: ceil > .5 ? 1 : 0, inside: inside });

      /* how far everything is, for the shade where things meet (left out while a slow device is moving) */
      var ivp = depthT && !hurry ? inverse(m.vp) : null;
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.uniform3f(u.uAO, 0, 0, 0);
      if (ivp) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, depthT.f); gl.viewport(0, 0, depthT.w, depthT.h);
        gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        scene(m.vp, e, { pass: 3, cut: state.cut, ceil: ceil > .5 ? 1 : 0, inside: inside, skip: 'mirror' });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, depthT.t);
        var reach = S.view.contact === undefined ? 8 : S.view.contact;
        gl.uniformMatrix4fv(u.uIVP, false, ivp); gl.uniform3f(u.uAO, reach * c.p00 / 2, reach * c.p11 / 2, reach);
      }
      if (up) { up.begin(); gl.clearColor(Math.pow(NIGHT[0], 2.2), Math.pow(NIGHT[1], 2.2), Math.pow(NIGHT[2], 2.2), 1); }
      else { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(NIGHT[0], NIGHT[1], NIGHT[2], 1); }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shellProg.p); gl.bindVertexArray(shellVao);
      gl.uniformMatrix4fv(shellProg.u.uVP, false, m.vp);
      if (!inside) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES, S.shell.parts.pool[0], S.shell.parts.pool[1]);
        gl.disable(gl.BLEND); gl.depthMask(true);
        shell();
      }
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uBack, inside ? 0 : 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, refl.floor.t);
      scene(m.vp, e, { cut: state.cut, ceil: ceil, skip: mirrorSeen ? 'mirror' : null, inside: inside });
      if (mirrorSeen) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, refl.mirror.t);
        gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4); gl.uniform1f(u.uAlpha, 1);
        part(S.geo.groups.mirror);
      }
      gl.uniform1f(u.uBack, 0);
      var glassCut = R0.glassCut ? Object.keys(R0.glassCut).filter(function (n) { return S.geo.groups[n]; }) : [];
      if (S.geo.groups.clear || glassCut.length) {         // glass last, over everything, without writing depth
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uBlend, 1);
        if (S.geo.groups.clear) part(S.geo.groups.clear);
        glassCut.forEach(function (n) {                    // glass that stands on a cut wall goes with it
          var h = cutFor({ cut: state.cut }, KEYS.indexOf(R0.glassCut[n]));
          if (h > STUB + .5 || h === 1e4) { gl.uniform1f(u.uCut, h); part(S.geo.groups[n]); }
        });
        gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uBlend, 0);
      }
      glows(m, c, ceil);
      upMore = up ? up.end() : false;
      marker(m);
    }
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
      var more = fading(ms), dt = ms / 1000;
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
          if (w.t < .82) state.head += wrapAngle(ahead.head - state.head) * (1 - Math.exp(-dt * 5));
          state.tilt += (-.12 - state.tilt) * (1 - Math.exp(-dt * 2));
          if (w.t >= 1) { state.walk = null; settle(); }
          more = true;
        }
        if (state.headTo !== null) {
          var d = wrapAngle(state.headTo - state.head);
          if (Math.abs(d) < .01) { state.head = state.headTo; state.headTo = null; }
          else { state.head += d * (1 - Math.exp(-dt * 5)); more = true; }
        }
        var k = state.keys, go = (k.fwd ? 1 : 0) - (k.back ? 1 : 0), turn = (k.left ? 1 : 0) - (k.right ? 1 : 0), side = (k.sl ? 1 : 0) - (k.sr ? 1 : 0), lk = (k.up ? 1 : 0) - (k.down ? 1 : 0);
        if (go || turn || side || lk) {
          state.head += turn * dt * 1.7;
          state.tilt = clamp(state.tilt + lk * dt * 1.1, -.62, .5);
          if (go) moveBy(46 * dt, state.head + (go < 0 ? PI : 0));
          if (side) moveBy(40 * dt, state.head + side * PI / 2);
          more = true;
        }
      }
      var want = standing(camera().eye, state.cut && state.cut.map(function (h, i) { return h > (CAP[i] + STUB) / 2; }));
      want.forEach(function (on, i) {
        var to = on ? CAP[i] : STUB;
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
      if (up) {
        if (more || !accum) up.reset();
        if (more && last && up.sample(now - last)) { sized = ''; size(); }
      }
      accum = false;
      hurry = more && pace > 70;             // a slow device: no contact shade while moving; it comes back when the view rests
      if (envStale) { envStale = false; captureEnv(); }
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
        if (ids.length === 2 && full && state.mode === 'out' && !state.move) {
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
          if (full || ev.pointerType !== 'touch') state.pitch = clamp(down.pitch + dy * 3 / Math.max(400, Ht), 16 * RAD, 72 * RAD);
        } else {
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
      /* the wheel scrolls the page; in full screen, where there is no page, it zooms */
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
      canvas.addEventListener('webglcontextlost', function () {
        if (!canvas) return;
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
      if (on) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', R0.name + ', 3D view, full screen'); }
      else { box.removeAttribute('role'); box.removeAttribute('aria-modal'); box.removeAttribute('aria-label'); state.pitch = START.pitch; }
      if (held) held.focus({ preventScroll: true });
      size(); paint();
    }
    box.addEventListener('keydown', function (ev) {
      if (!full || ev.key !== 'Tab') return;
      var list = [canvas].concat(Array.prototype.slice.call(box.querySelectorAll('button'))).filter(function (b) { return b && !b.hidden && b.offsetParent !== null; });
      var i = list.indexOf(document.activeElement);
      ev.preventDefault();
      list[(i + (ev.shiftKey ? list.length - 1 : 1)) % list.length].focus();
    });

    /* ---------------- start and stop ---------------- */
    function start() {
      if (busy || ready || broken) return;
      busy = true;
      var small = shownOnce;
      loading(small, 0);
      load(id, lightUrl, styleOf(look), small ? null : function (f) { loading(false, f * .96); }).then(function (got) {
        busy = false;
        if (!small) loading(false, 1);
        if (!near && !full) return;
        S = got;
        canvas = el('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'application');
        var wantHdr = hdrWanted(S);
        gl = canvas.getContext('webgl2', { antialias: !wantHdr, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keepFrames });
        if (!gl) throw new Error('no WebGL2');
        up = null;
        if (wantHdr && window.Upgrade && window.Upgrade.supported(gl)) { up = window.Upgrade.create(gl, { canvas: canvas }); if (up) up.tone(Object.assign({}, UP_TONE, S.view.hdr && S.view.hdr.tone || {})); }
        box.insertBefore(canvas, hint);
        ghost = el('canvas', 'bv-ghost'); ghost.setAttribute('aria-hidden', 'true'); box.insertBefore(ghost, hint);
        programs(); buffers(); textures(); captureEnv();
        wire();
        sized = ''; size();
        ready = true;
        state.cut = null;
        if (opensIn()) { placeIn(); state.mode = 'in'; say.textContent = 'You are inside the ' + NAME + '.'; }
        draw();
        bar.hidden = false; labels();
        root.classList.add('is-ready'); box.classList.add('is-ready');
        tip(state.mode);
        root.dispatchEvent(new CustomEvent('roomview:ready'));
        paint();
        requestAnimationFrame(function () { shownOnce = true; loaded(); });   // gone with the first frame
        if (styleOf(look) !== S.style) swapTo(styleOf(look));
      }).catch(function (e) {
        busy = false; broken = true; release(); loaded();
        if (window.console) console.warn('room view: ' + e.message);
        root.setAttribute('data-failed', e.message);
        root.dispatchEvent(new CustomEvent('roomview:failed', { detail: e.message }));
      });
    }
    function release() {
      if (full) setFull(false);
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; ready = false;
      var had = canvas, g = gl;
      if (up) { try { up.destroy(); } catch (x) { /* the context is going anyway */ } up = null; }
      var focused = box.contains(document.activeElement);
      if (ghost) ghost.remove();
      clearTimeout(ghosting); ghosting = 0; ghost = null; vao = null; made = []; lightTex = null; flatTex = null; swapping = null;
      canvas = null; gl = null; refl = {}; sized = ''; depthT = null; env = null; fade = null; shown = null; envStale = false;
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

    root.setLook = setLook;
    root.addEventListener('roomview:look', function (ev) { setLook(ev.detail); });

    /* for js/plan.js (the little floor plan) and for checking from outside */
    root.viewer = {
      room: R0, look: function () { return look; }, fading: function () { return !!fade; },
      state: function () { return state; }, ready: function () { return ready; }, camera: function () { return camera(); },
      settled: function () { return ready && !raf && (!up || surfacesIn >= UP_TEX.length) && !state.move && !state.walk && state.headTo === null && !fade && swapping === null && !ghosting; },
      scene: function () { return S && S.view; }, style: function () { return S ? S.style : styleOf(look); },
      walk: function () { return S && S.walk; }, walkTo: walkTo, stepIn: stepIn, stepOut: stepOut,
      set: function (o) { for (var k in o) state[k] = o[k]; if (o.yaw !== undefined) state.yawTo = o.yaw; if (o.snap) state.cut = null; labels(); if (ready) draw(); paint(); }
    };
  }

  function boot() {
    var roots = Array.prototype.filter.call(document.querySelectorAll('[data-room-view]'), function (root) { return !root.viewer && root.querySelector('.bv-box'); });
    if (!window.WebGL2RenderingContext || !window.IntersectionObserver || !window.Promise) {
      roots.forEach(function (root) { root.setAttribute('data-failed', 'no WebGL2'); root.dispatchEvent(new CustomEvent('roomview:failed', { detail: 'no WebGL2' })); });
      return;
    }
    roots.forEach(function (root) { View(root); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
