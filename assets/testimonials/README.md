# Client video reviews

The home page's red "Don't take our word for it." band shows three cards
(`.tcard` in `index.html`). The video itself plays from YouTube through the
shared `#video-box` player, so nothing is hosted here except the photos.

Each card needs two photos, named after the client:

| File                    | Used for                         | Size                          |
| ----------------------- | -------------------------------- | ----------------------------- |
| `<name>.jpg`            | the person on the thumbnail      | portrait, about 480 x 720     |
| `<name>-head.jpg`       | the small headshot under it      | square, 160 x 160             |

A photo with its background removed (a cut-out PNG) looks best on the
thumbnail, because the card's own light background then shows behind the
person.

Current cards:

| Card | Client                   | Video (YouTube id) |
| ---- | ------------------------ | ------------------ |
| 1    | Charles Yuille, Finnest  | `djdyhiros3k`      |
| 2    | placeholder              | none               |
| 3    | placeholder              | none               |

To fill a placeholder (`.tcard--soon`), copy card 1's markup and change the
name, position, company, country, logo, the two photos and the
`data-youtube` id (it appears on both `.tcard__play` and `.tcard__hit`).
