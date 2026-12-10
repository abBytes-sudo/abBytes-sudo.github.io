/* The interactive meeting room, loaded only when the visitor gets near it. Until then, and if
   anything fails, the still picture shows and nothing else is fetched.
   Files are looked for beside this script; data-base on the section overrides that. */
(function () {
  'use strict';
  var me = document.currentScript, root = document.getElementById('meeting-room');
  if (!root || !me) return;
  root.classList.add('mr-js');
  var base = root.getAttribute('data-base');
  if (base === null) base = me.src.replace(/[^\/]*$/, '');
  /* this script's own ?v= (the build makes it from every file of the room) goes on each of them, so none is stale */
  var query = (me.src.match(/\?.*$/) || [''])[0];
  var started = false;
  function fail(why) {
    root.classList.add('mr-failed');
    root.classList.remove('mr-live', 'mr-ready');
    if (window.console) console.warn('meeting room: ' + why);
  }
  if (!window.WebGL2RenderingContext || !window.IntersectionObserver || !window.createImageBitmap) { fail('this browser cannot draw it'); return; }
  function load(name) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = base + name + query;
      s.onload = ok;
      s.onerror = function () { no(new Error(name + ' did not load')); };
      document.head.appendChild(s);
    });
  }
  function start() {
    if (started) return;
    started = true;
    load('meeting-room-geo.js')
      .then(function () { return load('meeting-room-light.js'); })
      .then(function () { return load('meeting-room-walk.js'); })
      .then(function () { return load('meeting-room-view.js'); })
      .then(function () { window.MeetingView(root, base, query); })
      .catch(function (e) { fail(e.message); });
  }
  var near = new IntersectionObserver(function (hits) {
    if (hits.some(function (h) { return h.isIntersecting; })) { near.disconnect(); start(); }
  }, { rootMargin: '250px 0px' });
  near.observe(root.querySelector('.mr-view'));
})();
