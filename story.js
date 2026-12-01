/*
 * STORY: the slides, in order. Edit text here; HTML is allowed in "body".
 *
 * type:  "title" | "text" | "map" | "stats" | "credits"
 * theme: "dark" for a dark full-screen slide
 * image: on "text" slides, an image shown on the right with the text on the left
 *        (imageCaption: optional caption under it)
 * footnote: on full-screen slides, small text centered at the bottom of the page
 *
 * For map slides, "map" controls what the map shows:
 *   view:   "overview" (whole route) | "slider" (start at the south end, slider drives the camera)
 *           | "city" (zoom to one city's parcels and show its stats in the panel; set city: "Pasadena" etc.,
 *             using the names in cities.geojson: "Los Angeles", "South Pasadena", "Pasadena")
 *   route:  "solid" | "dotted" | "hidden"
 *           | "draw" (solid, animated from the south end to the north end when arriving forward)
 *   houses: "none"          – hide houses
 *           "intact"        – all filled
 *           "outline"       – all outlines
 *           "status"        – all colored by status
 *           "loss"          – (slider) filled ahead, outline once passed
 *           "status-reveal" – (slider) outline ahead, status color once passed
 *   dim:    true to fade the base map further
 *   blur:   true to blur the map behind the text
 *   legend: true to show the status legend
 *   dottedNotOwned: true to draw parcels Caltrans doesn't own as empty dotted outlines
 *                   (otherwise every parcel is styled the same, whoever owns it)
 *   photos: true on slider slides to pop up house photos (listed in CONFIG.photos) near the slider position
 *           (photos: "side" puts the photo beside the parcel instead of above it)
 *   endNames: true on slider slides to show CONFIG.places.endNames (e.g. "Interstate 10") at the two ends of the slider
 *   hideNotOwned:   true to hide parcels Caltrans doesn't own (and their legend entry)
 *
 * On slider slides the forward arrow unlocks when the slider reaches the north end.
 */
const SLIDES = [
  {
    id: "title",
    type: "title",
    theme: "dark",
    title: "The Uneven Rehabilitation of the I-710 Extension",
    subtitle: "The cancelled freeway and its scarred communities",
    byline: "By Matthew Perez",
    footnote: "Disclaimer: Artificial intelligence was used in making and arranging this site. All data, images, and narratives were organically curated."
  },
  {
    id: "intro1",
    type: "text",
    theme: "dark",
    heading: "Background",
    body: "<p>The I-710 freeway was originally planned to connect to the I-210 freeway leading to the removal of many homes in the communities of El Sereno, South Pasadena, and Pasadena. Despite the project being halted these communities still dealt with evictions and vacant houses.</p>"
  },
  {
    id: "intro2",
    type: "text",
    theme: "dark",
    heading: "The Proposed Freeway",
    body: "<p>Caltrans adopted the freeway plans around 1958 and started taking properties along the route shortly after. </p>",
    image: "pictures/masterplani710.png",
    imageCaption: "Freeway master plan in 1958, red outline is expansion of the i710 area"   // optional caption / source under the image
  },
  {
    id: "parcels",
    type: "map",
    heading: "Publicly owned parcels along the route",
    body: "<p>Publicly owned parcels, including caltrans, as of November 2025, parcels not shown along the route may have already been returned to communities before the map was compiled.</p>",
    map: { view: "overview", route: "hidden", houses: "intact" }
  },
  {
    id: "overview",
    type: "map",
    heading: "The proposed route and bought parcels",
    body: "<p>An estimated map of the extension's route and affected parcels, route was estimated off of proposed routes graphics and caltrans bought parcels.</p>",
    map: { view: "overview", route: "draw", houses: "intact" }
  },
  {
    id: "loss",
    type: "map",
    heading: "Travel the route",
    body: "<p>Drag the slider to travel north along the route and see affected parcels.</p>",
    map: { view: "slider", route: "solid", houses: "loss", dim: true, photos: true, endNames: true }
  },
  {
    id: "pause",
    type: "map",
    heading: "Cancellation",
    body: "<p>After decades of uncertainty and standstills the freeway was officially cancelled in 2022, yet houses in state control were being sold back at variable rates.</p>",
    map: { view: "overview", route: "solid", houses: "outline", blur: true }
  },
  {
    id: "cancelled",
    type: "map",
    heading: "The scars",
    body: "<p>With the freeway cancelled, work now needed to be done to return the homes to the community it took from. The map shows the current status of the I-710 homes as of November 2025.</p>",
    map: { view: "overview", route: "dotted", houses: "outline" }
  },
  {
    id: "status",
    type: "map",
    heading: "The homes in 2025",
    body: "<p>Drag the slider again to see each home's status. Homes not owned by caltrans may be in community control or with other government agencies</p>",
    map: { view: "slider", route: "dotted", houses: "status-reveal", dim: true, legend: true, dottedNotOwned: true, photos: "side" }
  },
  {
    id: "full",
    type: "map",
    heading: "The full picture",
    body: "<p>Every home along the route, by status.</p>",
    map: { view: "overview", route: "dotted", houses: "status", legend: true, hideNotOwned: true }
  },
  {
    id: "stats-elsereno",
    type: "map",
    heading: "El Sereno",
    body: "<p>Caltrans parcels in El Sereno (City of Los Angeles).</p>",
    map: { view: "city", city: "Los Angeles", route: "dotted", houses: "status", legend: true, dottedNotOwned: true }
  },
  {
    id: "stats-southpas",
    type: "map",
    heading: "South Pasadena",
    body: "<p>Caltrans parcels in South Pasadena.</p>",
    map: { view: "city", city: "South Pasadena", route: "dotted", houses: "status", legend: true, dottedNotOwned: true }
  },
  {
    id: "stats-pasadena",
    type: "map",
    heading: "Pasadena",
    body: "<p>Caltrans parcels in Pasadena.</p>",
    map: { view: "city", city: "Pasadena", route: "dotted", houses: "status", legend: true, dottedNotOwned: true }
  },
  {
    id: "stats",
    type: "stats",
    theme: "dark",
    heading: "Total stats",
    body: "<p>The total share of houses still owned by Caltrans and their current status.</p>"
  },
  {
    id: "credits",
    type: "credits",
    heading: "Credits",
    theme: "dark",
    body:
      "<p><strong>Story &amp; maps:</strong> Matthew Perez</p>" +
      "<p><strong>Sources:</strong> {sources}</p>" +
      "<h3>Special Thanks</h3><p>El Sereno Community Land Trust, Annette Kim, Leaflet</p>",
    // Listed where {sources} appears in the body. Change "label" to any text you like.
    sources: [
      { label: "LA City Boundaries", url: "https://data.lacounty.gov/datasets/city-boundaries-4/about" },                 // LA County city boundaries
      { label: "LA County Publicly Owned Parcels", url: "https://data.lacounty.gov/datasets/c42fd5850b5b40d88e79c7d4204b9371/about" },  // LA County dataset
      { label: "LA County Land Use Codes", url: "https://dts.edatatrace.com/dts3/content/doc/whelp/mergedProjects/dts2tt/mergedProjects/dts2ttcs/land_use_la.htm" }, // LA land use codes
      { label: "710 Expansion History and 1958 Master Plan", url: "http://www.no710.com/history.html" },                                          // No 710 history
      { label: "Pasadena Star News Homes Images", url: "https://www.pasadenastarnews.com/2026/06/06/eight-more-former-caltrans-710-homes-in-south-pasadena-to-be-listed-for-sale/" }, // Pasadena Star-News, June 2026
      { label: "SGV Tribune Homes Images", url: "https://www.sgvtribune.com/2026/02/17/pasadena-nets-18-47-million-from-sale-of-13-former-caltrans-properties-officials-said/" } // SGV Tribune, Feb 2026
    ]
  }
];
