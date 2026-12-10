/* Embed mode, set before the page paints: #living&embed=1 (or #bedroom, #study) shows only that room's 3D view with its
   own controls, filling the frame, for use in an iframe of any size. Without embed=1 the page is the normal page. */
(function () {
  'use strict';
  var parts = location.hash.replace(/^#/, '').split('&');
  if (parts.indexOf('embed=1') < 0) return;
  var room = ['living', 'bedroom', 'study'].indexOf(parts[0]) >= 0 ? parts[0] : 'living';
  var html = document.documentElement;
  html.classList.add('embed');
  html.setAttribute('data-embed', room);
})();
