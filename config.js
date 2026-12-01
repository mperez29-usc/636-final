/*
 * CONFIG: settings for data, tiles, colors and map behavior.
 * Story text lives in story.js.
 */
const CONFIG = {
  // Data files (loaded from the repo; needs a local server or GitHub Pages)
  data: {
    route: "data/710 expac.geojson",
    houses: "data/i710parcelsaddrmerged.geojson",
    cities: "data/cities.geojson"   // LA, South Pasadena, Pasadena, clipped to the map area
  },

  // City boundaries (drawn under the route and houses)
  cityStyle: {
    color: "#1d6fd8",      // border
    weight: 1.5,
    opacity: 0.35,
    fillColor: "#1d6fd8",  // fill
    fillOpacity: 0.08
  },

  // Base map tiles. To switch to CARTO later, replace url/options, e.g.:
  //   url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
  //   options: { subdomains: "abcd", maxZoom: 20,
  //              attribution: "&copy; OpenStreetMap contributors &copy; CARTO" }
  // (add your API key to the URL in whatever form your CARTO account requires)
  tiles: {
    url: "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png?key=cb1_4w6r_1_d3d4f250ed53a11954782e01",
    options: {
      maxZoom: 19,
      attribution: "&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors"
    }
  },

  colors: {
    route: "#e63946",
    houseIntact: "#1d6fd8",   // houses before they are "lost"
    houseOutline: "#1d6fd8",  // outline color once passed
    houseStroke: "#ffffff",   // border around filled houses
    notOwned: "#55606b",      // dotted outline for parcels Caltrans doesn't own

    // Caltrans-owned parcels on the status slides: one color per sale status (Type)
    status: {
      "for-sale": "#f28e2b",
      surplus:    "#8e7dbe",
      unknown:    "#7a8a99"
    },
    statusUnknown: "#999999"   // any combination not listed above
  },

  // Which properties in the houses file to read.
  // Values are lowercased with spaces turned into dashes ("For Sale" -> "for-sale",
  // "NonResidential" -> "nonresidential"). Empty / NULL values become "unknown".
  parcels: {
    ownedField: "CalTransOwned",  // false -> no fill, dotted outline (on every slide)
    useField: "UseType",
    saleField: "Type"
  },

  // Labels for the legend, hover text and statistics (keys match colors.status)
  saleLabels: {
    "for-sale": "For sale",
    surplus: "Surplus",
    unknown: "Status unknown"
  },
  useLabels: {
    residential: "Residential",
    nonresidential: "Non-residential",
    unknown: "Use unknown"
  },
  notOwnedLabel: "Not owned by Caltrans",

  // Properties shown on hover (the first one that has a value is used)
  addressFields: ["Fullest Address", "SitusFullAddress", "address"],

  // House photos shown as bubbles on slider slides with photos: true.
  // ain = the parcel's AIN in the parcels file; the bubble points at that parcel.
  photos: [
    { file: "pictures/3315_Shefield_Ave.jpg", ain: "5219028903", caption: "3315 Sheffield Ave, El Sereno" },
    { file: "pictures/1131_Columbia_St.webp", ain: "5317012900", caption: "1131 Columbia St, South Pasadena" },
    { file: "pictures/215_Madeline_Drive.png", ain: "5719010909", caption: "215 Madeline Dr, Pasadena" }
    // pictures/2990_Lowell_Ave.png: no 2990 Lowell parcel in the data (nearest: 2970 = 5220027931)
  ],
  photoRange: 0.05,   // show a photo while the slider is within this fraction of the route (0.05 = 5%)

  // Place names (from the "name" property in cities.geojson)
  places: {
    showLabels: true,          // city labels beside the route on zoomed-out map slides
    // Name to show instead when zoomed in on the slider slides
    zoomedNames: {
      "Los Angeles": "El Sereno"
    },
    // The route runs along the LA–Alhambra border, partly just outside LA.
    // Route points this close (meters) to a city still count as being in it.
    snapMeters: 300,
    // Shown instead of the city when the slider sits at the very south / north end
    // (only on slider slides with endNames: true)
    endNames: {
      start: "Interstate 10",
      end: "Interstate 210"
    }
  },

  houseRadius: 7,             // size of point houses (pixels)
  overviewPadding: [60, 60],   // space around the route in overview views
  routeDrawDuration: 1.8,      // seconds for the route to draw itself (route: "draw")
  flyDuration: 1.6,           // seconds for zoom animations

  slider: {
    zoom: 17,                  // zoom level while traveling the route
    steps: 1000                // slider resolution
  },

  // false = the story controls the camera (no dragging / scroll zoom)
  allowMapInteraction: false
};
