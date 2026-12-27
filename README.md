# Walk

**Unofficial concept by Lakshay Jain.** Not affiliated with or endorsed by Gully Labs. Design proposal only: no checkout, no forms, no tracking. Official site: https://gullylabs.com/

A sneaker that will not walk where you tell it, in one scroll. It squashes the word WALK and leaves the other way, and then WALK leaves too. A sole the size of the sky lands on HEY! and prints OOPS. The lace writes "lol", trips the page and ties the screen shut. You can pull the shoe until it is a size nobody has. Somebody's gum says EWW. A taped tennis ball goes through NO CRICKET, a window shouts OYE!, and a chappal comes back. A puddle spells SLOW. The shoe comes apart, says it is fine, and puts itself together wrong. You walk home barefoot.

- Three.js. A stitched leather and suede shoe on a cupsole, cotton laces, gum, a taped tennis ball, a worn hawai chappal, a cardboard box, socks. Surfaces are drawn on the graphics card at start (`src/tex.js`). The shoe is an original design, not one of theirs. All sounds are made in code, and nothing plays before a click, tap or key press.
- `src/` is the source. `npm install && npm run build` writes `index.html` and `assets/` to the repo root, which is what GitHub Pages serves.
- `tools/bake.py` turns letters into outlines, `tools/stills.py` takes the pictures for the still version, `tools/sheet.py` makes contact sheets, `tools/check.py` plays the page and measures frame rate.
- Add `?still` to see the version shown for reduced motion or no WebGL.
- Lettering: Archivo by The Archivo Project Authors (SIL Open Font License 1.1).
- Product names are from gullylabs.com.

Contact: jlakshay05@gmail.com
