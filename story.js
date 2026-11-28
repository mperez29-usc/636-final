/*
 * STORY: the slides, in order. Edit text here; HTML is allowed in "body".
 *
 * type:  "title" | "text" | "map" | "stats" | "credits"
 * theme: "dark" for a dark full-screen slide
 *
 * For map slides, "map" controls what the map shows:
 *   view:   "overview" (whole route) | "slider" (start at the south end, slider drives the camera)
 *   route:  "solid" | "dotted" | "hidden"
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
 *
 * On slider slides the forward arrow unlocks when the slider reaches the north end.
 */
const SLIDES = [
  {
    id: "title",
    type: "title",
    theme: "dark",
    title: "The Uneven removal for the I-710 Extension",
    subtitle: "The cancelled freeway and its scarred communities",
    byline: "By Matthew Perez"
  },
  {
    id: "intro1",
    type: "text",
    theme: "dark",
    heading: "Background",
    body: "<p>The I-710 freeway was originally planned to connect to the I-210 freeway leading to the removal of many homes, this extension would have gone through the communities of El Sereno, South Pasadena, and Pasadena. Despite the project being halted these communities still dealt with evictions.</p>"
  },
  {
    id: "intro2",
    type: "text",
    theme: "dark",
    heading: "The Proposed Freeway",
    body: "<p>.</p>"
  },
  {
    id: "overview",
    type: "map",
    heading: "The proposed route and bought parcels",
    body: "<p>An estimated map of the extension's route and caltrans purchased parcels, route was estimated off of proposed routes and purchased parcels.</p>",
    map: { view: "overview", route: "solid", houses: "none" }
  },
  {
    id: "loss",
    type: "map",
    heading: "Travel the route",
    body: "<p>Drag the slider to travel north along the route and see affected parcels.</p>",
    map: { view: "slider", route: "solid", houses: "loss", dim: true }
  },
  {
    id: "pause",
    type: "map",
    heading: "Cancellation",
    body: "<p>In Feburary 2017 the project was cancelled for good, however houses in state control were only being sold to community members after August 2025. The map shows the current status of the I-710 homes as of November 2026</p>",
    map: { view: "overview", route: "solid", houses: "outline", blur: true }
  },
  {
    id: "cancelled",
    type: "map",
    heading: "The Scars",
    body: "<p>With the freeway cancelled work now needed to be done to return the homes to the community it took from</p>",
    map: { view: "overview", route: "dotted", houses: "outline" }
  },
  {
    id: "status",
    type: "map",
    heading: "The homes in 2025",
    body: "<p>Drag the slider again to see each home's status.</p>",
    map: { view: "slider", route: "dotted", houses: "status-reveal", dim: true, legend: true, dottedNotOwned: true }
  },
  {
    id: "full",
    type: "map",
    heading: "The full picture",
    body: "<p>Every home along the route, by status.</p>",
    map: { view: "overview", route: "dotted", houses: "status", legend: true }
  },
  {
    id: "stats",
    type: "stats",
    theme: "dark",
    heading: "By the numbers",
    body: "<p>Optional text above the statistics. Numbers are counted automatically from houses.geojson.</p>"
  },
  {
    id: "credits",
    type: "credits",
    heading: "Credits",
    theme: "dark",
    body:
      "<p><strong>Story &amp; maps:</strong> Your Name</p>" +
      "<p><strong>Data:</strong> Sources go here</p>" +
      "<h3>Special thanks</h3><p>Names go here</p>"
  }
];
