# Concept E · Live

**URL:** http://localhost:8140/next-concepts/e/

## The idea
Every portfolio shows screenshots. This one shows **the products themselves, running**. The page is a flight through deep space; each project is a window floating in it. Scroll, use the arrow keys or pick a name from the list and the stars streak into lines as you travel. When a window comes to rest in front of you it boots the real app (his own build, loaded in place), and a red "Live" light comes on. Press **Use it live** and the camera flies into the window and hands you the mouse: you are clicking around a working CRM, store or booking engine without ever leaving the homepage. Esc returns you to the flight.

It keeps the depth and scale he likes from the black hole, without repeating it: here the cosmic thing is the distance between products, and the payoff is arriving inside one.

## Why it sells
- It answers "can he build mine?" with proof instead of a claim.
- The moment people will record: a screenshot floating in space wakes up and becomes a real app they can use.
- The list on the left is plain, crisp text and is always there, so it is as easy to use as an index page.

## Identity
- **Palette:** space `#06070B`, white `#F3F4F6`, and one on-air red `#FF4B3E` used only for "live".
- **Type:** Hanken Grotesk, heavy for display. White on near-black, never over an image.
- **Motion:** warp between stops; one smooth push into the screen; nothing else.

## Performance and fallbacks
- No WebGL: windows are DOM elements in CSS 3D, stars are one 2D canvas.
- Only the window in front runs an app, and only one at a time; the rest are images.
- Reduced motion: no flight; the list of projects is the page.
- Phones: the window is phone-shaped and loads each app's mobile layout.

## References (for the mechanic only)
Igloo Inc (scroll as travel through one space); Linear (the real product as the visual). Running the actual builds inside the scene is his own move.

## Honest limits
- The live apps are loaded as embedded pages from `site/samples/` and `site/projects/`; that relies on them staying embeddable (no frame-blocking headers on the host).
- Heavy projects with their own 3D take a second or two to start; the preview image covers that.
- The Entertainment platform has no page, so its window says "screens on request".
