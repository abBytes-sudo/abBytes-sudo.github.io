/* Embed mode: with embed=1 in the address (#room=bedroom&look=jaipur&embed=1) the page shows only the 3D view,
   edge to edge, for use in a frame, in the one look the address names; with looks=1 as well, the room's looks
   sit in a row of chips over the view. This runs before the page is drawn so nothing else flashes up first. */
(function () {
  'use strict';
  var h = location.hash;
  if (/(^#|&)embed=1(&|$)/.test(h)) {
    document.documentElement.setAttribute('data-embed', '');
    /* looks=1 as well: a row of look chips over the view */
    if (/(^#|&)looks=1(&|$)/.test(h)) document.documentElement.setAttribute('data-looks', '');
  }
})();
