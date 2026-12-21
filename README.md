# Siwei Chen’s homepage

Open `index.html` directly or serve the repository root with GitHub Pages. The site needs no build step. Its fonts, artwork, paper figures and downloads are local. The homepage opens at the profile and publications. Scroll up or select **Explore full map** for the [mountain panorama](./index.html#map). Select a landmark, research area or paper to read a short note. Select it again or press Escape to close it. **Map stories** opens the [standalone page](./journey.html) with the current selection.

Select the trophy for **Honors**, the tent for **Outdoors** or the camera for **Trips & photos**. The **3D Campus** marker below QHFZ opens the school simulator. You can also swipe horizontally or use the left and right arrow keys when the focus is outside a map marker. Escape returns to the research map. The full landscape moves to the right of the profile as you scroll down on a wide screen. The smaller map in the profile provides the same links.

## Updating content

- `index.html` contains the profile, six publications, experience, education, projects, honors, and interests. Keep the section links in document order. The navigation uses the section IDs when tracking scroll position.
- Give each publication a stable ID and a `data-type` of `conference` or `preprint`. Keep the venue in sync with the corresponding file under `assets/citations/`. Use the same original method figure for the thumbnail and link. Set the image dimensions to the PNG's native dimensions and include descriptive alt text. Each figure opens in a zoomable dialog, or directly if JavaScript is disabled.
- `styles.css` sets the page layout, light and dark palettes, artwork positions, and print styles. The legacy `style.css` is unused.
- `script.js` handles homepage navigation, the Beijing clock, paper filters, figure zoom, the BRISK-DLM example, and the gallery. The hiker on the ridge tracks section links as readers scroll.
- `panorama.js` and `panorama.css` switch between the three cover scenes and animate the mountain as the profile scrolls into view. Narrow screens and reduced-motion settings keep the profile in normal document flow.
- `mountain.js` draws the cover, profile and standalone maps. It places the school buildings on ridges, with PKU on the left shoulder and the highest peak clear. Edit `wide`, `compact` and `phone` to move a marker. Each entry in `trails` contains the endpoints and path segments for those layouts. The default illustration uses 900 × 500 coordinates. Small maps use a square illustration with more space between the ridges. The first connection to each paper defines its default parent for keyboard navigation. Other connections are highlighted alongside it.
- Homepage notes are in `index.html` under `.map-note`. Each article’s `data-place` matches the corresponding pin and the full article ID in `journey.html`. Paper labels come from the publication venue on the homepage and from the corresponding article on the standalone page. Keep both venues in sync. Wide screens make room for a note beside the map. Portrait screens show the note underneath.
- `journey.html` opens at QHFZ by default and links to [QHFZ Campus Explorer](https://pkuchensw.github.io/qhf-campus/). Training connects to DARTS, QLPO, COEVO and BRISK-DLM. RSI also connects to COEVO, and Inference connects to BRISK-DLM. Honors and Life & Photos stay available in the header. The album uses the same local snapshot as the homepage.
- `journey.css` and `journey.js` handle selection and route highlighting. Visitors can share a link such as `journey.html#coevo`. Left and right arrows move between landmarks of the same type. Up and down arrows follow the forks between schools, research areas and projects.
- The campus links in Education use the same pixel landmarks as the map. Their SVGs are in `assets/icons/`. Select a research area in the profile or beside a publication to return to its branch on the map.
- Select the hiker or **Portrait** on the homepage to switch between illustration and photograph. The sun and moon change the theme. `mountain.js` remembers the theme in local storage and the optional snowfall in session storage for the current tab. Reduced motion disables animated routes and snowfall.
- `assets/art/` contains the day and night mountain illustrations and a web-sized version of the author's mountain photograph. The full-width paintings are `range-day.webp` and `range-night.webp`. Small screens use the `range-mobile-` pair. The pixel sun and moon live in `assets/icons/`. The circular crop is set in CSS. Clicking the circular portrait opens the formal portrait at `assets/avatar.jpg`.
- Cache versions on local stylesheet and script links use the first 12 hex digits of each file’s SHA-256 digest, with UTF-8 content and LF line endings. When a file changes, update its `?v=` in every page that references it. Both pages share `styles.css`, `journey.css`, `mountain.js` and `journey.js`.

## Photo gallery

The gallery reads the bundled `assets/pic/photos.js` snapshot first. On the published site, it also checks the GitHub repository for photos in `assets/pic/`. Supported extensions include `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, and `.gif`. The gallery displays files in filename order and supports touch scrolling, arrow keys, and an enlarged view.

Open [Trips & photos](./index.html#photos) with the camera on the mountain or the **Map** link in **Snapshots**. Drag the globe to rotate it. Select the highlighted outline or **China** to zoom in and filter the places, totals and thumbnails. **World** restores the global view. Pick a point, place name or thumbnail to see its postcard. Open the postcard to view large photos from that place. The full **Snapshots** gallery includes every file.

### Adding a destination or a photo

1. Put originals directly in `assets/pic/`. Name them after a place, for example `上海.jpg` and `上海2.jpg`. A suffix like `上海3--After sunset.jpg` adds a caption. Both the Chinese key and English name work.
2. For a new place, add a row to `places` in `photo-library.js` with its key, English name, region, longitude, latitude and optional cover number. Places without images get hollow markers. Unknown names remain in **Snapshots**. Captions and the **Outdoors** photo assignments live in this file too.
3. Points use representative coordinates for each city or region. The arcs show connections to Beijing. No image GPS data is used. The China filter includes locations with a region ending in `China`. Optional label positions go in `globe.js`. Use `callouts` for offsets relative to the globe diameter, and `regional` for fractional positions in China view. Places without permanent labels are still selectable from their dots and the strip.
4. Run the commands below with Sharp installed before publishing new photos. The first makes upright WebP copies without camera metadata in `assets/pic/previews/` (up to 880 px) and `assets/pic/large/` (up to 2560 px). Camera originals stay local and are ignored by Git. The second refreshes the gallery snapshot and updates its version in both HTML files. Check that each photo has both sizes before pushing.

```powershell
node tools/prepare-photo-previews.cjs
.\tools\refresh-photo-snapshot.ps1
```

To retire a photo, move the local source out of the album and remove both published copies before refreshing the snapshot. A fresh checkout can rebuild the snapshot from the published copies alone.

## Résumé

The downloadable `assets/Siwei-Chen-CV.pdf` and its LaTeX source `cv.txt` predate the September 2026 preprints. The publication list on the homepage is maintained separately.

After editing the source, create `.preview`, run the following twice to resolve page references, and copy `.preview/cv.pdf` to `assets/Siwei-Chen-CV.pdf`. Update the footer date as needed.

```powershell
pdflatex -interaction=nonstopmode -halt-on-error '-output-directory=.preview' cv.txt
```

## Asset sources

- Representative city markers were cross-checked against [GMap's city coordinates](https://gmap.net/china-city-coordinates) and [Amap's Dunhuang entry](https://ditu.amap.com/place/B03A90HUKX).

- `assets/art/atlas.js` contains simplified [Natural Earth land](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_land.geojson) and [DataV GeoAtlas](https://datav.aliyun.com/portal/school/atlas/area_selector) geography for the offline travel globe. To rebuild it, run `node tools/build-travel-map.cjs ne_50m_land.geojson 100000.json 100000_full.json` using the land file, the [China outline](https://geo.datav.aliyun.com/areas_v3/bound/100000.json) and the [province polygons](https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json). Refresh the atlas script version in `index.html` after rebuilding.
- Day and night mountain landscapes generated with OpenAI ImageGen. All six publication entries display the original paper figures from `assets/*-method.png`.
- [Geist Sans](https://github.com/vercel/geist-font) from [Fontsource](https://fontsource.org/fonts/geist), Latin variable subset. The SIL Open Font License is included in `assets/fonts/OFL.txt`.
- COEVO paper and metadata: https://arxiv.org/abs/2609.33398
- COEVO figure: https://arxiv.org/html/2609.33398v1/COEVO.png
- BRISK-DLM paper and metadata: https://arxiv.org/abs/2609.33390
- BRISK-DLM figure: https://arxiv.org/html/2609.33390v1/figure/overview.png
- DARTS method figure: https://arxiv.org/html/2605.30859v1/method3.png
- Beyond Sight method figure: https://arxiv.org/html/2411.16824v1/method.png
- QLPO framework figure: author-supplied `framework.pdf`, rendered to PNG at 2400px wide.
- QLPO paper and metadata: https://arxiv.org/abs/2607.21793
- MemClaw-Bench framework figure: author-supplied `frame.png`, copied without modification.
- Lucide icons: https://lucide.dev/ (ISC license, bundled in `assets/icons/LICENSE`).
- Original design references: https://knightnemo.github.io/ and https://pingzhitang.cv/.

## GitHub Pages

Publish the repository root through Settings > Pages > Deploy from a branch. The page uses relative asset paths, so it also works when hosted under a repository subpath.
