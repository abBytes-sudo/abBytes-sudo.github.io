/* The controls for the room library: which room, its whole-room looks, one row of swatches per part,
   and day or night. Every room brings its own looks and parts (room.ui in js/room-<id>.js).
   Colours are written as sRGB hex and turned into the linear albedo the 3D view works in; the swatch
   dots show the hex. The choice lives in the address (#room=bathroom&look=onyx&fittings=black&time=night),
   so a look can be shared or reloaded. It talks to js/view.js through root.setLook(look). */
(function () {
  'use strict';

  function lin(hex) {
    var v = parseInt(hex.slice(1), 16);
    return [v >> 16 & 255, v >> 8 & 255, v & 255].map(function (c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
  }

  /* the colour of the lamps and hidden strips */
  var LIGHTS = {
    warm: { shade: [1.25, .95, .55], bulb: [30, 21, 10], glass: [2.4, 1.85, 1.1], cove: [6.2, 4.4, 2.2], downlight: [22, 17, 10.5], led: [9, 6.6, 3.6], onyx: [.28, .21, .12], tint: [1.035, 1, .94] },
    neutral: { shade: [1.2, 1.0, .7], bulb: [28, 22, 14], glass: [2.3, 1.95, 1.35], cove: [5.9, 4.7, 2.9], downlight: [21, 17.5, 12.5], led: [8.6, 7, 4.6], onyx: [.27, .22, .14], tint: [1, 1, 1] },
    sun: { shade: [1.05, 1.05, 1.02], bulb: [24, 24, 23], glass: [2.1, 2.1, 2.05], cove: [5.4, 5.4, 5.2], downlight: [19, 19, 18.5], led: [8.4, 8.4, 8.1], onyx: [.24, .24, .23], tint: [.96, .99, 1.03] },
    amber: { shade: [1.3, .8, .36], bulb: [32, 17, 6], glass: [2.5, 1.5, .62], cove: [6.6, 3.7, 1.4], downlight: [23, 14, 6], led: [1.95, .62, .1], onyx: [.3, .18, .07], tint: [1.13, .93, .7] },
    paper: { shade: [1.08, 1.05, .95], bulb: [25, 24, 21], glass: [2.15, 2.1, 1.92], cove: [5.5, 5.3, 4.6], downlight: [19.5, 19, 17.5], led: [8, 7.8, 7], onyx: [.25, .24, .21], tint: [.95, .99, 1.05] },
    white: { shade: [1.12, 1.04, .86], bulb: [26, 23, 18], glass: [2.2, 2.05, 1.7], cove: [5.6, 5.0, 3.8], downlight: [20, 18.5, 15.5], led: [8.2, 7.6, 6.2], onyx: [.26, .23, .17], tint: [.965, .99, 1.035] }
  };
  /* night: the window goes dark blue, the lamps carry the room */
  var NIGHT = { daylight: [.05, .07, .12], sheer: [.012, .012, .014] };

  var stage = document.querySelector('[data-cf-stage]');
  var panel = document.querySelector('[data-cf-controls]');
  var views = {}, order = [];
  Array.prototype.forEach.call(document.querySelectorAll('[data-room-view]'), function (r) { var id = r.getAttribute('data-room'); views[id] = r; order.push(id); });
  var ROOMS = order.map(function (id) { var R = window.Rooms && window.Rooms[id]; return R && R.ui ? { id: id, name: R.ui.tab || R.name, R: R, ui: R.ui } : null; }).filter(Boolean);
  if (!stage || !panel || !ROOMS.length) return;

  var roomOf = {};
  ROOMS.forEach(function (r) {
    roomOf[r.id] = r;
    r.partOf = {}; r.optOf = {}; r.lookOf = {};
    r.ui.parts.forEach(function (p) { r.partOf[p.id] = p; r.optOf[p.id] = {}; p.opts.forEach(function (o) { r.optOf[p.id][o[0]] = o; }); });
    r.ui.looks.forEach(function (l) { r.lookOf[l.id] = l; });
  });

  /* ---------- the choice ---------- */
  var room = ROOMS[0].id, time = 'day', mem = {}, embed = false, embedLooks = null;   // embedLooks: 'all', or the ids of the looks offered as chips
  function cur() { return roomOf[room]; }
  function fresh(r, id) { var l = r.lookOf[id] || r.ui.looks[0], c = {}; for (var k in l.set) c[k] = l.set[k]; return { base: l.id, choice: c }; }
  function st() { return mem[room] || (mem[room] = fresh(cur())); }
  function matching() {
    var r = cur(), c = st().choice;
    for (var i = 0; i < r.ui.looks.length; i++) {
      var s = r.ui.looks[i].set, same = true;
      for (var k in s) if (c[k] !== s[k]) { same = false; break; }
      if (same) return r.ui.looks[i];
    }
    return null;
  }
  /* what the 3D view is given */
  function lookForView() {
    var r = cur(), own = matching() || r.lookOf[st().base], x = own.extra || {};
    var out = { albedo: {}, emit: {}, rug: {}, grain: {}, sofa: {}, exposure: x.exposure || 1, mix: (x.mix || [1, 1]).slice(), style: own.id };
    if (x.art) out.art = x.art.map(lin);
    for (var k in x) if (typeof x[k] === 'string' && x[k][0] === '#') out.albedo[k] = lin(x[k]);
    if (Array.isArray(x.rug)) out.rug = { a: lin(x.rug[0]), b: lin(x.rug[1]), c: lin(x.rug[2]), kind: x.rug[3] || 0 };   /* a look's own rug */
    if (x.tileA) out.tileA = { kind: x.tileA[0], size: x.tileA[1], v: lin(x.tileA[2]) };      /* a theme's own cladding; a part's option may still replace it */
    if (x.tileB) out.tileB = { kind: x.tileB[0], size: x.tileB[1], v: lin(x.tileB[2]) };
    if (x.glaze) out.glaze = x.glaze;                                                         /* gloss on glazed tile and pots, 0..1 */
    r.ui.parts.forEach(function (p) {
      var v = r.optOf[p.id][st().choice[p.id]][3];
      for (var key in v) {
        var c = v[key];
        if (key === 'featureGrain') out.grain.feature = c;
        else if (key === 'woodGrain') out.grain.wood = c;
        else if (key === 'joineryGrain') out.grain.joinery = c;
        else if (key === 'sheen') out.sofa.sheen = c;
        else if (key === 'gloss') out.sofa.gloss = c;
        else if (key === 'metal') out.metal = c;
        else if (key === 'rough') out.metalRough = c;
        else if (key === 'vein') out.vein = lin(c);
        else if (key === 'floorB') out.floorB = lin(c);
        else if (key === 'floorKind') out.floorKind = c;
        else if (key === 'tileA' || key === 'tileB') out[key] = { kind: c[0], size: c[1], v: lin(c[2]) };
        else if (key === 'rug') out.rug = { a: lin(c[0]), b: lin(c[1]), c: lin(c[2]), kind: c[3] };
        else if (key === 'light') { var Lt = LIGHTS[c]; for (var m in Lt) if (m !== 'tint') out.emit[m] = Lt[m]; out.tint = Lt.tint; }
        else if (typeof c === 'string') out.albedo[key] = lin(c);
      }
    });
    if (x.emit) for (var em in x.emit) out.emit[em] = x.emit[em];        /* a look's own glow for a material (its alabaster, say): after the parts, so a lamp-light preset does not replace it */
    if (out.grain.joinery === undefined && out.albedo.joinery === undefined) { out.albedo.joinery = out.albedo.wood; out.grain.joinery = out.grain.wood; }
    if (time === 'night') {
      var n = x.night || {};
      out.mix = [out.mix[0] * (n.day === undefined ? .05 : n.day), out.mix[1] * (n.lamps || 1.5)];
      for (var e in NIGHT) out.emit[e] = NIGHT[e];
      out.exposure *= n.exposure || 1.08;
      if (n.light && LIGHTS[n.light]) { var Ln = LIGHTS[n.light]; for (var mn in Ln) if (mn !== 'tint') out.emit[mn] = Ln[mn]; out.tint = Ln.tint; }   /* a look may change the lamp colour at night (the yoga disc goes amber) */
    } else if (x.dayExposure) out.exposure *= x.dayExposure;   // dark looks: brighter by day only
    /* the accent layer (coves and strips, baked apart when the room has them): mix[2] its weight (the lamps'
       by default), accentLight a lamp preset for its colour; at night night.accent and night.accentLight */
    var nn = time === 'night' ? (x.night || {}) : {}, aw = (x.mix && x.mix[2] !== undefined ? x.mix[2] : (x.mix || [1, 1])[1]);
    if (time === 'night') aw *= nn.accent !== undefined ? nn.accent : (nn.lamps || 1.5);
    var al = LIGHTS[nn.accentLight || x.accentLight], base = out.tint || [1, 1, 1];
    if (al) { out.emit.led = al.led; out.emit.cove = al.cove; }
    out.accent = [0, 1, 2].map(function (i) { return aw * (al ? al.tint[i] / base[i] : 1); });
    return out;
  }

  /* ---------- the address ---------- */
  function readHash() {
    var q = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 1) return;
      try { q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* a broken pair: skip it */ }
    });
    room = roomOf[q.room] ? q.room : ROOMS[0].id;
    time = q.time === 'night' ? 'night' : 'day';
    embed = q.embed === '1';
    /* the configurator in a frame: looks=all, or looks=a,b,… for chips of just those looks (two or more) */
    embedLooks = null;
    if (embed && q.looks) {
      var ids = q.looks === 'all' ? 'all' : q.looks.split(',').filter(function (id, i, a) { return roomOf[q.room] && roomOf[q.room].lookOf[id] && a.indexOf(id) === i; });
      if (roomOf[q.room] && roomOf[q.room].ui.looks.length < 2) ids = [];          // one finished design: no look chips
      if (ids === 'all' || ids.length > 1) embedLooks = ids;
      if (ids !== 'all' && ids.length && !(q.look && ids.indexOf(q.look) >= 0)) q.look = ids[0];   // the look shown is one of those offered
    }
    if (embed) document.documentElement.setAttribute('data-embed', ''); else document.documentElement.removeAttribute('data-embed');
    if (embedLooks) document.documentElement.setAttribute('data-embed-looks', ''); else document.documentElement.removeAttribute('data-embed-looks');
    var r = cur();
    mem[room] = fresh(r, q.look);
    r.ui.parts.forEach(function (p) { if (q[p.id] && r.optOf[p.id][q[p.id]]) mem[room].choice[p.id] = q[p.id]; });
  }
  function hashOf() {
    var parts = [], r = cur();
    if (room !== ROOMS[0].id) parts.push('room=' + room);
    var m = matching();
    if (m) { if (m.id !== r.ui.looks[0].id) parts.push('look=' + m.id); }
    else {
      var b = r.lookOf[st().base].set;
      parts.push('look=' + st().base);
      r.ui.parts.forEach(function (p) { if (st().choice[p.id] !== b[p.id]) parts.push(p.id + '=' + st().choice[p.id]); });
    }
    if (time === 'night') parts.push('time=night');
    if (embed) parts.push('embed=1');
    if (embedLooks) parts.push('looks=' + (embedLooks === 'all' ? 'all' : embedLooks.join(',')));
    return parts.length ? '#' + parts.join('&') : '';
  }
  function writeHash() {
    var h = hashOf();
    if (h === location.hash || (!h && !location.hash)) return;
    history.replaceState(null, '', location.pathname + location.search + h);
  }

  /* ---------- building the controls ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  var say = document.querySelector('[data-cf-say]');
  var nowName = document.querySelector('[data-cf-now]');
  var roomTitle = document.querySelector('[data-cf-title]'), roomBlurb = document.querySelector('[data-cf-blurb]');
  function dotStyle(d) {
    if (typeof d === 'string') return d;
    if (d.length === 2) return 'linear-gradient(135deg,' + d[0] + ' 0 58%,' + d[1] + ' 58% 66%,' + d[0] + ' 66%)';
    return 'conic-gradient(' + d[0] + ' 0 50%,' + d[1] + ' 50% 75%,' + d[2] + ' 75%)';
  }
  /* a radio group of buttons: arrows move and choose, Tab enters at the chosen one */
  function radios(group, items, onPick) {
    group.setAttribute('role', 'radiogroup');
    items.forEach(function (b, i) {
      b.setAttribute('role', 'radio');
      b.addEventListener('click', function () { onPick(i); });
      b.addEventListener('keydown', function (ev) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key], to = -1;
        if (d) to = (i + d + items.length) % items.length;
        else if (ev.key === 'Home') to = 0;
        else if (ev.key === 'End') to = items.length - 1;
        if (to < 0) return;
        ev.preventDefault();
        items[to].focus();
        onPick(to);
      });
    });
  }
  function mark(items, on) {
    var any = false;
    items.forEach(function (b, i) { b.setAttribute('aria-checked', i === on ? 'true' : 'false'); b.tabIndex = i === on ? 0 : -1; if (i === on) any = true; });
    if (!any && items[0]) items[0].tabIndex = 0;
  }

  /* the room switch */
  var roomBox = document.querySelector('[data-cf-rooms]'), roomBtns = [];
  if (roomBox) {
    if (ROOMS.length < 2) roomBox.hidden = true;
    ROOMS.forEach(function (r) { var b = el('button', 'cf-room', r.name); b.type = 'button'; roomBox.appendChild(b); roomBtns.push(b); });
    radios(roomBox, roomBtns, function (i) { pickRoom(ROOMS[i].id); });
  }
  /* day and night */
  var timeBox = document.querySelector('[data-cf-time]'), timeBtns = [];
  if (timeBox) {
    [['day', 'Day'], ['night', 'Night']].forEach(function (t) { var b = el('button', 'cf-time', t[1]); b.type = 'button'; timeBox.appendChild(b); timeBtns.push(b); });
    radios(timeBox, timeBtns, function (i) { pickTime(i ? 'night' : 'day'); });
  }

  /* day and night on the view itself, for embed mode, where nothing else of the page shows */
  var viewTime = [];
  for (var vid in views) (function (v) {
    var box = v.querySelector('.bv-box'); if (!box) return;
    var g = el('div', 'cf-vtime'), btns = [];
    g.setAttribute('aria-label', 'Light');
    [['day', 'Day'], ['night', 'Night']].forEach(function (t) { var b = el('button', null, t[1]); b.type = 'button'; g.appendChild(b); btns.push(b); });
    radios(g, btns, function (i) { pickTime(i ? 'night' : 'day'); });
    box.appendChild(g); viewTime.push(btns);
  })(views[vid]);
  /* the looks on the view itself, for embed mode with looks=1: a row of small chips, each with its colours */
  var viewLooks = {};
  for (var lid in views) (function (id, v) {
    var box = v.querySelector('.bv-box'), r = roomOf[id]; if (!box || !r) return;
    var g = el('div', 'cf-vlooks'), btns = [];
    g.setAttribute('aria-label', 'Look');
    r.ui.looks.forEach(function (l) {
      var b = el('button'); b.type = 'button'; b.title = l.line || l.name;
      var dot = el('i'); dot.setAttribute('aria-hidden', 'true');
      dot.style.background = 'linear-gradient(135deg,' + r.ui.strip.slice(0, 3).map(function (q) { var d = r.optOf[q[0]][l.set[q[0]]][2]; return typeof d === 'string' ? d : d[0]; }).join(',') + ')';
      b.setAttribute('aria-label', l.name); b.appendChild(dot); b.appendChild(el('span', null, l.name));
      g.appendChild(b); btns.push(b);
    });
    radios(g, btns, function (i) { if (id === room) pickLook(r.ui.looks[i].id); });
    box.appendChild(g); viewLooks[id] = btns;
  })(lid, views[lid]);

  var looksBox = panel.querySelector('[data-cf-looks]'), partsBox = panel.querySelector('[data-cf-parts]');
  var lookBtns = [], partBtns = {}, partNow = {}, built = '';
  function buildControls() {
    var r = cur();
    if (built === r.id) return;
    built = r.id;
    looksBox.textContent = ''; partsBox.textContent = '';
    lookBtns = []; partBtns = {}; partNow = {};
    r.ui.looks.forEach(function (l) {
      var b = el('button', 'cf-look'); b.type = 'button';
      var strip = el('span', 'cf-strip'); strip.setAttribute('aria-hidden', 'true');
      r.ui.strip.forEach(function (q) {
        var i = el('i'), d = r.optOf[q[0]][l.set[q[0]]][2];
        i.style.background = typeof d === 'string' ? d : d[0];
        i.style.flexGrow = q[1];
        strip.appendChild(i);
      });
      b.appendChild(strip);
      b.appendChild(el('span', 'cf-look-name', l.name));
      b.appendChild(el('span', 'cf-look-line', l.line));
      looksBox.appendChild(b);
      lookBtns.push(b);
    });
    radios(looksBox, lookBtns, function (i) { pickLook(r.ui.looks[i].id); });
    r.ui.parts.forEach(function (p) {
      var row = el('div', 'cf-part');
      var head = el('div', 'cf-part-h');
      var h = el('h3', null, p.name); h.id = 'cf-p-' + p.id;
      var now = el('span', 'cf-part-now');
      head.appendChild(h); head.appendChild(now);
      var note = el('p', 'cf-part-note', p.note); note.id = 'cf-d-' + p.id;
      var group = el('div', 'cf-swatches');
      group.setAttribute('aria-labelledby', h.id); group.setAttribute('aria-describedby', note.id);
      var btns = p.opts.map(function (o) {
        var b = el('button', 'cf-sw'); b.type = 'button';
        b.setAttribute('aria-label', o[1]); b.title = o[1];
        var d = el('i'); d.style.background = dotStyle(o[2]); b.appendChild(d);
        group.appendChild(b);
        return b;
      });
      radios(group, btns, function (i) { pickPart(p.id, p.opts[i][0]); });
      row.appendChild(head); row.appendChild(note); row.appendChild(group);
      partsBox.appendChild(row);
      partBtns[p.id] = btns; partNow[p.id] = now;
    });
    if (roomTitle) roomTitle.textContent = r.ui.title;
    if (roomBlurb) roomBlurb.textContent = r.ui.blurb;
  }

  /* ---------- choosing ---------- */
  function currentName() {
    var m = matching();
    return m ? m.name : 'Your mix, from ' + cur().lookOf[st().base].name;
  }
  function show(announce) {
    buildControls();
    var r = cur(), m = matching();
    /* a room that is one finished design (ui.single): no themes, nothing to change part by part */
    if (r.ui.single) panel.setAttribute('data-cf-single', ''); else panel.removeAttribute('data-cf-single');
    mark(lookBtns, m ? r.ui.looks.indexOf(m) : -1);
    mark(roomBtns, ROOMS.map(function (q) { return q.id; }).indexOf(room));
    mark(timeBtns, time === 'night' ? 1 : 0);
    viewTime.forEach(function (b) { mark(b, time === 'night' ? 1 : 0); });
    if (viewLooks[room]) {
      mark(viewLooks[room], m ? r.ui.looks.indexOf(m) : -1);
      viewLooks[room].forEach(function (b, i) { b.hidden = !!embedLooks && embedLooks !== 'all' && embedLooks.indexOf(r.ui.looks[i].id) < 0; });
    }
    r.ui.parts.forEach(function (p) {
      var i = p.opts.findIndex(function (o) { return o[0] === st().choice[p.id]; });
      mark(partBtns[p.id], i);
      partNow[p.id].textContent = p.opts[i][1];
    });
    for (var id in views) views[id].hidden = id !== room;
    document.documentElement.setAttribute('data-room', room);
    if (nowName) nowName.textContent = currentName();
    if (announce && say) say.textContent = announce;
    send();
    writeHash();
  }
  function send() {
    var look = lookForView(), r = views[room];
    if (typeof r.setLook === 'function') r.setLook(look);
    else r.dispatchEvent(new CustomEvent('roomview:look', { detail: look }));
  }
  function pickRoom(id) {
    if (room === id) return;
    room = id;
    show(roomOf[id].name + '. ' + currentName() + '.');
  }
  function pickLook(id) {
    mem[room] = fresh(cur(), id);
    show(cur().lookOf[id].name + '.');
  }
  function pickPart(pid, oid) {
    var s = st();
    if (s.choice[pid] === oid) return;
    if (matching()) s.base = matching().id;              // a change starts from the look on screen
    s.choice[pid] = oid;
    show(cur().partOf[pid].name + ': ' + cur().optOf[pid][oid][1] + '.');
  }
  function pickTime(t) {
    if (time === t) return;
    time = t;
    show(t === 'night' ? 'Night: the lamps on.' : 'Day.');
  }
  /* a hidden room keeps the look it was last given; when it comes back it is sent again */
  ROOMS.forEach(function (r) { views[r.id].addEventListener('roomview:ready', function () { if (r.id === room) send(); }); });

  /* ---------- the buttons under the view ---------- */
  var copyBtn = document.querySelector('[data-cf-copy]'), resetBtn = document.querySelector('[data-cf-reset]');
  if (resetBtn) resetBtn.addEventListener('click', function () { time = 'day'; pickLook(cur().ui.looks[0].id); });
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var url = location.href, done = function (ok) {
      var label = copyBtn.querySelector('span') || copyBtn;
      label.textContent = ok ? 'Link copied' : 'Copy the address bar';
      if (say) say.textContent = ok ? 'Link to this look copied.' : 'Copy the address in the address bar to share this look.';
      clearTimeout(copyBtn.t);
      copyBtn.t = setTimeout(function () { label.textContent = 'Copy link'; }, 2400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  /* ---------- when the 3D view cannot run ---------- */
  var note3d = document.querySelector('[data-cf-no3d]');
  function no3d(ev) {
    var why = (ev && ev.detail) || (ev && ev.target && ev.target.getAttribute && ev.target.getAttribute('data-failed')) || '';
    if (note3d) {
      note3d.textContent = /does not match/.test(why) ? 'Showing a picture while this room updates.' : 'This browser cannot show the 3D view, so the picture stays as it is. The looks below still change the link you can share.';
      note3d.hidden = false;
    }
    document.documentElement.classList.add('cf-no3d');
  }
  for (var id in views) {
    views[id].addEventListener('roomview:failed', no3d);
    views[id].addEventListener('roomview:ready', function () { if (note3d) note3d.hidden = true; });
    if (views[id].hasAttribute('data-failed')) no3d({ detail: views[id].getAttribute('data-failed') });
  }
  if (!window.WebGL2RenderingContext) no3d();

  window.addEventListener('hashchange', function () { readHash(); show(currentName() + '.'); });
  readHash();
  show('');
  document.documentElement.classList.add('cf-js');

  /* for checking from outside */
  window.RoomLibrary = { rooms: ROOMS, pickLook: pickLook, pickRoom: pickRoom, pickPart: pickPart, pickTime: pickTime,
    choice: function () { return st().choice; }, room: function () { return room; }, time: function () { return time; }, look: lookForView };
})();
