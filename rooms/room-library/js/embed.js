/* Embed mode: with embed=1 in the address (#room=pooja&look=teak&embed=1) the page shows only the 3D view
   and its own controls, Day and Night included, edge to edge, for a frame of any size. This runs before
   the page is drawn so nothing else flashes up first. */
(function () {
  'use strict';
  if (/(^#|&)embed=1(&|$)/.test(location.hash)) document.documentElement.setAttribute('data-embed', '');
})();
