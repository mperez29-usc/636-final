/*
 * MAP STORY ENGINE
 * Reads CONFIG (config.js) and SLIDES (story.js). You shouldn't need to edit
 * this file to change text, colors or data; it's here when you want new behavior.
 */
(() => {
  const els = {
    map: document.getElementById("map"),
    screen: document.getElementById("screen"),
    panel: document.getElementById("panel"),
    sliderWrap: document.getElementById("slider-wrap"),
    slider: document.getElementById("route-slider"),
    legend: document.getElementById("legend"),
    prev: document.getElementById("prev"),
    next: document.getElementById("next"),
    counter: document.getElementById("counter"),
    place: document.getElementById("place")
  };
  els.placeName = els.place.querySelector(".place-name");
  els.placeSub = els.place.querySelector(".place-sub");

  let map, routeLayer, housesLayer, overviewBounds;
  let routeLine = [];   // [[lat, lng], ...] ordered south -> north
  let cum = [];         // cumulative distance (m) at each route vertex
  let routeLength = 0;
  const houses = [];    // { layer, status, t (0-1 along route), state }

  const PLACE_SAMPLES = 500;
  const cities = [];    // { name, polys } from cities.geojson ([lng, lat] rings)
  let placeSamples = []; // city name (or null) at PLACE_SAMPLES+1 evenly spaced points along the route
  let placeLabels = null; // layer group of city labels for zoomed-out slides
  let shownPlace;
  let dottedNotOwned = false; // current slide's map.dottedNotOwned
  let hideNotOwned = false;   // current slide's map.hideNotOwned
  let zoomedOut = false;     // current slide shows the whole route (view: "overview")

  let current = -1;
  const completed = new Set();  // slider slides already finished
  let sliderActive = false;
  let sliderMode = null;
  let flightToken = 0;

  init();

  // ---------- Setup ----------
  async function init() {
    const interactive = CONFIG.allowMapInteraction;
    map = L.map("map", {
      zoomControl: interactive,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      touchZoom: interactive,
      keyboard: false,
      zoomSnap: 0
    });
    L.tileLayer(CONFIG.tiles.url, CONFIG.tiles.options).addTo(map);
    // Own pane below the default overlay pane (z-index 400) so cities sit under the route and houses
    map.createPane("cities").style.zIndex = 350;

    let routeGeo, housesGeo;
    try {
      routeGeo = await loadJSON(CONFIG.data.route);
    } catch (err) {
      return showError(
        "Couldn't load the route data (" + CONFIG.data.route + ").",
        "If you opened index.html directly from your computer, run a local server instead " +
        "(for example VS Code's Live Server, or <code>python -m http.server</code> in this folder)."
      );
    }
    try {
      housesGeo = await loadJSON(CONFIG.data.houses);
    } catch (err) {
      console.warn("No houses loaded:", err);
      housesGeo = { type: "FeatureCollection", features: [] };
    }

    buildRoute(routeGeo);
    buildHouses(housesGeo);

    overviewBounds = routeLayer.getBounds();
    if (houses.length) overviewBounds.extend(housesLayer.getBounds());
    map.fitBounds(overviewBounds, { padding: CONFIG.overviewPadding });

    // City boundaries (added after the map has a view; Leaflet can't draw polygons before that)
    if (CONFIG.data.cities) {
      try {
        const citiesGeo = await loadJSON(CONFIG.data.cities);
        L.geoJSON(citiesGeo, { style: CONFIG.cityStyle, interactive: false, pane: "cities" }).addTo(map);
        buildPlaces(citiesGeo);
      } catch (err) {
        console.warn("No city boundaries loaded:", err);
      }
    }

    buildLegend();
    els.slider.max = CONFIG.slider.steps;
    els.prev.addEventListener("click", () => go(current - 1));
    els.next.addEventListener("click", () => { if (!els.next.disabled) go(current + 1); });
    els.slider.addEventListener("input", onSlider);
    document.addEventListener("keydown", onKey);

    go(0);
  }

  async function loadJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status + " " + url);
    return res.json();
  }

  // ---------- Route ----------
  function buildRoute(geo) {
    const parts = [];
    for (const f of geo.features || []) {
      const g = f.geometry;
      if (!g) continue;
      if (g.type === "LineString") parts.push(g.coordinates);
      if (g.type === "MultiLineString") parts.push(...g.coordinates);
    }
    // GeoJSON is [lng, lat]; Leaflet wants [lat, lng]
    routeLine = stitch(parts.map(p => p.map(c => [c[1], c[0]])));

    cum = [0];
    for (let i = 1; i < routeLine.length; i++) {
      cum.push(cum[i - 1] + L.latLng(routeLine[i - 1]).distanceTo(L.latLng(routeLine[i])));
    }
    routeLength = cum[cum.length - 1];

    routeLayer = L.polyline(routeLine, routeStyle("solid")).addTo(map);
  }

  // Join line pieces into one line running south -> north, whatever order they were drawn in
  function stitch(parts) {
    parts = parts.filter(p => p.length >= 2).map(p => p.slice());
    if (!parts.length) throw new Error("Route has no lines");
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

    let start = 0, rev = false, minLat = Infinity;
    parts.forEach((p, i) => {
      if (p[0][0] < minLat) { minLat = p[0][0]; start = i; rev = false; }
      if (p[p.length - 1][0] < minLat) { minLat = p[p.length - 1][0]; start = i; rev = true; }
    });
    let line = parts.splice(start, 1)[0];
    if (rev) line.reverse();

    while (parts.length) {
      const end = line[line.length - 1];
      let best = 0, bestRev = false, bestD = Infinity;
      parts.forEach((p, i) => {
        const a = d2(end, p[0]), b = d2(end, p[p.length - 1]);
        if (a < bestD) { bestD = a; best = i; bestRev = false; }
        if (b < bestD) { bestD = b; best = i; bestRev = true; }
      });
      let nxt = parts.splice(best, 1)[0];
      if (bestRev) nxt.reverse();
      if (d2(end, nxt[0]) < 1e-14) nxt = nxt.slice(1);
      line = line.concat(nxt);
    }
    return line;
  }

  function routeStyle(kind) {
    const base = { color: CONFIG.colors.route, lineCap: "round", lineJoin: "round" };
    if (kind === "dotted") return { ...base, weight: 4, opacity: 0.95, dashArray: "1 10" };
    if (kind === "hidden") return { ...base, opacity: 0 };
    return { ...base, weight: 5, opacity: 0.95, dashArray: null };
  }

  // Draw the route from the south end to the north end over `seconds`
  let routeAnim = 0;
  function animateRoute(seconds) {
    const token = ++routeAnim;
    routeLayer.setLatLngs([]);
    const start = performance.now() + 300; // short pause before drawing
    const step = now => {
      if (token !== routeAnim) return;
      const f = Math.max(0, Math.min(1, (now - start) / (seconds * 1000)));
      const eased = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; // ease in-out
      const target = eased * routeLength;
      const pts = [];
      for (let i = 0; i < routeLine.length && cum[i] <= target; i++) pts.push(routeLine[i]);
      if (eased > 0) pts.push(pointAt(eased));
      routeLayer.setLatLngs(pts);
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Cancel any drawing animation and show the whole route
  function stopRouteAnimation() {
    routeAnim++;
    routeLayer.setLatLngs(routeLine);
  }

  // Point at fraction f (0 = south end, 1 = north end) along the route
  function pointAt(f) {
    const target = Math.max(0, Math.min(1, f)) * routeLength;
    for (let i = 0; i < routeLine.length - 1; i++) {
      if (cum[i + 1] >= target) {
        const seg = cum[i + 1] - cum[i] || 1;
        const s = (target - cum[i]) / seg;
        const a = routeLine[i], b = routeLine[i + 1];
        return L.latLng(a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1]));
      }
    }
    return L.latLng(routeLine[routeLine.length - 1]);
  }

  // How far along the route (0-1) the closest point to latlng is
  function fractionAlong(ll) {
    const k = Math.cos(ll.lat * Math.PI / 180);
    const px = ll.lng * k, py = ll.lat;
    let bestD = Infinity, along = 0;
    for (let i = 0; i < routeLine.length - 1; i++) {
      const ax = routeLine[i][1] * k, ay = routeLine[i][0];
      const bx = routeLine[i + 1][1] * k, by = routeLine[i + 1][0];
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
      const cx = ax + t * dx, cy = ay + t * dy;
      const d = (px - cx) ** 2 + (py - cy) ** 2;
      if (d < bestD) { bestD = d; along = cum[i] + t * (cum[i + 1] - cum[i]); }
    }
    return routeLength ? along / routeLength : 0;
  }

  // ---------- Place names ----------
  function buildPlaces(geo) {
    for (const f of geo.features || []) {
      const g = f.geometry, name = f.properties && f.properties.name;
      if (!g || !name) continue;
      const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      cities.push({ name, polys });
    }
    for (const h of houses) h.city = cityAt(h.center); // for the per-city stats slides
    placeSamples = [];
    for (let i = 0; i <= PLACE_SAMPLES; i++) placeSamples.push(cityAt(pointAt(i / PLACE_SAMPLES)));

    if (!(CONFIG.places && CONFIG.places.showLabels)) return;
    // One label per city, beside the middle of the longest stretch of route inside it
    const runs = {};
    let start = 0;
    for (let i = 1; i <= PLACE_SAMPLES + 1; i++) {
      if (i <= PLACE_SAMPLES && placeSamples[i] === placeSamples[start]) continue;
      const name = placeSamples[start];
      if (name && (!runs[name] || i - start > runs[name].len)) runs[name] = { len: i - start, mid: (start + i - 1) / 2 };
      start = i;
    }
    placeLabels = L.layerGroup(Object.entries(runs).map(([name, r]) =>
      L.marker(pointAt(r.mid / PLACE_SAMPLES), {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({ className: "place-label-wrap", html: `<span class="place-label">${name}</span>`, iconSize: null })
      })
    ));
  }

  // City containing latlng, else the nearest city within CONFIG.places.snapMeters, else null
  function cityAt(ll) {
    const x = ll.lng, y = ll.lat;
    for (const c of cities) {
      if (c.polys.some(p => inRing(x, y, p[0]) && !p.slice(1).some(h => inRing(x, y, h)))) return c.name;
    }
    let best = null, bestD = (CONFIG.places && CONFIG.places.snapMeters) || 0;
    for (const c of cities) {
      const d = distToPolys(ll, c.polys);
      if (d < bestD) { bestD = d; best = c.name; }
    }
    return best;
  }

  function inRing(x, y, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  // Distance in meters from latlng to the nearest polygon edge (flat approximation; fine at city scale)
  function distToPolys(ll, polys) {
    const kx = 111320 * Math.cos(ll.lat * Math.PI / 180), ky = 110540;
    const px = ll.lng * kx, py = ll.lat * ky;
    let best = Infinity;
    for (const poly of polys) for (const ring of poly) {
      for (let i = 0; i < ring.length - 1; i++) {
        const ax = ring[i][0] * kx, ay = ring[i][1] * ky;
        const bx = ring[i + 1][0] * kx, by = ring[i + 1][1] * ky;
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
        const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
        best = Math.min(best, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
      }
    }
    return best;
  }

  // Show the city/neighborhood at fraction f along the route in the top chip
  function updatePlace(f) {
    if (!placeSamples.length) return;
    f = Math.max(0, Math.min(1, f));
    // At the very ends of the slider (slides with endNames: true), name the freeway there instead
    const ends = endNamesOn && CONFIG.places && CONFIG.places.endNames || {};
    const endName = f <= 0 ? ends.start : f >= 1 ? ends.end : null;
    const city = endName ? "end:" + endName : placeSamples[Math.round(f * PLACE_SAMPLES)];
    if (city === shownPlace) return;
    shownPlace = city;
    if (!city) { els.place.classList.add("hidden"); return; }
    if (endName) {
      els.placeName.textContent = endName;
      els.placeSub.textContent = "";
    } else {
      const zoomed = (CONFIG.places && CONFIG.places.zoomedNames || {})[city] || city;
      els.placeName.textContent = zoomed;
      els.placeSub.textContent = zoomed !== city ? "City of " + city : "";
    }
    els.placeName.classList.remove("changed");
    void els.placeName.offsetWidth; // restart the fade-in
    els.placeName.classList.add("changed");
    els.place.classList.remove("hidden");
  }

  function hidePlace() {
    shownPlace = undefined;
    els.place.classList.add("hidden");
  }

  function showPlaceLabels(on) {
    if (!placeLabels) return;
    if (on && !map.hasLayer(placeLabels)) placeLabels.addTo(map);
    if (!on && map.hasLayer(placeLabels)) map.removeLayer(placeLabels);
  }

  // ---------- House photo bubbles (slider slides) ----------
  let photosOn = false;   // current slide's map.photos
  let endNamesOn = false; // current slide's map.endNames
  let photoEntries = null; // [{ photo, h }] built on first use
  let shownPhoto = null, photoPopup = null;

  function getPhotoEntries() {
    if (photoEntries) return photoEntries;
    photoEntries = [];
    for (const photo of CONFIG.photos || []) {
      const h = houses.find(x => x.ain === String(photo.ain));
      if (h) photoEntries.push({ photo, h });
      else console.warn("No parcel with AIN", photo.ain, "for photo", photo.file);
    }
    return photoEntries;
  }

  // Show the photo of the house nearest the slider position (if one is close enough)
  function updatePhotos(f) {
    if (!photosOn) return closePhoto();
    const range = CONFIG.photoRange || 0.05;
    let best = null, bestD = range;
    for (const e of getPhotoEntries()) {
      const d = Math.abs(e.h.t - f);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best === shownPhoto) return;
    closePhoto();
    if (!best) return;
    shownPhoto = best;
    const { file, caption } = best.photo;
    const content = `<img src="${file}" alt="${caption || ""}">${caption ? `<div class="photo-cap">${caption}</div>` : ""}`;
    if (photosOn === "side") {
      // Beside the parcel, on the side away from the route, so it doesn't cover the parcels along it
      const right = best.h.center.lng >= pointAt(best.h.t).lng;
      photoPopup = L.tooltip({ direction: right ? "right" : "left", offset: [right ? 10 : -10, 0],
                               permanent: true, opacity: 1, className: "photo-bubble photo-side" })
        .setLatLng(best.h.center)
        .setContent(content)
        .addTo(map);
    } else {
      photoPopup = L.popup({ closeButton: false, autoPan: false, autoClose: false, closeOnClick: false,
                             className: "photo-bubble", maxWidth: 260, minWidth: 220, offset: [0, -6] })
        .setLatLng(best.h.center)
        .setContent(content)
        .openOn(map);
    }
  }

  function closePhoto() {
    shownPhoto = null;
    if (photoPopup) { photoPopup.remove(); photoPopup = null; }
  }

  // ---------- Houses (points or polygons) ----------
  function buildHouses(geo) {
    housesLayer = L.geoJSON(geo, {
      pointToLayer: (f, ll) => L.circleMarker(ll, { radius: CONFIG.houseRadius }),
      onEachFeature: (f, layer) => {
        const p = f.properties || {};
        const f2 = CONFIG.parcels;
        const owned = isTrue(p[f2.ownedField]);
        const use = readKey(p[f2.useField]);
        const sale = readKey(p[f2.saleField]);
        const center = layer.getLatLng ? layer.getLatLng() : layer.getBounds().getCenter();
        houses.push({ layer, ain: String(p.AIN || ""), owned, use, sale, center, city: null, t: fractionAlong(center), state: null });

        const fields = CONFIG.addressFields || ["address"];
        const address = fields.map(k => p[k]).find(v => v && String(v).trim());
        const desc = owned
          ? CONFIG.saleLabels[sale] || sale
          : CONFIG.notOwnedLabel;
        const label = [address, desc].filter(Boolean).join(" · ");
        if (label) layer.bindTooltip(label, { direction: "top" });
      }
    });
  }

  // "For Sale" -> "for-sale", "NonResidential" -> "nonresidential"; empty/NULL -> "unknown"
  function readKey(raw) {
    const s = raw == null ? "" : String(raw).trim();
    return s ? s.toLowerCase().replace(/\s+/g, "-") : "unknown";
  }

  function isTrue(v) {
    return v === true || v === 1 || /^(true|yes|1)$/i.test(String(v).trim());
  }

  function statusColor(sale) {
    return CONFIG.colors.status[sale] || CONFIG.colors.statusUnknown;
  }

  function houseStyle(state, h) {
    const c = CONFIG.colors;
    if (!h.owned) {
      // Slides with dottedNotOwned: parcels Caltrans doesn't own are an empty dotted outline
      if (dottedNotOwned) {
        return { color: c.notOwned, weight: 1.5, opacity: 0.85, fillOpacity: 0, dashArray: "2 4" };
      }
      // They have no status, so on status slides without the option they get a plain outline
      if (state === "status") state = "outline";
    }
    if (state === "outline") {
      return { color: c.houseOutline, weight: 1.5, opacity: 0.9, fillOpacity: 0, dashArray: null };
    }
    const fill = state === "status" ? statusColor(h.sale) : c.houseIntact;
    // Zoomed out, white edges swamp the tiny parcels, so the edge matches the fill
    return { color: zoomedOut ? fill : c.houseStroke, weight: 1, opacity: 1, fillColor: fill, fillOpacity: 0.9, dashArray: null };
  }

  function setHouseState(h, state) {
    // hideNotOwned slides: take parcels Caltrans doesn't own off the map entirely (no hover either)
    if (!h.owned) {
      const el = h.layer.getElement && h.layer.getElement();
      if (el) el.style.display = hideNotOwned ? "none" : "";
    }
    const key = state + (dottedNotOwned ? "|dotted" : "") + (zoomedOut ? "|out" : "");
    if (h.state === key) return;
    h.state = key;
    h.layer.setStyle(houseStyle(state, h));
  }

  function applyHouses(mode, frac) {
    if (mode === "none" || !mode) {
      if (map.hasLayer(housesLayer)) map.removeLayer(housesLayer);
      return;
    }
    if (!map.hasLayer(housesLayer)) housesLayer.addTo(map);
    for (const h of houses) {
      const passed = frac > 0 && frac >= h.t;
      let state = mode;
      if (mode === "loss") state = passed ? "outline" : "intact";
      if (mode === "status-reveal") state = passed ? "status" : "outline";
      setHouseState(h, state);
    }
  }

  // Legend: one swatch per sale status, plus the "not owned" outline
  function buildLegend() {
    const items = Object.entries(CONFIG.saleLabels).map(([s, l]) =>
      `<span class="legend-item"><span class="swatch swatch-sq" style="background:${statusColor(s)}"></span>${l}</span>`
    ).join("");
    els.legend.innerHTML = `<div class="legend-title">Owned by Caltrans</div><div class="legend-items">${items}</div>
      <div class="legend-item legend-extra"><span class="swatch swatch-sq swatch-dotted" style="border-color:${CONFIG.colors.notOwned}"></span>${CONFIG.notOwnedLabel}</div>`;
  }

  // ---------- Slides ----------
  function isSliderSlide(s) { return s && s.type === "map" && s.map && s.map.view === "slider"; }

  function go(i) {
    if (i < 0 || i >= SLIDES.length) return;
    const dir = i >= current ? 1 : -1;
    current = i;
    const s = SLIDES[i];
    document.body.dataset.slide = s.id;
    document.body.dataset.theme = s.theme || "light";

    if (s.type === "map") {
      els.screen.classList.add("hidden");
      renderPanel(s);
      applyMapState(s.map || {}, dir);
    } else {
      renderScreen(s);
      els.panel.classList.add("hidden");
      els.legend.classList.add("hidden");
      deactivateSlider();
    }
    updateNav();
  }

  function renderScreen(s) {
    let html = "";
    if (s.type === "title") {
      html = `<div class="screen-inner screen-title">
        <h1>${s.title || ""}</h1>
        ${s.subtitle ? `<p class="subtitle">${s.subtitle}</p>` : ""}
        ${s.byline ? `<p class="byline">${s.byline}</p>` : ""}
      </div>`;
    } else if (s.image) {
      // Text on the left, image on the right
      html = `<div class="screen-inner screen-split">
        <div class="split-text">
          ${s.heading ? `<h2>${s.heading}</h2>` : ""}
          ${s.body || ""}
        </div>
        <figure class="split-figure">
          <img src="${s.image}" alt="${s.imageAlt || s.imageCaption || ""}">
          ${s.imageCaption ? `<figcaption>${s.imageCaption}</figcaption>` : ""}
        </figure>
      </div>`;
    } else {
      // {sources} in the body becomes the slide's list of source links
      const links = (s.sources || []).map(src =>
        `<a class="source-link" href="${src.url}" target="_blank" rel="noopener noreferrer">${src.label}</a>`).join(" · ");
      html = `<div class="screen-inner">
        ${s.heading ? `<h2>${s.heading}</h2>` : ""}
        ${(s.body || "").replace("{sources}", links)}
        ${s.type === "stats" ? renderStats() : ""}
      </div>`;
    }
    // Optional small note pinned to the bottom of the page
    if (s.footnote) html += `<p class="screen-footnote">${s.footnote}</p>`;
    els.screen.className = "screen" + (s.theme === "dark" ? " dark" : "");
    els.screen.classList.remove("hidden");
    els.screen.innerHTML = html;
    els.screen.scrollTop = 0;
  }

  function renderPanel(s) {
    const city = s.map && s.map.view === "city" ? s.map.city : null;
    if (!s.heading && !s.body && !city) { els.panel.classList.add("hidden"); return; }
    const stats = city ? renderStats(houses.filter(h => h.city === city), placeName(city)) : "";
    els.panel.innerHTML = `<div class="panel-inner">
      ${s.heading ? `<h2>${s.heading}</h2>` : ""}${s.body || ""}${stats}</div>`;
    els.panel.classList.toggle("panel-stats", !!city);
    els.panel.classList.remove("hidden");
  }

  // "Los Angeles" -> "El Sereno" (CONFIG.places.zoomedNames)
  function placeName(city) {
    return (CONFIG.places && CONFIG.places.zoomedNames || {})[city] || city;
  }

  // Counts Caltrans-owned parcels by sale status and by use type.
  // list: parcels to count (default all); where: place name for the headline
  function renderStats(list = houses, where) {
    const owned = list.filter(h => h.owned);
    const total = owned.length;
    if (!total) return "<p>No Caltrans-owned parcels here.</p>";

    const group = (field, labels, colorOf) => {
      const counts = {};
      for (const h of owned) counts[h[field]] = (counts[h[field]] || 0) + 1;
      const keys = Object.keys(labels).concat(Object.keys(counts).filter(k => !(k in labels)));
      return keys.map(k => {
        const n = counts[k] || 0;
        const pct = (n / total) * 100;
        const color = colorOf(k);
        return `<div class="stat-row">
          <div class="stat-label"><span class="swatch" style="background:${color}"></span>${labels[k] || k}</div>
          <div class="stat-bar"><div class="stat-fill" style="width:${pct}%;background:${color}"></div></div>
          <div class="stat-value">${n} <span>(${Math.round(pct)}%)</span></div>
        </div>`;
      }).join("");
    };

    // Sale status uses each family's middle shade; use type uses the "status unknown" shades
    const bySale = group("sale", CONFIG.saleLabels, k => statusColor(k));
    const others = list.length - total;

    return `<div class="stat-total"><span class="stat-big">${total}</span>parcels owned by Caltrans ${where ? "in " + where : "along the route"}</div>
      <h3 class="stat-head">By status</h3><div class="stats">${bySale}</div>      ${others ? `<p class="stat-note">Plus ${others} nearby parcels not owned by Caltrans.</p>` : ""}`;
  }

  // ---------- Map states ----------
  function applyMapState(m, dir) {
    els.map.classList.toggle("blurred", !!m.blur);
    els.map.classList.toggle("dimmed", !!m.dim);
    const draw = m.route === "draw";
    routeLayer.setStyle(routeStyle(draw ? "solid" : m.route || "solid"));
    if (draw && dir > 0) animateRoute(CONFIG.routeDrawDuration || 1.8);
    else stopRouteAnimation();
    els.legend.classList.toggle("hidden", !m.legend);

    dottedNotOwned = !!m.dottedNotOwned;
    zoomedOut = !m.view || m.view === "overview";
    hideNotOwned = !!m.hideNotOwned;
    photosOn = m.photos === "side" ? "side" : !!m.photos;
    endNamesOn = !!m.endNames;
    els.legend.classList.toggle("no-not-owned", hideNotOwned);
    els.legend.classList.toggle("legend-right", m.view === "city");
    showPlaceLabels(m.view !== "slider");
    if (m.view === "slider") {
      startSlider(m, dir);
    } else {
      deactivateSlider();
      applyHouses(m.houses, 0);
      const target = m.view === "city" ? cityBounds(m.city) : overviewBounds;
      // Extra left padding so the city's parcels aren't hidden behind the stats panel
      const pad = m.view === "city" ? { paddingTopLeft: [460, 15], paddingBottomRight: [280, 15] } : { padding: CONFIG.overviewPadding };
      map.flyToBounds(target, { ...pad, duration: CONFIG.flyDuration });
    }
  }

  // Bounds of all parcels in a city (falls back to the whole route)
  function cityBounds(city) {
    const b = L.latLngBounds([]);
    for (const h of houses) if (h.city === city) b.extend(h.layer.getBounds ? h.layer.getBounds() : h.layer.getLatLng());
    return b.isValid() ? b : overviewBounds;
  }

  function startSlider(m, dir) {
    sliderMode = m.houses;
    sliderActive = false;
    // Coming back from the next slide? Start at the north end.
    const startFrac = dir < 0 && completed.has(current) ? 1 : 0;
    els.slider.value = startFrac * CONFIG.slider.steps;
    els.slider.disabled = true;
    els.sliderWrap.classList.remove("hidden");
    applyHouses(sliderMode, startFrac);
    updatePlace(startFrac);
    closePhoto();
    updatePhotos(startFrac);

    const token = ++flightToken;
    const enable = () => {
      if (token !== flightToken || sliderActive) return;
      sliderActive = true;
      els.slider.disabled = false;
    };
    map.once("moveend", enable);
    setTimeout(enable, CONFIG.flyDuration * 1000 + 600); // fallback
    map.flyTo(pointAt(startFrac), CONFIG.slider.zoom, { duration: CONFIG.flyDuration });
  }

  function deactivateSlider() {
    sliderActive = false;
    flightToken++;
    els.sliderWrap.classList.add("hidden");
    hidePlace();
    closePhoto();
  }

  function onSlider() {
    if (!sliderActive) return;
    const f = els.slider.value / CONFIG.slider.steps;
    map.setView(pointAt(f), CONFIG.slider.zoom, { animate: false });
    applyHouses(sliderMode, f);
    updatePlace(f);
    updatePhotos(f);
    if (f >= 1 && !completed.has(current)) {
      completed.add(current);
      updateNav();
    }
  }

  // ---------- Navigation ----------
  function updateNav() {
    const s = SLIDES[current];
    els.prev.classList.toggle("hidden", current === 0);
    els.next.classList.toggle("hidden", current === SLIDES.length - 1);
    els.next.disabled = isSliderSlide(s) && !completed.has(current);
    els.counter.textContent = `${current + 1} / ${SLIDES.length}`;
  }

  function onKey(e) {
    if (e.target === els.slider) return; // arrow keys move the slider when it's focused
    if (e.key === "ArrowRight" && !els.next.disabled) go(current + 1);
    if (e.key === "ArrowLeft") go(current - 1);
  }

  function showError(title, detail) {
    els.screen.className = "screen";
    els.screen.innerHTML = `<div class="screen-inner"><h2>${title}</h2><p>${detail}</p></div>`;
    els.prev.classList.add("hidden");
    els.next.classList.add("hidden");
  }
})();
