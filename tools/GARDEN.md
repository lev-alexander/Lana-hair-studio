# Approved garden: fixed-camera appearance cache

Source: `textured-hair-garden.blend`, approved 9 December 2026. The Blender master is retained separately.

## Why the first browser version failed

The coordinates were correct (source quantisation error <=0.000122 world units, 0.0403 pixels at the approved crop), but the renderer replaced the material. Its hair shader was five flat colours without lighting/self-shadow, guessed a new taper, and mixed transparency while writing depth. Flowers were converted to plain PBR vertex colours under arbitrary strong lights. Geometry equivalence was incorrectly treated as appearance equivalence.

## Current method

The same 15,600 fibres × 49 original samples and all original botanical/mannequin meshes remain in WebGL. Original per-point radii now supply fibre width. The approved RGBA Cycles image is frozen to the original orthographic camera coordinates and sampled as display-referred colour, without new lights, exposure or tone mapping. NoBlending preserves one premultiplied RGBA result per visible pixel; alpha is not accumulated through overlapping translucent strips.

A 128×192 coverage surface derived from actual projected scene depths sits behind the real fibres to fill rasterisation gaps between subpixel curves. It preserves the exact Cycles coverage, including sparse ends. All geometry shares one spatial damped spring field, with the crown/head pinned, so the baked flower shadows, petals and neighbouring hair remain registered. No ambient motion on load; hover displacement is capped at .016 world units. This is a view-dependent bake on deformable geometry, not a fully relightable or freely orbiting recreation of Cycles. Independent butterfly flaps are currently held to preserve appearance; separate per-object bakes are needed before restoring them faithfully.

The approved RGBA render is also the loading/WebGL fallback. Tall layouts extend the cord upwards without moving the approved composition.

## Rebuild

1. `blender -b /path/to/textured-hair-garden.blend -P tools/export-approved-garden.py`
2. `python3 tools/build-view-coverage.py` (NumPy/SciPy, development only)
3. Retain `assets/garden/poster.png` from the approved transparent Cycles render. No generated replacement imagery or colour edits.

## Verification

`render-check.html` presents approved image and live geometry at identical crop. It explicitly labels WebGL versus still fallback. Reset restores all spring states to zero. `?render-audit` freezes motion and retains the WebGL drawing buffer for capture.

Standalone Mesa EGL/GLES3 validation with actual fibres, native meshes and coverage surface: alpha byte-for-byte identical; white-composited RGB mean error .0159/255, maximum .671/255 (8-bit framebuffer rounding); no pixel >3/255. These are software GPU results, not browser/physical-phone performance claims. The cloud browser has WebGL disabled, so its visual checks cover only the fallback and composition. The approved still is never silently represented as a live-GPU verification.
