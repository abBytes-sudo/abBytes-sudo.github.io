# Lumen CRM Pro: identity

## Three adjectives
Precise, calm, quick.

## Palette
| Token | Hex |
|---|---|
| Canvas (porcelain) | `#F6F7F9` |
| Surface | `#FFFFFF` |
| Ink | `#18181D` |
| Muted | `#62626C` |
| Indigo (intent only) | `#4F46E5` |
| Indigo ink | `#4338CA` |
| Indigo wash | `#EEF0FE` |
| Remark amber (last-remark callouts) | `#FFF7E6` / `#8A5A00` |
| Ok | `#1F9D57` |
| Warn | `#9A5A08` |
| Bad | `#B42318` |
| Dark theme canvas | `#0F0F12` |
| Dark theme accent | `#8B87FF` |
| Product page night | `#0B0D12` |

Cool porcelain, not cream: no bone or `#F2EDE4` backgrounds anywhere.

## Type
- **Hanken Grotesk** (OFL, variable 300–800) for the UI and the product page: 14 px base, titles 28 px / 600 / −0.02em, no display sizes inside the app.
- **IBM Plex Mono** (OFL) for IDs, money in tables, timers, keys and payloads.
- No serif and no italic accent words.

## Layout
- The app shell is a compact sidebar with grouped navigation and quiet counts, plus a top bar with ⌘K and "+ New".
- **Ledger rows:** 44–52 px tall, with hairlines rather than boxes.
- **Object chips:** an avatar or monogram tile plus a name, used for every record.
- Records open in a slide-over first, then as a full page.
- **Focus modes** for repetitive work (the call queue).
- Cards hold one primary action each; secondary actions appear in a hover row.

## Motion
- 150–220 ms, ease-out, transform and opacity only.
- Completing something draws a check, strikes through the text, collapses the row and offers Undo.
- Counts tick up once on arrival.
- Reduced motion gives instant states.

## Signature components (no other sample uses these)
1. **Ready-to-dial focus card:** a dark card holding the big green call button and an 8-way outcome grid, beside a last-remark callout and an inline "+ Add" for missing fields.
2. **Event loop ledger:** the Pixel → CAPI → CRM → Purchase tracking views, showing SHA-256 hashing (raw → normalised → hash) and match-quality bars.
3. **Indigo light ring:** Lumen's launcher and assistant mark. It is a pulsing ring, not a chat bubble.

## Product page
- Night hero with a WebGL glow.
- Porcelain content sections.
- Section labels are sentence-case indigo text with a short rule, not mono-caps eyebrows.
- Buttons have 10 px radii and are indigo, never black pills.

## References (patterns only)
- Linear: density and keyboard.
- Attio: records as objects.
- The owner's brokerage CRM: work cards.
- Stripe dashboard: ledger rows.
