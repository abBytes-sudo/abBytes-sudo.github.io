/* Two pictures of one view. The render is on top; this opens a round hole in it (a CSS mask) or
   cuts it at a bar. No canvas, no library. With reduced motion only the bar is offered. */
(function () {
  'use strict';

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var HOLD = 160;                       // a finger resting this long takes the lens; a swipe scrolls

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mount(root) {
    var stage = root.querySelector('.lens-stage');
    var range = root.querySelector('.lens-range');
    var modes = root.querySelector('.lens-modes');
    var buttons = Array.prototype.slice.call(modes.querySelectorAll('[data-set]'));
    var at = { x: .34, y: .29 };        // where the lens rests: on the left wall's corner mouldings
    var split = .5, mode = '', w = 0, h = 0, r = 0, raf = 0, sweeping = false;

    function paint() {
      raf = 0;
      root.style.setProperty('--x', (at.x * w).toFixed(1) + 'px');
      root.style.setProperty('--y', (at.y * h).toFixed(1) + 'px');
      root.style.setProperty('--r', r + 'px');
      root.style.setProperty('--split', (split * 100).toFixed(2) + '%');
    }
    function later() { if (!raf) raf = requestAnimationFrame(paint); }

    function size() {
      w = stage.clientWidth; h = stage.clientHeight;
      r = Math.round(Math.max(66, Math.min(150, w * .115)));
      paint();
    }

    function setSplit(v) {
      split = clamp(v);
      range.value = Math.round(split * 100);
      range.setAttribute('aria-valuetext', Math.round(split * 100) + '% drawing');
      later();
    }

    function setMode(m) {
      if (calm.matches) m = 'split';
      mode = m;
      root.setAttribute('data-mode', m);
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set') === m ? 'true' : 'false'); });
      range.disabled = m !== 'split';
      if (m === 'lens') {
        stage.tabIndex = 0;
        stage.setAttribute('role', 'group');
        stage.setAttribute('aria-label', 'Lens over the 3D view. Arrow keys move it and show the drawing underneath.');
      } else {
        stage.removeAttribute('tabindex'); stage.removeAttribute('role'); stage.removeAttribute('aria-label');
      }
      later();
    }

    /* put the lens, or the bar, under a point of the screen; lift raises the lens clear of a finger */
    function point(cx, cy, lift) {
      var box = stage.getBoundingClientRect();
      if (mode === 'split') { setSplit((cx - box.left) / box.width); return; }
      at.x = clamp((cx - box.left) / box.width);
      at.y = clamp((cy - box.top - (lift || 0)) / box.height);
      later();
    }

    /* ---- mouse and pen: nothing moves until you press. The bar is taken by its line or handle and dragged;
       the lens goes where you click and can be dragged from there ---- */
    var GRIP = 30;                                         // pixels either side of the bar that count as the bar
    var dragging = false, held = 0;                        // held: where on the grip it was taken, so it does not jump
    function fromBar(cx) { var box = stage.getBoundingClientRect(); return cx - box.left - split * box.width; }
    stage.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'touch' || ev.button) return;
      held = mode === 'split' ? fromBar(ev.clientX) : 0;
      if (Math.abs(held) > GRIP) return;
      ev.preventDefault();
      dragging = true; sweeping = false;
      stage.classList.add('dragging');
      stage.setPointerCapture(ev.pointerId);
      if (mode === 'lens') point(ev.clientX, ev.clientY);
    });
    stage.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch') return;
      if (dragging) { point(ev.clientX - held, ev.clientY); return; }
      stage.classList.toggle('can-grab', mode === 'split' && Math.abs(fromBar(ev.clientX)) <= GRIP);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
      stage.addEventListener(n, function () { dragging = false; stage.classList.remove('dragging'); });
    });

    /* ---- touch: the bar is taken by its line or handle; the lens goes where you tap, press (or drag sideways)
       to carry it. A swipe up or down always scrolls the page ---- */
    var touch = null;
    function drop() { if (touch) { clearTimeout(touch.timer); touch = null; } }
    function take() {
      if (!touch || touch.held) return;
      clearTimeout(touch.timer);
      touch.held = true;
      point(touch.x - touch.grip, touch.y, mode === 'lens' ? r * .8 : 0);
    }
    stage.addEventListener('touchstart', function (ev) {
      drop();
      if (ev.touches.length !== 1) return;
      var t = ev.touches[0], grip = mode === 'split' ? fromBar(t.clientX) : 0;
      if (Math.abs(grip) > GRIP + 6) return;                  // a finger is wider than a mouse pointer
      sweeping = false;
      touch = { x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, grip: grip, held: false, timer: setTimeout(take, HOLD) };
    }, { passive: true });
    stage.addEventListener('touchmove', function (ev) {
      if (!touch) return;
      if (ev.touches.length !== 1) { drop(); return; }
      var t = ev.touches[0], dx = t.clientX - touch.x0, dy = t.clientY - touch.y0;
      touch.x = t.clientX; touch.y = t.clientY;
      if (!touch.held) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) take();
        else if (Math.abs(dy) > 8) { drop(); return; }        // the page is being scrolled
        else return;
      }
      if (!ev.cancelable) { drop(); return; }
      ev.preventDefault();
      point(t.clientX - touch.grip, t.clientY, mode === 'lens' ? r * .8 : 0);
    }, { passive: false });
    stage.addEventListener('touchend', function (ev) {
      if (!touch) return;
      if (!touch.held && mode === 'lens') point(touch.x, touch.y);
      if (ev.cancelable) ev.preventDefault();                // no imitation mouse events after
      drop();
    });
    stage.addEventListener('touchcancel', drop);
    stage.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    /* ---- keys ---- */
    stage.addEventListener('keydown', function (ev) {
      if (mode !== 'lens') return;
      var step = ev.shiftKey ? .08 : .02;
      var move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
      if (!move) return;
      ev.preventDefault();
      at.x = clamp(at.x + move[0]); at.y = clamp(at.y + move[1]);
      later();
    });
    range.addEventListener('input', function () { sweeping = false; setSplit(range.value / 100); });

    buttons.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-set')); }); });
    function motion() { modes.hidden = calm.matches; setMode(calm.matches ? 'split' : mode || 'split'); }
    if (calm.addEventListener) calm.addEventListener('change', motion);

    if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener('resize', size);
    size();
    setSplit(.5);
    motion();
    root.classList.add('is-ready');

    /* once, when it first comes into view: the bar travels from the drawing to the middle */
    if (window.IntersectionObserver && !calm.matches) {
      setSplit(.86);
      new IntersectionObserver(function (es, o) {
        if (!es[0].isIntersecting) return;
        o.disconnect();
        var t0 = null; sweeping = true;
        requestAnimationFrame(function step(now) {
          if (!sweeping) return;
          if (t0 === null) t0 = now;
          var k = Math.min(1, (now - t0) / 1500);
          setSplit(.86 - .36 * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step); else sweeping = false;
        });
      }, { threshold: .5 }).observe(stage);
    }
  }

  var maskable = window.CSS && CSS.supports &&
    (CSS.supports('mask-image', 'linear-gradient(#000,#000)') || CSS.supports('-webkit-mask-image', 'linear-gradient(#000,#000)'));
  Array.prototype.forEach.call(document.querySelectorAll('[data-lens]'), function (el) {
    mount(el);
    if (!maskable) { el.querySelector('[data-set="split"]').click(); el.querySelector('.lens-modes').hidden = true; }
  });
})();
