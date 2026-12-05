# Stockroom: identity (Fable polish pass, 28 Nov 2026)

**The look comes from the warehouse.** Stockroom is inventory for a furniture and lighting distributor (Halden Supply: Bhiwandi and Hoskote, 36 bins). Nothing here is a SaaS gradient: it is cardboard, labels and tape.

## Three adjectives
Physical, exact, unfussy.

## Palette
| Token | Hex | Use |
|---|---|---|
| Kraft | `#C9A374` (dark face `#B58B57`, soft `#EFE3CF`) | The marketing page's board, with faint flutes; the app's sidebar (soft) |
| Label white | `#FBF9F2` / `#FFFEFA` | Anything stuck on the carton: tickets, shelf labels, cards, the app's sheets |
| Print black | `#1A1712` | Type, 1.5–2 px outlines, flat offset shadows |
| Hazard yellow | `#FFC400` | The one primary action per screen, and stock that is spoken for |
| Status | ok `#1E7A52`, low `#8C5208` / `#E8963A`, out `#C23A2B` | Semantic only |

No teal (it was the third teal in the portfolio). No dark page with a light app floating on it.

## Type
Geist for text, Geist Mono for bin codes, SKUs, quantities and anything a scanner reads. Bin codes are set like shelf labels (the `.slab` tag: barcode stub, code, caption).

## Layout and shape
- Hard ink outlines, flat offset shadows (`6px 6px 0`), radii of 3–6 px: things look cut and stuck, not floated.
- Section eyebrows are shelf labels whose bin codes run in order down the page.
- The page ends on one large shelf label (bin code, barcode, "Open the app"), not a wordmark.

## Signature: the warehouse, drawn (`wh.js`)
An isometric rack plan in plain SVG: every bin is a bay, cartons are stacked to the bin's real fill level, and state is colour (hazard yellow = to pick, dashed uprights = to recount, tags for low / out / receiving).
- **Hero ("the shelf lights up"):** an order ticket is stamped WON, the three bins that hold its stock turn yellow, the pick walk is drawn from the dock and the cartons leave; three orders in turn (`hero-wh.js`). Reduced motion: the held state, still.
- **App:** the same drawing leads Today ("The floor, now") and Locations; a bin click opens its sheet.

## Motion
Stamps land, cartons lift, a route draws. Transform and opacity only; nothing loops except the hero's three orders.
