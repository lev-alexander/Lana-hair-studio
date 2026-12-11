# Lana Hair Studio — agent handover

Updated 11 December 2026. The editorial update affects the page and product-animation layers. The garden renderer, assets and motion solver still use the independent-lock build documented below.

## Editorial brief and implementation

| Client note | Technical treatment |
| --- | --- |
| Move between the three sections | Native CSS scroll snap for fine-pointer desktop at usable heights. Touch keeps native vertical scrolling so horizontal brushing can drive the groom. The down arrows and masthead contact link are regular anchors. |
| Fit each composition to the screen | Use the small viewport height for stable framing with mobile browser chrome visible. Cap display type with both width and height. Allow content sections to grow when their copy requires extra space. |
| One editorial serif and restrained labels | Use local Bodoni Moda variable roman and italic throughout the main copy. Use DM Sans for masthead, small labels and functional links. Licence files sit beside the font assets. |
| Three blocks of type around the moving hair | Set Haute/Couture upper left, Oscar/Winning right and Hair lower left. The poster and alpha WebGL stage share the same footprint and composite over the desktop headline. In portrait, place the left blocks in front so full words stay legible while the right block retains the overlap. Preserve the existing groom, pointer hit area and flower/butterfly behaviour. |
| Correct the scissors and bundle | Register both blade PNGs to their actual pin centres. Trim the facing blade profiles with complementary CSS clips and animate one cut around the common steel pin. Both halves settle at zero relative rotation, with their clipped cutting edges meeting. Separate handle crops set the resting ring spacing, with each handle and blade still moving together around the pin. The enlarged bundle keeps its tied end northwest, with approximately its bottom third cropped by the panel. |
| Simplify the contact panel | Warm cream background, one serif heading, product copy and an Instagram enquiry link. Remove the promotional kickers. |

The wide landscape hero uses larger type and a lower display optical size to keep the fine Bodoni strokes legible. The centre panel uses a centred monochrome flower placeholder inspired by the reference, with a dark CSS wash behind the product cutouts and headline.

`scissors.css` owns the artwork placement, sprites and cut timing. `site.js` cues the sequence after at least 90% of the section (or viewport, for an oversized panel) is visible and scrolling has settled for 450ms. Scrolling away or hiding the page cancels a pending start and resets a finished or running cut. Returning starts a fresh entrance and cut after settling. A persistent IntersectionObserver checks visibility alongside scroll/resize/visibility events, the delayed callback rechecks current bounds, and pageshow resets browser-restored state. The entrance lasts 1.1 seconds, then the blades close over 1.8 seconds. Mobile scissors use 85vw, capped by viewport height. Pending tools are hidden only when JavaScript and standard motion are enabled. The base CSS shows the resting pose if the animation is unavailable or reduced motion is enabled.

## Resume here

- **Current public preview:** https://lev-alexander.github.io/Lana-hair-studio/preview/
- **Comparison:** https://lev-alexander.github.io/Lana-hair-studio/preview/render-check.html
- **Working source branch:** `preview/editorial-hair-garden`; draft PR https://github.com/lev-alexander/Lana-hair-studio/pull/1
- **Important path distinction:** source-branch files are at the repository root; their hosted copies are under `main:preview/`. The original `main:index.html` homepage remains unchanged. Editing `studies/blonde/live/scene.js` does not change the current preview.
- **Current editable master:** `textured-hair-garden.blend`, saved in the owner's ChatGPT files. Recover it by filename if the scratch copy is missing. Scratch paths are temporary. The original Drive working folder was shared in the project conversation; keep private file/access links out of public site assets.
- **Approved visual baseline:** `assets/garden/poster.png` in the source branch (`preview/assets/garden/poster.png` on main). The current page loading/error fallback is `assets/garden/fallback-pastel.webp`, a transparent capture including the six pastel butterflies.
- **Approval boundary:** Lev approved the Blender shape and subsequent blonde/flower look. He rejected both the first pale browser conversion and the later whole-image warp. The latest independent-lock interaction was delivered on 9 December; it has not yet received explicit follow-up approval.
- **Current interaction:** cursor/finger strokes drive separate locks; flowers follow nearby locks; butterflies fly and flap. No interaction buttons, camera zoom, shared radial warp or timed hair pulse.
- **Verification boundary:** the current six-butterfly runtime has been checked in headless Chromium with software WebGL, in addition to the historical Mesa checks below. Physical phone GPU performance and Safari touch feel still require testing.

## Project and art direction

Lana supplies virgin European hair to wigmakers, hair designers and extension specialists. The site is a white, high-fashion business card rather than a shop. Preserve the supplied copy and avoid inventing clients or awards.

The hero is the approved suspended blonde groom: full sideways-swept crown, loose asymmetric waves, soft tapered ends, small upper-right reveal of the black mannequin/neck, square plate facing away and a cord anchored to the top. Eight stemless flower heads sit within the hair; six pastel butterflies float around it. Shape and mannequin proportions took many Blender passes. Do not casually replace the model, flatten the crown or add procedural frizz to conceal a silhouette problem.

The three page sections are:

1. Hero sculpture in front of oversized mixed-font typography: “Haute-couture, Oscar-winning hair.”
2. “Used by Hollywood, Broadway, the West End, and seen on red carpets around the world.” A transparent hair bundle and two hinged scissor halves enter around the type. The scissors make one cut.
3. “For wigmakers, hair designers and extension specialists.” / “Virgin European hair, personally matched by Lana for colour and texture.” / “Send Lana a reference”, linking to Instagram @lanahairstudio.

Fonts are self-hosted Bodoni Moda and DM Sans with system fallbacks. Three.js and its licence are bundled under `vendor/`. This is a buildless static HTML/CSS/ES-module site; there is no application backend or contact-form service.

## Source map

All paths below refer to the working source branch; prepend `preview/` when reading main.

| File | Owns |
| --- | --- |
| `index.html`, `site.css` | Three-section copy, responsive layout, typography behind the transparent scene |
| `site.js` | Section entrance observation and scene import |
| `garden-scene.js` | WebGL scene, loading, lock meshes, flower attachment, butterfly flight/flutter, pointer events, fixed camera |
| `hair-physics.js` | Pure lock spring simulation, swept pointer/finger segment impulses, attachment interpolation |
| `hair-shaders.js` | Lock deformation and premultiplied appearance shaders |
| `assets/garden/layers/locks.json` | Eight lock guides, depth-mesh offsets and texture filenames |
| `assets/garden/layers/lock-surfaces.bin.gz` | Depth surfaces derived from the original groom columns |
| `assets/garden/layers/lock-00.webp` … `lock-07.webp` | Separate calibrated lock colour/alpha caches |
| `assets/garden/layers/native-approved.webp` | Approved fixed-camera appearance for native flowers/mannequin |
| `assets/garden/layers/butterflies-rgb.webp` | Isolated, padded butterfly appearance for moving native wings/body |
| `assets/garden/ornaments.bin.gz`, `manifest.json` | Native mannequin, flowers, butterfly geometry and pivots |
| `assets/garden/poster.png` | Approved Blender rest reference for appearance tooling |
| `assets/garden/fallback-pastel.webp` | Current six-butterfly loading/error still, shared by desktop and mobile |
| `assets/editorial/` | Scissor halves and single hair-bundle cutout, with provenance README |
| `tools/GARDEN.md` | Detailed current rendering notes |
| `studies/blonde/live/` | Legacy procedural renderer and earlier spring/flight experiments; reference only |

`groom.bin.gz`, `radii.bin.gz` and the older shared `coverage.bin.gz` remain versioned as source/previous-export artefacts. The current hero does not render those individual fibre ribbons. Do not confuse their presence with the active renderer.

## What actually renders now

The approved Blender file uses Blender 4.3.2 legacy `CURVE` poly splines, not a migrated Geometry Nodes hair system. It contains 15,600 fibres in 32 authored sections: four depth layers × eight columns. The original v2 groom, construction guides and earlier shape work remain available in the master/history. `blond-groom-v2.blend` is historical input, not the latest approved finished look.

The browser uses **eight separate layered hair shells/cards derived from those columns**, not 15,600 independently simulated strands. Each shell has depth from its source fibres and twelve spring nodes. Each column has an isolated Cycles visibility/alpha pass. This keeps the fine strand appearance while allowing locks to separate during a stroke.

The packer normalises per-lock alpha in optical-density space so their composite preserves the approved coverage. It retains approved radiance outside foreground-object occlusion and uses a clean hair-only bake for previously hidden hair. Hidden/occluded areas therefore have content when a lock moves; flowers and butterflies are not painted into the moving hair layers.

These caches are already display-referred. Keep `NoColorSpace` sampling and no extra exposure, lights or tone mapping in these shaders. Hair outputs premultiplied RGB once and uses premultiplied normal blending with `depthWrite:false`. Do not reintroduce translucent per-fibre depth writes or double colour conversion.

Flowers and mannequin retain native mesh geometry with view-dependent approved appearance. Flowers draw after the hair shells (`renderOrder:100`): their cache already includes foreground-strand occlusion, and drawing another hair shadow over it produced dark petal patches. Butterfly RGB is padded into transparent image regions so folded native wings do not expose black sampling holes. Six butterfly rigs use the three original native geometries. Three copies sit further out to either side. Each rig has its own pink, blue, lilac, mint, peach or pale-yellow tint, applied to bright wing areas while keeping dark veins and bodies. These browser additions reuse the approved exports and need no Blender rebake. The loading/error poster is now `assets/garden/fallback-pastel.webp`, captured from the current six-butterfly WebGL scene at its resting pose. It is transparent, 1024×1536 and shared by desktop and mobile. A portrait-only CSS line extends its suspension cord through any top letterbox gap. The pseudo-element disappears once WebGL is ready. Keep `poster.png` as the approved Blender baseline used by export tooling.

The camera stays fixed to the approved angle. Blender front camera is approximately `(0.1,-10,2.27)`, orthographic scale 4.65, 1024×1536 baseline. Coordinate conversion is Blender `(x,y,z)` → Three `(x,z,-y)`. Responsive fitting retains the source crop/contain relationship; the cord extends above it on tall screens.

## Motion: what works and where to tune

`LockPhysics` has eight locks × twelve nodes. A swept pointer segment supplies lateral velocity-dependent impulses to nearby nodes, so a fast stroke is not missed between events. Coupled springs transmit movement down the length, with inertia and a damped return. Nodes 0–2 stay fixed; the shader additionally pins the crown. Cubic interpolation keeps bends rounded. There is no animated camera or vertical scaling of the hair image.

Flowers follow a nearby lock using the same cubic offset interpolation. Butterflies use separate root flight paths and real wing hinges. Their foreground depth keeps them visible around the hair. The system reduced-motion preference suppresses autonomous flight/flutter; manual brushing remains available. Scene work pauses offscreen or while the document is hidden.

Pointer movement works without a mouse button. Horizontal finger brushing is supported while `touch-action:pan-y` preserves vertical page scrolling. Do not trap all mobile scrolling to make the hair interactive.

Tune stroke radius/impulse, spring stiffness, damping, coupling and displacement bounds in `hair-physics.js`. Tune flight paths and wing amplitude in `garden-scene.js`. Change one behaviour at a time and inspect a sequence, not just a rest frame. There should be a travelling swoop through nearby locks, not a global swell or zoom.

## Failed approaches — do not quietly restore them

- Sparse guides plus generated filler weakened the silhouette; helmet/ribbon donors were not a substitute for the approved groom.
- The first browser export retained coordinates but replaced appearance with five flat hair colours, guessed taper and semi-transparent depth-writing ribbons. It had no Cycles lighting/self-shadow and looked pale/noisy. Arbitrary strong PBR lights also changed the flowers.
- A single approved beauty projected over all geometry, with one shared displacement field, matched the still closely but moved like a zoom/warp. It also forced the butterflies to stay static to avoid duplicate painted wings. Lev explicitly rejected that interaction.
- Increasing that shared field, adding an idle pulse and a “Stir” button did not fix the architectural problem. All those controls and the shared field have been removed.
- A correct geometry export, high strand count, successful build or still-image metric is not proof of visual or interactive success.

The earlier “exact alpha / RGB error below one level” result belonged to the superseded shared-cache renderer. **Do not quote it as validation of the current layered renderer.**

## Rebuild without losing the approved look

Work in a duplicate master; do not overwrite the approved `.blend`. Keep camera, lighting and colour management consistent across comparisons. Shape changes require regenerating matching exports, guides and appearance caches together.

The current grouping assumes the original fibre ordering (`i % 8` columns). Reordering fibres or changing the authored section structure requires updating the grouping/bind logic. It is not a generic importer for arbitrary grooms.

Typical existing-environment workflow, from the source checkout:

```sh
blender -b /path/to/textured-hair-garden.blend -t 6 --python-use-system-env -P tools/bake-locks.py
blender -b /path/to/textured-hair-garden.blend -t 6 -P tools/bake-elements.py
blender -b /path/to/textured-hair-garden.blend -t 6 -P tools/bake-hair-base.py
python3 tools/pack-lock-layers.py
```

Blender Python needs NumPy/SciPy for the depth build; packing needs NumPy/SciPy/Pillow. These are development dependencies, not browser dependencies. Do not migrate the groom or install a different stack without a task-specific reason.

**Current build-script gap:** `native-approved.webp` is versioned but is not produced by `pack-lock-layers.py`. If the approved poster changes, regenerate that lossless RGBA copy explicitly:

```sh
python3 -c 'from PIL import Image; Image.open("assets/garden/poster.png").save("assets/garden/layers/native-approved.webp", lossless=True, method=6)'
```

Run heavy Blender passes sequentially. Concurrent processes exceeded the roughly 10GB execution environment and one was killed. Individual bakes peaked around 4.5–5.8GB. Raw PNG intermediates are ignored; finished WebP caches and binary geometry are versioned. Reuse completed bakes rather than starting all passes again after an interruption.

## Verification and remaining limitations

```sh
node tools/test-hair-motion.mjs
python3 tools/gpu-lock-check.py --frame 0
python3 tools/gpu-lock-check.py --frame 35
```

The Node test writes `qa-output/stroke-frames.json`. It verifies fixed roots, distinct lock peak times, bounded displacement and return to rest. The tested stroke peaked around 0.083 world units; after six seconds the residual was below 0.000001. The GPU helper requires installed Linux EGL/GLES libraries and renders the production shaders with those poses. It uses helpers from `tools/gpu-render-check.py`; that older helper's original standalone test targets the superseded renderer.

Rest, stroke, follow-through and native butterfly wing/flight poses were rendered and inspected through Mesa llvmpipe EGL/GLES3. The latest rest comparison had mean white-composited RGB error about 0.32/255, not exact pixel identity; the standalone capture also omits the runtime cord extension. See the current validation JSON files for scope.

Browser checks verified the deployed version, zero interaction buttons and no horizontal overflow. **Cloud-browser WebGL was disabled**, so it displayed the approved fallback, not live motion. Do not present fallback screenshots as successful real-time GPU tests. Physical phone frame rate, touch feel and browser-specific rendering remain unverified. Latest motion still needs Lev's feedback.

Known architectural limits: fixed-camera appearance rather than fully relightable/orbitable hair; eight lock shells rather than strand collisions; approximate depth and layer ordering; baked occlusion on flowers; view-dependent butterfly back surfaces. Extreme deformation can reveal cache/layer artefacts. Preserve the approved appearance while tuning motion; do not promise an arbitrary-view Cycles match.

For a real-browser check, inspect `window.gardenDiagnostics`: expected mode is `independent-layered-lock-springs`, eight locks, twelve nodes per lock, six butterflies; frame and pointer-stroke counts should advance. `butterflyPastels` and `butterflyPositions` expose the runtime palette and positions. If only the still appears, inspect console and asset requests. The fallback can mean WebGL failure **or** an asset/module loading error; do not assume the user's browser has the same disabled-WebGL limitation as the cloud browser.

## Publishing and handoff discipline

The last runtime code snapshots before this documentation update were source branch commit `6a3fcaf6f7bfa7bfb4360291f79fdbaa69974d19` and main preview deployment commit `17afbaa692701a04ead040b9a3d394b919af045a` (Pages run31 succeeded). Local commits had different IDs but the same source tree because GitHub writes used the connector. Check actual remote heads before editing; do not force-push to reconcile metadata differences.

The private ChatGPT-hosted editorial preview predates the latest independent-lock upgrade. Do not send that stale URL as the current motion build. The GitHub `/preview/` URL above is the current review target.

Updating a branch alone does not update GitHub Pages. Main contains a separate `preview/` copy. Inspect the complete diff before deploying; keep homepage files, root CSS and configuration unchanged unless Lev explicitly requests a live-site change. Use expected-SHA/fast-forward updates. A prior approval review paused a main update until the diff proved every runtime change was under `/preview/` and the homepage blob was unchanged. Do not bypass an approval rejection.

Next useful work: test the current public preview on a WebGL-enabled desktop and physical phone, get feedback on the swoop/flight, then refine that behaviour. Do not restart the approved Blender silhouette or the page concept as a substitute for testing motion.

## Secondary asset provenance

The scissor halves are generated product-style PNGs, each one blade/ring assembly; equal 1774×700 canvases use the shared pivot around `(881,350)` / `49.7% 50%`. The bundle is one warm-blonde bundle generated as an extraction from Lev's six-bundle photo, not a pixel-exact crop. The petal colour atlas in the Blender master was generated, then packed/baked into the appearance. Do not describe these as commercially photographed/scanned assets. `assets/editorial/README.md` records the web cutouts.
