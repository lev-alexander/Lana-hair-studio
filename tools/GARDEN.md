# Approved garden export

Source: `textured-hair-garden.blend`, approved 9 December 2026. Retained separately as the editable Blender master.

Export with Blender 4.3.2:
`blender -b /path/to/textured-hair-garden.blend -P tools/export-approved-garden.py`

The exporter reads the actual `FINISHED BLONDE GROOM`, samples every second original poly point (49 per strand, 15,600 strands), and converts coordinates x,z,-y. Quantisation: 1/4096 Blender unit. No filler strands or silhouette generation. Exports native mannequin and botanical mesh geometry; the packed petal colour map is baked into vertex colours. It does not modify the Blender master.

`garden-scene.js` reconstructs the groom as narrow camera-facing ribbons, with 24 nearby root clusters driving damped spring offsets on the GPU. The first 6% stays anchored, feathering to full movement by 28%. Stemless flowers follow nearby guides; butterfly wing pivots are retained. WebGL shading approximates the Blender materials, so compare with `assets/garden/poster.png` before public release.

The alpha Blender render is the loading/WebGL fallback. Pause control, system reduced motion, offscreen pause and adaptive DPR are included. Bundle/scissors entrance begins at the second section threshold; type follows after 500ms. Scissors perform one hinged cut.

QA: desktop and 390px browser layout checked, no horizontal overflow, all image assets load. Cloud browser has WebGL disabled: real-time groom appearance, hover behaviour and physical phone frame rate still need a WebGL-enabled device check. Public GitHub Pages remains unchanged until that visual check.
