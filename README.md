# Onecafe · Stillroom

A browser-based home barista simulator. Pick a vessel on the photographed shelf, select its, profile, material, volume, finish and colour, then take that same cup to the counter.

## Run

Serve the repository root with any static HTTP server, for example `python3 -m http.server 8000`. Vercel can import the root as an **Other** static project with no install or build command.

## Current playable build

- A rotatable, hollow 3D vessel with a foot, saucer and type-dependent handle. WebGL and software rendering share the same parametric mesh.
- Three photo-based rooms. The espresso counter uses a calibrated photographic close-up. The other stations and pitchers use original equipment renders. Their source is in `art/equipment.py`. The grinder, basket and tamper are modelled in `art/preparation.py`.
- Espresso with hand grinding on a scale, adjustable tamp angle, portafilter seating, yield and a manual stop. A quick pull is also available. Frothed coffee with milk selection and adjustable whisk immersion. Shallow immersion adds air quickly and can produce coarse bubbles. Filter kaapi with separately measured decoction and milk.
- Extend a finished espresso into a latte. Open the valve, move the pitcher to stretch and roll the milk, and stop the pour into the same cup. Temperature and aeration determine tasting notes. The journal updates the original shot.
- A cup-capacity limit, recipe feedback, a local brew journal, sound and display settings. The counter pauses during dialogs and when the document is hidden.
- Desktop and touch controls. Drag or use the arrow keys on the preview to rotate. During a mobile pour, the stage includes an additional stop control.

## Art and rendering

`renderer.js` constructs the cup and liquid surface, projects the cup into the equipment scene and draws with the available graphics backend. `station-layout.js` records the projected cup and spout positions. To regenerate equipment images and calibration together, run `blender -b -P art/equipment.py` from the repository root.

## Next playable pieces

The room currently uses fixed photographic views. Free movement and free-pour latte art are future increments. Preserve the selected vessel in each new brewing interaction.
