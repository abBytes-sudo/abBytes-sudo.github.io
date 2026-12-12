/* The controls: which room, its whole-room looks, then one row of swatches per part. The living
   room and the bedroom share seven looks and their parts; the kitchen has four looks and parts of
   its own, and a day and a night. Colours are written as sRGB hex and turned into the linear albedo
   the 3D view works in; the swatch dots show the hex. The choice lives in the address
   (#room=bedroom&look=walnut&walls=sage, #room=kitchen&look=sage-oak&light=night), so a look can be
   shared or reloaded. It talks to js/view.js through root.setLook(look). */
(function () {
  'use strict';

  function lin(hex) {
    var v = parseInt(hex.slice(1), 16);
    return [v >> 16 & 255, v >> 8 & 255, v & 255].map(function (c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
  }
  function srgbHex(c) {
    return '#' + c.map(function (v) { v = Math.max(0, Math.min(1, v)); v = v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055; return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join('');
  }

  /* ---------- the rooms ---------- */
  var ROOMS = [{ id: 'living', name: 'Living room', set: 'home' }, { id: 'bedroom', name: 'Bedroom', set: 'home' }, { id: 'kitchen', name: 'Kitchen', set: 'kitchen', tab: 'kitchen', layout: 'Island with breakfast table' },
    { id: 'kitchen-parallel', name: 'Kitchen', set: 'kitchen', tab: 'kitchen', layout: 'Parallel with utility' },
    { id: 'kitchen-l', name: 'Kitchen', set: 'kitchen', tab: 'kitchen', layout: 'L-shaped with breakfast counter' },
    { id: 'kitchen-island', name: 'Kitchen', set: 'kitchen', tab: 'kitchen', layout: 'Island with wet kitchen' }];

  /* ---------- the parts, and what each can be ----------
     An option: [id, name, dot (hex, or a list of hexes for a split dot), what it sets]. */
  var LIGHTS = {
    warm: { shade: [1.25, .95, .55], bulb: [30, 21, 10], glass: [2.4, 1.85, 1.1], cove: [6.2, 4.4, 2.2], downlight: [22, 17, 10.5], tint: [1.035, 1, .94] },
    neutral: { shade: [1.2, 1.0, .7], bulb: [28, 22, 14], glass: [2.3, 1.95, 1.35], cove: [5.9, 4.7, 2.9], downlight: [21, 17.5, 12.5], tint: [1, 1, 1] },
    white: { shade: [1.12, 1.04, .86], bulb: [26, 23, 18], glass: [2.2, 2.05, 1.7], cove: [5.6, 5.0, 3.8], downlight: [20, 18.5, 15.5], tint: [.965, .99, 1.035] }
  };
  var PARTS = [
    { id: 'walls', name: 'Walls', note: { living: 'Paint on the plain walls', bedroom: 'Paint on the plain walls' }, opts: [
      ['ivory', 'Ivory', '#e6dfd2', { paint: '#e6dfd2' }],
      ['white', 'Soft white', '#eeebe4', { paint: '#eeebe4' }],
      ['greige', 'Greige', '#cbc2b4', { paint: '#cbc2b4' }],
      ['sand', 'Warm sand', '#d8c4a3', { paint: '#d8c4a3' }],
      ['sage', 'Sage', '#a9b09a', { paint: '#a9b09a' }],
      ['teal', 'Peacock teal', '#2f5b5d', { paint: '#2f5b5d' }],
      ['charcoal', 'Charcoal', '#3b3a37', { paint: '#3b3a37' }]
    ] },
    { id: 'feature', name: 'Feature wall', note: { living: 'Slatted panels round the stone slab', bedroom: 'Panelling behind the bed and slats on the screen wall' }, opts: [
      ['walnut', 'Walnut', '#56422f', { feature: '#56422f', featureGrain: 1 }],
      ['oak', 'Light oak', '#b38c62', { feature: '#b38c62', featureGrain: 1 }],
      ['ash', 'Pale oak', '#c9b494', { feature: '#c9b494', featureGrain: 1 }],
      ['ivory', 'Painted ivory', '#e2dbcc', { feature: '#e2dbcc', featureGrain: 0 }],
      ['greige', 'Painted greige', '#bbb1a1', { feature: '#bbb1a1', featureGrain: 0 }],
      ['terracotta', 'Terracotta', '#a6644b', { feature: '#a6644b', featureGrain: 0 }],
      ['peacock', 'Peacock', '#2c5557', { feature: '#2c5557', featureGrain: 0 }],
      ['black', 'Black-stained oak', '#332d29', { feature: '#332d29', featureGrain: .8 }]
    ] },
    { id: 'upholstery', name: 'Upholstery', note: { living: 'The sofa and both chairs', bedroom: 'Headboard, bed sides and bench' }, opts: [
      ['oatmeal', 'Oatmeal weave', '#cbbea7', { sofa: '#cbbea7', sheen: .35, gloss: 0 }],
      ['ivory', 'Ivory boucle', '#e4ddcf', { sofa: '#e4ddcf', sheen: .3, gloss: 0 }],
      ['camel', 'Camel', '#b2885a', { sofa: '#b2885a', sheen: .8, gloss: 0 }],
      ['cognac', 'Cognac leather', '#8c5130', { sofa: '#8c5130', sheen: .25, gloss: .75 }],
      ['chocolate', 'Chocolate', '#4b3327', { sofa: '#4b3327', sheen: .9, gloss: 0 }],
      ['emerald', 'Emerald velvet', '#1f5b46', { sofa: '#1f5b46', sheen: 2.1, gloss: 0 }],
      ['peacock', 'Peacock velvet', '#27504f', { sofa: '#27504f', sheen: 1.9, gloss: 0 }],
      ['oxblood', 'Oxblood velvet', '#6b2128', { sofa: '#6b2128', sheen: 2.1, gloss: 0 }],
      ['charcoal', 'Charcoal', '#41403d', { sofa: '#41403d', sheen: .6, gloss: 0 }]
    ] },
    { id: 'accent', name: 'Cushions and throw', note: { living: 'The scatter cushions', bedroom: 'Cushions and the throw at the foot' }, opts: [
      ['rust', 'Rust', '#a5502d', { accent: '#a5502d' }],
      ['camel', 'Camel', '#a87d50', { accent: '#a87d50' }],
      ['mustard', 'Mustard', '#c49a3b', { accent: '#c49a3b' }],
      ['rani', 'Rani pink', '#b0476b', { accent: '#b0476b' }],
      ['teal', 'Teal', '#2d6564', { accent: '#2d6564' }],
      ['olive', 'Olive', '#6f6c3d', { accent: '#6f6c3d' }],
      ['blush', 'Blush', '#d1a394', { accent: '#d1a394' }],
      ['ivory', 'Ivory', '#e8e1d2', { accent: '#e8e1d2' }],
      ['charcoal', 'Charcoal', '#3b3936', { accent: '#3b3936' }]
    ] },
    { id: 'wood', name: 'Woodwork', note: { living: 'Media console, consoles, door and plinths', bedroom: 'Bed frame, side tables, console, door and wardrobe' }, opts: [
      ['walnut', 'Walnut', '#52402f', { wood: '#52402f', woodGrain: 1 }],
      ['oak', 'Oak', '#b48d5f', { wood: '#b48d5f', woodGrain: 1 }],
      ['teak', 'Teak', '#86643f', { wood: '#86643f', woodGrain: 1 }],
      ['ash', 'Pale ash', '#cdbb9b', { wood: '#cdbb9b', woodGrain: .8 }],
      ['white', 'White lacquer', '#e7e2d7', { wood: '#e7e2d7', woodGrain: 0 }],
      ['ebony', 'Ebony', '#342d29', { wood: '#342d29', woodGrain: .6 }]
    ] },
    { id: 'metal', name: 'Metal finish', note: { living: 'Brass lines, frames, lights and legs', bedroom: 'Handles, frames, lamps and legs' }, opts: [
      ['brass', 'Brushed brass', '#c4a25e', { metal: [.54, .43, .21], rough: 1.5 }],
      ['gold', 'Antique gold', '#b08844', { metal: [.47, .30, .12], rough: 1.1 }],
      ['bronze', 'Dark bronze', '#6e5238', { metal: [.22, .15, .09], rough: 1.8 }],
      ['copper', 'Copper', '#b47456', { metal: [.55, .27, .16], rough: 1.4 }],
      ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }],
      ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }]
    ] },
    { id: 'stone', name: 'Stone', note: { living: 'The slab behind the screen and the table tops', bedroom: 'Side table and console tops' }, opts: [
      ['statuario', 'White marble', ['#e9e7e2', '#8e8b86'], { stone: '#e9e7e2', vein: '#8e8b86' }],
      ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }],
      ['grey', 'Grey stone', ['#a19d96', '#6e6a64'], { stone: '#a19d96', vein: '#6e6a64' }],
      ['verde', 'Green marble', ['#25392f', '#b8c3b2'], { stone: '#25392f', vein: '#b8c3b2' }],
      ['rosso', 'Red marble', ['#6c3129', '#c9a690'], { stone: '#6c3129', vein: '#c9a690' }],
      ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }]
    ] },
    { id: 'floor', name: 'Floor', note: { living: 'Stone slabs, planks or tiles', bedroom: 'Stone slabs, planks or tiles' }, opts: [
      ['marble', 'White marble', ['#e4e0d8', '#9a958c'], { floor: '#e4e0d8', floorB: '#9a958c', floorKind: 0 }],
      ['beige', 'Beige marble', ['#d8cab1', '#a68f6c'], { floor: '#d8cab1', floorB: '#a68f6c', floorKind: 0 }],
      ['oak', 'Oak planks', ['#b2946e', '#7f6346'], { floor: '#b2946e', floorB: '#7f6346', floorKind: 1 }],
      ['pale', 'Pale oak planks', ['#d3c09f', '#a8916f'], { floor: '#d3c09f', floorB: '#a8916f', floorKind: 1 }],
      ['walnut', 'Walnut planks', ['#6b4b33', '#3f2b1d'], { floor: '#6b4b33', floorB: '#3f2b1d', floorKind: 1 }],
      ['limestone', 'Limestone tiles', ['#cec5b5', '#a79c8a'], { floor: '#cec5b5', floorB: '#a79c8a', floorKind: 2 }],
      ['terrazzo', 'Grey terrazzo', ['#aaa79f', '#6b6862'], { floor: '#aaa79f', floorB: '#6b6862', floorKind: 2 }],
      ['nero', 'Black marble', ['#2b2a29', '#b6b2aa'], { floor: '#2b2a29', floorB: '#b6b2aa', floorKind: 0 }]
    ] },
    { id: 'rug', name: 'Rug', note: { living: 'Pattern and colours', bedroom: 'Pattern and colours' }, opts: [
      ['ivory', 'Ivory, bordered', ['#e0d8c9', '#b7a589'], { rug: ['#e0d8c9', '#b7a589', '#8a7961', 0] }],
      ['peacock', 'Ivory, peacock border', ['#e3dccb', '#2c5557', '#b08844'], { rug: ['#e3dccb', '#2c5557', '#b08844', 0] }],
      ['classic', 'Classic red', ['#7b2b25', '#3a2a22', '#d8c29a'], { rug: ['#7b2b25', '#3a2a22', '#d8c29a', 1] }],
      ['indigo', 'Indigo classic', ['#25314f', '#a45b36', '#d8c8a6'], { rug: ['#25314f', '#a45b36', '#d8c8a6', 1] }],
      ['saffron', 'Saffron medallion', ['#c48a2d', '#2d4f63', '#e7d7b3'], { rug: ['#c48a2d', '#2d4f63', '#e7d7b3', 1] }],
      ['jute', 'Jute lattice', ['#c6af89', '#6f5b41'], { rug: ['#c6af89', '#6f5b41', '#b39971', 2] }],
      ['abstract', 'Soft abstract', ['#cec4b3', '#8b6e54', '#3f3b37'], { rug: ['#cec4b3', '#8b6e54', '#3f3b37', 3] }],
      ['stripe', 'Charcoal stripe', ['#4a4744', '#a89980'], { rug: ['#4a4744', '#2c2a28', '#a89980', 4] }]
    ] },
    { id: 'curtains', name: 'Curtains', note: { living: 'The pair at the window', bedroom: 'The pair at the window' }, opts: [
      ['linen', 'Natural linen', '#d7ccb8', { drape: '#d7ccb8' }],
      ['ivory', 'Ivory', '#ebe5d8', { drape: '#ebe5d8' }],
      ['taupe', 'Taupe', '#9f917f', { drape: '#9f917f' }],
      ['ochre', 'Ochre', '#b8873b', { drape: '#b8873b' }],
      ['rose', 'Dusty rose', '#bf998b', { drape: '#bf998b' }],
      ['emerald', 'Emerald', '#204d3d', { drape: '#204d3d' }],
      ['charcoal', 'Charcoal', '#45433f', { drape: '#45433f' }]
    ] },
    { id: 'light', name: 'Lamp light', note: { living: 'The colour of the lamps and hidden strips', bedroom: 'The colour of the lamps and hidden strips' }, opts: [
      ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
      ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
      ['white', 'Soft white', '#f1e8d8', { light: 'white' }]
    ] }
  ];

  /* ---------- the looks ----------
     `set`: one option per part. `extra`: what a look sets that has no swatch row of its own;
     `mix` is how much daylight and how much lamp light the look is shown in. */
  var LOOKS = [
    { id: 'marble-brass', name: 'Warm marble & brass', line: 'Ivory, white marble, camel and brushed brass',
      set: { walls: 'ivory', feature: 'ivory', upholstery: 'camel', accent: 'camel', wood: 'oak', metal: 'brass', stone: 'statuario', floor: 'marble', rug: 'ivory', curtains: 'ivory', light: 'warm' },
      extra: { trim: '#efebe3', linen: '#f1ece2', pot: '#e7e1d5', ceramic: '#efe9dd', joinery: '#cfc6b6', art: ['#e9dcc4', '#b98f52', '#3a332b'], exposure: .98, plaster: 0.2, mix: [1, 1], upFloor: [6, '#e7e2d9', '#a1978a'] } },
    { id: 'walnut', name: 'Walnut modern', line: 'Walnut slats, greige, oatmeal and a rust accent',
      set: { walls: 'greige', feature: 'walnut', upholstery: 'oatmeal', accent: 'rust', wood: 'walnut', metal: 'bronze', stone: 'statuario', floor: 'oak', rug: 'abstract', curtains: 'linen', light: 'warm' },
      extra: { trim: '#e6e1d8', linen: '#ece6db', pot: '#3a3632', ceramic: '#d9d0c1', art: ['#d9c8ae', '#8a5634', '#2f2a26'], exposure: 1.02, dayExp: 1.2, plaster: 0.25, mix: [.9, 1.12], upFloor: [3, '#a88d6e', '#6c5842'] } },
    { id: 'ivory-classic', name: 'Ivory classic', line: 'Ivory walls and joinery, oxblood velvet, walnut, antique gold',
      set: { walls: 'white', feature: 'ivory', upholstery: 'oxblood', accent: 'ivory', wood: 'walnut', metal: 'gold', stone: 'statuario', floor: 'beige', rug: 'classic', curtains: 'ivory', light: 'warm' },
      extra: { trim: '#f1ede5', linen: '#f0ebe1', pot: '#e9e2d4', ceramic: '#ece5d6', joinery: '#e9e3d6', art: ['#e4d8bf', '#6a2a26', '#8a6a3c'], exposure: .98, plaster: 0.15, mix: [1.05, 1], upFloor: [6, '#ddcfb6', '#a68d69'] } },
    { id: 'jaipur', name: 'Jaipur jewel', line: 'Peacock panels and velvet, warm ivory, antique gold, one rani pink accent',
      set: { walls: 'ivory', feature: 'peacock', upholstery: 'peacock', accent: 'rani', wood: 'walnut', metal: 'gold', stone: 'statuario', floor: 'beige', rug: 'peacock', curtains: 'ivory', light: 'warm' },
      extra: { trim: '#efe8da', linen: '#f1ebdf', pot: '#e7dfd0', ceramic: '#efe6d4', joinery: '#e6dfd2', art: ['#ece2cc', '#2c5557', '#b0476b'], exposure: 1.0, plaster: 0.45, mix: [.85, 1.2], upFloor: [6, '#e4d8c0', '#ad9068'] } },
    { id: 'japandi', name: 'Soft Japandi', line: 'Pale ash, oatmeal, olive, jute and matt black',
      set: { walls: 'white', feature: 'ash', upholstery: 'oatmeal', accent: 'olive', wood: 'ash', metal: 'black', stone: 'travertine', floor: 'pale', rug: 'jute', curtains: 'linen', light: 'neutral' },
      extra: { trim: '#f0ede6', linen: '#ede8de', pot: '#d8cfc0', ceramic: '#cfc4b2', art: ['#e7e1d4', '#a5a089', '#2d2b28'], exposure: 1.0, plaster: 0.7, mix: [1.3, .75], upFloor: [3, '#cfc2aa', '#a0917a'] } },
    { id: 'monochrome', name: 'Monochrome luxe', line: 'Charcoal walls, ivory, black marble and one line of gold',
      set: { walls: 'charcoal', feature: 'black', upholstery: 'ivory', accent: 'charcoal', wood: 'ebony', metal: 'gold', stone: 'nero', floor: 'marble', rug: 'stripe', curtains: 'ivory', light: 'neutral' },
      extra: { trim: '#d9d5cd', linen: '#ece8e0', pot: '#2a2927', ceramic: '#e4dfd5', joinery: '#dcd8d0', art: ['#d6d0c5', '#8f8a82', '#2a2927'], exposure: 1.1, dayExp: 1.18, plaster: 0.2, mix: [.9, 1.25], upFloor: [6, '#e3e0db', '#7d7a74'] } },
    { id: 'terracotta', name: 'Terracotta & sand', line: 'Sand walls, terracotta panels, oatmeal, oak and copper',
      set: { walls: 'sand', feature: 'terracotta', upholstery: 'oatmeal', accent: 'rust', wood: 'oak', metal: 'copper', stone: 'travertine', floor: 'limestone', rug: 'ivory', curtains: 'linen', light: 'warm' },
      extra: { trim: '#efe7da', linen: '#efe7da', pot: '#a05d3e', ceramic: '#e2d4bd', art: ['#e8cfa8', '#a5502d', '#4a3a2c'], exposure: 1.03, plaster: 1, mix: [1.18, 1.05], upFloor: [4, '#d4c0a0', '#9e8666'] } }
  ];

  /* ---------- the kitchen: its own parts and four looks ----------
     Cabinet finishes are shared by the three cabinet rows. A look's base is its joinery, one or two
     supporting tones round it, and a single accent, which is never a joinery colour. */
  var FINISH = [
    ['walnut', 'Walnut', '#5b4636', { cab: '#5b4636', grain: 1, gloss: .24 }],
    ['oak', 'Natural oak', '#bca482', { cab: '#bca482', grain: 1, gloss: .1 }],
    ['ash', 'Pale ash', '#c4b9a5', { cab: '#c4b9a5', grain: .9, gloss: .1 }],
    ['smoked', 'Smoked oak', '#4b3a2c', { cab: '#4b3a2c', grain: .9, gloss: .12 }],
    ['graphite', 'Matt graphite', '#3b3b3a', { cab: '#3b3b3a', grain: 0, gloss: .16 }],
    ['ivory', 'Ivory lacquer', '#e6dfd2', { cab: '#e6dfd2', grain: 0, gloss: .5 }],
    ['white', 'Warm white', '#eeebe4', { cab: '#eeebe4', grain: 0, gloss: .55 }],
    ['greige', 'Greige', '#b9ae9c', { cab: '#b9ae9c', grain: 0, gloss: .25 }],
    ['sage', 'Sage', '#8d9a83', { cab: '#8d9a83', grain: 0, gloss: .2 }],
    ['charcoal', 'Charcoal oak', '#43423f', { cab: '#43423f', grain: .55, gloss: .28 }],
    ['black', 'Matt black', '#262523', { cab: '#262523', grain: 0, gloss: .1 }]
  ];
  var KPARTS = [
    { id: 'base', name: 'Base units and island', note: { kitchen: 'Drawers along the wall, the island and its fluted back', 'kitchen-parallel': 'Both runs and the utility', 'kitchen-l': 'Both arms of the L and the breakfast counter', 'kitchen-island': 'The runs, the wet kitchen and the island' }, opts: FINISH, slot: 0 },
    { id: 'wall', name: 'Wall cabinets', note: { kitchen: 'The pair beside the window', _: 'Wall cabinets and the loft over them' }, opts: FINISH, slot: 1 },
    { id: 'tall', name: 'Tall units', note: { kitchen: 'Pantry, ovens, fridge and the lit cabinet', _: 'Oven and microwave tower, fridge recess, pantry and the lit crockery unit' }, opts: FINISH, slot: 2 },
    { id: 'top', name: 'Worktop', note: { kitchen: 'The run and the island, down both ends', _: 'Every counter' }, opts: [
      ['calacatta', 'Calacatta marble', ['#ebe8e2', '#8f8a82'], { stone: '#ebe8e2', vein: '#8f8a82' }],
      ['quartzite', 'Warm quartzite', ['#e2d6c2', '#b39470'], { stone: '#e2d6c2', vein: '#b39470' }],
      ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }],
      ['limestone', 'Honed limestone', ['#cfc6b6', '#a3978a'], { stone: '#cfc6b6', vein: '#a3978a' }],
      ['grey', 'Grey quartzite', ['#a19d96', '#6e6a64'], { stone: '#a19d96', vein: '#6e6a64' }],
      ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }]
    ] },
    { id: 'splash', name: 'Backsplash', note: { kitchen: 'Full height round the hob, and up the hood', _: 'The dado between the counter and the wall cabinets' }, opts: [
      ['match', 'Same stone as the worktop', ['#dcd8d0', '#8f8a82'], { splashKind: 0 }],
      ['ivory', 'Ivory tile', '#e7dfcf', { splash: '#e7dfcf', splashKind: 1 }],
      ['white', 'White tile', '#efede8', { splash: '#efede8', splashKind: 1 }],
      ['sage', 'Sage tile', '#9aa58d', { splash: '#9aa58d', splashKind: 1 }],
      ['clay', 'Clay tile', '#b97a58', { splash: '#b97a58', splashKind: 1 }],
      ['charcoal', 'Charcoal tile', '#3a3936', { splash: '#3a3936', splashKind: 1 }]
    ] },
    { id: 'hardware', name: 'Hardware', note: { kitchen: 'Pulls, the tap, stool frames and trims', _: 'Pulls, taps and trims' }, opts: [
      ['brass', 'Brushed brass', '#c4a25e', { metal: [.54, .43, .21], rough: 1.5 }],
      ['gold', 'Antique brass', '#b08844', { metal: [.47, .30, .12], rough: 1.1 }],
      ['bronze', 'Dark bronze', '#6e5238', { metal: [.22, .15, .09], rough: 1.8 }],
      ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }],
      ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }]
    ] },
    { id: 'floor', name: 'Floor', note: 'Planks, stone or tiles', opts: [
      ['ash', 'Pale ash', ['#d3c7b2', '#a99b84'], { floor: '#d3c7b2', floorB: '#a99b84', floorKind: 1 }],
      ['pale', 'Pale oak', ['#cdb08a', '#9c7c57'], { floor: '#cdb08a', floorB: '#9c7c57', floorKind: 1 }],
      ['oak', 'Oak', ['#b38a5b', '#7d5735'], { floor: '#b38a5b', floorB: '#7d5735', floorKind: 1 }],
      ['smoked', 'Smoked oak', ['#5e4634', '#3a2a1f'], { floor: '#5e4634', floorB: '#3a2a1f', floorKind: 1 }],
      ['limestone', 'Limestone tiles', ['#cec5b5', '#a79c8a'], { floor: '#cec5b5', floorB: '#a79c8a', floorKind: 2 }],
      ['terrazzo', 'Grey terrazzo', ['#aaa79f', '#6b6862'], { floor: '#aaa79f', floorB: '#6b6862', floorKind: 2 }],
      ['marble', 'White marble', ['#e4e0d8', '#9a958c'], { floor: '#e4e0d8', floorB: '#9a958c', floorKind: 0 }],
      ['terracotta', 'Terracotta tiles', ['#b0704f', '#8a5038'], { floor: '#b0704f', floorB: '#8a5038', floorKind: 2 }]
    ] },
    { id: 'stools', name: 'Stools', only: ['kitchen', 'kitchen-l', 'kitchen-island'], note: { kitchen: 'Seat and back of the three stools', 'kitchen-l': 'The three at the breakfast counter', 'kitchen-island': 'The four at the island' }, opts: [
      ['boucle', 'Ivory boucle', '#e4ddcf', { sofa: '#e4ddcf', sheen: .3, gloss: 0 }],
      ['oatmeal', 'Oatmeal', '#cbbea7', { sofa: '#cbbea7', sheen: .35, gloss: 0 }],
      ['camel', 'Camel leather', '#a87a4c', { sofa: '#a87a4c', sheen: .25, gloss: .7 }],
      ['cognac', 'Cognac leather', '#8c5130', { sofa: '#8c5130', sheen: .25, gloss: .75 }],
      ['rust', 'Rust leather', '#9b4a2a', { sofa: '#9b4a2a', sheen: .25, gloss: .7 }],
      ['ink', 'Ink velvet', '#283147', { sofa: '#283147', sheen: 1.9, gloss: 0 }],
      ['olive', 'Olive velvet', '#5d5f36', { sofa: '#5d5f36', sheen: 1.9, gloss: 0 }],
      ['charcoal', 'Charcoal', '#41403d', { sofa: '#41403d', sheen: .6, gloss: 0 }]
    ] },
    { id: 'pendants', name: 'Pendants', only: ['kitchen', 'kitchen-l', 'kitchen-island'], note: { kitchen: 'The three over the island', 'kitchen-l': 'The three over the breakfast counter', 'kitchen-island': 'The three over the island' }, opts: [
      ['brass', 'Brushed brass', '#c4a25e', { pendant: [.54, .43, .21], pmetal: 1, prough: 1.6 }],
      ['bronze', 'Dark bronze', '#6e5238', { pendant: [.22, .15, .09], pmetal: 1, prough: 1.9 }],
      ['nickel', 'Polished nickel', '#c9c7c1', { pendant: [.58, .57, .54], pmetal: 1, prough: .9 }],
      ['black', 'Matt black', '#262626', { pendant: '#262626', pmetal: 0 }],
      ['white', 'Matt white', '#ece9e2', { pendant: '#ece9e2', pmetal: 0 }]
    ] }
  ];
  var KLOOKS = [
    { id: 'warm-wood', name: 'Warm wood & brass', line: 'Fluted walnut, long brass pulls, a clad hood, brass domes, a lit tray ceiling',
      set: { base: 'walnut', wall: 'ivory', tall: 'walnut', top: 'quartzite', splash: 'match', hardware: 'brass', floor: 'ash', stools: 'boucle', pendants: 'brass' },
      extra: { paint: '#e9e2d5', trim: '#efeae1', wood: '#8c7259', linen: '#efe9df', pot: '#b89a76', ceramic: '#efe8dc', accent: '#d8b03a', art: ['#e9dcc4', '#b98f52', '#3a332b'], exposure: 1.0, dayExp: 1.1, upFloor: [5, '#a88d6c', '#6e5843'] } },
    { id: 'black-stone', name: 'Charcoal & stone', line: 'Handleless charcoal oak, matt graphite tall units, honed black marble, leather sling stools',
      set: { base: 'charcoal', wall: 'charcoal', tall: 'graphite', top: 'nero', splash: 'match', hardware: 'bronze', floor: 'limestone', stools: 'cognac', pendants: 'black' },
      extra: { paint: '#d9d5cd', trim: '#e9e7e2', wood: '#5e4634', coveK: 2.2, linen: '#ebe6dc', pot: '#3a3632', ceramic: '#e3ded4', accent: '#d2ab3c', art: ['#d6d0c5', '#8c5130', '#2a2927'], exposure: 1.12, dayExp: 1.2, upFloor: [4, '#9a9388', '#5f5a52'] } },
    { id: 'white-marble', name: 'White & marble', line: 'Shaker doors and nickel knobs, a plaster canopy, a marble ledge, opal globes, a coffered ceiling',
      set: { base: 'white', wall: 'white', tall: 'white', top: 'calacatta', splash: 'match', hardware: 'nickel', floor: 'ash', stools: 'camel', pendants: 'nickel' },
      extra: { paint: '#f0ede7', trim: '#f4f1eb', wood: '#c4a47c', linen: '#f1ece2', pot: '#d9d2c6', ceramic: '#f1eee8', accent: '#d7b23c', art: ['#ece8e0', '#283147', '#a9a39a'], exposure: .97, dayExp: 1.08, upFloor: [4, '#c9b79c', '#93806a'] } },
    { id: 'sage-oak', name: 'Sage & earthy oak', line: 'Grooved sage doors, lit glass uppers, cane stools, rattan pendants, oak beams, zellige',
      set: { base: 'sage', wall: 'ash', tall: 'ash', top: 'limestone', splash: 'ivory', hardware: 'gold', floor: 'limestone', stools: 'oatmeal', pendants: 'white' },
      extra: { paint: '#e8e1d3', trim: '#eee8dc', wood: '#b9a283', linen: '#eee7da', pot: '#a8653f', ceramic: '#ebe4d6', accent: '#d4ad3a', art: ['#ebe2cf', '#9b4a2a', '#5f6b55'], exposure: 1.0, upFloor: [3, '#c4ae8e', '#8f7a5f'] } }
  ];
  /* the kitchen's light: how much of each baked layer by day, how far the lamps come up at night, the window */
  /* kitchens: by day a cool, bright window fill with the lamps well down; by night the lamps carry the room */
  /* the living room and bedroom: the same cool day and lamp-lit night (the lamps by night as bright as before) */
  var HLIGHT = { day: [1.15, .2], nightLamps: 7.5, nightExposure: 1.06, dayC: [.95, 1, 1.06], dayEmit: .4, dayGlow: .4 };
  var KLIGHT = { mix: [1.18, .16], nightLamps: 7.5, nightExposure: 1.12, daylight: [3.4, 3.45, 3.5], sheer: [.42, .42, .40], dayC: [.95, 1, 1.07], dayEmit: .4, dayGlow: .4 };

  var stage = document.querySelector('[data-cf-stage]');
  var panel = document.querySelector('[data-cf-controls]');
  var views = {};
  Array.prototype.forEach.call(document.querySelectorAll('[data-room-view]'), function (r) { views[r.getAttribute('data-room')] = r; });
  if (!stage || !panel || !views.living) return;

  /* a set: the looks and parts some rooms share, and the choice made in them */
  function makeSet(id, looks, parts, strip, view) {
    var X = { id: id, looks: looks, parts: parts, strip: strip, view: view, partOf: {}, optOf: {}, lookOf: {}, base: looks[0].id, choice: {} };
    parts.forEach(function (p) { X.partOf[p.id] = p; X.optOf[p.id] = {}; p.opts.forEach(function (o) { X.optOf[p.id][o[0]] = o; }); });
    looks.forEach(function (l) { X.lookOf[l.id] = l; });
    return X;
  }
  var SETS = {
    home: makeSet('home', LOOKS, PARTS, [['walls', 1.4], ['feature', 1], ['upholstery', 1.2], ['accent', .6], ['metal', .6], ['floor', 1]], homeView),
    kitchen: makeSet('kitchen', KLOOKS, KPARTS, [['base', 1.3], ['tall', .9], ['wall', .7], ['top', 1], ['hardware', .5], ['stools', .6], ['floor', 1]], kitchenView)
  };
  var roomOf = {};
  var night = false, embed = false, chips = false;
  ROOMS.forEach(function (r) { roomOf[r.id] = r; });
  var ROOMS_ON = ROOMS.filter(function (r) { return views[r.id]; });

  /* ---------- the choice ---------- */
  var room = 'living';
  function setOf(r) { return SETS[roomOf[r || room].set]; }
  function fromLook(X, id) { var l = X.lookOf[id] || X.looks[0], c = {}; for (var k in l.set) c[k] = l.set[k]; return c; }
  function matching(X) {
    for (var i = 0; i < X.looks.length; i++) {
      var s = X.looks[i].set, same = true;
      for (var k in s) if (X.choice[k] !== s[k]) { same = false; break; }
      if (same) return X.looks[i];
    }
    return null;
  }
  /* what the 3D view is given */
  function homeView(X) {
    var choice = X.choice, optOf = X.optOf, base = X.base, lookOf = X.lookOf;
    var matched = matching(X), x = (matched || lookOf[base]).extra;
    var T = HLIGHT, mx = x.mix || [1, 1];
    var out = { albedo: { trim: lin(x.trim), linen: lin(x.linen), pot: lin(x.pot), ceramic: lin(x.ceramic) }, emit: {}, rug: {}, grain: {}, sofa: {}, art: x.art.map(lin),
      exposure: x.exposure * (night ? T.nightExposure : x.dayExp || 1), mix: [mx[0] * T.day[0], mx[1] * T.day[1]], nightLamps: T.nightLamps, night: night ? 1 : 0, artKind: LOOKS.indexOf(matched || lookOf[base]), style: (matched || lookOf[base]).id, name: (matched || lookOf[base]).name };
    if (!night) { out.dayC = T.dayC; out.dayGlow = T.dayGlow; }
    out.grain.plaster = x.plaster || 0;
    /* the floor the finishing pipeline gives the look's own floor choice (js/view.js uses it only with that pipeline on) */
    var own = matched || lookOf[base];
    if (x.upFloor && choice.floor === own.set.floor) out.upFloor = { kind: x.upFloor[0], floor: lin(x.upFloor[1]), floorB: lin(x.upFloor[2]) };
    PARTS.forEach(function (p) {
      var v = optOf[p.id][choice[p.id]][3];
      for (var k in v) {
        var c = v[k];
        if (k === 'featureGrain') out.grain.feature = c;
        else if (k === 'woodGrain') out.grain.wood = c;
        else if (k === 'sheen') out.sofa.sheen = c;
        else if (k === 'gloss') out.sofa.gloss = c;
        else if (k === 'metal') out.metal = c;
        else if (k === 'rough') out.metalRough = c;
        else if (k === 'vein') out.vein = lin(c);
        else if (k === 'floorB') out.floorB = lin(c);
        else if (k === 'floorKind') out.floorKind = c;
        else if (k === 'rug') out.rug = { a: lin(c[0]), b: lin(c[1]), c: lin(c[2]), kind: c[3] };
        else if (k === 'light') { var L = LIGHTS[c]; ['shade', 'bulb', 'glass', 'cove', 'downlight'].forEach(function (m) { out.emit[m] = night ? L[m] : L[m].map(function (v) { return v * T.dayEmit; }); }); out.tint = night ? L.tint : [1, 1, 1]; }
        else out.albedo[k] = lin(c);
      }
    });
    /* the fitted wardrobe: the look's painted finish while the look's own wood is chosen, otherwise the chosen wood */
    var own = matched || lookOf[base];
    if (x.joinery && choice.wood === own.set.wood) { out.albedo.joinery = lin(x.joinery); out.grain.joinery = 0; }
    else { out.albedo.joinery = out.albedo.wood; out.grain.joinery = out.grain.wood; }
    /* a dark room with dark walls reads too dim under light baked for pale ones: lift it a little */
    var wall = out.albedo.paint, lum = .2126 * wall[0] + .7152 * wall[1] + .0722 * wall[2];
    if (lum < .1) out.exposure *= 1 + (.1 - lum) * 1.2;
    return out;
  }
  function kitchenView(X) {
    var own = matching(X) || X.lookOf[X.base], x = own.extra, T = KLIGHT, L = LIGHTS.warm;
    var out = { albedo: {}, emit: { daylight: T.daylight, sheer: T.sheer }, rug: {}, grain: { wood: 1 }, sofa: {}, art: x.art.map(lin), exposure: x.exposure * (night ? T.nightExposure : x.dayExp || 1), mix: T.mix, nightLamps: T.nightLamps, night: night ? 1 : 0,
      cab: { grain: [0, 0, 0], gloss: [.2, .2, .2], splash: 0 }, style: own.id, name: own.name };
    ['paint', 'trim', 'wood', 'linen', 'pot', 'ceramic', 'accent'].forEach(function (k) { out.albedo[k] = lin(x[k]); });
    ['shade', 'bulb', 'glass', 'cove', 'downlight'].forEach(function (m) { out.emit[m] = night ? L[m] : L[m].map(function (v) { return v * T.dayEmit; }); });
    if (night && x.coveK) out.emit.cove = out.emit.cove.map(function (v) { return v * x.coveK; });
    out.tint = L.tint;
    if (!night) { out.dayC = T.dayC; out.dayGlow = T.dayGlow; }
    /* the floor the finishing pipeline gives the look's own floor choice (js/view.js uses it only with that pipeline on) */
    if (x.upFloor && X.choice.floor === own.set.floor) out.upFloor = { kind: x.upFloor[0], floor: lin(x.upFloor[1]), floorB: lin(x.upFloor[2]) };
    X.parts.forEach(function (p) {
      var v = X.optOf[p.id][X.choice[p.id]][3];
      if (p.slot !== undefined) {
        out.albedo[['cabBase', 'cabWall', 'cabTall'][p.slot]] = lin(v.cab);
        out.cab.grain[p.slot] = v.grain; out.cab.gloss[p.slot] = v.gloss;
        return;
      }
      for (var k in v) {
        var c = v[k];
        if (k === 'sheen') out.sofa.sheen = c;
        else if (k === 'gloss') out.sofa.gloss = c;
        else if (k === 'metal') out.metal = c;
        else if (k === 'rough') out.metalRough = c;
        else if (k === 'vein') out.vein = lin(c);
        else if (k === 'floorB') out.floorB = lin(c);
        else if (k === 'floorKind') out.floorKind = c;
        else if (k === 'splashKind') out.cab.splash = c;
        else if (k === 'pendant') out.albedo.pendant = typeof c === 'string' ? lin(c) : c;
        else if (k === 'pmetal') out.cab.pendantMetal = c;
        else if (k === 'prough') out.cab.pendantRough = c;
        else out.albedo[k] = lin(c);
      }
    });
    /* the tiles keep their own colour; with the stone chosen they take the worktop's */
    if (!out.cab.splash) out.albedo.splash = out.albedo.stone;
    /* dark joinery all round under light baked for pale: lift it a little */
    var dark = 0;
    [0, 1, 2].forEach(function (i) { var a = out.albedo[['cabBase', 'cabWall', 'cabTall'][i]]; dark += .2126 * a[0] + .7152 * a[1] + .0722 * a[2] < .05 ? 1 : 0; });
    out.exposure *= 1 + dark * .03;
    return out;
  }

  /* ---------- the address ---------- */
  function readHash() {
    var q = {};
    night = false;
    location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 1) return;
      if (kv === 'light=night') { night = true; return; }
      if (kv === 'light=day') return;
      try { q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* a broken pair: skip it */ }
    });
    room = roomOf[q.room] && views[q.room] ? q.room : 'living';
    if (q.time === 'night') night = true;               // the older address for night
    for (var id in SETS) { var Y = SETS[id]; Y.base = Y.looks[0].id; Y.choice = fromLook(Y, Y.base); }
    var X = setOf();
    X.base = X.lookOf[q.look] ? q.look : X.looks[0].id;
    X.choice = fromLook(X, X.base);
    X.parts.forEach(function (p) { if (q[p.id] && X.optOf[p.id][q[p.id]]) X.choice[p.id] = q[p.id]; });
    embed = q.embed === '1';
    chips = embed && q.looks === '1';
    if (embed) document.documentElement.setAttribute('data-embed', ''); else document.documentElement.removeAttribute('data-embed');
    if (chips) document.documentElement.setAttribute('data-looks', ''); else document.documentElement.removeAttribute('data-looks');
  }
  function hashOf() {
    var parts = [], X = setOf();
    if (room !== 'living') parts.push('room=' + room);
    var m = matching(X);
    if (m) { if (m.id !== X.looks[0].id) parts.push('look=' + m.id); }
    else {
      var b = X.lookOf[X.base].set;
      parts.push('look=' + X.base);
      X.parts.forEach(function (p) { if (X.choice[p.id] !== b[p.id]) parts.push(p.id + '=' + X.choice[p.id]); });
    }
    if (night) parts.push('light=night');
    if (embed) parts.push('embed=1');
    if (chips) parts.push('looks=1');
    return parts.length ? '#' + parts.join('&') : '';
  }
  function writeHash() {
    var h = hashOf();
    if (h === location.hash || (!h && !location.hash)) return;
    history.replaceState(null, '', location.pathname + location.search + h);
  }

  /* ---------- building the controls ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  var say = document.querySelector('[data-cf-say]'), looksH = document.getElementById('cf-looks-h'), partsH = document.getElementById('cf-parts-h');
  var nowName = document.querySelector('[data-cf-now]');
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
  /* the room switch: one button a tab (living room, bedroom, kitchen); a tab with several layouts gets a
     second row to choose between them */
  var TABS = [], inTab = {}, lastIn = {};
  ROOMS_ON.forEach(function (r) { var t = r.tab || r.id; if (!inTab[t]) { inTab[t] = []; TABS.push(t); } inTab[t].push(r); });
  function tabOf(id) { return roomOf[id].tab || id; }
  var roomBox = document.querySelector('[data-cf-rooms]'), roomBtns = [];
  if (roomBox) {
    if (TABS.length < 2) roomBox.hidden = true;
    TABS.forEach(function (t) { var b = el('button', 'cf-room', inTab[t][0].name); b.type = 'button'; roomBox.appendChild(b); roomBtns.push(b); });
    radios(roomBox, roomBtns, function (i) { var t = TABS[i]; pickRoom(lastIn[t] || inTab[t][0].id); });
  }
  var layoutBox = document.querySelector('[data-cf-layouts]'), layoutBtns = {};
  if (layoutBox) TABS.forEach(function (t) {
    if (inTab[t].length < 2) return;
    var g = el('div', 'cf-layouts-set'); g.setAttribute('aria-label', inTab[t][0].name + ' layout');
    layoutBtns[t] = inTab[t].map(function (r) { var b = el('button', 'cf-layout', r.layout); b.type = 'button'; g.appendChild(b); return b; });
    radios(g, layoutBtns[t], function (i) { pickRoom(inTab[t][i].id); });
    layoutBox.appendChild(g); layoutBtns[t].box = g;
  });

  /* each set gets its own looks and rows of swatches; only the room's set is shown */
  var looksBox = panel.querySelector('[data-cf-looks]'), partsBox = panel.querySelector('[data-cf-parts]');
  var looksBoxes = {}, partsBoxes = {};
  for (var sid in SETS) build(SETS[sid]);
  function build(X) {
  var lookBtns = X.lookBtns = [], partBtns = X.partBtns = {}, partNow = X.partNow = {}, partNote = X.partNote = {}, optOf = X.optOf;
  var lbox = looksBoxes[X.id] = el('div', 'cf-looks-set'), pbox = partsBoxes[X.id] = el('div', 'cf-parts-set');
  lbox.setAttribute('data-set', X.id); pbox.setAttribute('data-set', X.id);
  looksBox.appendChild(lbox); partsBox.appendChild(pbox);
  X.looks.forEach(function (l) {
    var b = el('button', 'cf-look'); b.type = 'button';
    var strip = el('span', 'cf-strip'); strip.setAttribute('aria-hidden', 'true');
    X.strip.forEach(function (q) {
      var i = el('i'), d = optOf[q[0]][l.set[q[0]]][2];
      i.style.background = typeof d === 'string' ? d : d[0];
      i.style.flexGrow = q[1];
      strip.appendChild(i);
    });
    b.appendChild(strip);
    b.appendChild(el('span', 'cf-look-name', l.name));
    b.appendChild(el('span', 'cf-look-line', l.line));
    lbox.appendChild(b);
    lookBtns.push(b);
  });
  lbox.setAttribute('aria-labelledby', 'cf-looks-h');
  radios(lbox, lookBtns, function (i) { pickLook(X.looks[i].id); });

  X.parts.forEach(function (p) {
    var row = el('div', 'cf-part');
    var head = el('div', 'cf-part-h');
    var h = el('h3', null, p.name); h.id = 'cf-p-' + X.id + '-' + p.id;
    var now = el('span', 'cf-part-now');
    head.appendChild(h); head.appendChild(now);
    var note = el('p', 'cf-part-note'); note.id = 'cf-d-' + X.id + '-' + p.id;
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
    pbox.appendChild(row);
    partBtns[p.id] = btns; partNow[p.id] = now; partNote[p.id] = note; (X.partRow = X.partRow || {})[p.id] = row;
  });
  }

  /* ---------- day or night, on the view itself ---------- */
  var timeBtns = [];
  function pickTime(n) { if (night === n) return; night = n; show(n ? 'Night: the lamps are on.' : 'Day: daylight from the window.'); }
  for (var vid in views) (function (r) {
    var box = r.querySelector('.bv-box'); if (!box) return;
    var g = el('div', 'cf-time'), d = el('button', '', 'Day'), n = el('button', '', 'Night');
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Time of day');
    d.type = n.type = 'button';
    d.addEventListener('click', function () { pickTime(false); }); n.addEventListener('click', function () { pickTime(true); });
    g.appendChild(d); g.appendChild(n); box.appendChild(g); timeBtns.push([d, n]);
  })(views[vid]);

  /* ---------- look chips, on the view itself ---------- */
  /* embed=1 alone shows one look; embed=1&looks=1 adds a compact row of the room's own looks over the view.
     Each chip is a dot in the look's colours and its name (on a narrow frame only the chosen one keeps its name). */
  var chipRows = [];
  function lookDot(X, l) {
    var tot = 0, at = 0, stops = [];
    X.strip.forEach(function (q) { tot += q[1]; });
    X.strip.forEach(function (q) {
      var d = X.optOf[q[0]][l.set[q[0]]][2], c = typeof d === 'string' ? d : d[0], a = at / tot * 360, b = (at += q[1]) / tot * 360;
      stops.push(c + ' ' + a.toFixed(1) + 'deg ' + b.toFixed(1) + 'deg');
    });
    return 'conic-gradient(from -30deg,' + stops.join(',') + ')';
  }
  for (var cid in views) (function (id) {
    var box = views[id].querySelector('.bv-box'); if (!box || !roomOf[id]) return;
    var X = SETS[roomOf[id].set], row = el('div', 'cf-chips');
    row.setAttribute('aria-label', 'Look');
    var btns = X.looks.map(function (l) {
      var b = el('button', 'cf-chip'); b.type = 'button'; b.title = l.name;
      var d = el('i'); d.setAttribute('aria-hidden', 'true'); d.style.background = lookDot(X, l);
      b.appendChild(d); b.appendChild(el('span', null, l.name));
      row.appendChild(b);
      return b;
    });
    radios(row, btns, function (i) { pickLook(X.looks[i].id); });
    box.appendChild(row);
    chipRows.push({ id: id, X: X, row: row, btns: btns });
  })(cid);
  function markChips() {
    chipRows.forEach(function (c) {
      var m = matching(c.X), i = m ? c.X.looks.indexOf(m) : -1;
      mark(c.btns, i);
      /* keep the chosen chip in sight when the row scrolls */
      if (chips && i >= 0 && c.row.scrollWidth > c.row.clientWidth) {
        var b = c.btns[i], l = b.offsetLeft, r = l + b.offsetWidth;
        if (l < c.row.scrollLeft) c.row.scrollLeft = l - 6;
        else if (r > c.row.scrollLeft + c.row.clientWidth) c.row.scrollLeft = r - c.row.clientWidth + 6;
      }
    });
  }

  /* ---------- choosing ---------- */
  function currentName() {
    var X = setOf(), m = matching(X);
    return m ? m.name : 'Your mix, from ' + X.lookOf[X.base].name;
  }
  function show(announce) {
    var X = setOf(), m = matching(X);
    for (var sid in SETS) { looksBoxes[sid].hidden = sid !== X.id; partsBoxes[sid].hidden = sid !== X.id; }
    timeBtns.forEach(function (pair) { pair[0].setAttribute('aria-pressed', night ? 'false' : 'true'); pair[1].setAttribute('aria-pressed', night ? 'true' : 'false'); });
    document.documentElement.setAttribute('data-time', night ? 'night' : 'day');
    mark(X.lookBtns, m ? X.looks.indexOf(m) : -1);
    if (looksH) looksH.textContent = X.id === 'kitchen' ? 'Themes' : 'Looks';
    if (partsH) partsH.textContent = X.id === 'kitchen' ? 'Colours' : 'Part by part';
    markChips();
    mark(roomBtns, TABS.indexOf(tabOf(room)));
    lastIn[tabOf(room)] = room;
    if (layoutBox) {
      var any = false;
      for (var t in layoutBtns) { var on = t === tabOf(room); layoutBtns[t].box.hidden = !on; if (on) { any = true; mark(layoutBtns[t], inTab[t].map(function (r) { return r.id; }).indexOf(room)); } }
      layoutBox.hidden = !any;
    }
    X.parts.forEach(function (p) {
      var i = p.opts.findIndex(function (o) { return o[0] === X.choice[p.id]; });
      mark(X.partBtns[p.id], i);
      X.partNow[p.id].textContent = p.opts[i][1];
      X.partNote[p.id].textContent = typeof p.note === 'string' ? p.note : p.note[room] || p.note._ || '';
      X.partRow[p.id].hidden = !!p.only && p.only.indexOf(room) < 0;
    });
    for (var id in views) views[id].hidden = id !== room;
    var stillNow = views[room] && views[room].querySelector('img.bv-still');
    if (stillNow) { stillNow.loading = 'eager'; stillNow.fetchPriority = 'high'; }
    document.documentElement.setAttribute('data-room', room);
    if (nowName) nowName.textContent = currentName();
    if (announce && say) say.textContent = announce;
    send();
    writeHash();
  }
  function send() {
    for (var id in views) {
      var r = views[id], X = setOf(id), look = X.view(X);
      if (typeof r.setLook === 'function') r.setLook(look);
      else r.dispatchEvent(new CustomEvent('roomview:look', { detail: look }));
    }
  }
  function pickRoom(id) {
    if (room === id) return;
    room = id;
    show(roomOf[id].name + (roomOf[id].layout ? ', ' + roomOf[id].layout.toLowerCase() : '') + '. ' + currentName() + '.');
  }
  function pickLook(id) {
    var X = setOf();
    if (!X.lookOf[id]) return;
    X.base = id; X.choice = fromLook(X, id);
    show(X.lookOf[id].name + '.');
  }
  function pickPart(pid, oid) {
    var X = setOf();
    if (!X.optOf[pid] || !X.optOf[pid][oid] || X.choice[pid] === oid) return;
    if (matching(X)) X.base = matching(X).id;           // a change starts from the look on screen
    X.choice[pid] = oid;
    show(X.partOf[pid].name + ': ' + X.optOf[pid][oid][1] + '.');
  }

  /* ---------- the buttons under the view ---------- */
  var copyBtn = document.querySelector('[data-cf-copy]'), resetBtn = document.querySelector('[data-cf-reset]');
  if (resetBtn) resetBtn.addEventListener('click', function () { pickLook(setOf().looks[0].id); });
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
  function no3d(e) {
    var msg = (e && e.detail) || '';
    if (note3d) { note3d.textContent = /does not match/.test(msg) ? 'Showing a picture while this room updates. The looks below still change the link you can share.' : 'This browser cannot show the 3D view, so the picture stays as it is. The looks below still change the link you can share.'; note3d.hidden = false; }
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
  /* until the 3D view starts, show the still of the look the address asks for (img/still-<room>-<look>.webp) */
  Object.keys(views).forEach(function (id) {
    var X = setOf(id), base = X.base, im = views[id].querySelector('img.bv-still');
    if (base === X.looks[0].id || !im) return;
    var was = im.getAttribute('src');
    im.onerror = function () { im.onerror = null; im.src = was; };
    im.src = 'img/still-' + id + '-' + base + '.webp' + (/^kitchen-(l|island)$/.test(id) ? '?v=2' : '');   /* re-shot 11 Dec: new cache key */
  });
  show('');
  document.documentElement.classList.add('cf-js');

  /* for checking from outside */
  window.RoomConfigurator = { looks: LOOKS, parts: PARTS, sets: SETS, rooms: ROOMS_ON, pickLook: pickLook, pickRoom: pickRoom, pickPart: pickPart, pickTime: pickTime,
    choice: function () { return setOf().choice; }, room: function () { return room; }, time: function () { return night ? 'night' : 'day'; }, srgbHex: srgbHex };
})();
