# Concept A · Sheet to Skyline

**URL:** http://localhost:8140/next-concepts/a/

## The idea
Every client of his starts in the same place: a spreadsheet called something like `Copy of leads_FINAL_v7 (2).xlsx`. So the page opens on that sheet at night, with his 23 projects lying on it as scattered cells among the usual mess (`#REF!`, "call back Mon??", "who is following up?"). Scroll, and the cells slide into rows, then rise: the sheet becomes a small city in which **every tower is one of his builds and its facade is that build's own long page**, lit like a media wall. The long website pages make the tall towers, the system screens make the mid-rise blocks, and the client case studies stand at the front as hoardings.

His line, "Every mess is a system nobody has drawn yet", is the transformation itself: a mess of cells becomes a planned city.

## Why it fits him
- His own case study reads "From spreadsheets and rented software to one system the whole team runs on". This is that sentence as a place.
- He works for property and construction businesses in Delhi; a skyline is their language.
- It shows the work itself. Nothing is decoration: every lit surface is a real screen he built.

## Signature moments
1. **The rise** (first scroll): scattered cells align, then extrude into towers while the camera drops from above the sheet to street level.
2. **The drone tour**: each scroll step flies to the next building. Client hoardings first, then the systems street, then two streets of websites, low to tall. The tower in focus scrolls through its own site, and a green spreadsheet selection box (with the fill handle) snaps around it. Click the tower to open the project. Arrow keys, the row numbers on the right and the caption's buttons all move between stops.
3. **The pull-back**: at the end the camera returns to where it started, and the dark sheet from the first screen is now a lit skyline.
4. **Make a mess**: hold the mouse down anywhere in the city and it collapses back into the scattered sheet (`=UNDO(system)`); let go and it rebuilds.
5. **The formula bar** under the nav always says where you are: `=DRAW(every_mess)`, `=OPEN("Lumen CRM Pro")`, `=EMAIL("…")`.
6. **How I work is one formula**: `=LAUNCH(BUILD(DECIDE(MAP(LISTEN(your_team)))))`, which evaluates from the inside out.

## Identity
- **Palette:** night `#07080D`, panel `#0C0F18`, ink `#EEF0F4`, grid lines `#1B2133` / `#2C3554`, one selection green `#2BD576`, error amber `#FFB020` (only for `#REF!` and cell comments).
- **Type:** Sora (display), Geist (text), IBM Plex Mono (cells, formulas, row numbers).
- **Motion:** extrusion and camera travel; everything eases like a drone (damped, never bouncy). The only emphasis device is the green cell selection.
- **Layout:** spreadsheet furniture: 1 px grid rules, a status bar, sheet tabs as filters, cell comments for the working-with-me notes.

## The project browser
Two views of the same 23 rows: the **city** (the experience) and the **sheet** (a real table with thumbnails and sheet-tab filters), which is also the keyboard, screen-reader, no-WebGL and reduced-motion path.

## Performance and fallbacks
- First paint is HTML and CSS over a 60 KB poster of the exact first frame; `city3d.js` (139 KB gzipped, three.js tree-shaken) loads when the browser is idle on desktop, and on the first touch or scroll on phones.
- 23 buildings, about 130 draw calls, no shadows, no post-processing, no render targets. Reflections are mirrored planes under a see-through ground.
- Textures: 480 px previews on desktop (240 px on phones); only the tower in focus is upgraded to 760 px, two at most.
- Renders only while the city is on screen and the tab is visible. No blur, blend modes or backdrop-filter.
- Reduced motion or no WebGL: the poster stays as a still hero, the city track is removed and the sheet is the index.

## References (for the mechanic only)
- Igloo Inc: each scroll step is a camera move through one continuous scene.
- Bruno Simon: the portfolio is a place you travel through, not a list.
- Linear: the product's own screens are the visual.

## Before this could go live
- Subset Sora to WOFF2 (it is a TTF copied from the system fonts here).
- Regenerate the posters (`img/poster.webp`, `img/poster-m.webp`) if the layout of the city changes.
- Source of the 3D scene: `site-src/lab/src/concepts/a-city.js` (build command is in its header).
