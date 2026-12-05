# Stockroom: art direction

**Product:** Stockroom, inventory for **Halden Supply** (a fictional furniture and lighting distributor with two warehouses: Bhiwandi DC near Mumbai and Hoskote DC near Bengaluru).
**Reference world:** Mercury (calm, warm neutrals, the product drawn in its own design system) crossed with Linear (density, crisp 1 px structure, keyboard-first, the real app as the hero). Depth comes from InvenTree, ERPNext and Odoo Inventory: bins, a stock ledger, valuation, PO to receipt, SO to pick to dispatch.

## One sentence
A quiet, paper-white tool where numbers are the hero: every count is tabular, every movement has a reason, and the only loud thing is stock that needs you.

## Palette (one accent, statuses earn their colour)
| Token | Value | Use |
|---|---|---|
| `--paper` | `#F7F6F2` | app canvas (warm, not grey) |
| `--sheet` | `#FFFFFF` | panels and tables |
| `--ink` | `#17171A` | text and primary buttons (dark buttons, Linear-style) |
| `--ink-2` | `#5C5C63` | secondary text (contrast at least 4.5:1 on paper) |
| `--rule` | `#E7E5DF` | 1 px rules instead of boxes and shadows |
| `--accent` | `#0B7285` (deep teal; v3) | selection, focus, progress and the primary chart series. The ONLY accent, chosen to differ from Lumen CRM’s indigo. |
| `--ok` / `--low` / `--out` | `#1E7A52` / `#A86411` / `#C23A2B` | stock status only, always paired with a text label |
| Lumen blue | `#2B59FF` | only inside the "from Lumen CRM" badge (it's the other product's brand) |

Product page: near-black warm `#0D0D0C` with the light app floating on it (Mercury's dark sections), plus one soft accent glow **drawn as a static radial gradient** (no blur layers or blend modes).

## Type
- **Geist** for UI and display; **Geist Mono** for SKUs, bins, document numbers and quantities, with `font-variant-numeric: tabular-nums` everywhere numbers line up.
- No display serif and no styled accent word (removed Nov 2026 under the "Unique identity" rule). Headlines are plain Geist; the warmth comes from the photos and the shelf label.
- App scale: 12 / 13 / 14 / 16 / 20 / 28. Product page display 7 to 11 vw, tight leading (0.92), -0.04em tracking.

## Shape and structure
- Radius 6 px on controls and 10 px on panels; pills only for status (they mean something).
- Rules, not cards: tables are full-width with hairline rows; panels are separated by 1 px rules and whitespace.
- Shadows only on overlays (drawer, modal, command menu), and they're soft and low.
- Icons: 16 px stroke icons at 1.6 px weight, drawn inline (in the spirit of Tabler; nothing copied).
- Density: 36 px table rows on desktop, 44 px tap targets on touch.

## Imagery
Square product photos (Unsplash, neutral backgrounds), shown small (28 to 40 px thumbnails) in tables and at 1:1 in the item sheet. Photos give warmth; the UI stays monochrome.

## Motion
- App: 160 to 220 ms, ease-out, for drawers, toasts and value ticks. Numbers that change get a brief accent underline, so you can see what moved.
- Product page signature moment: a **pinned, scroll-scrubbed story**: **deal won → stock reserved → picked → dispatched**. Each beat is the real UI, re-drawn:
  1. a Lumen CRM deal flips to **Won**;
  2. its lines land in Stockroom, available stock ticks down and "from Lumen CRM" reservations appear;
  3. a pick route draws through the bin map and the bins check off as they're scanned;
  4. the shipment is dispatched, ledger rows append with FIFO cost, and the CRM card shows the new availability.
  Built with GSAP ScrollTrigger (pin plus scrub), SVG stroke-dash and transforms only.
- Everything else on the page is quiet: masked headline lines, the hero UI flattening from a slight tilt as you scroll (Linear-esque).
- `prefers-reduced-motion`: the story becomes four static, fully readable panels.

## Voice
Plain and operational. "12 available · 8 reserved for Asha Interiors". "Below reorder point. Draft PO ready." No "seamless", "powerful" or "all-in-one". Every number in the demo comes from the engine, never typed into copy.

## Never
Gradient text, glassmorphism, full-screen blur, blend-mode overlays, emoji, more than one accent, bouncy easing, or invented "10× faster" stats.


## v3 refresh: easy to understand (owner direction)
- **Canvas and type:** warm off-white canvas (`#FBFAF7`), sections divided by hairlines instead of boxes, a 14.5 px base and 30 px page titles, with tabular numbers.
- **Links:** none are underlined. Documents, bins and SKUs are object chips (`.obj`, `.skup`).
- **Plain language:** "Today", "Pick and pack", "On the shelf", "On its way". Every term of jargon (FIFO, reorder point, bin, backorder, batch, serial, cost of goods) has an inline `?` tip.
- **Work cards** (the owner's own CRM principles):
  - Today lists tasks, each one sentence, a time chip and one button;
  - queues (Pick and pack, Receiving, Cycle count, Reorder review) show progress and a Play button;
  - focus modes for pick ("Item 1 of 3", the note from sales first, "Save & next", and an outcome grid: Found fewer, Damaged, Bin empty, Skip), for count (bin by bin, then a preview before Apply) and for receive (Check delivery → Count → Put away → Confirm, with a note for whoever records the bill);
  - bulk actions show a preview before they apply.
- **Simple vs advanced:** tables show the essentials by default. "More detail" adds on hand, reserved, on order, value, and the batches, serials, FIFO cost and movement history.
- **Learning:**
  - a five-step first-visit tour, which can be skipped and re-opened from Help & tour or ⌘K;
  - "Try the full flow" does receive → pick → dispatch → stock update with you, on real demo data.
- **Mobile:** the bottom bar is Today, Pick, Scan, Receive and Count. Item cards show a photo and +/− buttons.


## Identity (owner rule "Unique identity per sample", Nov 2026)
**Three adjectives:** exact, warehouse-honest, calm.

**Palette:** warm paper `#F4F2EC` / canvas `#FBFAF7` in the app, warm near-black `#0D0D0C` on the product page, ink `#17171A`, one accent: deep teal `#0B7285` (Lumen CRM owns indigo `#4F46E5`; Northlane and the others keep their own). Status greens, ambers and reds appear only on stock status, always with a text label.

**Fonts:** Geist (UI and headlines, 500 weight, tight tracking) and Geist Mono (SKUs, bins, document numbers). No serif anywhere.

**Layout rules:** the product is the hero (the live app rendered in the page, never a screenshot). Sections are marked by a shelf label in a left gutter on desktop, not by an eyebrow line above the heading. Hairline rules, not cards; tabular numbers everywhere numbers line up.

**Motion rules:** one scrubbed story (deal won → reserved → picked → dispatched); everything else is a short ease-out reveal; transforms and opacity only; reduced motion shows four static panels.

**Three signature components:**
1. **The shelf label** (`.slab`): a printed bin tag with a hole punch, a mini barcode, a mono code (`A-01`, `SO-2262`) and a plain caption. It replaces eyebrows on the product page and appears in the design system.
2. **The pick focus card:** dark card, "Item 3 of 8", the sales note first, a scan target and an outcome grid (Found fewer, Damaged, Bin empty, Skip).
3. **The bin map:** a floor plan per warehouse where each bin shows photos of what's in it, its unit count and a fill bar.

**Avoided on purpose:** italic serif accent words, cream default with black pill CTAs, mono-caps eyebrows on every section, eyebrow → heading → paragraph → grid sections.

**References:** Linear (density, the product as hero), Mercury (calm warm neutrals), real warehouse shelf labels and Zebra-printed bin tags, Sortly and Katana (work-card flows).

**Wording:** no visible "demo", "sample", "simulated" or "fictional". The shared top bar is the only disclosure; "Start fresh" resets local data.
