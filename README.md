# killerfrost22.github.io

The introduction page of Yizhan “Joseph” Ao (killerfrost22): his public projects, the things he has worked on, and his older repos. It's live at <https://killerfrost22.github.io/>.

The page is plain HTML and CSS with a little JavaScript. There's no framework, no build step, and no dependencies.

## Run it locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Serve the folder instead of opening `index.html` as a file. The pages use root-relative paths (`/assets/…`).

## Edit it

| To change | Edit |
|---|---|
| Any text, link, or project | `index.html`. Each project is one `<li class="entry">`. To add a project, copy an entry, then renumber the `entry__no` labels and the counts in the nav. Its links say which project they belong to in hidden text, like `Play<span class="vh"> Hajimi</span>`, so a screen reader's list of links doesn't read "Play, Play, Play". |
| A screenshot | Save 640 px and 1280 px wide WebP files in `assets/shots/` as `<name>-640.webp` and `<name>-1280.webp`, for example with `cwebp -q 78 -resize 1280 0 shot.png -o assets/shots/<name>-1280.webp`. Then update the `<img>` tag's `src`, `srcset`, `width`, `height`, and `alt`. If the project's name is a link, wrap the `<img>` in the same link with `tabindex="-1"`, so the keyboard stops there only once. |
| Colors, type, spacing | The tokens at the top of `assets/site.css` |
| The clock, the copy button, the nav's mark on the section being read | `assets/site.js` |
| The not-found page | `404.html` |

Every fact, link, and screenshot works without JavaScript. Only the clock, the copy button, and the nav's mark need it.

## Content rules

- Every fact comes from one of these sources: Joseph himself, his résumé, the UMD CS article on his RISE Grant (May 2025), or the project's own README or live site.
- Private repos (Iribe Modeling, Main Admin Modeling, hrmwebcam, Cabinet) get no repository links. The building models are shown only from outside, with no floor plans, room numbers, or interior layouts: Iribe through a render, Main Admin through a picture of its 3D viewer and the viewer itself in `/main-admin/`, which loads the print's six exterior color parts.
- The only contact detail is yzaojoseph@gmail.com. Don't add a phone number or home address.
- The page is personal, not official. It has no UMD logos or seals, and nothing on it implies that the university endorses it.

## Deploy

GitHub Pages serves the `master` branch from the repository root. The `.nojekyll` file tells Pages to publish the files as they are, without running Jekyll. Push to `master`, and the site updates within a few minutes.

`/project-tracker/` and `/qarena-status/` are published from other repos. Don't add folders with those names here.

Super Chess moved to <https://twoturtles-studio.github.io/superchess/>. Keep `superchess/` here for old invitations, bookmarks and offline progress. Open `/superchess/?recover=1` in the browser and profile used before the move to offer the copy again. The original stays here; online games and seat keys are never copied.

Hajimi moved to <https://twoturtles-studio.github.io/hajimi/>. Keep `hajimi/index.html` and `hajimi/court.html` here for old bookmarks and invitations. Returning players can review their old progress in a new studio tab or download a save file. The original stays here. Visit `/hajimi/?recover=1` to ask again, using the same browser and profile. Voice training and custom music never transfer.

`/main-admin/` is a copy, not a repo of its own: Main Admin Modeling's `python3 tools/build_site.py --out <this repo>/main-admin` writes it. Rebuild it there and commit the folder here when the model changes.

Every request stays on this site. The font (Instrument Sans, SIL Open Font License 1.1, license in `assets/fonts/OFL.txt`) and the screenshots are served from this repo, and a Content-Security-Policy in each page's `<head>` blocks anything from another origin.
