# Backup: home page "AI Solution" and "Salesforce Solutions" sections (v1)

These two sections were taken off the home page in December 2026. They are kept here so they can be put back.

| File | What it holds | Where it came from |
|---|---|---|
| `section.html` | Both sections' markup, from `<!-- AI Solution -->` to the end of `<section class="ai-sec sf-sec" id="salesforce">` | `index.html`, between Our Services and Industries We Serve |
| `preview.html` | Both sections on their own page, so they can still be viewed | |

Their styles were left in `style.css` (the `.ai-sec`, `.ai-card`, `.ai-row`, `.sf-sec` and `.sf-diagram` rules), so `preview.html` needs only the live stylesheet. No script in `Script.js` drives them.

## To restore them

1. In `index.html`, paste the contents of `section.html` straight after the `</section>` that closes Our Services (`<section class="services" id="services">`), before `<!-- Industries We Serve -->`.
2. Nothing else is needed while the styles are still in `style.css`.

The images they use are still in `assets/`, among them `box-line.png`, `white-arrow.svg`, `arrow-diag.svg`, `sf-diagram.png`, `sf-cloud-small.png`, `sf-logo-diagram.svg` and `sf-logo-card.svg`. Delete none of them, and none of the rules above, while this backup is kept.