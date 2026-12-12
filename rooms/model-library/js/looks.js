/* Themes, colours and day or night for each room. The address carries them:
     #living&look=<theme>&colour=<colour>&light=night
   A theme changes the room itself (furniture, walls, ceiling, lights, rug and art); a colour is a palette inside a theme.
   On the page every room gets a panel: its themes, the colours of the theme in use, and a Day / Night switch.
   Embedded: #living&embed=1&look=<theme> shows that one theme, locked, with nothing added;
   &embed=1&looks=<theme,theme,...> adds a compact row of chips for exactly those themes; &looks=all for every theme.
   With chips, the theme's colours and Day / Night are offered too. The themes themselves are in models/looks.js; the
   viewer does the changing (frame.bedroom.look). Loaded before view.js, so the address is applied before a room loads. */
(function () {
  'use strict';
  var LL = window.LibLooks;
  if (!LL) return;
  var html = document.documentElement, embed = html.classList.contains('embed');
  var ROOMS = ['living', 'bedroom', 'study'], S = {}, UI = {};
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function parse() {
    var h = location.hash.replace(/^#/, '').split('&'), o = { room: ROOMS.indexOf(h[0]) >= 0 ? h[0] : '' };
    h.slice(1).forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) o[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    return o;
  }
  var first = parse(), chips = embed && !!first.looks;
  ROOMS.forEach(function (r) { var a = LL.resolve(r, '', ''); S[r] = { theme: a.theme.id, colour: a.colour.id, night: false }; });

  /* the themes an embed offers: every one for looks=all, otherwise the ids named, in the room's own order */
  function offered(r) {
    var all = LL.rooms[r], want = String(first.looks || '').split(',');
    if (!chips || first.looks === 'all') return all;
    var list = all.filter(function (t) { return want.indexOf(t.id) >= 0; });
    return list.length ? list : all;
  }
  function frame(r) { return document.querySelector('[data-model="' + r + '"]'); }
  function shown() {                                   // the room on screen
    for (var i = 0; i < ROOMS.length; i++) { var p = document.getElementById('p-' + ROOMS[i]); if (p && !p.hidden) return ROOMS[i]; }
    return ROOMS[0];
  }
  function now(r) { return LL.resolve(r, S[r].theme, S[r].colour); }
  function writeHash() {
    if (embed || !history.replaceState) return;
    var r = shown(), a = now(r), T = LL.rooms[r];
    var h = '#' + r + (a.theme !== T[0] ? '&look=' + a.theme.id : '') + (a.colour !== a.theme.colours[0] ? '&colour=' + a.colour.id : '') + (S[r].night ? '&light=night' : '');
    if (h !== location.hash) history.replaceState(null, '', h);
  }
  function swatch(chipsOf, n) {                         // colours as small dots (set through the style object, which the page's policy allows)
    var w = el('span', 'lk-sw');
    (chipsOf || []).slice(0, n || 3).forEach(function (c) { var i = el('i'); i.style.background = c; w.appendChild(i); });
    w.setAttribute('aria-hidden', 'true');
    return w;
  }
  /* the colours of the theme in use: rebuilt whenever the theme changes; hidden when a theme has only one */
  function colourRow(r) {
    var u = UI[r]; if (!u || !u.colours) return;
    var a = now(r), small = u.small;
    u.colours.textContent = ''; u.colourBtns = [];
    u.coloursBox.hidden = a.theme.colours.length < 2;
    a.theme.colours.forEach(function (c) {
      var b = el('button', small ? 'lk-chip lk-c' : 'lk-cb'); b.type = 'button'; b.setAttribute('data-colour', c.id);
      b.setAttribute('aria-pressed', c === a.colour ? 'true' : 'false'); b.title = c.label;
      b.appendChild(swatch(c.chips, small ? 2 : 3)); b.appendChild(el('b', '', c.label));
      b.addEventListener('click', function () { pick(r, { colour: c.id }); });
      u.colours.appendChild(b); u.colourBtns.push(b);
    });
  }
  function apply(r) {
    var root = frame(r); if (!root) return;
    var s = S[r], a = now(r), T = LL.rooms[r], isFirst = a.key === LL.first(r);
    var look = a.theme === T[0] && a.colour === a.theme.colours[0] ? '' : a.theme.id, colour = a.colour === a.theme.colours[0] ? '' : a.colour.id;
    var img = root.querySelector('.bv-still'), src = 'img/' + LL.stillName(r, a.theme.id, a.colour.id) + (r === 'bedroom' ? '?v=20261211-bed' : '');          // the bedroom's stills were re-shot on 11 Dec
    if (img && img.getAttribute('src') !== src) { img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.setAttribute('src', src); }
    if (root.bedroom && root.bedroom.look) root.bedroom.look(look, s.night, colour);
    else {
      if (look) root.setAttribute('data-look', look); else root.removeAttribute('data-look');
      if (colour) root.setAttribute('data-colour', colour); else root.removeAttribute('data-colour');
      if (s.night) root.setAttribute('data-night', '1'); else root.removeAttribute('data-night');
    }
    root.classList.toggle('is-night', s.night);
    var u = UI[r]; if (!u) return;
    u.themes.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-look') === a.theme.id ? 'true' : 'false'); });
    if (u.shownTheme !== a.theme.id) { u.shownTheme = a.theme.id; colourRow(r); }
    else (u.colourBtns || []).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-colour') === a.colour.id ? 'true' : 'false'); });
    u.times.forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-night') === '1') === s.night ? 'true' : 'false'); });
    if (u.name) u.name.textContent = a.theme.label + (a.theme.colours.length > 1 ? ', ' + a.colour.label : '') + (s.night ? ', by night' : '');
    if (u.palette) u.palette.textContent = a.colour.line || a.theme.line || u.palette0;
    if (u.walls) u.walls.textContent = a.colour.walls || a.theme.walls || u.walls0;
    if (u.lead && a.theme.lead) u.lead.textContent = a.theme.lead; else if (u.lead) u.lead.textContent = u.lead0;
    if (u.lighting) u.lighting.textContent = a.theme.lighting || u.lighting0;
  }
  function pick(r, o) {
    var s = S[r];
    if (o.theme !== undefined && o.theme !== s.theme) { var a = LL.resolve(r, o.theme, ''); s.theme = a.theme.id; s.colour = a.colour.id; }
    if (o.colour !== undefined) s.colour = LL.resolve(r, s.theme, o.colour).colour.id;
    if (o.night !== undefined) s.night = !!o.night;
    apply(r); writeHash();
  }
  function controls(r, small) {
    var u = { themes: [], times: [], small: small }, row = el('div', small ? 'lk-chips-row' : 'lk-row');
    (small ? offered(r) : LL.rooms[r]).forEach(function (t) {
      var b = el('button', small ? 'lk-chip' : 'lk-b'); b.type = 'button'; b.setAttribute('data-look', t.id); b.setAttribute('aria-pressed', 'false');
      b.appendChild(swatch(t.chips || t.colours[0].chips, small ? 2 : 3)); b.appendChild(el('b', '', t.label));
      b.addEventListener('click', function () { pick(r, { theme: t.id }); });
      row.appendChild(b); u.themes.push(b);
    });
    u.coloursBox = el('div', small ? 'lk-chips-row lk-colours' : 'lk-cols');
    if (!small) u.coloursBox.appendChild(el('p', 'lk-h2', 'Colours'));
    u.colours = el('div', small ? 'lk-chips-in' : 'lk-crow'); u.colours.setAttribute('role', 'group'); u.colours.setAttribute('aria-label', 'Colours');
    u.coloursBox.appendChild(u.colours);
    var time = el('div', small ? 'lk-chips-time' : 'lk-time'); time.setAttribute('role', 'group'); time.setAttribute('aria-label', 'Light');
    [['Day', ''], ['Night', '1']].forEach(function (t) {
      var b = el('button', small ? 'lk-chip lk-t' : 'lk-tb', t[0]); b.type = 'button'; b.setAttribute('data-night', t[1]); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { pick(r, { night: t[1] === '1' }); });
      time.appendChild(b); u.times.push(b);
    });
    u.row = row; u.time = time;
    return u;
  }
  function build(r) {
    var root = frame(r), pane = document.getElementById('p-' + r); if (!root || !pane) return;
    var name = root.getAttribute('data-name') || r;
    if (chips) {                                         // embedded with &looks=...: a compact row over the view
      var u = controls(r, true), bar = el('div', 'lk-chips'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Themes for the ' + name);
      if (u.themes.length > 1) bar.appendChild(u.row);
      bar.appendChild(u.coloursBox); bar.appendChild(u.time); root.appendChild(bar); UI[r] = u; return;
    }
    if (embed) return;                                   // embedded without it: the theme in the address, locked
    var text = pane.querySelector('.ml-text'); if (!text) return;
    var v = controls(r, false), box = el('div', 'lk'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Themes for the ' + name);
    var head = el('p', 'lk-h'); head.appendChild(el('span', '', 'Themes')); v.name = el('em', ''); v.name.setAttribute('aria-live', 'polite'); head.appendChild(v.name);
    box.appendChild(head); box.appendChild(v.row); box.appendChild(v.coloursBox); box.appendChild(v.time); text.appendChild(box);
    v.lead = text.querySelector('h2 + p'); v.lead0 = v.lead ? v.lead.textContent : '';
    [].forEach.call(pane.querySelectorAll('.ml-text dt'), function (dt) {
      var t = dt.textContent.trim(), dd = dt.nextElementSibling;
      if (t === 'Palette') { v.palette = dd; v.palette0 = dd.textContent; } else if (t === 'Walls') { v.walls = dd; v.walls0 = dd.textContent; }
      else if (t === 'Lighting') { v.lighting = dd; v.lighting0 = dd.textContent; }
    });
    UI[r] = v;
  }
  function fromHash() {
    var q = parse(), r = q.room || (embed ? html.getAttribute('data-embed') : '');
    if (!r || !S[r]) return;
    if (q.look !== undefined || q.colour !== undefined) { var a = LL.resolve(r, q.look !== undefined ? q.look : S[r].theme, q.colour || ''); S[r].theme = a.theme.id; S[r].colour = a.colour.id; }
    else if (chips && offered(r).indexOf(now(r).theme) < 0) { var b = LL.resolve(r, offered(r)[0].id, ''); S[r].theme = b.theme.id; S[r].colour = b.colour.id; }   // open on the first theme offered
    if (q.light !== undefined) S[r].night = q.light === 'night';
    apply(r);
  }
  ROOMS.forEach(build);
  ROOMS.forEach(apply);
  fromHash();
  addEventListener('hashchange', fromHash);
  /* the tabs write a bare #room when a tab is picked; put that room's theme back in the address after them */
  [].forEach.call(document.querySelectorAll('.ml-tabs [role="tab"]'), function (t) {
    t.addEventListener('click', function () { setTimeout(writeHash, 0); });
    t.addEventListener('keydown', function () { setTimeout(writeHash, 0); });
  });
})();
