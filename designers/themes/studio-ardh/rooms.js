/* "Step into a room": one room fills the screen and the next one opens through a doorway.
   The rooms are read from the picture wall already in the page, which is what shows without this file. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rm = $('.rm'), wall = $('.rm-wall');
  if (!rm || !wall || !window.Promise || !document.body.animate) return;

  var root = document.documentElement, body = document.body;
  var pin = $('.rm-pin', rm), view = $('.rm-view', rm), head = $('.rm-head', rm), types = $('.rm-types', rm);
  var windowEl = $('.rm-window', rm), names = $('.rm-names', rm), rail = $('.rm-rail', rm);
  var big = $('.rm-big', rm), projectLink = $('.rm-project', rm), statusEl = $('.rm-status', rm);
  var drawBtn = $('.rm-draw', rm), moreBtn = $('.rm-more', rm);
  var sheet = $('.rm-sheet', rm), paper = $('.rm-paper img', sheet), edge = $('.rm-edge', sheet);
  var closeBtn = $('.rm-close', wall), header = $('header.top');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var walks = window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  var STEP = 130;                       /* pixels of scrolling from one room to the next */
  var DOOR = 860, EASE = 'cubic-bezier(.62,.02,.22,1)';

  var all = $$('.rm-tile', wall).map(function (t) {
    var d = t.dataset;
    return {
      id: d.id, n: +d.n, type: d.type, name: d.name, project: d.project, projectName: d.projectName, status: d.status,
      views: JSON.parse(d.views).map(function (v) { return { key: v[0], widths: v[1], w: v[2], h: v[3], alt: v[4], focus: v[5] }; }),
      sheets: JSON.parse(d.sheets).map(function (s) { return { href: s[0], code: s[1], title: s[2] }; })
    };
  }).sort(function (a, b) { return a.n - b.n; });
  if (!all.length) return;

  var list = all, type = '', at = -1, cur = null, face = 0;
  var asked = 0, shown = 0;             /* picture requests: only ever move forward */

  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  /* ---------- how a picture sits on this screen ---------- */
  var pick = function (v, cssWidth) {
    var need = cssWidth * Math.min(window.devicePixelRatio || 1, 2) * 0.9;
    var w = v.widths.filter(function (x) { return x >= need; })[0] || v.widths[v.widths.length - 1];
    return 'img/p/' + v.key + '-' + w + '.webp';
  };
  /* how far a picture may be enlarged before it looks soft */
  var limit = function (v) { return v.w >= 1500 ? 1.4 : 1.2; };

  var plan = function (r, i) {
    var W = view.clientWidth, H = view.clientHeight, v = r.views[i], narrow = W < 900;
    var cover = Math.max(W / v.w, H / v.h), seen = Math.min(W / v.w, H / v.h) / cover;
    var top = parseFloat(root.style.getPropertyValue('--top')) || 100;

    if (narrow && v.w / v.h > (W / H) * 1.35) {
      var cut = Math.round(H - 150), s = Math.max(W / v.w, cut / v.h);
      if (s <= limit(v)) return { mode: 'wide', cut: cut, shots: [{ v: v, w: v.w * s }] };
    } else if (cover <= limit(v) && (narrow || seen >= 0.6)) {
      return { mode: 'bleed', shots: [{ v: v, w: v.w * cover }] };
    }

    var box = narrow ? { l: 18, r: 18, t: top + 118, b: 236 } : { l: Math.round(W * 0.4), r: 84, t: top + 128, b: 92 };
    var AW = W - box.l - box.r, AH = Math.max(160, H - box.t - box.b);
    var small = function (x) { return Math.max(W / x.w, H / x.h) > limit(x) || Math.min(W / x.w, H / x.h) / Math.max(W / x.w, H / x.h) < 0.6; };
    var two = !narrow && r.views.length > 1 && small(r.views[0]) && small(r.views[1]) ? [r.views[0], r.views[1]] : null;
    if (two) {
      var gap = 24;
      var h = Math.min(AH, two[0].h, two[1].h, (AW - gap) / (two[0].w / two[0].h + two[1].w / two[1].h));
      if (h > AH * 0.55) {
        return { mode: 'composed', box: box, shots: two.map(function (x) { return { v: x, w: h * x.w / x.h, h: h }; }) };
      }
    }
    var f = Math.min(AW / v.w, AH / v.h, 1);
    return { mode: 'composed', box: box, shots: [{ v: v, w: v.w * f, h: v.h * f }] };
  };

  var build = function (r, i) {
    var p = plan(r, i);
    var layer = el('div', 'rm-layer ' + (p.mode === 'wide' ? 'wide-room' : p.mode === 'bleed' ? 'bleed-room' : 'composed'));
    var pic = el('div', 'rm-pic');
    var imgs = p.shots.map(function (shot) {
      var img = el('img');
      img.alt = shot.v.alt;
      img.draggable = false;
      img.src = pick(shot.v, shot.w);
      if (p.mode === 'bleed' && shot.v.focus) img.style.objectPosition = shot.v.focus;
      if (p.mode === 'composed') {
        var fig = el('figure', shot.v.h / shot.v.w > 1.15 ? 'arch' : '');
        fig.style.width = Math.round(shot.w) + 'px';
        fig.style.height = Math.round(shot.h) + 'px';
        fig.appendChild(img);
        pic.appendChild(fig);
      } else {
        pic.appendChild(img);
      }
      return img;
    });
    if (p.mode === 'composed') {
      pic.style.padding = p.box.t + 'px ' + p.box.r + 'px ' + p.box.b + 'px ' + p.box.l + 'px';
    }
    if (p.mode === 'wide') {
      layer.style.setProperty('--cut', p.cut + 'px');
      pic.style.height = p.cut + 'px';
      imgs[0].style.transform = 'translateX(-50%)';
    }
    layer.appendChild(pic);
    return { layer: layer, pic: pic, imgs: imgs, plan: p };
  };

  /* open the door on a decoded picture, but never leave the screen dark if decoding is slow to report */
  var ready = function (img) {
    return new Promise(function (done) {
      var fail = setTimeout(done, 2500);
      var ok = function () { clearTimeout(fail); done(); };
      img.addEventListener('load', function () { setTimeout(ok, 400); });
      img.addEventListener('error', ok);
      if (img.decode) img.decode().then(ok, ok);
    });
  };

  /* a wide room on a tall screen drifts slowly from one side to the other, so none of it is lost */
  var drift = function (made) {
    if (made.plan.mode !== 'wide' || calm.matches) return;
    var d = Math.max(0, (made.plan.shots[0].w - view.clientWidth) / 2);
    d = Math.min(d, view.clientWidth * 0.6);
    made.imgs[0].animate(
      [{ transform: 'translateX(calc(-50% + ' + d + 'px))' }, { transform: 'translateX(calc(-50% - ' + d + 'px))' }],
      { duration: 20000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', iterationStart: 0.5 });
  };

  /* The doorway. Each new room opens over whatever is on screen, so nothing ever queues:
     rooms underneath are dropped once the one above them covers the screen. */
  var door = function (made) {
    var layer = made.layer;
    view.appendChild(layer);
    while (view.children.length > 6) view.removeChild(view.children[1]);
    var settle = function () {
      if (layer.parentNode !== view) return;
      while (layer.previousSibling) view.removeChild(layer.previousSibling);
    };
    drift(made);
    if (calm.matches) {
      layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' }).onfinish = settle;
      return;
    }
    var mid = view.clientWidth < 900 ? 50 : 63;                      /* the doorway stands clear of the names */
    var shape = function (top, half, arch, centre) {
      return 'inset(' + top + '% ' + (100 - centre - half) + '% 0% ' + (centre - half) + '% round ' +
        arch + 'vw ' + arch + 'vw 0vw 0vw)';
    };
    var narrow = view.clientWidth < 900;
    var a = layer.animate([
      { clipPath: shape(58, 1, 1, mid), offset: 0 },
      { clipPath: shape(20, narrow ? 24 : 12, narrow ? 24 : 12, mid), offset: 0.42 },
      { clipPath: shape(5, narrow ? 40 : 27, narrow ? 40 : 27, (mid + 50) / 2), offset: 0.7 },
      { clipPath: shape(0, 50, 0, 50), offset: 1 }
    ], { duration: DOOR, easing: EASE });
    made.pic.animate([{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: DOOR + 200, easing: 'cubic-bezier(.25,.6,.25,1)' });
    a.onfinish = settle;
  };

  var show = function () {
    var token = ++asked, made = build(cur, face);
    Promise.all(made.imgs.map(ready)).then(function () {
      if (token < shown) return;
      shown = token;
      door(made);
      preload();
    });
  };

  var warm = {};
  var preload = function () {
    (view.clientWidth < 900 ? [at + 1, at - 1] : [at + 1, at - 1, at + 2]).forEach(function (i) {
      var r = list[i];
      if (!r) return;
      plan(r, 0).shots.forEach(function (s) {
        var src = pick(s.v, s.w);
        if (!warm[src]) { warm[src] = new Image(); warm[src].src = src; }
      });
    });
  };

  /* ---------- the words over the room ---------- */
  var renderList = function () {
    var times = {};
    list.forEach(function (r) { times[r.name] = (times[r.name] || 0) + 1; });
    names.textContent = '';
    rail.textContent = '';
    list.forEach(function (r, i) {
      var li = el('li'), b = el('button', '', r.name);
      b.type = 'button';
      b.tabIndex = -1;
      b.setAttribute('data-i', i);
      if (times[r.name] > 1) b.appendChild(el('small', '', r.projectName));
      li.appendChild(b);
      names.appendChild(li);
      rail.appendChild(el('i', i === 0 || list[i - 1].project !== r.project ? 'start' : ''));
    });
  };

  var centre = function (now) {
    var b = $('button[aria-current="true"]', names);
    if (!b || !windowEl.clientHeight) return;
    var y = b.offsetTop + b.offsetHeight / 2 - windowEl.clientHeight * 0.4;
    y = clamp(y, 0, Math.max(0, names.offsetHeight - windowEl.clientHeight));
    if (now) names.style.transition = 'none';
    names.style.transform = 'translateY(' + -y + 'px)';
    if (now) { void names.offsetHeight; names.style.transition = ''; }
  };

  var mark = function () {
    $$('button', names).forEach(function (b, i) {
      if (i === at) { b.setAttribute('aria-current', 'true'); b.tabIndex = 0; }
      else { b.removeAttribute('aria-current'); b.tabIndex = -1; }
    });
    $$('i', rail).forEach(function (t, i) { t.classList.toggle('on', i === at); });
    big.textContent = cur.name;
    projectLink.textContent = cur.projectName;
    projectLink.href = 'work/' + cur.project + '.html';
    statusEl.textContent = cur.status;
    drawBtn.hidden = !cur.sheets.length;
    var p = plan(cur, 0);
    moreBtn.hidden = cur.views.length <= p.shots.length;
  };

  var address = function () {
    if (!cur || body.classList.contains('lb-open') || !history.replaceState) return;
    history.replaceState(history.state, '', '#' + cur.id);
  };

  /* ---------- moving ---------- */
  var scrolling = function () { return root.classList.contains('rm-scroll'); };
  var start = function () { return rm.getBoundingClientRect().top + window.pageYOffset; };
  var span = function () { return (list.length - 1) * STEP; };
  var syncScroll = function () {
    if (!scrolling()) return;
    var y = Math.round(start() + at * STEP);
    if (Math.abs(window.pageYOffset - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  };

  /* how.still: leave the list where it is (the pointer is on it); how.scrolled: the page is already there */
  var go = function (i, how) {
    how = how || {};
    i = clamp(i, 0, list.length - 1);
    var r = list[i];
    if (r === cur && !how.force) {
      at = i;
      return;
    }
    var changed = r !== cur;
    at = i;
    cur = r;
    if (changed) face = 0;
    closeSheet(true);
    mark();
    if (!how.still) centre(how.force);
    if (!how.scrolled) syncScroll();
    show();
    address();
  };

  var measure = function () {
    root.classList.toggle('rm-scroll', walks.matches);
    if (!header || !header.classList.contains('bar')) root.style.setProperty('--top', (header ? header.offsetTop + header.offsetHeight : 90) + 'px');
    /* on narrower desktops the types take a second line: the names start under whatever height they have */
    windowEl.style.top = (head.offsetTop + head.offsetHeight + 10) + 'px';
    rm.style.height = scrolling() ? (pin.offsetHeight + span()) + 'px' : '';
    if (!scrolling()) body.classList.remove('past');
  };

  var choose = function (t, keep) {
    type = t;
    list = t ? all.filter(function (r) { return r.type === t; }) : all;
    $$('button', types).forEach(function (b) {
      var on = b.getAttribute('data-type') === t;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) {
        var l = b.offsetLeft - types.offsetLeft;
        if (l < types.scrollLeft || l + b.offsetWidth > types.scrollLeft + types.clientWidth) types.scrollLeft = l - 40;
      }
    });
    renderList();
    measure();
    var want = keep || cur;
    var i = list.indexOf(want);
    if (i < 0) i = 0;
    if (list[i] === cur) { at = i; mark(); centre(true); syncScroll(); }
    else go(i, { force: true });
  };

  types.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (b) choose(b.getAttribute('data-type'));
  });

  /* pointing at a name: only a real movement of the mouse counts, not names sliding under it */
  var intent = 0, aimed = -1;
  var aim = function (i, how) {
    if (i === aimed) return;
    aimed = i;
    clearTimeout(intent);
    if (i !== at) intent = setTimeout(function () { go(i, how); }, 90);
  };
  var unaim = function () { clearTimeout(intent); aimed = -1; };
  names.addEventListener('pointermove', function (ev) {
    var b = ev.target.closest('button');
    if (b && ev.pointerType === 'mouse') aim(+b.getAttribute('data-i'), { still: true });
  });
  names.addEventListener('pointerleave', unaim);
  windowEl.addEventListener('pointerleave', function () { unaim(); centre(); });
  names.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    unaim();
    go(+b.getAttribute('data-i'), { still: ev.detail > 0 });
  });

  /* the marks: point or drag to any room */
  var held = false;
  var under = function (ev) {
    var ticks = rail.children, a = ticks[0].getBoundingClientRect(), b = ticks[ticks.length - 1].getBoundingClientRect();
    var across = view.clientWidth < 900;
    var f = across ? (ev.clientX - a.left) / (b.right - a.left) : (ev.clientY - a.top) / (b.bottom - a.top);
    return clamp(Math.floor(f * ticks.length), 0, ticks.length - 1);
  };
  rail.addEventListener('pointerdown', function (ev) {
    held = true;
    if (rail.setPointerCapture) rail.setPointerCapture(ev.pointerId);
    unaim();
    go(under(ev));
  });
  rail.addEventListener('pointermove', function (ev) {
    if (held || ev.pointerType === 'mouse') aim(under(ev));
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { rail.addEventListener(n, function () { held = false; }); });
  rail.addEventListener('pointerleave', unaim);

  /* swipe */
  var from = null;
  view.addEventListener('pointerdown', function (ev) { from = ev.isPrimary ? [ev.clientX, ev.clientY] : null; });
  view.addEventListener('pointerup', function (ev) {
    if (!from) return;
    var dx = ev.clientX - from[0], dy = ev.clientY - from[1];
    from = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(at + (dx < 0 ? 1 : -1));
  });
  view.addEventListener('pointercancel', function () { from = null; });

  /* scrolling walks the rooms */
  var last = 0, later = 0;
  var onScroll = function () {
    if (!scrolling() || wall.classList.contains('open')) return;
    var y = window.pageYOffset - start();
    body.classList.toggle('past', y > span() + 4);
    clearTimeout(later);
    var i = clamp(Math.round(y / STEP), 0, list.length - 1);
    if (i === at) return;
    var wait = 150 - (Date.now() - last);
    if (wait > 0) { later = setTimeout(onScroll, wait); return; }
    last = Date.now();
    unaim();
    go(i, { scrolled: true });
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  var keyed = 0;
  document.addEventListener('keydown', function (ev) {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || body.classList.contains('lb-open')) return;
    if (ev.key === 'Escape') {
      if (wall.classList.contains('open')) leaveWall();
      else if (!sheet.hidden) { closeSheet(); drawBtn.focus(); }
      return;
    }
    if (wall.classList.contains('open') || pin.getBoundingClientRect().bottom < window.innerHeight * 0.5) return;
    var move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -999, End: 999 }[ev.key];
    if (!move) return;
    if (ev.target.closest && ev.target.closest('input, select, textarea')) return;
    ev.preventDefault();
    if (ev.repeat && Date.now() - keyed < 150) return;
    keyed = Date.now();
    var onNames = names.contains(document.activeElement);
    go(at + move);
    if (onNames) $('button[aria-current="true"]', names).focus({ preventScroll: true });
  });

  moreBtn.addEventListener('click', function () {
    face = (face + 1) % cur.views.length;
    closeSheet(true);
    show();
  });

  /* ---------- the drawing, wiped across the room ---------- */
  var which = 0, wipes = [], closing = false;
  var fill = function () {
    var s = cur.sheets[which];
    paper.onload = function () { paper.parentNode.style.setProperty('--sheet', paper.naturalWidth + '/' + paper.naturalHeight); };
    paper.src = view.clientWidth < 700 ? s.href.replace('-full.', '-sm.') : s.href;
    paper.alt = s.title;
    $('.rm-sheetcap span', sheet).textContent = s.title;
    $('.rm-nextsheet', sheet).hidden = cur.sheets.length < 2;
  };
  var wipe = function () {
    wipes.forEach(function (a) { a.cancel(); });
    var opts = { duration: calm.matches ? 250 : 820, easing: calm.matches ? 'linear' : EASE, fill: 'both' };
    if (calm.matches) { wipes = [sheet.animate([{ opacity: 0 }, { opacity: 1 }], opts)]; return; }
    var w = pin.clientWidth;
    wipes = [
      sheet.animate([{ clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }], opts),
      edge.animate([{ transform: 'translateX(0px)', opacity: 1 }, { transform: 'translateX(' + w + 'px)', opacity: 1, offset: 0.99 },
        { transform: 'translateX(' + (w + 4) + 'px)', opacity: 0 }], opts)
    ];
  };
  var openSheet = function () {
    which = 0;
    closing = false;
    fill();
    sheet.hidden = false;
    body.classList.add('drawing');
    wipe();
    $('.rm-back', sheet).focus({ preventScroll: true });
  };
  function closeSheet(now) {
    if (sheet.hidden || (closing && !now)) return;
    var done = function () {
      sheet.hidden = true;
      body.classList.remove('drawing');
      wipes.forEach(function (a) { a.cancel(); });
      wipes = [];
      closing = false;
    };
    if (now || !wipes.length) { done(); return; }
    closing = true;
    wipes.forEach(function (a) { a.reverse(); });
    wipes[0].onfinish = done;
  }
  drawBtn.addEventListener('click', openSheet);
  $('.rm-back', sheet).addEventListener('click', function () { closeSheet(); drawBtn.focus({ preventScroll: true }); });
  $('.rm-nextsheet', sheet).addEventListener('click', function () { which = (which + 1) % cur.sheets.length; fill(); wipe(); });
  /* full size: the site's own viewer, through the matching link in the wall */
  var full = function () {
    var a = $('.rm-tsheet[href="' + cur.sheets[which].href + '"]', wall);
    if (a) a.click();
  };
  $('.rm-full', sheet).addEventListener('click', full);
  paper.addEventListener('click', full);

  /* ---------- all of them ---------- */
  var allBtn = $('.rm-all', rm), held_y = 0;
  var others = [header, rm, $('.rm-cta'), $('footer')];
  var openWall = function () {
    closeSheet(true);
    unaim();
    held_y = window.pageYOffset;
    wall.classList.add('open');
    body.classList.add('wall-open');
    others.forEach(function (n) { if (n) n.inert = true; });
    wall.setAttribute('role', 'dialog');
    wall.setAttribute('aria-modal', 'true');
    var h = type && $('.rm-group[data-group="' + type + '"]', wall);
    wall.scrollTop = h ? h.offsetTop - 60 : 0;
    closeBtn.focus({ preventScroll: true });
    history.pushState({ wall: 1 }, '');
  };
  var shutWall = function () {
    if (!wall.classList.contains('open')) return;
    wall.classList.remove('open');
    body.classList.remove('wall-open');
    others.forEach(function (n) { if (n) n.inert = false; });
    wall.removeAttribute('role');
    wall.removeAttribute('aria-modal');
  };
  var leaveWall = function () {
    shutWall();
    window.scrollTo({ top: held_y, behavior: 'instant' });
    allBtn.focus({ preventScroll: true });
    if (history.state && history.state.wall) history.back();
  };
  allBtn.addEventListener('click', openWall);
  closeBtn.addEventListener('click', leaveWall);
  wall.addEventListener('click', function (ev) {
    var a = ev.target.closest('.rm-pick');
    if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    var id = a.parentNode.getAttribute('data-id');
    var r = all.filter(function (x) { return x.id === id; })[0];
    shutWall();
    if (list.indexOf(r) < 0) choose('', r);
    var i = list.indexOf(r);
    if (r === cur) { syncScroll(); show(); }
    else go(i);
    centre(true);
    if (!scrolling()) window.scrollTo({ top: 0, behavior: 'instant' });
    $('button[aria-current="true"]', names).focus({ preventScroll: true });
    if (history.state && history.state.wall) history.back();
  });
  window.addEventListener('popstate', function () {
    if (history.state && history.state.wall) return;
    if (wall.classList.contains('open')) {
      shutWall();
      window.scrollTo({ top: held_y, behavior: 'instant' });
    }
    address();
  });

  /* ---------- start ---------- */
  /* the room is the position: left to itself, Back from the wall or the viewer would restore an old scroll */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  root.classList.add('rm-on');
  rm.hidden = false;
  closeBtn.hidden = false;
  head.insertBefore($('.rm-title'), types);

  var size = '';
  var resize = function () {
    var now = window.innerWidth + 'x' + pin.offsetHeight + walks.matches;
    if (now === size) return;
    size = now;
    measure();
    if (!cur) return;
    closeSheet(true);
    mark();
    centre(true);
    syncScroll();
    show();
  };
  var timer = 0;
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(resize, 120); });

  renderList();
  measure();
  size = window.innerWidth + 'x' + pin.offsetHeight + walks.matches;
  var wanted = all.filter(function (r) { return '#' + r.id === location.hash; })[0];
  go(wanted ? all.indexOf(wanted) : 0, { force: true, scrolled: !wanted });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); centre(true); });
})();
