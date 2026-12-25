# Recipes for the ten steps

Written for current three.js (tested with 0.186). Check the project's version first; import paths and defaults change between releases.

## 1. High-poly models
- Replace `BoxGeometry` near the camera with `RoundedBoxGeometry` (three/addons/geometries). A bevel of 1 to 3% of the object's size catches light along the edge, and that highlight is most of what "real" means.
- Break one shape into parts: a car body needs wheels, glass, lights, gaps between panels.
- Spend triangles near the camera only. Far buildings stay simple boxes with good textures.
- For a hero object, a Blender script exported to `.glb` beats code shapes. Load it with `GLTFLoader`.
- Mistake: smooth-shading a hard edge, which makes it look inflated. Keep edges split, or bevel them.

## 2. PBR textures
- `MeshStandardMaterial` with `map`, `normalMap`, `roughnessMap`. Add `metalness: 1` only for bare metal; painted metal is `metalness: 0` with clearcoat (`MeshPhysicalMaterial`).
- Colour maps need `texture.colorSpace = THREE.SRGBColorSpace`. Normal and roughness maps must **not** have it. This is the most common mistake.
- Set `wrapS`, `wrapT` to `RepeatWrapping` and match real size: one asphalt tile is about 2 to 4 metres.
- `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` for floors, or they blur in the distance.
- Starting roughness: chrome 0.1, car paint 0.3, plastic 0.45, leather 0.6, rubber 0.8, concrete 0.9.
- No texture files? `weather(material)` in `look.js` adds procedural wear.

## 3. Emissive maps
- `emissive: '#fff'` plus an `emissiveMap`. Draw it on a canvas: warm windows, some off, shapes inside.
- `emissiveIntensity` 1 to 2 for signs, 3 to 6 for bulbs. Values above 1 are what bloom picks up later.
- An emissive surface does not light other objects. Put a `PointLight` with the same colour near the two or three that matter.
- Mistake: every window on. Around a third looks lived in.

## 4. Image-based lighting
- Hide the hero, render the scene from the hero's position with a `CubeCamera` into a `HalfFloatType` target, then `new PMREMGenerator(renderer).fromCubemap(target.texture)` and set `scene.environment`.
- Outdoors by day, a Poly Haven HDRI with `HDRLoader` (called `RGBELoader` in older versions) is quicker and better.
- Capture once, or every few seconds if the hero travels. Never every frame.
- Dispose of the old target when you capture again.

## 5. Soft shadows
- One shadow-casting light, not five. `mapSize` 2048, and fit the shadow camera tightly round the hero: a tight frustum matters more than a big map.
- `bias` near -0.0004, `normalBias` near 0.02. Stripes on surfaces: raise it. Shadow detached from the feet: lower it.
- Add a contact shadow under the hero: a dark, soft-edged transparent plane just above the floor.

## 6. Planar reflection
- `Reflector` (three/addons/objects) on the floor plane. It draws the scene twice, so half-size targets are fine.
- Mix it with the floor's own colour using a Fresnel term: weak when looking down, strong at grazing angles.
- It works for flat floors only. For curved surfaces, rely on step 4.

## 7. Roughness map
- A perfect mirror looks like ice. Make a mask from low-frequency noise: wet patches stay sharp, dry patches use a blurred sample.
- Blur is cheap: turn on mipmaps for the reflection target and sample a higher level.
- Nudge the reflection coordinates with the floor's normal map so the image breaks up with the surface.

## 8. Atmospheric fog
- `FogExp2`, density 0.008 to 0.02 when one unit is one metre.
- Fog colour = background colour at the horizon. If they differ, far objects show as cut-outs.
- Never black fog at night. Use a deep blue or purple; real night air is lit from below by the city.
- Custom shaders ignore scene fog. Apply it in them by hand.

## 9. GPU particles
- One `Points` or `LineSegments` object moved in the vertex shader from a `time` uniform. Do not update positions in JavaScript.
- Wrap positions in a box around the camera with `mod`, so a few thousand look endless.
- Rain is short streaks, not dots. Dust is slow, sparse and only visible against light.
- `depthWrite: false`, `transparent: true`, and fade them near the camera.

## 10. Bloom + ACES
- `EffectComposer` with a `HalfFloatType` target, then `RenderPass`, `UnrealBloomPass`, `OutputPass`, in that order.
- Threshold 1.0, strength 0.08 to 0.2, radius 0.6. With a half-float target, only values above 1 glow.
- `renderer.toneMapping = ACESFilmicToneMapping`; `OutputPass` applies it. Set exposure last: 1.0 to 1.4.
- ACES darkens and shifts saturated colours. Fix that with exposure and light colour, not by turning it off.
- Mistake: tone mapping twice, once in a custom pass and once in `OutputPass`. The picture turns grey and milky.
