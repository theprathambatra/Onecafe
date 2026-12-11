# Onecafe · Stillroom

A browser-based home barista simulator. Pick a vessel on the photographed shelf, select its profile, material, volume, finish and colour, then take that same cup to the counter.

## Run

Serve the repository root with any static HTTP server, for example `python3 -m http.server 8000`. Vercel can import the root as an **Other** static project with no install or build command.

## Current playable build

- A rotatable, hollow 3D vessel with a foot, saucer and type-dependent handle. WebGL and software rendering share the same parametric mesh.
- One customisable coffee corner. Drag sideways or use the arrows to look along the worktop. Choose oiled walnut, honed basalt or travertine, and fluted olive or flat walnut cabinet fronts. Both cabinet profiles also accept oxide red and ink blue lacquer. Add or remove the espresso machine, handheld frother and South Indian filter. The brew tray follows the installed equipment. The espresso machine uses a calibrated close-up of the same model on your selected worktop. The other stations and pitchers use original equipment renders. Their source is in `art/equipment.py`. The milk pitcher and immersed whisk are modelled in `art/frothing.py`. The grinder, basket and tamper are modelled in `art/preparation.py`.
- Three roast profiles have separate 250 g bags. Each new brew draws one dose from its bag and records the roast with the tasting notes.
- Espresso with hand grinding on a scale, adjustable tamp angle, portafilter seating, a tared scale, puck wetting, a shot timer and a manual stop. The journal records grounds and extracted espresso by mass. Apparent cup volume includes crema. A quick pull is also available. Frothed coffee with milk selection and metal milk pitcher and a handheld whisk that can be dragged up and down. Use the up and down arrow keys on its handle for the same movement. Shallow immersion adds air quickly and can produce coarse bubbles. Filter kaapi with separately measured decoction and milk.
- Extend a finished espresso into a latte. Open the valve, move the pitcher to stretch and roll the milk, and stop the pour into the same cup. Temperature and aeration determine tasting notes. Lower the pouring pitcher near the rim and sweep it sideways to deposit foam. A high pour blends into the coffee. The journal updates the original shot.
- A cup-capacity limit, recipe feedback, a local brew journal, sound and display settings. The counter pauses during dialogs and when the document is hidden.
- Desktop and touch controls. Drag or use the arrow keys on the preview to rotate. During a mobile pour, the stage includes an additional stop control.

## Art and rendering

`renderer.js` constructs the cup and liquid surface, projects the cup into the equipment scene and draws with the available graphics backend. `station-layout.js` records the projected cup and spout positions. To regenerate equipment images and calibration together, run `blender -b -P art/equipment.py` from the repository root.

The counter is rendered from the Blender scene in `art/corner.py`. Render the base and equipment layers, then run the same script with `CORNER_PART=joinery`, `CORNER_PART=details` and `CORNER_PART=depth` for the cabinet fronts, shelf décor and camera-depth grid. Use `CORNER_PART=tasting` for the overhead view of each worktop. Set `CORNER_PART=grouphead` to render the machine close-ups and record the spout, brew switch and cup landing coordinates. High and Balanced reproject the worktop on a depth mesh during sideways movement. Low and browsers without WebGL use the same aligned render layers. The changing front and machine layers have a small calibrated lateral offset. Counter materials carry into the preparation bench. The interior lighting and cup reflections use Blender’s bundled `interior.exr` studio world, created by Greg Zaal (Poly Haven, CC0).
