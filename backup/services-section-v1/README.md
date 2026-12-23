# Backup: home page "Our Services" section (v1)

This is a copy of the services section as it stood before the redesign (December 2026). It is the fold-left card rail: seven cards, with arrows that fold the leftmost card into a strip.

| File | What it holds | Where it came from |
|---|---|---|
| `section.html` | The section's markup, from `<!-- Our Services -->` to `</section>` | `index.html` |
| `services.css` | Every rule whose selector names `.services` or `.svc-card`, kept inside its media query | `style.css` |
| `services.js` | The "Services: fold-left rail" block | `Script.js` |
| `preview.html` | The section on its own page, so it can be viewed after the live one changes | |

Open `preview.html` in a browser to see the old design. It loads the live `style.css` for the shared parts, such as the badge, the title, the arrows and the page variables, and then loads `services.css` on top.

## To restore it

1. In `index.html`, replace the new services section with the contents of `section.html`.
2. Put the rules from `services.css` back into `style.css`, or link `services.css` from `index.html`.
3. Put the block from `services.js` back into `Script.js`, inside its IIFE, after `slider('ind-track', ...)`.

The images it uses are still in `assets/`: `services-corner.png`, `card-wave.svg`, `blob2.svg`, the `icon-*.svg` files, `arrow-up.svg` and `arrow-up-red.svg`. Delete none of them while this backup is kept.
