# Atelier Nori: art direction (28 Nov 2026, "one wall, one afternoon")

**Three adjectives:** lit, measured, hand-finished.

**The one idea.** The whole site is a single lime-plastered wall, and the studio's method is played out on it. The first screen is one afternoon: the visitor scrolls and the west window's light crosses the headline from ten past four until dusk, the studio's pencil marks the half hours on a datum line, a sofa is drawn where the four o'clock light fell, and a lamp comes on when the sun has gone. After that the same wall is limewashed a new colour for each room, prints are pinned to it, it becomes the oak table the samples lie on, and it ends in the colour the visitor chose.

Nothing on the page is a card floating on a background. Things are pressed into the wall (headlines), pinned to it (photographs), pencilled on it (notes, the datum, the drawing), or lying on the table (samples, fee sheets, the booking note).

## Palette
| Name | Hex | Where |
|---|---|---|
| Bare lime (N-00) | `#E6DFD2` | the wall before any limewash; page background |
| Paper | `#F4EFE6` | fee sheet, booking note, sample tags, chat panel |
| Ink | `#1F1B17` | text, buttons |
| Pencil | `#5A5148` | handwriting, datum line, drawings (`#463E36` on coloured walls) |
| Brass | `#9A7A3A` / `#C7A45A` | the pin on the datum, print pins, kept-sample dots, step numerals |
| Rice paper (N-03) | `#D9C8AC` | the last wall until the visitor chooses one |
| Hill sage (N-07) | `#A3B096` | House on the hill |
| Turmeric (N-09) | `#C9A24E` | chart only |
| Kiln clay (N-12) | `#C2917A` | The long table |
| Monsoon (N-14) | `#8D9AA6` | chart only |
| Indigo vat (N-16) | `#44566B` | chart only |
| Sumi (N-19) | `#221E1B` wall, `#3A332E` chip | The tea room |

The eight limewashes are the only colours. There is no separate accent. On dark walls ink becomes chalk `#F1E9DC`.

## Type
- **Marcellus** for headlines and numerals. Headlines are never printed: with the wall running they are transparent text and the shader presses them into the plaster (or gilds them in the tea room).
- **Instrument Sans** 400/500/600 for everything that is read.
- **Reenie Beanie** for the designer's pencil only: hour marks, notes on prints, the booking summary. Never for body copy.
- Labels are "dimension strings": a short measured line with end ticks, then the words in sentence case. No capitals with tracking.

## Layout rules
- Square corners (1 to 3 px). No rounded cards, no drop-shadowed boxes: shadows are cast by the wall's own light.
- The hero headline is one line on a desk (sized from the viewport so it always fits) and two lines on a phone, with the datum line under it.
- Rooms alternate sides. One large print and one small one per room, each with an honest caption and photo credit.
- Each room shows its limewash chip, its total, and a link to its own page with the itemised bill.
- 4 px spacing step; page gutter `clamp(20px, 5.4vw, 88px)`.

## Motion rules (each one carries meaning)
- **The afternoon** (hero, pinned for 250vh; 215vh on phones): scroll is the clock. Light geometry, colour, ambient and sun direction are keyed in `data-keys` on the section.
- **Arrival**: when the wall wakes at the top of the page the light travels from half past two to ten past four and the hour marks are made in order.
- **Limewash**: each room's colour is brushed on in bands as it scrolls into view, wet first, then dry.
- **Pressing**: a headline sinks into the plaster when it first comes into view.
- **Prints** sway a little with scroll speed; **the lamp** in the tea room follows the pointer (and follows the scroll on touch).
- **The board** on the table is painted in the chosen limewash; the last wall and the footer are repainted to match.
- The hero's plaster is "still wet": the pointer leaves grooves that trowel themselves out.
- Reduced motion, no WebGL, or no JavaScript: the afternoon is laid out flat (all four paragraphs, all marks, the finished drawing), each section paints its own colour in CSS, and prints are ordinary framed images. Nothing is missing.

## Signature components
1. **The wall** (`wall.js`): one WebGL2 fragment shader on a fixed canvas, read entirely from the DOM (`data-paint`, `data-light`, `data-keys`, `data-relief`, `.print`, `data-cast`, `.smp`, `.board`).
2. **The afternoon**: datum line, hour ticks, the brass pin (a slider: drag it or use the arrow keys), four paragraphs that change with the hour, the pencil elevation, the lamp.
3. **The studio table**: eight samples to drag and keep, the limewash chart, the board.
4. **Two sheets of paper**: the fee sheet with a first number, and how it goes.
5. **The booking note**: room, place, day and hour, details; it carries the wall, the kept samples and the first number to the studio desk.
6. **Room pages** (`hill.html`, `table.html`, `tea.html`): the brief, a light study with hours to press, the bill, the weeks on site.

## How it is built
- Layers: sections paint their wall colour in CSS; the canvas (`z-index:1`) lies over that and under the words (`z-index:2`). So the page is complete before the canvas wakes, and contrast tools read the real colour behind every line.
- The canvas wakes on the visitor's first move, or 1.4 s after load. The shader compiles without blocking where the browser allows.
- Fonts are requested without holding up the first paint.
- To add a room: a `section.room` with `data-paint` and `data-light`; add its page in `site-src/lab/src/samples/nori-rooms.py` and run it.
- Room pages are generated: `python3 site-src/lab/src/samples/nori-rooms.py` (it copies the footer and the version number from `index.html`).

## References (for the feeling, not the layout)
Lime plaster and limewash sample boards; an architect's site notebook with dimension strings; Oryzo's single-material confidence; the sun slider on Aaranya, turned into a pencil ruler.

## Not to do
No italic accent word, no gradient blobs, no glass panels, no rounded pill buttons, no stock "luxury" gold on black outside the tea room, no captions that claim a photograph is the studio's own work.
