# Ordwell — art direction ("Crisp product UI")

The product is the picture. Every surface — the app, the product site, the assistant — is drawn in the
product's own components, as if a screenshot became interactive. Nothing is decorative unless it also works.

## Three adjectives
Precise · quick · calm.

## Palette (cool, never cream)
| Role | Hex | Use |
|---|---|---|
| Snow | `#F6F7F9` | app canvas, site background |
| Paper | `#FFFFFF` | surfaces, frames, cards |
| Grid | `#EEF0F3` | sunk wells, table header, tab backgrounds |
| Hairline | `#E3E6EB` | 1 px dividers; the only "border" we use |
| Graphite | `#111317` | ink, primary text, the keycap |
| Slate | `#565C68` | secondary text |
| Fog | `#69707C` | tertiary text (AA on Paper) |
| Persimmon | `#C2461C` | the one accent: primary action, live state, the cursor. White-label rewrites it |
| Status set | `#6A7180` to do · `#2E6BD6` in progress · `#7F55D1` review · `#B9790C` with client · `#2B8A5A` done · `#D0443E` blocked | only on status dots, pills and bars |

## Type
- **Inter Tight** (400–700) for everything, UI and display. Display is 600 weight, −4.5% tracking, set in sentence case;
  hierarchy comes from size and weight, never from a second family or italics.
- **JetBrains Mono** only for things a keyboard produces: task IDs (CEW-110), keycaps (⌘K), formulas (`{Budget} - {Spent}`).
- No serif, no italic accent words, no all-caps eyebrows.

## Layout rules
- 8 px grid; UI type 12.5–14 px with tabular numbers; display sizes jump straight to 44–96 px (no middle sizes).
- The site is built from **panels**, not sections: a sticky left rail holds the panel's command (a ⌘K line) and title;
  the right side holds live product UI. Panels are separated by hairlines, not by colour blocks.
- Product frames are the imagery: always full-bleed to the container, 14 px radius, one soft long shadow, never tilted.
- Corners: 6 px controls, 10 px cards, 14 px frames. Pills only for status.
- Buttons: one filled Persimmon primary per view; everything else is a hairline or ghost button. No black pill CTAs.

## Motion rules
- UI speed: 120–320 ms, ease-out-expo (`cubic-bezier(.16,1,.3,1)`); nothing floats, nothing parallaxes.
- Things move **the way the product moves them**: FLIP morphs between views, drag shadows, keycaps that press 2 px,
  rows that slide into place, toasts with Undo. Scroll only scrubs where a real view change is being shown.
- Reduced motion: every morph becomes an instant state change; the scrub stage becomes clickable view tabs.

## Signature components (ours only)
1. **The shape-shift stage** — one dataset morphing board → list → timeline → calendar → table as you scroll, with
   numbered view keys (1–5) that also work as buttons.
2. **Command rails** — each panel opens with a ⌘K command line (`› Create automation…`) in the left rail, typed in
   when the panel arrives. It replaces eyebrows and tells you how to do the thing in the product.
3. **The keycap assistant** — the assistant's launcher is a graphite ⌘ keycap that presses down; inside the app it is
   ⌘J. Answers come back as real task cards with one primary action each, and changes always show a preview first.
4. **Run-log ticker** — a hairline strip of real automation runs and time logs ("Route new client briefs · CEW-134 · 63 ms")
   that proves the system is alive.

## References (patterns only)
Linear (product UI as hero, keyboard-first), Raycast (keycaps and command lines), Attio and Stripe dashboard (density,
hairlines, one accent). Distinct from Lumen CRM (blue, Geist) and Stockroom.

## 28 Nov: "yours goes here" (Fable polish pass; replaces the persimmon accent above)
A white-label product has no colour of its own. Ordwell is black (`#111317`), white and cool greys, built from the keyboard: keycaps with a hard ink key-travel shadow, JetBrains Mono for anything typed. `--accent` is ink by default, in the site and in the app's seed.
- **The headline takes the visitor's name.** "One plan. Six views. Your name on the door." has "Your name" set as a field: grey, underlined, with a caret. A nameplate under it (one input, six colour keycaps, "Copy my link") drives `paint(name, accent)`: the headline, the nav brand and its keycap initial, every "Open …" button, the app frame, the wall (login card, invite email, mini workspace) and the footer wordmark become theirs. The footer wordmark is the punchline: it is the visitor's name, fitted to the page width.
- Colour appears only after the visitor picks one. Persimmon is one of six choices, not the house colour.
- Opening the app from any "Open …" button saves the name and colour into the workspace's Branding, so the app opens as theirs. A copied link (`#b=Name|RRGGBB`) re-brands the page for whoever opens it.
- Task status colours stay, on status dots, pills and bars only.
