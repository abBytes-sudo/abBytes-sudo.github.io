/* Built by site-src/build-designers.sh from site/rooms/library/models.js. Do not edit. */
(function (window) {
/* The 3D model library: one entry per model.
   To add a model, add an object to MODELS. Fields:
     group  which section it sits in (must match a GROUPS id)
     name   what it is called
     line   one short line under the name
     still  a picture of it (path from this page, or a full address)
     open   where the live 3D view is (path from this page, or a full address)
     looks  optional: [ [label, hash], ... ] to jump straight to a look
     status 'ready' | 'working' (being improved) | 'building' (no link yet) | 'next' (no link yet) */

/* Pricing (10 Dec): one theme = base; each extra theme added to make it a configurator = perTheme.
   e.g. 3 themes = 2000 + 2*1000 = 4000; all 7 living-room looks = 8000. A model sells at one theme only until it has more than one finished look. */
window.PRICING = { base: 2000, perTheme: 1000, currency: 'INR' };

window.GROUPS = [
  { id: 'living',  name: 'Living rooms' },
  { id: 'bedroom', name: 'Bedrooms' },
  { id: 'kitchen', name: 'Kitchens' },
  { id: 'more',    name: 'Other rooms' },
  { id: 'commercial', name: 'Commercial spaces' }
];

var CFG = '../room-configurator/';
var RL = '../room-library/';
var CL = '../commercial-library/';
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
    still: '../model-library/img/still-living-700.webp', open: '../model-library/#living', status: 'ready',
    looks: [['Fluted modern', 'living&look=fluted'], ['Japandi calm', 'living&look=japandi'], ['Panelled classic', 'living&look=classic'], ['Deco lounge', 'living&look=deco']] },

  { group: 'bedroom', name: 'Bedroom, seven looks', line: 'Bed, wardrobe and TV unit in each look',
    still: CFG + 'img/still-bedroom.webp', open: CFG + '#room=bedroom', status: 'ready',
    looks: HOME_LOOKS.map(function (l) { return [l[0], 'room=bedroom&' + l[1]]; }) },
  { group: 'bedroom', name: 'Bedroom with panelled walls', line: 'Panelled walls, cane headboard, arched niche',
    still: '../model-library/img/still-bedroom-700.webp', open: '../model-library/#bedroom', status: 'ready',
    looks: [['Panelled & cane', 'bedroom&look=panelled'], ['Japandi calm', 'bedroom&look=japandi'], ['Walnut modern', 'bedroom&look=walnut'], ['Deco suite', 'bedroom&look=deco']] },

  { group: 'kitchen', name: 'Island kitchen with breakfast table', line: 'Four looks, day and night',
    still: CFG + 'img/still-kitchen.webp', open: CFG + '#room=kitchen', status: 'ready', looks: kitchenLooks('kitchen') },
  { group: 'kitchen', name: 'Parallel kitchen with utility', line: 'Two facing runs, a utility behind reeded glass',
    still: CFG + 'img/still-kitchen-parallel.webp', open: CFG + '#room=kitchen-parallel', status: 'ready', looks: kitchenLooks('kitchen-parallel') },
  { group: 'kitchen', name: 'L-shaped kitchen with breakfast counter', line: 'Magic corner, OTG tower, hob and chimney',
    still: CFG + 'img/still-kitchen-l.webp?v=2', open: CFG + '#room=kitchen-l', status: 'ready', looks: kitchenLooks('kitchen-l') },
  { group: 'kitchen', name: 'Large island kitchen, wet and dry', line: 'Wet kitchen behind steel glass, coffee niche',
    still: CFG + 'img/still-kitchen-island.webp?v=2', open: CFG + '#room=kitchen-island', status: 'ready', looks: kitchenLooks('kitchen-island') },

  { group: 'more', name: 'Study', line: 'Bookshelves both sides, desk for two',
    still: '../model-library/img/still-study-700.webp', open: '../model-library/#study', status: 'ready',
    looks: [['Painted library', 'study&look=library'], ['Japandi calm', 'study&look=japandi'], ['Walnut modern', 'study&look=walnut'], ['Deco study', 'study&look=deco']] },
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
    still: RL + 'img/still-kids.webp', open: RL + '#room=kids', status: 'ready',
    looks: [['Meadow house', 'room=kids&look=meadow'], ['Navy bunk', 'room=kids&look=ocean'],
            ['Blush & cane', 'room=kids&look=blush'], ['Sunny play', 'room=kids&look=sunny']] },
  { group: 'more', name: 'Pooja room', line: 'Four looks: a mandir with lit screen, niches with diyas, a brass bell, doors with a jaali',
    still: RL + 'img/still-pooja.webp', open: RL + '#room=pooja', status: 'ready',
    looks: [['White marble & gold', 'room=pooja&look=marble'], ['Carved teak', 'room=pooja&look=teak'],
            ['Sandstone jaali', 'room=pooja&look=sandstone'], ['Fluted oak & brass', 'room=pooja&look=oak']] },
  { group: 'more', name: 'Walk-in wardrobe', line: 'Four looks: wardrobes down both sides, an island, a dressing table, a full-length mirror',
    still: RL + 'img/still-wardrobe.webp', open: RL + '#room=wardrobe', status: 'ready',
    looks: [['Champagne glass', 'room=wardrobe&look=champagne'], ['White & oak', 'room=wardrobe&look=white'],
            ['Smoked & black', 'room=wardrobe&look=smoked'], ['Blush boutique', 'room=wardrobe&look=blush']] },
  { group: 'more', name: 'Balcony sit-out', line: 'Four looks: a teak swing, a cane pod, an outdoor sofa or a built-in seat, with planters and trees beyond',
    still: RL + 'img/still-balcony.webp', open: RL + '#room=balcony', status: 'ready',
    looks: [['Teak swing', 'room=balcony&look=swing'], ['Garden', 'room=balcony&look=garden'],
            ['Lounge', 'room=balcony&look=lounge'], ['Baithak', 'room=balcony&look=baithak']] },

  { group: 'commercial', name: 'Boardroom', line: 'Four looks: stone and skylight, indigo studio, glass and graphite, limewash and oak', still: CL + 'img/still-boardroom.webp', open: CL + '#room=boardroom', status: 'ready',
    looks: [['Stone & skylight','room=boardroom&look=stone'],['Indigo studio','room=boardroom&look=indigo'],['Glass & graphite','room=boardroom&look=graphite'],['Limewash & oak','room=boardroom&look=limewash']] },
  { group: 'commercial', name: 'Restaurant dining hall', line: 'Three looks: flared plaster columns over green terrazzo, a hall of lanterns, a painted mural hall',
    still: CL + 'img/still-restaurant.webp', open: CL + '#room=restaurant', status: 'ready',
    looks: [['Flared columns', 'room=restaurant&look=columns'], ['Lantern hall', 'room=restaurant&look=lantern'], ['Mural hall', 'room=restaurant&look=mural']] },
  { group: 'commercial', name: 'Hotel lobby', line: 'One design: a hardwood pavilion over a black reflecting pool, stepping stones to a sandstone reception, lanterns and a gallery above',
    still: CL + 'img/still-lobby.webp', open: CL + '#room=lobby', status: 'ready' },
  { group: 'commercial', name: 'Coffee shop', line: 'One design: chocolate lacquer walls, a curved walnut counter under opal globes, burgundy marble tables and cognac leather chairs',
    still: CL + 'img/still-cafe.webp', open: CL + '#room=cafe', status: 'ready' },
  { group: 'commercial', name: 'Diner', line: 'One design: a walnut counter banded in oxblood and brass, channel-back oxblood booths, a smoky bronze mirror and a chequered marble floor',
    still: CL + 'img/still-diner.webp', open: CL + '#room=diner', status: 'ready' },
  { group: 'commercial', name: 'Jewellery store', line: 'One design: velvet-lined vitrines under pin spots, seated counters and a curtained bridal room',
    still: CL + 'img/still-jewellery.webp', open: CL + '#room=jewellery', status: 'ready' },
  { group: 'commercial', name: 'Skin clinic', line: 'One design: a fluted ivory desk under a gilded dome, arched niches, olive velvet and bouclé',
    still: CL + 'img/still-clinic.webp', open: CL + '#room=clinic', status: 'ready' },
  { group: 'commercial', name: 'Bakery', line: 'One design: a Parisian pâtisserie with a brass vitrine on black marble, a black lacquer bread wall, opal globes and a cabochon floor',
    still: CL + 'img/still-bakery.webp', open: CL + '#room=bakery', status: 'ready' },
  { group: 'commercial', name: 'Office reception', line: 'Three looks: a green marble desk before a lit fluted oak wall, a slatted timber ribbon, a backlit glass-block wall',
    still: CL + 'img/still-reception.webp', open: CL + '#room=reception', status: 'ready',
    looks: [['Green stone', 'room=reception&look=stone'], ['Timber ribbon', 'room=reception&look=ribbon'], ['Glass block', 'room=reception&look=glassblock']] },
  { group: 'commercial', name: 'Open-plan workspace', line: 'Three looks: a newsroom round a fluted walnut hub, arched velvet alcoves in birch, a north-light drafting studio',
    still: CL + 'img/still-workspace.webp', open: CL + '#room=workspace', status: 'ready',
    looks: [['Newsroom', 'room=workspace&look=newsroom'], ['Birch & felt', 'room=workspace&look=birch'], ['Studio north-light', 'room=workspace&look=studio']] },
  { group: 'commercial', name: 'Retail store', line: 'One design: a walnut atelier with an oxblood fluted screen, brass rails and lamps, rust velvet and smoked oak',
    still: CL + 'img/still-retail.webp', open: CL + '#room=retail', status: 'ready' },
  { group: 'commercial', name: 'Salon', line: 'One design: oxblood fluted walls, a terrazzo wash island floating on light, velvet wash chairs and a backlit onyx mirror',
    still: CL + 'img/still-salon.webp', open: CL + '#room=salon', status: 'ready' },
  { group: 'commercial', name: 'Gym', line: 'One design: a members-club gym with a 40 ft black steel rig under fluted walnut, brass, cognac leather and dark smoked oak',
    still: CL + 'img/still-gym.webp', open: CL + '#room=gym', status: 'ready' },
  { group: 'commercial', name: 'Ice-cream parlour', line: 'One design: a striped tented ceiling over ivory fluted plaster, an oxblood velvet seat round a fluted column and an arched bronze mirror',
    still: CL + 'img/still-icecream.webp', open: CL + '#room=icecream', status: 'ready' },
  { group: 'commercial', name: 'Dental clinic', line: 'One design: a long aquarium set into deep green walls, a backlit onyx reception in bronze, cognac velvet chairs on smoked oak',
    still: CL + 'img/still-dental.webp', open: CL + '#room=dental', status: 'ready' },
  { group: 'commercial', name: 'Co-working lounge', line: 'One design: a long walnut table on smoked oak, oxblood velvet steps under fluted walnut, a bottle-green and cognac lounge corner',
    still: CL + 'img/still-coworking.webp', open: CL + '#room=coworking', status: 'ready' },
  { group: 'commercial', name: 'Pharmacy', line: 'One design: a bright luxury pharmacy in ivory, walnut and brass, aisles leading to a lit travertine dispensing counter with a deep teal band',
    still: CL + 'img/still-pharmacy.webp', open: CL + '#room=pharmacy', status: 'ready' },
  { group: 'commercial', name: 'Cocktail bar', line: 'One design: an island bar in black oak and green marble under a canopy of hanging coupes, oxblood leather and brass lamps',
    still: CL + 'img/still-cocktail.webp', open: CL + '#room=cocktail', status: 'ready' },
  { group: 'commercial', name: 'Eyewear store', line: 'One design: olive walls, lit glass shelves of frames over walnut drawers and a cognac leather fitting island, on travertine herringbone',
    still: CL + 'img/still-eyewear.webp', open: CL + '#room=eyewear', status: 'ready' },
  { group: 'commercial', name: 'Yoga studio', line: 'One design: a glowing alabaster disc on a curved wall of reeded lime plaster, alabaster lanterns and wide oak boards',
    still: CL + 'img/still-yoga.webp', open: CL + '#room=yoga', status: 'ready' },
  { group: 'commercial', name: 'Sneaker store', line: 'One design: a wall of lit ivory lacquer boxes with one shoe in each, a bronze rig and a leather try-on bench on dark terrazzo',
    still: CL + 'img/still-sneaker.webp', open: CL + '#room=sneaker', status: 'ready' },
];

/* Public snapshot: finished rooms only */
window.MODELS = window.MODELS.filter(function (m) { return m.status === 'ready' || m.open === '../model-library/#living' || /room=kids$/.test(m.open); });
window.MODELS.forEach(function (m) { m.status = 'ready'; });

self.MODELS_ALL = window.MODELS;
})({});
