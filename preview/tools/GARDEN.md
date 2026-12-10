Project status, deployment mapping, failed approaches and verification limits are in [AGENT-HANDOVER.md](../AGENT-HANDOVER.md).

# Approved groom: independently moving lock layers

Source master: `textured-hair-garden.blend`, approved 9 December 2026, unchanged. The master contains 15,600 fibres authored in 32 sections (four depth layers × eight columns).

## Rendering

The former full-image displacement field is removed. Its shared coverage surface made a brush gesture look like a radial warp, and keeping all objects in one appearance cache prevented independent butterfly flight.

The current hero uses eight separate depth meshes built from the original groom columns. Every column has its own Cycles visibility bake and alpha, plus twelve spring nodes down its length. These are layered hair shells/cards derived from the approved strands, not 15,600 separately simulated fibres. This reduces browser geometry/overdraw while retaining fine strand appearance. The Blender fibres and dense export remain available as source.

The lock alphas are normalised in optical-density space so their composite at rest retains the approved hair coverage. Approved radiance is retained outside foreground-object occlusion; a clean hair-only Cycles bake supplies the previously hidden hair. Flowers and mannequin retain the approved fixed-camera appearance on their native mesh geometry. Flowers draw after hair shells because their appearance cache already includes foreground strand occlusion. Butterflies use an isolated appearance bake on native wings/body, allowing real hinged flutter and independent flight without duplicate butterflies embedded in the hair texture.

This remains a fixed-camera appearance bake. It does not provide arbitrary orbit or dynamic relighting.

## Interaction

`hair-physics.js` replaces the shared x/y screen field. A cursor/finger segment applies a velocity-dependent lateral impulse only to nearby locks/nodes. Coupled damped springs transmit it down the hanging length. The first three nodes are fixed; the shader also pins the crown. There is no camera movement, vertical image scaling, radial zoom, timed hair pulse or interaction button. Flowers follow the corresponding lock via the same cubic interpolation. Pointer/finger horizontal brushing works while vertical touch scrolling remains available.

Butterflies have separate flight paths and native wing pivots. System reduced-motion preference suppresses autonomous flight/flutter. Scene updates pause offscreen or while hidden.

## Rebuild and QA

1. Use Blender4.3.2 with the approved master and `tools/bake-locks.py`, `tools/bake-elements.py`, `tools/bake-hair-base.py` to make the transparent Cycles passes. These scripts change in-memory camera-ray visibility only and do not save the master.
2. Run `python3 tools/pack-lock-layers.py` to create the lossless WebP runtime caches. NumPy/SciPy/Pillow are development dependencies only. Raw PNG renders are ignored.
3. `node tools/test-hair-motion.mjs` runs a deterministic directional brush stroke. It verifies anchored roots, independent peak times, bounded motion and return to rest. Writes `qa-output/stroke-frames.json`.
4. `python3 tools/gpu-lock-check.py --frame 0` or `--frame 35` renders the production shaders with installed Mesa EGL/GLES3. This is software GPU QA, not browser/device performance QA.

`render-check.html` compares approved appearance and live motion without buttons. `?render-audit` holds the scene at rest. Hardware-WebGL-unavailable browsers explicitly retain the still fallback.
