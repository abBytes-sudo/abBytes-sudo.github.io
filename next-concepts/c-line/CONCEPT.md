# Concept C · The Line

**URL:** http://localhost:8140/next-concepts/c/

## The idea
The page takes his line literally: "Every mess is a system nobody has **drawn** yet." It opens on five coloured lines in a tangle, which straighten into a clean transit diagram. Then it hands the pen over: **draw any scribble on the hero and it snaps into a tidy line with five stations: Listen, Map, Decide, Build, Launch.** Your mess, his process. Below, all his work is one transit-style network map: five lines for the trades he works in, 23 stations for the things he has built, all meeting at one interchange called "One system".

## Why it fits him
- It is his sentence, done to the visitor's own scribble. Nobody has to be told what he does.
- Step two of his process is "Map: write down what feeds what". A network map is exactly that drawing.
- The lines are how his clients would look for him: property, build and interiors, fitness and stays, retail, software. A property broker can light up the property line and see only that work.
- A Delhi reader will recognise the grammar of a metro map without a single borrowed symbol.

## Signature moments
1. **The untangle** on load, and "Tangle it again" to send it back.
2. **Draw a mess**: the stroke is simplified, snapped to a grid and re-routed so every leg runs flat, upright or at 45°, then five stations pop along it. Up to three of your lines stay on the page. On phones a "Draw a mess" button arms one stroke so it never fights with scrolling.
3. **The map**: small trains run along each line; point at a station and a window shows that project's own page scrolling, with one line of what it is and a button to open it. Client work has a black ring, his own builds wear their line's colour. The legend lights up one line at a time.
4. **The line guide** under the map lists every station by line, like the strip map inside a carriage.
5. **Your line** continues into "How I work" as a thick black line with the same five stops, and the contact section is the terminus.

## Identity
- **Palette:** white paper `#FFFFFF`, ink `#0F0F10`, and five line colours: blue `#0077C8`, amber `#F2A900`, green `#00A45F`, magenta `#E2187D`, violet `#7B3FB5`.
- **Type:** Bricolage Grotesque (display), Jost (labels and text).
- **Motion:** drawing and snapping. Lines morph along their length like ink being pulled straight; stations pop; trains run at a steady speed. Nothing floats.
- **Layout:** 2 px ink rules, round station rings, pills for controls, thick line stubs before headings.

## The project browser
The map is the experience; the line guide is the same 23 projects as plain lists, and is the keyboard, screen-reader and small-phone path. Every station is a real link.

## Performance and fallbacks
- No WebGL, no canvas and no libraries: inline SVG and one 6 KB (gzipped) script. First paint is the finished headline; the lines draw after fonts are ready.
- The trains animate only while the map is on screen. Previews load one image, on demand.
- Reduced motion: the diagram is shown already tidy, a scribble snaps without the morph, trains and preview panning are off.
- 375 px: the map pans sideways inside its frame (it opens centred on the interchange) and the line guide stacks.

## References (for the mechanic only)
- Bruno Simon: the hero is a toy you want to touch before you read anything.
- Messenger (abeto): one small idea carries the whole site.
- Transit diagrams in general (Beck, Vignelli) for the 45° grammar; the network, names and colours are his own.

## Before this could go live
- Subset Bricolage Grotesque to WOFF2 (TTFs copied from the system fonts here).
- New projects need a station: add coordinates to `ST` in `c.js` (the map is laid out by hand on a 27 × 14.6 grid).
