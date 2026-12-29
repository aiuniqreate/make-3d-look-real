# Make 3D look real

**A free Claude skill that takes a flat three.js scene to a cinematic one in ten checked steps.**

![The same delivery robot as plain boxes and after ten steps](media/before-after.jpg)

"Make it realistic" is too vague for an AI. This skill teaches Claude the ten words that work, the order to use them in, and how to check each one with a screenshot before moving on.

### [▶ Try the ten steps in your browser](https://aiuniqreate.github.io/make-3d-look-real/example/) · [⬇ Download the skill](https://github.com/aiuniqreate/make-3d-look-real/raw/main/make-3d-look-real.zip)

## Install

**Claude Code, one line:**

```bash
npx skills add aiuniqreate/make-3d-look-real
```

**By hand:** download the zip, unzip it, and put the `make-3d-look-real` folder in `~/.claude/skills/`.

**Claude app:** upload the same zip in the Skills section of your settings.

## Use it

Open your 3D project and type:

```
Use make-3d-look-real on this scene. Night, wet street, keep it at 60 fps.
```

Claude takes a "before" picture, works through the steps, and gives you the before and after.

![All ten steps, one after another](media/steps.gif)

| | Step | What it fixes |
|---|---|---|
| 1 | High-poly models | Sharp toy-box edges |
| 2 | PBR textures | Everything looks like plastic |
| 3 | Emissive maps | Signs and windows look painted on |
| 4 | Image-based lighting | The object looks pasted in |
| 5 | Soft shadows | Things float |
| 6 | Planar reflection | Dead, matte floor |
| 7 | Roughness map | Floor looks like ice |
| 8 | Atmospheric fog | No sense of distance |
| 9 | GPU particles | The air is empty |
| 10 | Bloom + ACES | Lights do not glow, colours look flat |

## What is inside

- [`SKILL.md`](skills/make-3d-look-real/SKILL.md): the method, with a check for every step
- [`recipes.md`](skills/make-3d-look-real/references/recipes.md): starting values and the usual mistakes
- [`look.js`](skills/make-3d-look-real/scripts/look.js): a helper that does steps 3 to 10, with a switch for each step and night, dusk and day moods
- [`example/`](example): the robot scene above, before and after

## Good to know

- It is made for **three.js in the browser**. The ten words help in other 3D tools, but the code does not carry over.
- Steps 1 and 2 (shapes and materials) depend on your object, so Claude does those by hand. Better models give better results.
- Tested with three.js 0.186 in Chrome on an M1 Mac. With all ten steps on, the example runs at about 50 fps in a 1280 × 720 window and 22 to 30 fps in a large Retina window. For more speed, lower the pixel ratio first. Phones were not tested.
- It is an independent skill, not made or endorsed by Anthropic.

## Used it? Give credit

Post what you made and tag [@aiuniqreate](https://instagram.com/aiuniqreate). I love seeing them. Please add this line to your post or project:

```
Made with make-3d-look-real by AIUNIQreate: https://github.com/aiuniqreate/make-3d-look-real
```

If you copy the code or models, the licence says you must keep the AIUNIQreate copyright notice. The AIUNIQreate name and logo are not free to use as your own.

## Licence

[MIT](LICENSE). Use it in personal or paid projects and keep the licence notice.

## Made by AIUNIQreate

See the ten words on a full city: [Neon Bike Ride](https://github.com/aiuniqreate/neon-bike-ride). More free kits: [@aiuniqreate on Instagram](https://instagram.com/aiuniqreate).

⭐ **Star this repo** to keep it, and [**follow @aiuniqreate**](https://github.com/aiuniqreate) to get the next one.

More free worlds: [Snow Rally](https://github.com/aiuniqreate/snow-rally) · [Volcano Rally](https://github.com/aiuniqreate/volcano-rally) · [One Cat, Ten Styles](https://github.com/aiuniqreate/one-cat-ten-styles)

Want something like this for your product? [**Start your project**](https://aiuniqreate.github.io/#brief)
