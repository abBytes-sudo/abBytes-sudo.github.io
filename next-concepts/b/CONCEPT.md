# Concept B · Departures

**URL:** http://localhost:8140/next-concepts/b/

## The idea
An operations lead's object is the board that tells everyone what is happening and when. So the whole portfolio is a **split-flap departures board**. The hero is a large board that flips his line into place, letter by letter; click it for the next of his eight lines, hold it to scramble it into a mess and let go to watch it sort itself out, or simply start typing and the board spells what you type. Below it, every project is a row on a departures board, his numbers are the arrivals, his process is a five-leg ticket and the contact section is a boarding pass.

## Why it fits him
- He runs operations. A board that is always right, always current and readable from across the room is what his systems are for.
- "Every mess is a system nobody has drawn yet" is what a split-flap does in front of you: noise resolves into a message.
- It is quick. A client can read all 23 projects in one screen and filter them by typing a trade ("gym", "property", "quotes").

## Signature moments
1. **The hero board** (4 × 17 flaps): cascade on load, eight lines, type-to-write. **Hold the board down and every letter falls off it** with gravity; push them around the floor with the pointer, then click the board and they fly home. A small second board shows the live time in New Delhi.
2. **Departures**: 23 rows. Changing the filter, switching between "Names" and "What it is", or typing in Find re-flips the whole board. The row you point at turns vermilion and its gate screen (right) plays the project's own page; on a phone a tap opens it as a sheet.
3. **Arrivals**: his figures land on a board as they scroll into view: `6,089 OLD RECORDS MOVED · 0 REJECTED`, `PAGE 1 ON GOOGLE · IN 30 DAYS`.
4. **Itinerary and boarding pass**: Listen, Map, Decide, Build, Launch as a perforated five-leg ticket; contact as a pass "from spreadsheets and a rented tool, to one system".

## Identity
- **Palette:** vermilion `#EC4A2F`, board black `#141414`, flap white `#F7F6F2`, one status LED green `#39D353`. Sections alternate vermilion and black; white only appears as flaps, tickets and signs.
- **Type:** Bebas Neue (flaps, titles, signs), DM Sans (reading text).
- **Motion:** mechanical. Things flip in steps and cascade left to right; buttons are signs whose pictogram flips. Nothing glides or fades.
- **Layout:** airport wayfinding: gate plates (A, B, C, D) with very large words, square pictogram buttons, hard edges.

## The project browser
The departures board is the index: filter by kind, switch what the board shows, or search the way you would say it. Every row is a real link with a full label for screen readers; the canvas is decoration over them.

## Performance and fallbacks
- No WebGL and no libraries: one 7 KB (gzipped) script draws every board on 2D canvases, and only the flaps that are changing are redrawn. Nothing runs when nothing is flipping.
- First paint is HTML and CSS; the boards draw once Bebas Neue has loaded.
- Reduced motion: flaps set instantly, no cascade, no auto-advance, no preview panning.
- No blur, blend modes or backdrop-filter. Works at 375 px with the same 17 columns.

## References (for the mechanic only)
- Lando Norris: one loud colour and type that behaves like an object.
- Messenger (abeto): one small physical thing carries the whole site.
- The split-flap itself is a public, generic mechanism (Solari boards); the layout, copy and behaviour here are his own.

## Before this could go live
- Subset Bebas Neue and DM Sans to WOFF2 (they are TTFs copied from the system fonts here).
- The three quoted lines on the board come from the current homepage's rotating hero lines; keep them in sync with whatever stays there.
