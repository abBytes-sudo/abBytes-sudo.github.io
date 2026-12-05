# Sthira Design-Build · art direction: "Engineering drawing sheet"

The whole site is a set of construction drawings that happens to be interactive. Every screen is a **sheet**: a hairline
border, a title block, dimension lines between sections, grid bubbles for navigation, and red-pencil markup where something
matters. The 3D building is the drawing coming true.

## Three adjectives
**Precise · legible · accountable.**
Precise: every line means a measurement. Legible: a site engineer can read it on a phone in the sun. Accountable: the
numbers are signed, dated and revised, like a drawing.

## Palette (one main colour, one markup colour)
| Token | Hex | Use |
|---|---|---|
| `--paper` | `#F4F6F7` | drafting paper, the page |
| `--grid` | `rgba(31,79,216,.07)` | a faint blue 8 mm grid on the paper (CSS background on the sheet, not an overlay) |
| `--paper-2` | `#E8ECEF` | bands, table heads |
| `--card` | `#FFFFFF` | raised surfaces |
| `--ink` | `#16202A` | text, linework, dark bands |
| `--ink-2` | `#1E2B38` | panels on dark |
| `--mute` | `#55616D` | secondary text (5.9:1 on paper) |
| `--line` | `rgba(22,32,42,.16)` | hairlines |
| **`--blue`** | `#1F4FD8` | blueprint blue: primary actions, links, active state, the live 3D element being placed |
| `--blue-soft` | `#E7EDFC` | selected rows, highlights |
| **`--red`** | `#D2342A` | red pencil: annotations, redline circles round key numbers, overdue and error states. Never used for buttons. |
| `--ok` | `#1F7A4D` | done and passed states |

Photography is toned cool and slightly desaturated (concrete grey). The italic serif, the bone background and the volt
yellow-green are gone.

## Type
- **Mona Sans** (variable; width 75–125, weight 400–800), self-hosted.
  - Display: width 125 (expanded), weight 700, tracking -0.02em, uppercase only for sheet labels. Big headlines are expanded, not tall.
  - Body: width 100, weight 400, 16–17 px.
- **IBM Plex Mono** for dimensions, specs, sheet numbers and data (12–13 px).
- **No serif anywhere.** Emphasis comes from width (expanded against normal), from blue, or from a red-pencil mark, never from an italic.

## Layout rules
- **The sheet:** the viewport is framed by a 1 px border inset 10 px (12 px on phones). The header sits inside the frame.
- **The title block:** fixed bottom-right on desktop, showing project / sheet no. / scale / revision / date; it updates as
  sections scroll by and per page. On phones it becomes the footer only.
- **Sections are separated by dimension lines** (a hairline with end ticks and a centred dimension label), never by eyebrows.
  Section headings carry a **grid bubble** (A, B, C…) on the left; the same bubbles form a fixed right-edge index that is
  the in-page navigation.
- 12-column grid, 24 px gutter, max 1520 px. Images are cropped to drawing ratios (4:3, 16:10, 1:1) with a sheet caption
  under each ("Fig. 3 · Formwork, slab 2 · day 92").
- Square corners everywhere (radius 0 to 2 px). Buttons are rectangular, blue fill or 1 px ink outline. No pills except status tags.

## Motion rules
- **Lines draw on:** SVG dimension lines, section rules and plan drawings animate with `stroke-dashoffset` when they enter.
- **Redline scribbles:** a hand-drawn red ellipse or underline writes itself round a key number (day 171, ₹, 0 LTIs) on entry.
- **Sheet-flip page transitions:** View Transitions; the old sheet lifts and slides up, the new one slides in under it.
- **A crane that tracks scroll:** a slim lattice jib along the header's bottom edge; its trolley runs with page progress
  and the hook drops when you reach a section.
- The 3D hero: the scene materialises from the site plan, each element flashes blueprint blue while it is placed, then
  settles into concrete; the camera orbits as it rises.
- Easing expo-out, 0.6–1.2 s; nothing bounces. Under reduced motion: lines are already drawn and nothing moves.

## Three signature components (not template)
1. **The title block** (fixed sheet info that updates, and the footer as a full title block with revision history).
2. **Grid-bubble navigation** with dimension-line section dividers.
3. **Drawing sets** for case studies: Plan / Elevation / Photo tabs from the project's own model, with red-pencil notes.

## References (techniques only)
Igloo Inc (scroll as a camera move; materialise from line to solid), architectural drawing conventions (title blocks,
grid bubbles, dimension strings, revision clouds), and engineering documentation sites that use the drawing as the
interface. Nothing is copied.
