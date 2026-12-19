# killerfrost22.github.io

The introduction page of Yizhan “Joseph” Ao (killerfrost22): his public projects, the things he has worked on, and his older repos. It's live at <https://killerfrost22.github.io/>. The long version, with the thinking behind each project, is at [yizhanao.com](https://yizhanao.com/).

The page is plain HTML and CSS with a little JavaScript. There's no framework, no build step, and no dependencies.

## Run it locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Serve the folder instead of opening `index.html` as a file. The pages use root-relative paths (`/assets/…`).

## Edit it

| To change | Edit |
|---|---|
| Any text, link, or project | `index.html`. Each project is one `<li class="entry">`. To add a project, copy an entry, then renumber the `entry__no` labels and the counts in the nav. |
| A screenshot | Save 640 px and 1280 px wide WebP files in `assets/shots/` as `<name>-640.webp` and `<name>-1280.webp`, for example with `cwebp -q 78 -resize 1280 0 shot.png -o assets/shots/<name>-1280.webp`. Then update the `<img>` tag's `src`, `srcset`, `width`, `height`, and `alt`. |
| Colors, type, spacing | The tokens at the top of `assets/site.css` |
| The screenshots that follow the pointer, the clock, the copy button | `assets/site.js` |
| The not-found page | `404.html` |

On touch screens and narrow windows, the screenshots sit inside their rows. With a mouse on a wide window, they float over the page when you point at a row. Every fact and link works without JavaScript. Only the floating screenshots, the clock, and the copy button need it.

## Content rules

- Every fact comes from one of these sources: Joseph himself, his résumé, the UMD CS article on his RISE Grant (May 2025), or the project's own README or live site.
- Private repos (Iribe Modeling, Main Admin Modeling, hrmwebcam, Cabinet) get no repository links. The building models are shown only from outside, with no floor plans, room numbers, or interior layouts: Iribe through a render, Main Admin through its 3D viewer in `/main-admin/`, which loads the print's six exterior color parts.
- The only contact detail is yzaojoseph@gmail.com. Don't add a phone number or home address.
- The page is personal, not official. It has no UMD logos or seals, and nothing on it implies that the university endorses it.

## Deploy

GitHub Pages serves the `master` branch from the repository root. The `.nojekyll` file tells Pages to publish the files as they are, without running Jekyll. Push to `master`, and the site updates within a few minutes.

Other repos are published under this address: `/superchess/`, `/hajimi/`, and `/project-tracker/`. Don't add folders with those names here.

`/main-admin/` is a copy, not a repo of its own: Main Admin Modeling's `python3 tools/build_site.py --out <this repo>/main-admin` writes it. Rebuild it there and commit the folder here when the model changes.

Every request stays on this site. The font (Instrument Sans, SIL Open Font License 1.1, license in `assets/fonts/OFL.txt`) and the screenshots are served from this repo, and a Content-Security-Policy in each page's `<head>` blocks anything from another origin.
