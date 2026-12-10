/* Themes and colours for each library room, and day or night for every one of them.

   A THEME changes the model itself: the furniture's style and form, the wall and ceiling treatment, the light fittings,
   the rug, art, décor and plants, and the finishes (the standard is in showcases/library/README.md, "What a theme must
   change"). A theme carries `flags`, which the room's make(K, F) reads; F.theme is always the theme's id.
   A COLOUR is a palette inside a theme: the same pieces in other colours and finishes (`albedo`, linear, as in geo.js;
   `kind` for a finish such as grasscloth to plaster). A colour is a base, one or two supporting tones and one accent;
   the accent lives in cloth, never in joinery. A colour may nudge a small piece through its own `flags`.
   The first theme of a room is the room as it was drawn, and its first colour needs no entries.

   Keys and files. Every theme-and-colour has one key: for the first theme it is the colour's id, for any other theme
   the theme's id, with "-<colour id>" for a colour that is not that theme's first.
     light   models/<room>-light.webp for the first key by day, else models/<room>-<key>-light.webp; "-night" before "-light"
     still   img/still-<room>-<key>.webp (the first key also keeps img/still-<room>-1400.webp and -700.webp)
   Address: #living&look=<theme id>&colour=<colour id>&light=night. An old address, look=<colour id of the first theme>, still works.
   Read by the page (js/looks.js), the viewer (view.js) and the tools (bake.js, bake-looks.js, shot.js, shot-looks.js). */
(function (host) {
  'use strict';
  var COLOURS = {
    living: [
      { id: 'stone-walnut', label: 'Stone & walnut', chips: ['#ddd5c6', '#6b4a33', '#a9552d'],
        line: 'Warm stone, cream and walnut, with a rust velvet chair',
        walls: 'Grasscloth, stone panels, walnut battens and a fluted divider',
        albedo: { walnut: [.147, .069, .033], blackdoor: [.147, .069, .033] }, kind: { blackdoor: 'wood' }, dayExposure: 1.06 },
      { id: 'ink-oak', label: 'Ink & pale oak', chips: ['#3d4654', '#c9ad86', '#9a6a3c'],
        line: 'Deep grey-navy walls with a soft sheen, pale oak and ivory, with a tan leather chair',
        walls: 'Grey-navy paint with a soft sheen, pale stone panels, oak battens and an ivory fluted divider',
        albedo: { paint: [.045, .055, .078], weave: [.052, .063, .088], cream: [.80, .77, .70], stone: [.56, .54, .50], walnut: [.50, .38, .24], oak: [.66, .53, .37],
          marble: [.62, .58, .52], sofa: [.84, .80, .72], rust: [.27, .125, .055], cushBrown: [.06, .07, .09], cushOlive: [.27, .15, .07], cushBeige: [.74, .70, .62],
          curtain: [.74, .70, .62], chairGrey: [.16, .18, .22], boucle: [.80, .77, .70], terracotta: [.16, .19, .24], pot: [.74, .73, .70], deskTop: [.70, .66, .58], ceilp: [.86, .85, .83],
          blackdoor: [.50, .38, .24], mustard: [.27, .15, .07] },
        kind: { weave: 'satin', paint: 'satin', rust: 'satin', blackdoor: 'wood' },
        flags: { pendant: 'globes', table: 'drums', plants: 'palm', vase: 'bottle', lamp: 'globe', art: 'enso' }, view: { exposure: 2.25 }, dayExposure: 1.22, lift: 1.3 },
      { id: 'sage-linen', label: 'Sage & pale ash', chips: ['#aab59b', '#cdbf9f', '#a35a3c'],
        line: 'Sage plaster on both sides of the room, pale ash and oat linen, with a clay velvet chair',
        walls: 'Sage plaster panels behind the sofa and on the dining wall, natural grasscloth, pale ash battens',
        albedo: { paint: [.44, .50, .38], stone: [.40, .46, .34], weave: [.72, .68, .54], cream: [.80, .78, .68], walnut: [.60, .52, .40], oak: [.72, .64, .50],
          marble: [.72, .64, .52], sofa: [.76, .70, .58], rust: [.48, .17, .09], cushBrown: [.08, .13, .08], cushOlive: [.34, .40, .28], cushBeige: [.70, .64, .52],
          curtain: [.78, .74, .64], chairGrey: [.58, .53, .43], boucle: [.80, .76, .66], ceilp: [.88, .87, .82], terracotta: [.50, .22, .12], pot: [.62, .50, .36],
          blackdoor: [.60, .52, .40] },
        kind: { stone: 'matte', blackdoor: 'wood' },
        flags: { pendant: 'drum', plants: 'grove', vase: 'urn', lamp: 'straight', art: 'hills', prints: 'bot' }, view: { exposure: 2.0 } },
      { id: 'charcoal-cognac', label: 'Charcoal & cognac', chips: ['#46454a', '#8b8780', '#9a4f22'],
        line: 'Charcoal plaster, smoked oak and grey stone, with a cognac chair',
        walls: 'Charcoal plaster, grey stone panels, dark walnut battens and a smoked fluted divider',
        albedo: { paint: [.061, .058, .060], weave: [.075, .071, .072], cream: [.17, .16, .15], stone: [.30, .29, .28], walnut: [.11, .065, .04], oak: [.30, .22, .15],
          marble: [.40, .36, .32], sofa: [.46, .43, .39], rust: [.40, .15, .04], cushBrown: [.04, .035, .03], cushOlive: [.38, .16, .05], cushBeige: [.52, .49, .44],
          curtain: [.24, .23, .22], chairGrey: [.14, .135, .13], boucle: [.62, .58, .52], blackdoor: [.22, .16, .11], terracotta: [.05, .048, .045], pot: [.16, .155, .15], deskTop: [.44, .41, .37], ceilp: [.78, .76, .72], trim: [.70, .68, .64] },
        kind: { weave: 'matte', blackdoor: 'wood' }, flags: { table: 'drums', plants: 'tall', vase: 'column', lamp: 'globe' }, view: { exposure: 2.45 }, dayExposure: 1.22, lift: 1.4 }
    ],
    bedroom: [
      { id: 'sage-oak', label: 'Sage & pale oak', chips: ['#dfe2d8', '#c8a87c', '#7d9b82'],
        line: 'Soft sage and warm white, pale oak and cane',
        walls: 'Moulded panels under a lit, fluted frieze' },
      { id: 'blush-walnut', label: 'Blush & walnut', chips: ['#e3c4b6', '#55321f', '#8f3b30'],
        line: 'Blush plaster and warm white, walnut and cane, with a garnet throw',
        walls: 'Blush panels under a lit, fluted frieze',
        albedo: { sagewall: [.74, .56, .48], trim: [.84, .74, .68], oak: [.147, .069, .033], cane: [.58, .42, .25], mint: [.21, .055, .05], cushBeige: [.72, .58, .50],
          oat: [.76, .66, .58], marbleC: [.80, .70, .58], bedding: [.87, .85, .81] },
        flags: { head: 'channel', pend: 'globe' }, view: { exposure: 2.0 }, dayExposure: 1.08, lift: 1.2 },
      { id: 'midnight-oak', label: 'Midnight & oak', chips: ['#3b4a63', '#b98d5c', '#bf8a2c'],
        line: 'Midnight-blue panelling, honey oak and cane, with an ochre throw',
        walls: 'Panelling painted midnight blue, wall and mouldings alike',
        albedo: { sagewall: [.045, .065, .115], trim: [.06, .085, .145], oak: [.50, .36, .21], cane: [.70, .56, .36], mint: [.44, .26, .05], cushBeige: [.70, .66, .58],
          oat: [.74, .70, .62], marbleC: [.74, .68, .58], bedding: [.86, .84, .79] },
        view: { exposure: 2.4 }, dayExposure: 1.2, lift: 1.35 },
      { id: 'limewash-black', label: 'Limewash & black oak', chips: ['#e6dfd0', '#2a2623', '#a4633f'],
        line: 'Warm limewash, blackened oak and natural cane, with a clay throw',
        walls: 'Limewashed panels under a lit, fluted frieze',
        albedo: { sagewall: [.84, .80, .72], trim: [.87, .84, .78], oak: [.045, .04, .036], cane: [.74, .62, .44], mint: [.46, .21, .11], cushBeige: [.66, .60, .50],
          oat: [.70, .64, .54], marbleC: [.78, .72, .62], bedding: [.85, .82, .76] },
        flags: { head: 'channel' }, view: { exposure: 1.95 }, lift: 1.3 }
    ],
    study: [
      { id: 'greige-leather', label: 'Greige & leather', chips: ['#b8ae9f', '#e3ddd0', '#5a3a2a'],
        line: 'Greige joinery, warm white and brown leather',
        walls: 'Painted shelf towers and a three-bay bookcase' },
      { id: 'forest-cognac', label: 'Forest & cognac', chips: ['#31503f', '#d8ceb9', '#9c5424'],
        line: 'Forest-green joinery, warm stone walls and cognac leather',
        walls: 'Shelf towers and bookcase painted forest green',
        albedo: { greige: [.03, .07, .045], paint: [.70, .65, .54], pale: [.74, .70, .60], leather: [.25, .095, .033], marble: [.46, .35, .24], cream: [.70, .64, .52],
          linen: [.74, .70, .60], blind: [.74, .70, .60] },
        flags: { pend: 'dome' }, view: { exposure: 2.2 }, dayExposure: 1.18, lift: 1.3,
        nightEmit: { strip: [36, 23.4, 10.8], cove: [15.2, 11.2, 6.0], downlight: [27, 21, 13.5] }, nightExposure: 1.12          /* dark joinery: more shelf and cove light after dark */ },
      { id: 'oak-linen', label: 'Pale oak & linen', chips: ['#c8a67a', '#ece6da', '#8c9a86'],
        line: 'Pale oak joinery, chalk walls and linen chairs',
        walls: 'Shelf towers and bookcase in pale oak',
        albedo: { greige: [.60, .46, .30], paint: [.86, .84, .78], pale: [.82, .79, .72], leather: [.72, .68, .60], marble: [.74, .68, .58], cream: [.80, .76, .68],
          walnut: [.50, .37, .23], deskTop: [.86, .84, .80] },
        kind: { greige: 'wood', leather: 'fabric' }, view: { exposure: 1.8 } },
      { id: 'navy-tan', label: 'Navy & tan', chips: ['#2c3a5a', '#c3ccd4', '#b0703a'],
        line: 'Navy joinery, pale blue-grey walls, a walnut desk and tan leather',
        walls: 'Shelf towers and bookcase painted navy',
        albedo: { greige: [.022, .04, .095], paint: [.62, .67, .72], pale: [.70, .74, .78], leather: [.34, .17, .055], marble: [.50, .40, .30], cream: [.74, .72, .68],
          deskTop: [.20, .11, .06], linen: [.76, .76, .74], blind: [.76, .76, .74] },
        kind: { deskTop: 'wood' }, flags: { pend: 'dome' }, view: { exposure: 2.2 }, dayExposure: 1.18, lift: 1.3,
        nightEmit: { strip: [36, 23.4, 10.8], cove: [15.2, 11.2, 6.0], downlight: [27, 21, 13.5] }, nightExposure: 1.12          /* dark joinery: more shelf and cove light after dark */ }
    ]
  };


  /* The themes. `chips` on a theme are the swatches on its button; without them the first colour's are used. */
  var THEMES = {
    living: [
      { id: 'fluted', label: 'Fluted modern', line: 'An L-shaped sofa, a fluted divider, a slatted pendant and lit coves', colours: COLOURS.living }
    ],
    bedroom: [
      { id: 'panelled', label: 'Panelled & cane', line: 'Moulded panels, a cane bed and an arched way to the wardrobes', colours: COLOURS.bedroom }
    ],
    study: [
      { id: 'library', label: 'Painted library', line: 'Shelf towers, a three-bay bookcase and a tray ceiling', colours: COLOURS.study }
    ]
  };

  /* The other themes (each room's file has their builders). A theme still being built can be kept out of the page and the
     tools by leaving it out of the concat below. */
  var PLANNED = {
    living: [
      { id: 'japandi', label: 'Japandi calm', chips: ['#d9cdb8', '#b8925f', '#6f6a4a'], nightEmit: { shade: [1.45, 1.1, .64] },
        lead: 'A quiet, low room in limewash and pale oak: a platform sofa under oak slats and a lit niche, an open screen of oak posts, a plank table on trestles and paper lanterns under four beams.',
        line: 'Warm limewash, pale oak and oat linen, with black metal',
        walls: 'Limewash plaster, full-height oak slats with a lit niche behind the sofa',
        lighting: 'Paper lanterns over the table and the sofa, a paper floor lamp, a few small downlights',
        albedo: { paint: [.78, .73, .64], ceilp: [.84, .81, .75], oak: [.64, .48, .31], walnut: [.11, .075, .05], boardA: [.66, .51, .34], boardB: [.58, .44, .29], boardC: [.71, .57, .39],
          sofa: [.74, .68, .57], cushBeige: [.60, .54, .43], accent: [.30, .29, .18], linen: [.80, .76, .67], throw: [.56, .50, .40], curtain: [.76, .70, .60],
          ceramic: [.76, .73, .66], potdark: [.07, .06, .05], pot: [.56, .40, .28], terracotta: [.50, .30, .19], shade: [.90, .86, .76], trunk: [.12, .09, .06],
          stone: [.78, .73, .64], blackdoor: [.30, .215, .14] },
        p: { boardA: [.58, .45, .30], boardB: [.54, .41, .27], boardC: [.62, .48, .32] },
        kind: { accent: 'fabric', boardA: 'wood', boardB: 'wood', boardC: 'wood', stone: 'matte', blackdoor: 'wood' },
        flags: {}, view: { exposure: 1.85 },
        colours: [
          { id: 'oat-oak', label: 'Oat & oak', chips: ['#d9cdb8', '#b8925f', '#6f6a4a'], line: 'Warm limewash, pale oak and oat linen, with an olive cushion' },
          { id: 'ash-charcoal', label: 'Ash & charcoal', chips: ['#4a4744', '#cdbfa6', '#9c4a24'],
            line: 'Pale ash limewash with one charcoal wall at the dining end, pale ash and ivory linen, with a rust cushion',
            walls: 'Ash limewash, charcoal limewash along the dining end, full-height ash slats with a lit niche behind the sofa',
            albedo: { paint: [.68, .66, .61], stone: [.085, .08, .075], ceilp: [.82, .80, .76], oak: [.72, .63, .50], walnut: [.10, .09, .08], blackdoor: [.10, .083, .068],
              sofa: [.84, .82, .76], cushBeige: [.74, .72, .66], accent: [.42, .13, .045], linen: [.86, .84, .80], throw: [.30, .29, .27], curtain: [.74, .72, .67],
              ceramic: [.84, .83, .80], pot: [.16, .15, .14], terracotta: [.62, .58, .52] },
            kind: { accent: 'velvet' }, view: { exposure: 1.95 } }
        ] },
      { id: 'classic', label: 'Panelled classic', chips: ['#e6dccb', '#6a4428', '#5f6b78'], nightEmit: { shade: [2.0, 1.48, .82], bulb: [54, 35, 16], bulbDine: [92, 60, 27], bulbLow: [14, 9, 4], strip: [17, 12, 5.6] },
        lead: 'A formal, symmetrical room: panelled walls under a coffered ceiling, two roll-arm sofas facing across a brass and glass table before a marble fireplace, a portal to an oval table under a brass chandelier.',
        line: 'Ivory paint, walnut and brass, with slate blue velvet wing chairs',
        walls: 'Painted panelling in two tiers, a dado rail and a stepped cornice; a marble fireplace with an arched mirror',
        lighting: 'Two brass chandeliers with small shades, brass picture lights, pleated table lamps',
        albedo: { paint: [.80, .76, .67], trim: [.84, .81, .73], ceilp: [.86, .84, .78], blackdoor: [.80, .77, .69], stone: [.80, .77, .71],
          boardA: [.25, .155, .085], boardB: [.20, .12, .066], boardC: [.165, .098, .054], walnut: [.20, .11, .06],
          sofa: [.80, .76, .67], cushBeige: [.70, .64, .52], accent: [.135, .172, .21], linen: [.76, .71, .61], curtain: [.74, .68, .57],
          ceramic: [.80, .79, .75], potdark: [.035, .03, .028], shade: [.86, .80, .68], bookInk: [.10, .12, .17] },
        p: { boardA: [.22, .13, .07], boardB: [.19, .11, .06], boardC: [.17, .10, .055], chrome: [.62, .42, .18] },
        kind: { boardA: 'satin', boardB: 'satin', boardC: 'satin' },
        flags: {}, view: { exposure: 1.95, entry: [128, 88], look: [0, 52, 88] },
        colours: [
          { id: 'ivory-brass', label: 'Ivory & brass', chips: ['#e6dccb', '#6a4428', '#5f6b78'], line: 'Ivory paint, walnut and brass, with slate blue velvet wing chairs' },
          { id: 'sage-brass', label: 'Sage & brass', chips: ['#aab59b', '#e8e0cf', '#24452f'],
            line: 'Pale sage walls with ivory mouldings, ivory linen and brass, with deep green velvet wing chairs',
            walls: 'Pale sage walls with ivory panel mouldings, doors and portal; a marble fireplace with an arched mirror',
            albedo: { paint: [.44, .50, .38], ceilp: [.86, .85, .79], sofa: [.82, .79, .71], cushBeige: [.74, .70, .60],
              accent: [.03, .095, .05], linen: [.80, .77, .69], curtain: [.80, .77, .69] },
            view: { exposure: 2.0 } }
        ] },
      { id: 'deco', label: 'Deco lounge', chips: ['#1b4233', '#c8a064', '#c0918a'], nightExposure: 1.15,
        lead: 'A lounge of curves in deep plaster: a velvet sofa in an arc under a round lit tray, three lit arched niches, a ribbed glass screen, a round table for six and a curved bar with three stools.',
        line: 'Deep green plaster, pale marble, walnut and brass, with a dusty rose velvet sofa',
        walls: 'Deep green plaster: three lit arched niches between ribbed pilasters, a ribbed arch with a round mirror behind the sofa',
        lighting: 'Round trays with lit coves, a brass cluster of opal globes, a ring of small globes over the table, globe sconces, mushroom lamps',
        dayExposure: 1.12, lift: 1.2,
        albedo: { paint: [.034, .082, .060], ceilp: [.78, .77, .72], marble: [.58, .55, .49], walnut: [.11, .055, .03], whitestone: [.78, .76, .72],
          sofa: [.50, .30, .27], accent: [.80, .76, .68], cushBeige: [.74, .66, .52], chairGrey: [.54, .34, .30], curtain: [.64, .56, .44],
          ceramic: [.82, .80, .76], potdark: [.03, .028, .026], ribglass: [.54, .60, .56], bookInk: [.03, .07, .05], blackdoor: [.147, .069, .033] },
        p: { marble: [.42, .40, .36], whitestone: [.56, .54, .50] },
        kind: { paint: 'satin', sofa: 'velvet', accent: 'fabric', chairGrey: 'velvet', curtain: 'velvet', blackdoor: 'wood' },
        flags: {}, view: { exposure: 2.1, entry: [150, 134], look: [0, 54, 94] },
        colours: [
          { id: 'emerald-brass', label: 'Emerald & brass', chips: ['#1b4233', '#c8a064', '#c0918a'], line: 'Deep green plaster, pale marble, walnut and brass, with a dusty rose velvet sofa' },
          { id: 'plum-ivory', label: 'Plum & ivory', chips: ['#492f3e', '#e6ddcc', '#1f6a6c'],
            line: 'Deep aubergine plaster, ivory boucle and brass, with teal velvet chairs and a plum rug',
            walls: 'Deep aubergine plaster: three lit arched niches between ribbed pilasters, a ribbed arch with a round mirror behind the sofa',
            albedo: { paint: [.058, .031, .045], ceilp: [.78, .75, .72], marble: [.58, .54, .50], sofa: [.82, .78, .70], accent: [.02, .13, .14], cushBeige: [.70, .62, .52],
              chairGrey: [.80, .76, .68], curtain: [.74, .68, .58], bookInk: [.10, .04, .06] },
            kind: { sofa: 'fabric', accent: 'velvet', chairGrey: 'fabric', curtain: 'fabric' }, flags: { rug: 'plum' }, view: { exposure: 2.1 } }
        ] }
    ],
    /* the bedroom's other themes (builders in bedroom.js): parked, not in THEMES, until they are baked */
    bedroom: [
      { id: 'japandi', label: 'Japandi calm', chips: ['#d9cdb8', '#b8925f', '#6f6a4a'], nightExposure: .45,
        lead: 'A low, quiet bedroom in limewash and pale oak: a platform bed under a wall of oak slats with a long lit niche, shoji screens to the wardrobes, paper lanterns under three oak beams.',
        line: 'Warm limewash, pale oak and oat linen, with black metal',
        walls: 'Limewash plaster; full-height oak slats with a lit niche behind the bed; a square oak-lined way to the wardrobes',
        lighting: 'Paper lanterns each side of the bed, a paper floor lamp, the lit niche and a few small downlights',
        albedo: { paint: [.78, .73, .64], stone: [.78, .73, .64], ceilp: [.84, .81, .75], oak: [.64, .48, .31], walnut: [.11, .075, .05], boardA: [.66, .51, .34], boardB: [.58, .44, .29], boardC: [.71, .57, .39],
          bedding: [.84, .80, .72], linen: [.74, .68, .57], sofa: [.74, .68, .57], cushBeige: [.60, .54, .43], accent: [.30, .29, .18], throw: [.56, .50, .40], curtain: [.76, .70, .60],
          pale: [.86, .82, .74], ceramic: [.76, .73, .66], potdark: [.07, .06, .05], pot: [.56, .40, .28], terracotta: [.50, .30, .19], shade: [.90, .86, .76], trunk: [.12, .09, .06], blackdoor: [.64, .48, .31] },
        p: { boardA: [.58, .45, .30], boardB: [.54, .41, .27], boardC: [.62, .48, .32] },
        kind: { accent: 'fabric', boardA: 'wood', boardB: 'wood', boardC: 'wood', stone: 'matte', blackdoor: 'wood' },
        flags: {}, view: { exposure: 1.85 },
        colours: [
          { id: 'oat-oak', label: 'Oat & oak', chips: ['#d9cdb8', '#b8925f', '#6f6a4a'], line: 'Warm limewash, pale oak and oat linen, with an olive bolster' },
          { id: 'ash-charcoal', label: 'Ash & charcoal', chips: ['#4a4744', '#cdbfa6', '#9c4a24'],
            line: 'Pale ash limewash with one charcoal wall, pale ash and ivory linen, with a rust bolster',
            walls: 'Ash limewash, charcoal limewash on the wall to the wardrobes; full-height ash slats with a lit niche behind the bed',
            albedo: { paint: [.68, .66, .61], stone: [.085, .08, .075], ceilp: [.82, .80, .76], oak: [.72, .63, .50], walnut: [.10, .09, .08], boardA: [.70, .62, .50], boardB: [.66, .58, .46], boardC: [.74, .66, .53],
              bedding: [.86, .84, .80], linen: [.84, .82, .76], sofa: [.84, .82, .76], cushBeige: [.74, .72, .66], accent: [.42, .13, .045], throw: [.30, .29, .27], curtain: [.70, .68, .63],
              pale: [.84, .82, .78], ceramic: [.84, .83, .80], pot: [.16, .15, .14], terracotta: [.62, .58, .52], blackdoor: [.72, .63, .50] },
            p: { boardA: [.62, .55, .44], boardB: [.58, .51, .40], boardC: [.66, .58, .46] },
            kind: { accent: 'velvet' }, view: { exposure: 1.95 } }
        ] },
      { id: 'walnut', label: 'Walnut modern', chips: ['#b9ad9c', '#6b4a33', '#a8532a'],
        lead: 'A calm suite in greige and walnut: a floating bed against a wall of tall upholstered panels with a walnut ledge each side, a tray ceiling with a lit cove, flat walnut wardrobes with one lit bay of fluted glass.',
        line: 'Greige plaster, rich walnut and oatmeal, with a rust velvet chair',
        walls: 'Greige plaster; a full-width wall of oatmeal panels with walnut reveals; walnut slats with a lit shelf by the window',
        lighting: 'A lit cove in a tray ceiling, slim linear lights, two cylinder pendants by the bed, reading lights, a picture light',
        albedo: { paint: [.49, .42, .33], ceilp: [.80, .77, .71], trim: [.49, .42, .33], walnut: [.147, .069, .033], boardA: [.56, .45, .33], boardB: [.51, .41, .30], boardC: [.60, .49, .36],
          sofa: [.69, .61, .49], bedding: [.86, .84, .79], linen: [.80, .77, .70], cushBeige: [.62, .55, .44], accent: [.39, .086, .023], throw: [.62, .55, .44], curtain: [.66, .60, .50],
          brass: [.20, .12, .06], whitestone: [.70, .67, .62], ceramic: [.78, .75, .69], potdark: [.035, .03, .028], blackdoor: [.147, .069, .033] },
        p: { boardA: [.50, .40, .29], boardB: [.46, .37, .27], boardC: [.54, .43, .31], brass: [.46, .30, .16], whitestone: [.56, .54, .50] },
        kind: { accent: 'velvet', boardA: 'wood', boardB: 'wood', boardC: 'wood', blackdoor: 'wood' },
        flags: {}, view: { exposure: 2.0 }, dayExposure: 1.06,
        colours: [
          { id: 'greige-rust', label: 'Greige & rust', chips: ['#b9ad9c', '#6b4a33', '#a8532a'], line: 'Greige plaster, rich walnut and oatmeal, with a rust velvet chair' },
          { id: 'stone-bronze', label: 'Stone & bronze', chips: ['#cfcdc6', '#6b4a33', '#1f5a5c'],
            line: 'Pale stone-grey plaster, walnut and ivory, bronze, with a deep teal velvet chair',
            walls: 'Stone-grey plaster; a full-width wall of ivory panels with walnut reveals; walnut slats with a lit shelf by the window',
            albedo: { paint: [.60, .59, .56], trim: [.60, .59, .56], ceilp: [.84, .83, .80], sofa: [.80, .77, .70], linen: [.84, .82, .77], cushBeige: [.66, .64, .58], accent: [.02, .13, .14],
              throw: [.70, .68, .63], curtain: [.74, .72, .67] },
            view: { exposure: 1.9 } }
        ] },
      { id: 'deco', label: 'Deco suite', chips: ['#1f4a3a', '#c8a064', '#d8a49a'], nightExposure: .68,
        lead: 'A suite of curves in deep plaster: a scalloped velvet headboard under a brass-lined arch, a round stepped tray with a lit cove, opal globes on brass rods, arched mirrors on the wardrobes and a pale herringbone floor.',
        line: 'Deep green plaster, walnut and brass, with blush velvet',
        walls: 'Deep green plaster: a wide brass-lined arch behind the bed, ribbed half-round pilasters, the arch to the wardrobes trimmed in brass',
        lighting: 'A round tray with a lit cove, opal globe pendants on brass rods, a small globe cluster, globe sconces by the arch, a mushroom lamp',
        dayExposure: 1.2, lift: 1.35,
        albedo: { paint: [.034, .082, .06], ceilp: [.78, .77, .72], walnut: [.11, .055, .03], whitestone: [.78, .76, .72], boardA: [.70, .58, .42], boardB: [.64, .52, .37], boardC: [.74, .63, .47],
          sofa: [.50, .30, .27], accent: [.80, .76, .68], cushBeige: [.74, .66, .52], bedding: [.86, .84, .79], curtain: [.64, .56, .44], ceramic: [.82, .80, .76], potdark: [.03, .028, .026], blackdoor: [.11, .055, .03] },
        p: { boardA: [.62, .50, .36], boardB: [.58, .46, .33], boardC: [.66, .55, .40], whitestone: [.56, .54, .50] },
        kind: { paint: 'satin', sofa: 'velvet', accent: 'fabric', curtain: 'velvet', boardA: 'satin', boardB: 'satin', boardC: 'satin', blackdoor: 'wood' },
        flags: {}, view: { exposure: 2.35 },
        colours: [
          { id: 'emerald-brass', label: 'Emerald & brass', chips: ['#1f4a3a', '#c8a064', '#d8a49a'], line: 'Deep green plaster, walnut and brass, with blush velvet' },
          { id: 'plum-ivory', label: 'Plum & ivory', chips: ['#5a2a3c', '#e6ddcc', '#1f6a6c'],
            line: 'Plum plaster, ivory boucle and brass, with teal velvet cushions',
            walls: 'Plum plaster: a wide brass-lined arch behind the bed, ribbed half-round pilasters, the arch to the wardrobes trimmed in brass',
            albedo: { paint: [.058, .031, .045], ceilp: [.78, .75, .72], sofa: [.82, .78, .70], accent: [.02, .13, .14], cushBeige: [.70, .62, .52], curtain: [.74, .68, .58] },
            kind: { sofa: 'fabric', accent: 'velvet', curtain: 'fabric' }, flags: { rug: 'plum' }, view: { exposure: 2.3 } }
        ] }
    ],
    /* the study's other themes (builders in study.js): parked, not in THEMES, until they are baked */
    study: [
      { id: 'japandi', label: 'Japandi calm', chips: ['#d9cdb8', '#b8925f', '#6f6a4a'],
        lead: 'A quiet study in limewash and pale oak: a long plank desk on trestles at the window, an open oak grid with shoji panels, a wall of oak slats with a small lit niche, paper lanterns under two beams.',
        line: 'Warm limewash, pale oak and oat linen, with black metal',
        walls: 'Limewash plaster; full-height oak slats with a small lit niche; an oak grid of square bays down the west wall',
        lighting: 'A paper lantern over the desk, a paper floor lamp, a lit strip under the top of the grid, the lit niche and a few small downlights',
        albedo: { paint: [.78, .73, .64], stone: [.78, .73, .64], ceilp: [.84, .81, .75], oak: [.64, .48, .31], walnut: [.11, .075, .05], boardA: [.66, .51, .34], boardB: [.58, .44, .29], boardC: [.71, .57, .39],
          sofa: [.74, .68, .57], linen: [.74, .68, .57], cushBeige: [.60, .54, .43], accent: [.30, .29, .18], throw: [.56, .50, .40], curtain: [.76, .70, .60], blind: [.86, .83, .76],
          pale: [.86, .82, .74], cane: [.72, .62, .45], alabaster: [.90, .86, .76], ceramic: [.76, .73, .66], potdark: [.07, .06, .05], pot: [.56, .40, .28], terracotta: [.50, .30, .19],
          trunk: [.12, .09, .06], blackdoor: [.64, .48, .31] },
        p: { boardA: [.58, .45, .30], boardB: [.54, .41, .27], boardC: [.62, .48, .32] },
        kind: { accent: 'fabric', boardA: 'wood', boardB: 'wood', boardC: 'wood', stone: 'matte', blackdoor: 'wood' },
        flags: {}, view: { exposure: 1.85 },
        colours: [
          { id: 'oat-oak', label: 'Oat & oak', chips: ['#d9cdb8', '#b8925f', '#6f6a4a'], line: 'Warm limewash, pale oak and oat linen, with an olive cushion' },
          { id: 'ash-charcoal', label: 'Ash & charcoal', chips: ['#4a4744', '#cdbfa6', '#9c4a24'],
            line: 'Pale ash limewash with one charcoal wall, pale ash and ivory linen, with a rust cushion',
            walls: 'Ash limewash, charcoal limewash behind an ash grid of square bays down the west wall; full-height ash slats with a small lit niche',
            albedo: { paint: [.68, .66, .61], stone: [.085, .08, .075], ceilp: [.82, .80, .76], oak: [.72, .63, .50], walnut: [.10, .09, .08], boardA: [.70, .62, .50], boardB: [.66, .58, .46], boardC: [.74, .66, .53],
              sofa: [.84, .82, .76], linen: [.84, .82, .76], cushBeige: [.74, .72, .66], accent: [.42, .13, .045], throw: [.30, .29, .27], curtain: [.70, .68, .63], blind: [.84, .82, .78],
              pale: [.84, .82, .78], cane: [.76, .70, .58], ceramic: [.84, .83, .80], pot: [.16, .15, .14], terracotta: [.62, .58, .52], blackdoor: [.72, .63, .50] },
            p: { boardA: [.62, .55, .44], boardB: [.58, .51, .40], boardC: [.66, .58, .46] },
            kind: { accent: 'velvet' }, view: { exposure: 1.95 } }
        ] },
      { id: 'walnut', label: 'Walnut modern', chips: ['#b9ad9c', '#6b4a33', '#a8532a'],
        lead: 'An executive study in greige and walnut: a floating desk before a full wall of walnut joinery with bronze shadow gaps, two lit niches and a lit bay of fluted glass, under a tray ceiling with a lit cove.',
        line: 'Greige plaster, rich walnut and oatmeal, with a rust cushion',
        walls: 'Greige plaster; a full wall of walnut panels with bronze shadow gaps, two lit open niches and a bay of fluted glass',
        lighting: 'A lit cove in a tray ceiling, a linear bronze pendant over the desk, a linear picture light, a slim floor lamp, the lit niches',
        albedo: { paint: [.49, .42, .33], ceilp: [.80, .77, .71], trim: [.49, .42, .33], walnut: [.147, .069, .033], boardA: [.56, .45, .33], boardB: [.51, .41, .30], boardC: [.60, .49, .36],
          sofa: [.69, .61, .49], linen: [.80, .77, .70], cushBeige: [.62, .55, .44], accent: [.39, .086, .023], throw: [.62, .55, .44], curtain: [.66, .60, .50], leather: [.17, .08, .04],
          brass: [.20, .12, .06], whitestone: [.70, .67, .62], ceramic: [.78, .75, .69], potdark: [.035, .03, .028], blackdoor: [.147, .069, .033] },
        p: { boardA: [.50, .40, .29], boardB: [.46, .37, .27], boardC: [.54, .43, .31], brass: [.46, .30, .16], whitestone: [.56, .54, .50] },
        kind: { accent: 'velvet', boardA: 'wood', boardB: 'wood', boardC: 'wood', blackdoor: 'wood' },
        flags: {}, view: { exposure: 2.0 }, dayExposure: 1.06,
        colours: [
          { id: 'greige-rust', label: 'Greige & rust', chips: ['#b9ad9c', '#6b4a33', '#a8532a'], line: 'Greige plaster, rich walnut and oatmeal, with a rust cushion' },
          { id: 'stone-bronze', label: 'Stone & bronze', chips: ['#cfcdc6', '#6b4a33', '#1f5a5c'],
            line: 'Pale stone-grey plaster, walnut and ivory, bronze, with a deep teal cushion',
            walls: 'Stone-grey plaster; a full wall of walnut panels with bronze shadow gaps, two lit open niches lined in ivory and a bay of fluted glass',
            albedo: { paint: [.60, .59, .56], trim: [.60, .59, .56], ceilp: [.84, .83, .80], sofa: [.80, .77, .70], linen: [.84, .82, .77], cushBeige: [.66, .64, .58], accent: [.02, .13, .14],
              throw: [.70, .68, .63], curtain: [.74, .72, .67] },
            view: { exposure: 1.9 } }
        ] },
      { id: 'deco', label: 'Deco study', chips: ['#1f4a3a', '#c8a064', '#d8a49a'],
        lead: 'A study of curves in deep plaster: three lit arched niches of books between ribbed pilasters, a curved desk with a fluted walnut front, a round stepped tray with a lit cove and a brass cluster of opal globes.',
        line: 'Deep green plaster, walnut and brass, with blush velvet',
        walls: 'Deep green plaster: three arched niches outlined in brass, ribbed half-round pilasters with globe sconces, the fan print between two more',
        lighting: 'A round tray with lit coves, a brass cluster of opal globes, globe sconces, a mushroom desk lamp, the lit niches',
        dayExposure: 1.2, lift: 1.35,
        albedo: { paint: [.034, .082, .06], ceilp: [.78, .77, .72], walnut: [.11, .055, .03], whitestone: [.78, .76, .72], boardA: [.70, .58, .42], boardB: [.64, .52, .37], boardC: [.74, .63, .47],
          sofa: [.50, .30, .27], accent: [.80, .76, .68], cushBeige: [.74, .66, .52], curtain: [.64, .56, .44], ceramic: [.82, .80, .76], potdark: [.03, .028, .026], bookInk: [.03, .07, .05],
          blackdoor: [.11, .055, .03] },
        p: { boardA: [.62, .50, .36], boardB: [.58, .46, .33], boardC: [.66, .55, .40], whitestone: [.56, .54, .50] },
        kind: { paint: 'satin', sofa: 'velvet', accent: 'fabric', curtain: 'velvet', boardA: 'satin', boardB: 'satin', boardC: 'satin', blackdoor: 'wood' },
        flags: {}, view: { exposure: 2.35 },
        colours: [
          { id: 'emerald-brass', label: 'Emerald & brass', chips: ['#1f4a3a', '#c8a064', '#d8a49a'], line: 'Deep green plaster, walnut and brass, with blush velvet' },
          { id: 'plum-ivory', label: 'Plum & ivory', chips: ['#5a2a3c', '#e6ddcc', '#1f6a6c'],
            line: 'Plum plaster, ivory boucle and brass, with a teal velvet armchair',
            walls: 'Plum plaster: three arched niches outlined in brass, ribbed half-round pilasters with globe sconces, the fan print between two more',
            albedo: { paint: [.058, .031, .045], ceilp: [.78, .75, .72], sofa: [.82, .78, .70], accent: [.02, .13, .14], cushBeige: [.70, .62, .52], curtain: [.74, .68, .58], bookInk: [.10, .04, .06] },
            kind: { sofa: 'fabric', accent: 'velvet', curtain: 'fabric' }, flags: { rug: 'plum' }, view: { exposure: 2.3 } }
        ] }
    ]
  };

  THEMES.living = THEMES.living.concat(PLANNED.living);
  THEMES.bedroom = THEMES.bedroom.concat(PLANNED.bedroom);
  THEMES.study = THEMES.study.concat(PLANNED.study);

  function merge(a, b) { var o = {}, k; for (k in (a || {})) o[k] = a[k]; for (k in (b || {})) o[k] = b[k]; return o; }
  function by(list, id) { for (var i = 0; i < (list || []).length; i++) if (list[i].id === id) return list[i]; return null; }
  /* which theme and colour an address means: look is a theme id (or, as before themes, a colour of the first theme).
     A parked theme (PLANNED) is found too, so that look=<its id> can be previewed; list() and rooms still offer only THEMES. */
  function resolve(room, look, colour) {
    var T = THEMES[room] || [], t = by(T, look) || by(PLANNED[room], look), c = null;
    if (!t) { t = T[0]; c = t ? by(t.colours, look) : null; }
    if (!t) return null;
    c = by(t.colours, colour) || c || t.colours[0];
    return { theme: t, colour: c, key: (t === T[0] ? c.id : t.id + (c === t.colours[0] ? '' : '-' + c.id)) };
  }
  function first(room) { var r = resolve(room, '', ''); return r ? r.key : ''; }
  function key(room, look, colour) { var r = resolve(room, look, colour); return r ? r.key : ''; }
  /* every theme-and-colour of a room, in order */
  function list(room) {
    var out = [];
    (THEMES[room] || []).forEach(function (t) { t.colours.forEach(function (c) { out.push(resolve(room, t.id, c.id)); }); });
    return out;
  }
  function lightName(room, look, night, colour) { var k = key(room, look, colour); return room + (k !== first(room) ? '-' + k : '') + (night ? '-night' : '') + '-light.webp'; }
  function stillName(room, look, colour) { var k = key(room, look, colour); return 'still-' + room + '-' + (k === first(room) ? '1400' : k) + '.webp'; }

  /* The library's light, the same for every room and look.
     Day is cool: the window carries the room, a little blue, and the lamps are on low.
     Night is warm: the sky falls to a faint blue, the lamps come up, and the picture is balanced back towards neutral
     so that white stays white (no sepia, no brown). Coves and strips come up least, so nothing burns out. */
  var OUTSIDE = { daylight: 1, sheer: 1, blind: 1, zebra: 1 };
  var DAY = { lamps: .5, sky: [1.22, 1.32, 1.5], fill: [.94, 1.02, 1.14], balance: [.965, 1, 1.05], exposure: 1.04, lift: .42 };
  /* Dark schemes by day: a colour (or theme) may carry `dayExposure` (a multiplier, about 1.15 to 1.25 for the dark ones) and
     `lift` (how much more the low tones are raised than DAY.lift, which every look gets by day so dark timber shows its grain).
     Both are the viewer only: no rebake. Night takes neither. Timber never goes darker than WOOD_FLOOR (about the walnut #6b4a33). */
  var WOOD_FLOOR = .083;
  var NIGHT = { lamps: 1.8, soft: { cove: .3, strip: .7, track: .6, downlight: .5, ribglow: .3 }, sky: [.02, .03, .058], fill: [.04, .04, .048], balance: [.95, .98, 1.05], exposure: .8, pool: 1.5, glow: 1.6 };
  /* the night grade for one room: a room lit mostly by its cove or mostly by its lamps sets its own levels in `nightGrade` */
  function nightFor(room) { var g = room.nightGrade || {}; return merge(merge(NIGHT, g), { soft: merge(NIGHT.soft, g.soft) }); }
  function graded(MATS, emit, night, N) {
    var out = {};
    MATS.forEach(function (m) {
      var e = emit[m.name] || m.emit, k;
      if (!e || e[0] + e[1] + e[2] <= 0 || m.name === 'bubble') return;
      if (OUTSIDE[m.name]) { k = night ? N.sky : DAY.sky; out[m.name] = [e[0] * k[0], e[1] * k[1], e[2] * k[2]]; }
      else { k = night ? (N.soft[m.name] || N.lamps) : DAY.lamps; out[m.name] = [e[0] * k, e[1] * k, e[2] * k]; }
    });
    return out;
  }
  /* a room spec for one theme and colour, by day or night: the room itself with its colours, light and make() adjusted */
  function variant(MATS, room, look, night, colour) {
    var r = resolve(room.id, look, colour) || { theme: {}, colour: {}, key: '' }, t = r.theme, c = r.colour, v = merge(room, {}), N = nightFor(room), T = night ? N : DAY;
    var flags = merge(merge({ theme: t.id || '' }, t.flags), c.flags);
    v.albedo = merge(merge(room.albedo, t.albedo), c.albedo);
    v.emit = merge(merge(room.emit, t.emit), c.emit);
    if (night) v.emit = merge(merge(v.emit, t.nightEmit), c.nightEmit);          // fittings a theme turns up after dark
    if (night) v.albedo = merge(merge(v.albedo, room.nightAlbedo), merge(t.nightAlbedo, c.nightAlbedo));          // a surface that reads too pale after dark (viewer only; the bake keeps its day colour)
    v.emit = merge(v.emit, graded(MATS, v.emit, night, N));
    v.p = merge(merge(room.p, t.p), c.p);
    v.kind = merge(merge(room.kind, t.kind), c.kind);
    if (night) v.kind = merge(v.kind, room.nightKind);          // a lit surface that should read as plain after dark
    MATS.forEach(function (m) {                             // the floor under dark timber
      if ((v.kind[m.name] || m.kind) !== 'wood') return;
      var a = v.albedo[m.name] || m.albedo, l = .2126 * a[0] + .7152 * a[1] + .0722 * a[2];
      if (l > 0 && l < WOOD_FLOOR) v.albedo[m.name] = [a[0] * WOOD_FLOOR / l, a[1] * WOOD_FLOOR / l, a[2] * WOOD_FLOOR / l];
    });
    v.view = merge(merge(merge(room.view, room.viewFor ? room.viewFor(flags) : null), t.view), c.view);
    var bal = v.view.balance || [1, 1, 1];
    v.view = merge(v.view, { lift: night ? 0 : DAY.lift * (c.lift || t.lift || 1), exposure: v.view.exposure * T.exposure * (night ? (c.nightExposure || t.nightExposure || 1) : (c.dayExposure || t.dayExposure || 1)), balance: [bal[0] * T.balance[0], bal[1] * T.balance[1], bal[2] * T.balance[2]] });
    if (night) {                                            // by night the pools on the walls and the halos round the lamps are stronger
      v.view.pool = (v.view.pool === undefined ? 1 : v.view.pool) * N.pool;
      v.view.glows = (v.view.glows || []).map(function (g) { var o = g.slice(); o[4] = (o[4] || 0) * N.glow; return o; });
    }
    v.softboxes = (room.softboxes || []).concat(night ? [] : (room.softboxesDay || [])).map(function (x) { return [[x[0][0] * T.fill[0], x[0][1] * T.fill[1], x[0][2] * T.fill[2]]].concat(x.slice(1)); });
    v.make = function (K) { return room.make(K, flags); };
    v.look = t.id || ''; v.colour = c.id || ''; v.key = r.key; v.night = !!night;
    return v;
  }

  var api = { rooms: THEMES, planned: PLANNED, resolve: resolve, key: key, first: first, list: list, lightName: lightName, stillName: stillName, variant: variant };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else host.LibLooks = api;
})(this);
