# Northlane: art direction ("Fashion magazine", 24 Nov; polish pass 28 Nov)

**Three adjectives:** editorial, upright, rust-lit.

**One idea:** the store is an *issue*, not a template. Every page is a page of Issue 14, Autumn / Winter 2026: masthead, cover lines, spreads, folios in the margins, a back cover for a footer. The issue has a **cover story**, and the cover story is the signature moment.

## Palette
| Token | Hex | Use |
|---|---|---|
| ink | `#111111` | text, rules, the masthead |
| paper | `#FAFAF7` | every page background (no cream) |
| season | `#8C3B1F` | AW26 rust: primary actions, folios, one word of emphasis per page, never a background wash |
| ink-2 / mute | `#2E2E2C` / `#5E5D58` | body, captions |

Colour comes from full-bleed photography; the UI stays ink and paper.

## Type
- **Display:** Bodoni Moda (self-hosted, `fonts/bodoni-moda.woff2`), upright, set huge and tight like a masthead. No italics, no "italic accent word" in any heading.
- **Text and UI:** Hanken Grotesk, small and neutral; caps only for folios and buttons, never as eyebrows above every section.

## Layout rules
- 12-column grid, 24 px gutters; images are cropped to a few fixed ratios (3:4, 4:5, 2:3) and bleed to the page edge or overlap each other. No small image floating in empty paper.
- **Cover** (home): folio line, a masthead that spans the page, a full-height cover photo on the right half, cover lines on the left, each a link to a story and numbered by page. The first line is the cover story.
- **Cover story** (home, page 06): see below.
- **Spreads:** two images that overlap, a pull quote, a "shop the page" list, running head and page numbers in the margins.
- **Lookbook:** one horizontal strip you drag.
- **Product:** full-height gallery that scrolls past a sticky details column.
- **Notes on craft** (`note-*.html`): one article per page: folio line, a headline the width of the page, standfirst, one wide photograph, a single text column with a rust drop cap, a "shop the page" rail, then the article's own set piece (the care card, the outfit grid, the workshop's day).
- **Back cover** (the footer on every page): colophon, link lists, an issue box (N°14, season, a barcode, what comes next) and the spine, an ink band with the masthead set small. The chat button and the back link dock at the spine's two ends. No giant wordmark.

## The cover story: "One jacket, taken apart" (`apart.css`, `apart.js`, `apart/*.webp`)
The Harbor Jacket photograph is cut along its real seams into ten transparent pieces (collar, two fronts, zip, two hem ribs, two sleeves, two cuffs). While the section is pinned, the scroll position drives one sequence:
1. the product photograph as it is, hand and hanger included;
2. the wall falls away and the jacket stands on the page;
3. the pieces travel apart over a drawn, hatched back panel; letters A to H appear on them and a parts list opens beside them;
4. three groups are named in turn (cloth, rib, zips and label): the rest dims, their letters turn rust;
5. the pieces come back and white basting stitches run down every seam.

Under the pin: the price taken apart as well, a ruled ledger of where ₹8,900 goes, computed from the live price.
Rules: paper and ink only around the photograph; one rust accent; the plate never touches the bottom 86 px (floating buttons live there); on phones the plate sits on top and one caption shows at a time; resting the pointer on a parts-list row (or tabbing to it) lights that piece. Reduced motion: no pin, the pieces lie apart with their letters, every caption shows.
The cutter that made the pieces from the product photo is kept in `site-src/lab/src/samples/northlane-apart-cut.py` (PIL only; rerun it if the photograph changes).

## Motion rules
- The cover story's pinned sequence (above). It is the only scroll-driven set piece on the site.
- Cursor image trail on the cover (fine pointers only).
- Page-turn View Transitions between pages (new page wipes in from the right edge).
- Slow ken-burns (28 s) on cover, spread and article photography.
- Reduced motion: all of it off; the static layout is complete.

## Signature components
1. The cover story: the jacket taken apart, the parts list, the price ledger.
2. The cover: masthead, cover lines, image trail.
3. The overlapping-pair spread with a pull quote and "shop the page".
4. The drag lookbook with a progress rule.
5. The back cover: issue box, barcode, spine.

## References
Fashion and culture magazines (cover and contents pages), Didone mastheads, exploded technical plates, tailors' basting thread. Principles only; nothing copied.
