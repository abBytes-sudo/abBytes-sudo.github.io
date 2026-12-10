/* The 3D model library: one entry per model.
   To add a model, add an object to MODELS. Fields:
     group  which section it sits in (must match a GROUPS id)
     name   what it is called
     line   one short line under the name
     still  a picture of it (path from this page, or a full address)
     open   where the live 3D view is (path from this page, or a full address)
     looks  optional: [ [label, hash], ... ] to jump straight to a look
     status 'ready' | 'working' (being improved) | 'building' (no link yet) | 'next' (no link yet) */

/* Pricing (Abhishek, 10 Dec): one theme = base; each extra theme added to make it a configurator = perTheme.
   e.g. 3 themes = 2000 + 2*1000 = 4000; all 7 living-room looks = 8000. A model sells at one theme only until it has more than one finished look. */
window.PRICING = { base: 2000, perTheme: 1000, currency: 'INR' };

window.GROUPS = [
  { id: 'living',  name: 'Living rooms' },
  { id: 'bedroom', name: 'Bedrooms' },
  { id: 'kitchen', name: 'Kitchens' },
  { id: 'more',    name: 'Other rooms' }
];

var CFG = '../room-configurator/';
var RL = '../room-library/';
var HOME_LOOKS = [
  ['Warm marble & brass', 'look=marble-brass'], ['Walnut modern', 'look=walnut'],
  ['Ivory classic', 'look=ivory-classic'], ['Jaipur jewel', 'look=jaipur'],
  ['Soft Japandi', 'look=japandi'], ['Monochrome luxe', 'look=monochrome'],
  ['Terracotta & sand', 'look=terracotta']
];
var KITCHEN_LOOKS = [['Warm wood & brass', 'look=warm-wood'], ['Matte black & stone', 'look=black-stone'],
  ['White & marble', 'look=white-marble'], ['Sage & earthy oak', 'look=sage-oak']];
function kitchenLooks(room) { return KITCHEN_LOOKS.map(function (l) { return [l[0], 'room=' + room + '&' + l[1]]; }); }

window.MODELS = [
  { group: 'living', name: 'Living room, seven looks', line: 'Change the whole look or one part at a time',
    still: CFG + 'img/still-living.webp', open: CFG + '#room=living', status: 'ready',
    looks: HOME_LOOKS.map(function (l) { return [l[0], 'room=living&' + l[1]]; }) },
  { group: 'living', name: 'Living & dining with bar', line: 'One open room: sofa, fluted divider, dining for six',
    still: '../model-library/img/still-living-700.webp', open: '../model-library/#living', status: 'working',
    looks: [['Stone & walnut', 'living&look=stone-walnut'], ['Ink & pale oak', 'living&look=ink-oak'], ['Sage & linen', 'living&look=sage-linen'], ['Charcoal & cognac', 'living&look=charcoal-cognac']] },

  { group: 'bedroom', name: 'Bedroom, seven looks', line: 'Bed, wardrobe and TV unit in each look',
    still: CFG + 'img/still-bedroom.webp', open: CFG + '#room=bedroom', status: 'ready',
    looks: HOME_LOOKS.map(function (l) { return [l[0], 'room=bedroom&' + l[1]]; }) },
  { group: 'bedroom', name: 'Bedroom with panelled walls', line: 'Panelled walls, cane headboard, arched niche',
    still: '../model-library/img/still-bedroom-700.webp', open: '../model-library/#bedroom', status: 'working',
    looks: [['Sage & pale oak', 'bedroom&look=sage-oak'], ['Blush & walnut', 'bedroom&look=blush-walnut'], ['Midnight & oak', 'bedroom&look=midnight-oak'], ['Limewash & black oak', 'bedroom&look=limewash-black']] },

  { group: 'kitchen', name: 'Island kitchen with breakfast table', line: 'Four looks, day and night',
    still: CFG + 'img/still-kitchen.webp', open: CFG + '#room=kitchen', status: 'ready', looks: kitchenLooks('kitchen') },
  { group: 'kitchen', name: 'Parallel kitchen with utility', line: 'Two facing runs, a utility behind reeded glass',
    still: CFG + 'img/still-kitchen-parallel.webp', open: CFG + '#room=kitchen-parallel', status: 'ready', looks: kitchenLooks('kitchen-parallel') },
  { group: 'kitchen', name: 'L-shaped kitchen with breakfast counter', line: 'Magic corner, OTG tower, hob and chimney',
    still: CFG + 'img/still-kitchen-l.webp', open: CFG + '#room=kitchen-l', status: 'ready', looks: kitchenLooks('kitchen-l') },
  { group: 'kitchen', name: 'Large island kitchen, wet and dry', line: 'Wet kitchen behind steel glass, coffee niche',
    still: CFG + 'img/still-kitchen-island.webp', open: CFG + '#room=kitchen-island', status: 'ready', looks: kitchenLooks('kitchen-island') },

  { group: 'more', name: 'Study', line: 'Bookshelves both sides, desk for two',
    still: '../model-library/img/still-study-700.webp', open: '../model-library/#study', status: 'working',
    looks: [['Greige & leather', 'study&look=greige-leather'], ['Forest & cognac', 'study&look=forest-cognac'], ['Pale oak & linen', 'study&look=oak-linen'], ['Navy & tan', 'study&look=navy-tan']] },
  { group: 'more', name: 'Master bathroom', line: 'Four looks: double vanity, walk-in shower, freestanding bath',
    still: RL + 'img/still-bathroom.webp', open: RL + '#room=bathroom', status: 'ready',
    looks: [['Statuario & brass', 'room=bathroom&look=statuario'], ['Graphite spa', 'room=bathroom&look=graphite'],
            ['Sage zellige', 'room=bathroom&look=sage'], ['Onyx & bronze', 'room=bathroom&look=onyx']] },
  { group: 'more', name: 'Dining room for six', line: 'Four looks: crockery unit, sideboard, tray ceiling',
    still: RL + 'img/still-dining.webp', open: RL + '#room=dining', status: 'ready',
    looks: [['Walnut & brass', 'room=dining&look=walnut'], ['Ivory classic', 'room=dining&look=ivory'],
            ['Teak & cane', 'room=dining&look=teak'], ['Charcoal & oak', 'room=dining&look=charcoal']] },
  { group: 'more', name: 'Home office', line: 'Four looks: wall of lit shelves, desk, reading corner by the window',
    still: RL + 'img/still-office.webp', open: RL + '#room=office', status: 'ready',
    looks: [['Walnut library', 'room=office&look=library'], ['Oak & white', 'room=office&look=scandi'],
            ['Navy & brass', 'room=office&look=navy'], ['Graphite studio', 'room=office&look=studio']] },
  { group: 'more', name: 'Kids’ room', line: 'Four looks: a bed for each age, cubbies, a desk under the window, a play corner',
    still: RL + 'img/still-kids.webp', open: RL + '#room=kids', status: 'working',
    looks: [['Meadow house', 'room=kids&look=meadow'], ['Navy bunk', 'room=kids&look=ocean'],
            ['Blush & cane', 'room=kids&look=blush'], ['Sunny play', 'room=kids&look=sunny']] },
  { group: 'more', name: 'Pooja room', line: 'Four looks: a mandir with lit screen, niches with diyas, a brass bell, doors with a jaali',
    still: RL + 'img/still-pooja.webp', open: RL + '#room=pooja', status: 'working',
    looks: [['White marble & gold', 'room=pooja&look=marble'], ['Carved teak', 'room=pooja&look=teak'],
            ['Sandstone jaali', 'room=pooja&look=sandstone'], ['Fluted oak & brass', 'room=pooja&look=oak']] },
  { group: 'more', name: 'Walk-in wardrobe', line: '', status: 'next' },
  { group: 'more', name: 'Balcony sit-out', line: '', status: 'next' }
];

/* Public snapshot: finished rooms only */
window.MODELS = window.MODELS.filter(function (m) { return m.status === 'ready' || m.open === '../model-library/#living' || /room=kids$/.test(m.open); });
window.MODELS.forEach(function (m) { m.status = 'ready'; });
