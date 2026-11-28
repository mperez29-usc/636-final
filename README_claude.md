# I-710 Extension Map Story

A one-page slideshow story with an animated map, built with [Leaflet](https://leafletjs.com/).

## Files

| File | What it's for |
|---|---|
| `story.js` | **All slide text and the order of slides.** Each map slide also says what the map shows. |
| `config.js` | Data file paths, base map tiles, colors, status labels, zoom levels. |
| `style.css` | Layout and look (UI colors are CSS variables at the top). |
| `script.js` | The engine: navigation, map states, slider, statistics. |
| `data/route.geojson` | The proposed route line. |
| `data/houses.geojson` | **Placeholder** houses. Replace with your real data. |

## Running it

**Locally:** browsers block loading the GeoJSON files if you double-click `index.html`. Run a local server in this folder instead:

- VS Code: install **Live Server**, then right-click `index.html` → *Open with Live Server*, or
- Terminal: `python -m http.server` and open http://localhost:8000

**GitHub Pages:** push this folder to a repo, then go to *Settings → Pages* and deploy from the branch. No build step is needed.

## Slides

1. Title → 2. Intro text → 3. Route overview → 4. **Slider: houses become outlines** →
5. Blurred map + text → 6. Dotted (cancelled) route → 7. **Slider: houses colored by status** →
8. Full picture + legend → 9. Statistics (dark) → 10. Credits

- The forward arrow is locked on slider slides until the slider reaches the north end.
- The back arrow is always available (except on the title).
- Left/right keyboard arrows also navigate.
- Add, remove or reorder slides in `story.js`. The options are documented at the top of that file.

## House data

Each house is one GeoJSON feature. Points and polygons (building footprints) both work:

```json
{
  "type": "Feature",
  "properties": { "id": "H001", "status": "vacant", "address": "123 Example St" },
  "geometry": { "type": "Point", "coordinates": [-118.16, 34.08] }
}
```

- `status` must be one of the keys in `CONFIG.statusLabels`: `vacant`, `occupied`, `renovating`. To add a category, add it to `statusLabels` and `colors.status` in `config.js`.
- `address` is optional. It's shown on hover.
- Export from QGIS as GeoJSON in **EPSG:4326**.
- The statistics slide counts statuses automatically, so adding houses updates the numbers.
- When a house changes on the slider is worked out automatically from where it sits along the route.

## Switching to CARTO tiles

Replace `tiles.url` and `tiles.options` in `config.js`. There's an example in the comment there. The base map is greyed with CSS (`.leaflet-tile-pane` in `style.css`). Remove that filter if you choose an already-grey CARTO style.

## Common tweaks

- **Slider zoom:** `CONFIG.slider.zoom`
- **Animation speed:** `CONFIG.flyDuration`
- **Route/house colors:** `CONFIG.colors`
- **Let readers drag/zoom the map:** `CONFIG.allowMapInteraction = true`
- **Slider position/size:** `.slider-wrap` in `style.css`
- **Status slider behavior:** on slide 7, houses start as outlines and take their status color as you pass them (`houses: "status-reveal"`). Use `houses: "status"` to show all colors from the start.
