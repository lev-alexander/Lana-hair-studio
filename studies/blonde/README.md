> **Legacy study, not the current preview renderer.** Read [AGENT-HANDOVER.md](../../AGENT-HANDOVER.md) before changing the website. The suspended-exhibit notes below describe an earlier procedural implementation; the current preview uses `garden-scene.js`, `hair-physics.js` and separate baked lock layers.

## Current suspended exhibit (December 2026)

The homepage now uses the suspended hair garden in `live/scene.js`. Its 7,800 fibres are shaped in browser coordinates to cover the tilted mannequin cap and fall under gravity. This shape is procedural and does not update the Blender master or its exports. The older Blender exports remain available for the original plinth study.

`live/flowers.js` builds the cosmos, orchids, stems and buds. `live/butterflies.js` builds and animates the three butterflies. Root anchoring and damped guide springs drive fibre deformation. The mobile composition places the exhibit before the copy so the cord reaches the page top. Three.js is bundled locally with its MIT licence. The supplied reference is the static loading/error poster.

# Blonde exhibit groom study

The Blender scene builds an editable set of 7,800 tapered fibres, a matte display head and a warm-white plinth. It renders front and three-quarter checks. Run with Blender 4.3.2:

```sh
mkdir -p renders
blender -b -P studies/blonde/groom.py -- renders
```

## Website research

- [Bruno Simon on Codrops](https://tympanus.net/codrops/author/brunosimon/) demonstrates scroll-driven Three.js. Use the normal page scroll as a camera and spring input with an ordinary HTML reading order.
- [35mm site breakdown](https://tympanus.net/codrops/2025/05/30/deconstructing-the-35mm-website-a-look-at-the-process-and-technical-details/) is a reference for restrained photographic presentation and controlled shader effects.
- [Three.js Hair Shader](https://github.com/creategamecharacters/threejs-hair-shader) is a candidate for tangent-aligned highlights on textured hair cards. Check licence and dependency versions before adoption.
- [Hair Simulator](https://github.com/eriondibrani/hair-simulator) is a reference for GPU-instanced strands. Benchmark the cost on an actual phone before choosing this route.

Use the close-up render to judge fibre direction and highlight width. Build the browser asset from a small number of authorable locks with baked strand detail. Keep springs at the lock level, anchored at the roots, and compare frame time and silhouette with a still. The full Cycles groom is a master asset for renders.

## Lock study

The second pass groups the fibres into 19 guides per side. The guides vary in phase, length and floor direction. The separate `lock-motion.mjs` experiment uses a critically damped spring and weights that pin the root and floor contact. It has not been connected to the public page.

- [Unity Hair System](https://github.com/Unity-Technologies/com.unity.demoteam.hair) documents strand grouping and guide-driven simulation. Use that separation as an architectural reference.
- [AMD TressFX](https://gpuopen.com/tressfx/) provides MIT-licensed native GPU hair rendering and simulation. Its levels of detail are a useful precedent for keeping fewer guides on mobile.
- [Lenis](https://github.com/darkroomengineering/lenis) offers a scroll input reference. The exhibit can still take its main input from native scrolling.
- [Chrome's scroll entry examples](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/scroll-entry-exit-effects) illustrate progressive enhancement for small opacity and transform effects. The hair spring uses elapsed time independently of those CSS effects.
