# Concept F · Horizon, Live, Yours (recommended)

**URL:** http://localhost:8140/next-concepts/f/

## One story in three acts
1. **The mess is pulled in.** His black hole is the hero and the world (a ray-marched, lensing hole). Messes orbit it; the visitor can name their own and throw it in.
2. **His real products, alive.** Scroll is gravity. Eleven projects swing to the front in turn: five client case studies as cards, then the six strongest builds (Lumen CRM Pro, Fieldwise, Stockroom, Northlane, Starlight Ridge, Orbit Assistants). When one of those six reaches the front, its card boots the real app. Click it, or press "Use it live", and the camera flies in and hands over the mouse. Esc returns to orbit.
3. **Yours, built in front of you.** The visitor falls through the horizon; a light opens from the centre of the shadow into a white page. The loose pieces waiting there are labelled with the same messes that were in orbit, and the one they threw in is among them. They type their business, pick a trade and a colour, and the pieces assemble into a working system: pipeline, calendar, assistant and stock, wired together. The real projects closest to their trade come next, then "Let's build yours", with the brief already in the email.

What makes it one site: the same mess labels appear in orbit, on the loose pieces and in the email; gravity is the only motion outside and assembly the only motion inside; one type family and his gold throughout.

## Where each part came from
- Spine and world: concept C (Horizon), including clickable scene objects and the soft bloom.
- Live apps: concept E (Live), reduced to six so only one app ever runs.
- The payoff: concept D (Made to Order), restyled to match and started when it scrolls into view.

## Identity
Void `#050408`, light `#F4F1EA`, accretion gold `#F4B556` to magenta `#FF4FD8`, an on-air red dot for "live"; white with ink inside, plus the visitor's chosen colour. Bricolage Grotesque and Jost.

## Loading and fallbacks
- First paint is HTML over a poster; the shader compiles after that paint. No libraries; 15 KB of script gzipped in two files.
- One live app at a time, started only after its card has rested in front for a moment; the shader stops drawing while an app is in use.
- Reduced motion or no WebGL: the poster is a still, the fall is removed, the system is shown assembled and the full list of 23 is the index.
- 375 px: the live card loads each app's phone layout and "Use it live" goes full screen.
- Clicking any object in the scene acts on it: a live project is stepped into, a case study opens.

## Not verified
- Frame rate on real phones and in Safari (shader plus a running app is the heaviest moment).
- Live apps need the projects to stay embeddable on the real host.
- The assembled system uses made-up names and numbers (stated in the footer).
- Fonts are un-subset TTFs.
