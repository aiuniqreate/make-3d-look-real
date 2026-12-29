---
name: make-3d-look-real
description: Upgrade a plain three.js or WebGL scene to a realistic, cinematic look in ten checked steps - models, PBR textures, emissive maps, image-based lighting, soft shadows, planar reflection, roughness, fog, particles, bloom + ACES. Keeps the user's own scene and runs live. Use when the user says a 3D scene, browser game or product view looks flat, plastic, cheap, like a toy, or asks to "make it realistic", "make it cinematic" or "improve the graphics". This is the general choice for any subject. Not for placing a vehicle in a ready-made volcano, canyon or snow world, for 2D pages, or for exporting models to print.
license: MIT
---

# Make 3D look real

"Make it realistic" is too vague to act on. Name one upgrade, build it, look at it, then move to the next.

## Before you touch the look

1. Run the scene and take a screenshot. Keep it as `look-0.png`; it is the "before" picture.
2. Write down in one line each: the **hero object**, the **time of day and mood**, the **floor material** and the **frame rate now**. Ask the user only if the mood is truly unclear.
3. Note the target device. Phone: aim for 30 fps or more. Computer: 60 fps.
4. Do not change controls, scoring or camera behaviour. This skill changes how it looks, not how it plays.

## The ten steps, in this order

Order matters: each step gives the next one something to work with. Bloom on a grey box is a glowing grey box.

| # | Step | Done when the screenshot shows |
|---|---|---|
| 1 | **High-poly models** | No razor-sharp 90° edges on anything near the camera; the hero has parts, not one shape |
| 2 | **PBR textures** | You can name each material without colour: metal, rubber, cloth, concrete |
| 3 | **Emissive maps** | Windows, screens and lamps are bright on their own, with detail inside them |
| 4 | **Image-based lighting** | The hero picks up colours from its surroundings |
| 5 | **Soft shadows** | Nothing floats; there is a dark contact line under every object |
| 6 | **Planar reflection** | The floor mirrors the scene, lined up with the objects |
| 7 | **Roughness map** | The mirror is broken: sharp in some patches, blurred or gone in others |
| 8 | **Atmospheric fog** | Far things are paler and lower in contrast than near things |
| 9 | **GPU particles** | Something small moves in the air and suits the mood: rain, dust, snow, sparks |
| 10 | **Bloom + ACES** | Only light sources glow; whites are not flat and blacks are not grey |

For every step:

1. Say which step you are on.
2. Build it. Recipes and the usual mistakes are in [references/recipes.md](references/recipes.md); read the section for the step you are on.
3. Take a screenshot from the **same camera position** as `look-0.png`.
4. Compare it with the previous one. If you cannot see the difference, the step is not done.
5. Check the frame rate. If it fell below target, fix that before moving on (see "When it is slow").

Skip a step only when it makes no sense for the scene, and say so. A desert at noon needs no wet floor: skip 6, and use dust for 9.

## The ready-made helper

[scripts/look.js](scripts/look.js) does steps 3 to 10 for a normal three.js scene, with a switch for each step. Copy it into the project and use it when the scene has a flat floor and no post-processing yet:

```js
import { createLook } from './look.js';
const look = createLook({ renderer, scene, camera, hero, mood: 'night' });
look.set(10);                 // 0 = plain, 10 = everything on
look.render(seconds);         // call this instead of renderer.render()
look.resize(width, height);
```

Moods: `night`, `dusk`, `day`. Options are listed at the top of the file. Steps 1 and 2 are always yours: no helper can guess what the object is made of. `weather(material)` in the same file adds wear to a flat material when there are no texture files.

If the project already has its own composer or lighting, take the pieces you need instead of running two systems.

## Final pass

After step 10, look at your own screenshot and name the **three weakest things** in it. Fix them. Do this twice. Common ones:

- everything glows, so nothing does: raise the bloom threshold
- the hero is darker than the background: add a rim light behind it
- every surface is equally clean: add wear where hands, feet and wheels touch
- the picture has no single brightest spot: dim the rest

## When it is slow

Cut in this order and measure after each: pixel ratio above 1.5, reflection texture size, shadow map size, number of real lights (four or fewer), particle count, bloom resolution. Merge static geometry and reuse materials. Do not cut the contact shadow; it costs little and holds the picture together.

## Finish

Give the user: the before and after screenshots, the frame rate before and after, which steps were skipped and why, and a credit line for any texture or model you downloaded. Use only assets whose licence allows the user's purpose; Poly Haven (CC0) is a safe start. Never claim it looks like a real photo: describe what changed.
