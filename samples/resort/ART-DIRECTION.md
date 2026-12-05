# Starlight Ridge · art direction: hill dusk

**Unhurried, luminous, rooted.** A Kumaon ridge seen across one day. The site is lit, not decorated: emphasis comes from light and colour, the way a window comes on at dusk, never from an italic accent word.

## Palette (day to night)
| Token | Hex | Use |
|---|---|---|
| mist | `#E4E1EA` | the day background: dawn haze, lilac-grey (never cream) |
| haze | `#D6D2DF` | alternate light sections, cards on mist |
| frost | `#F2F0F5` | inputs, panels, the brightest light surface |
| ink | `#1C1A26` | text on mist (a plum-black, not pure black) |
| slate | `#5B5768` | secondary text |
| ridge-1 / 2 / 3 | `#9A9CB8` `#6E7296` `#454A70` | painterly ridge layers only |
| alpenglow | `#D79A92` | the pink on the snow; illustration and charts only |
| dusk | `#2A2140` | evening sections |
| night | `#0B1020` | night sections, footer, back-office sidebar |
| ember | `#87390F` | the one accent on light: lit words, links, state (6.2:1 on mist, 5.4:1 on haze) |
| lamp | `#F1B266` | the same accent at night, and the primary button fill |

## Type
- **Alegreya** (humanist serif, 400–600): display and long reading. Upright always; large sizes at 400, tight leading 0.98–1.05.
- **Alegreya Sans** (its humanist sibling, 400/500/700): UI, labels, prices, the back office. Tabular figures for rates and dates.
- Emphasis: a "lit" word changes colour (ember by day, lamp with a soft glow by night), and only when the word is about light or time, at most once on a page. Every other heading is one face and one colour. No italics in headings, no mono, no tracked caps eyebrows.

## Layout
- Section markers are **hours, not eyebrows**: each section carries the time of day it belongs to (06:20, 09:00 … 21:30) in serif numerals in the left margin, so every page reads as one day.
- Photographs are cropped as **views**: landscapes as wide panoramic strips (21:9), interiors as tall doorway crops (4:5). Nothing square except the map.
- Light sections sit on mist and haze; evening sections on dusk; night sections and the footer on night. **Painterly ridge layers** (three silhouettes in the ridge colours) sit between day and night, so the page walks downhill into the evening.
- Hairlines, 6 px radius on buttons and panels, 2 px on images. Generous but not empty: every gap carries a marker, a caption or a ridge.

## Motion
- Light, not slide: reveals rise like a sunrise line (clip from the bottom) and settle; 1.1–1.6 s, ease-out sine or expo. Nothing bounces.
- The first screen never waits for script: it rises with CSS, and the scroll-motion stack (GSAP, Lenis) joins on the first touch or a couple of seconds after load.
- The hero is the clock: scroll moves the hour, the copy follows the hour, lamps come on one by one.
- Hover states warm up (lamp glow on buttons, images brighten slightly); focus rings are lamp/ember.
- Reduced motion: every state is instant and the hero becomes a still frame with the day listed.

## Signature components (non-template)
1. **The ridge at the real hour:** the hero opens at the time it is on the ridge now (IST), under that day's sun and moon, and scrolling runs the day round from there. "Your dates" carry the ridge to their season (winter snow, buransh in March, monsoon cloud in July).
1a. **Choose your window:** at dusk the thirteen windows are the thirteen rooms. Taken rooms glow, free ones show a faint frame; choose one and the booking opens with that room.
2. **Hour markers and the day-graded page:** section markers are times of day; sections darken from mist to dusk to night.
3. **Painterly ridge dividers** between day and night sections, in the ridge palette, and **the last frame of the day** as the footer: the range under stars with the thirteen rooms lit, and the name at normal size (no giant wordmark).
4. **The lantern concierge:** a small paper lantern that glows warmer when the chat opens; the panel unfolds from it like light from a door.

## References (techniques only)
Immersive Garden (luxury pacing, light as the transition), Firewatch-style layered landscape painting (aerial perspective), Aman's restraint in copy, Awwwards hotel and travel category for booking-flow clarity.
