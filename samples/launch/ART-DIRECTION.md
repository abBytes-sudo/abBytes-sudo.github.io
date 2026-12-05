# Aaranya Residences · art direction: "Height and light"

**Three adjectives:** lofty, sunlit, unhurried.

Aaranya is three towers of 42, 44 and 46 floors on Dwarka Expressway, Gurugram. The site is a ride up the lift to the 40th floor
at the hour the light turns gold. It is dark first: night green is the ground, and sunlight is the only colour that ever "glows".
Light pages are rare bright rooms, used where you need to read a drawing (floor plans, the price sheet, the legal text).

## Palette
| Token | Hex | Use |
|---|---|---|
| Night green | `#0E1A14` | base background, everywhere by default |
| Deep green | `#132219` | raised surfaces, cards, the header |
| Moss | `#2F4A3A` | secondary surfaces, rules, selected states |
| Lichen | `#7E907F` | quiet text on dark (checked ≥ 4.5:1 on night green) |
| Bone | `#ECE6D9` | text on dark; the background of a bright room (`.clearing`) |
| Sunlight gold | `#E8B65A` | the only accent: primary buttons, the sun, prices that matter, focus |
| Gold ink | `#8A5D12` | gold text on a bone page (contrast) |
| Status | available `#6FBF8A`, on hold `#E8B65A`, sold `#7E8A80` hatched | availability only |

No cream page backgrounds; no black pills.

## Type
- **Display:** Fraunces, self-hosted, SOFT axis at 100, optical size on, weights 300–500, set **upright only**. Never an italic
  accent word. Display sizes are sentence case with tight tracking.
- **Text and UI:** Onest (variable 300–700), a clean geometric-humanist sans. 15–17 px body.
- **Numbers:** prices, carpet areas and floors in Onest, light weight, **tabular figures**, large (48–120 px). The rupee sign comes
  from a one-glyph Fraunces subset.
- **Labels:** sentence case Onest 13 px in lichen, introduced by a short gold stroke. No mono caps eyebrows.

## Layout
- Asymmetric 12-column grid with a 7/5 and 5/7 rhythm; nothing centred except the footer wordmark.
- Every page is a sequence of full-bleed **chapters**. Each is a **level** of the building, marked by a lit lift button (a gold
  disc with the level: G, P, 12, 40, SC) instead of a numeral; the right edge is the lift panel that lights the level you are on.
- The 3D massing model is the persistent stage of the home page: it stays pinned while the story scrolls over it.
- Photography is cropped **tall** (4:5 and 3:5) and placed deliberately off-grid.
- Buttons: gold on night green (solid, 2 px radius) or bone outline. Arrow glyph slides on hover.
- Floor plans and price tables are the bright rooms: bone background, ink drawings.

## Motion
- **Slow and weighted:** `cubic-bezier(.22,.9,.24,1)`, 0.9–1.6 s for reveals; nothing bounces.
- **Window light:** a skewed grid of window panes, the sun cast on a wall through tall glass, drifts slowly across a few
  chapters (transform only, no blur or blend modes): gold on dark chapters, soft shade on bright rooms.
- **Time of day:** the sun-path slider (and the scroll through the hero) re-tints the page: `--sunc` and `--warm` custom
  properties shift the gold wash on chapter edges, the header rule and the window light from morning white-gold to evening amber
  to night green.
- Reduced motion: the window light holds still, chapters appear without movement, the hero is a still frame.

## Signature components (not template parts)
1. **The tower massing stage:** scroll flies into Tower A, the 40th floor slides out like a drawer with live availability, and
   the sun-path moves real shadows for Gurugram's latitude. Each tower ends in a sky level: a club on A, roof terraces on B and C.
2. **The lift (the identity device):** in the picker, choosing a home puts you on its balcony, and a lift control rides from the
   1st floor to the 46th with the view, the price and a sun report updating. Across the site the right-edge lift panel names
   the level you are on; on phones it sits in the header bar, never over a heading.
3. **Availability ticker:** a live strip of homes ("A-4002 · 3 BHK + study · ₹4.25 Cr · open"), driven by the same inventory the
   back office edits, so a hold made by staff appears in the ticker within a second.
4. **Amenities trail:** amenities as a horizontal walk from the 6:10 am promenade on the podium to the 7:30 pm swim on the Sky Club
   roof, along a drawn path whose light changes from dawn to dusk as you walk it.
5. **The ground floor:** the footer is the skyline (three towers against a faint city, the sun at the hour you left it) over a
   brass lobby directory: Sky Club, residences, podium, lobbies, sales lounge. No giant wordmark.
6. **Sun on the plan:** the plan of a real home with the patches of direct sun that fall through its glass, for any date and
   hour, drawn from the same sun model as the 3D towers.

## References (technique only, never layout or assets)
- ERA Residence (Awwwards SOTM, Aug 2026): pacing of the architectural reveal.
- Immersive Garden: slow, weighted transitions.
- Real lift indicators and architectural drawing sets for the floor ribbon and the plan "bright rooms".

## Do not
- the italic-accent headline, cream defaults, mono caps eyebrows, black pills;
- any story about wild or planted land: the site is a city plot on a six-lane expressway;
- the word "demo", "sample" or "fictional" anywhere on screen (the top bar is the only disclosure).
