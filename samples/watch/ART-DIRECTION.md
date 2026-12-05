# Ghatika: art direction (identity: quiet luxury)

**Three adjectives:** hushed · enamelled · exact.

Ghatika is a Udaipur watch maison that makes 300 hand-finished watches a year. The site should feel like opening a watch
box at night: a deep grand-feu enamel surface, a single champagne hairline, and one object lit very precisely.
Nothing shouts; everything is measured.

## Palette
| Token | Hex | Use |
|---|---|---|
| enamel-0 | `#08151f` | page ground (the darkest enamel, never pure black) |
| enamel-1 | `#0e2232` | panels, the configurator stage |
| enamel-2 | `#15304a` | raised surfaces, selected rows |
| porcelain | `#f2f4f2` | reading surfaces (articles, checkout, back office): a cool white, never cream |
| porcelain-2 | `#e6eae8` | porcelain panels |
| champagne | `#c9ad7c` | the only accent: hairlines, the primary action, active states |
| text on enamel | `#ecefee` / muted `#9fb1bd` | |
| text on porcelain | `#0e2232` / muted `#4f5f6a` | |
| hairline | `rgba(201,173,124,.28)` on enamel, `rgba(14,34,50,.14)` on porcelain | 1 px, everywhere a box would be |

## Type
- **Display: Prata** (a high-contrast Didone), upright only, sentence case, tracking −0.01em, used large and sparingly. No italics, ever.
- **Text and UI: Jost** (geometric, 300/400/500). Body 17 px / 1.65; UI 14 px; small labels 12.5 px in sentence case.
- Prices and figures: Jost with tabular figures; ₹ comes from a 1 KB subset.
- Never: italic accent words, mono-caps eyebrows, black pills.

## Layout
- **A dial, not a page:** compositions are centred on a vertical axis, with content placed at "hour positions" around it.
  Text columns are narrow (52–60 ch); objects are large and centred; asymmetry only where a macro image bleeds off one edge.
- Sections are introduced by a **chapter ring** in the margin, not an eyebrow.
- Photographs are cropped in a **jharokha arch** (rounded top), framed by a double hairline 6 px apart.
- Spacing on a 4 px base; vertical rhythm 96/144 px between sections; radius 0 (arches are the only curves).

## Motion
- Slow macro: 1.6–2.4 s, `cubic-bezier(.22,.61,.12,1)`; images settle from 1.06 to 1; hairlines draw from the centre outwards.
- Counters tick in steps, six a second, like a 21,600 vph seconds hand. Nothing bounces, nothing fades up from below.
- The 3D watch is the only thing that moves continuously. Reduced motion: every state is final and static.

## Three signature components
1. **Chapter ring:** a 56 px hairline circle with 60 minute ticks and an hour numeral (XII, III, VI, IX) set in Prata; a fine
   champagne hand turns to its numeral as the section enters. It replaces eyebrows and numbers the story like hours on a dial.
2. **Caliper rule:** a dimension line with end ticks and a measurement ("39.0 mm", "38 days", "21,600 vph"), drawn on scroll.
   It is the section divider and the spec-sheet row.
3. **Jharokha frame:** arch-topped image crops with a double champagne hairline, from the carved windows of Udaipur's palaces.

## The signature moment
The scroll-scrubbed exploded view of a three.js watch (crystal, bezel, hands, dial, movement, caseback, strap), with callouts
that type themselves beside each part, a mid-sequence turn-over that shows the finished calibre, and a configurator lit by a
Poly Haven studio HDRI with turntable, caseback and wrist-shot modes.

## References (technique, not look)
Apple product pages (scroll-scrubbed reveal) · Cartier Watches & Wonders 2026 (macro pacing) · GQ & AP by Immersive Garden
(editorial restraint) · Santioni Spirits by Active Theory (a lit object as the hero).
