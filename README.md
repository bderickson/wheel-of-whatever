# 🎡 Wheel of Whatever

A big, loud, colorful spinny wheel for deciding things. Click it, fling it, or smash the spacebar.

**▶ Play it: https://wheel.derickson.me**

![Wheel of Whatever](og-image.png)

## Modes

- **What Should I Get My Wife?** (`#gift`): money, a new car, a tattoo, a beach trip… The wheel always lands on 🐶 **Puppy**. If the spin would land far away, something "fixes" it: the wheel creeps over, whips back the other way, or gets slapped by a giant paw.
- **Classroom Insults** (`#insults`): gentle roasts for deserving students. Hit **✏️ Edit** to change the slices. Edits are saved in your browser.

## How it works

It's plain HTML, CSS and JavaScript modules, with no build step and no dependencies.

| File | What it does |
| --- | --- |
| `index.html` | Page layout |
| `style.css` | All the styling |
| `js/modes.js` | Wheel modes and their slices. **Edit this to add a mode.** |
| `js/wheel.js` | Draws the wheel on a `<canvas>` and does the angle math |
| `js/fx.js` | Sound effects (Web Audio, no audio files) and confetti |
| `js/store.js` | `localStorage` wrapper that never throws (some browsers block storage) |
| `js/main.js` | Input (click/drag/fling), spin animation, rigging, result card |
| `og-image.png` | Link-preview image. Regenerate it from `tools/og-image.html` (instructions inside). |

**The spin:** when you let go, the code picks the landing angle first (`distance = speed / friction`) and then animates there with an ease-out curve. The curve's starting speed matches your flick, so it feels physical. Rigging a spin just means picking a different landing angle.

## Run locally

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173. Any static file server works.

## Deploy

It's a static site on Vercel, linked to this repo. Pushes to `main` deploy to production, and other branches get preview URLs. The custom domain is a CNAME managed in a separate Terraform repo.

## License

[MIT](LICENSE). Fork it and make your own wheel.
