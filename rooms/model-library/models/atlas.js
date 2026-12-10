/* Where each picture sits on atlas.webp (2048 x 2048), in pixels: x, y, width, height. Read by the rooms (both in the
   browser and in the bake) and by tools/textures.js, which draws them. All the pictures are our own. */
(function (host) {
  'use strict';
  var SIZE = [2048, 2048];
  var R = {
    rugL: [0, 0, 640, 480],        // living rug: wool, a soft border and a faint grid
    relief: [640, 0, 320, 448],    // the plaster relief over the sofa
    ink: [960, 0, 192, 256],       // a brushed-ink study, hung as a pair over the console
    fields: [1152, 0, 448, 320],   // the colour-field painting over the sideboard
    hills: [1600, 0, 384, 512],    // the bedroom's large landscape
    rugB: [0, 512, 640, 512],      // the bedroom rug
    bench: [640, 512, 512, 192],   // the bench cushion: sage and oat weave
    botA: [1152, 512, 192, 192],
    botB: [1344, 512, 192, 192],
    botC: [1536, 512, 192, 192],
    arcs: [1728, 512, 224, 416],   // the study's lit artwork of stacked arcs
    linen: [0, 1024, 384, 256],    // the bedroom curtain: oat linen with a fine stripe
    kitchen: [640, 704, 512, 320], // the kitchen seen through its opening
    corridor: [1152, 704, 448, 320],
    rugS: [384, 1024, 256, 256],   // the study rug
    rugD: [640, 1024, 320, 256],   // the dining rug
    /* the living room's other themes */
    rugJ: [0, 1280, 512, 384],     // japandi: woven jute with a dark bound edge
    enso: [512, 1280, 384, 384],   // japandi: one brushed ink circle
    rugC: [896, 1280, 576, 512],   // classic: a bordered rug with a medallion
    rugCD: [1472, 1280, 384, 288], // classic: the plainer bordered dining rug
    botD: [1856, 1280, 192, 192],  // classic: the fourth print of the gallery
    rugR: [0, 1664, 384, 384],     // deco: round, in concentric bands (drawn square)
    fan: [384, 1664, 256, 384],    // deco: a fan of rays
    /* the bedroom's other themes (japandi reuses rugJ and enso, deco rugR and fan) */
    abstractW: [640, 1664, 256, 384],  // walnut: a large abstract in rust, oatmeal and umber
    rugW: [1472, 1568, 576, 480],      // walnut: a quiet wool rug with a wide tonal border
    /* the living room, after the design review */
    rugP: [896, 1792, 576, 256],       // classic: a faded traditional rug, a small all-over repeat inside a border (drawn 100 in by 88 in)
    rugRP: [960, 1024, 256, 256]       // deco, plum colour: the round rug in plum, ivory and brass
  };
  /* (s, t) over a surface, s left to right and t bottom to top, to atlas uv; a little in from the edges */
  function uv(name) {
    var r = R[name], u0 = (r[0] + 1.5) / SIZE[0], u1 = (r[0] + r[2] - 1.5) / SIZE[0], v0 = (r[1] + 1.5) / SIZE[1], v1 = (r[1] + r[3] - 1.5) / SIZE[1];
    return function (s, t) { return [u0 + (u1 - u0) * s, v1 - (v1 - v0) * t]; };
  }
  var api = { SIZE: SIZE, R: R, uv: uv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else host.LibAtlas = api;
})(this);
