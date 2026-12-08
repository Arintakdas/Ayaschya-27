# The Dark Armory — Three.js character scene

A standalone Vite + Three.js scene with three independently constructed procedural 3D character assets. The floating steel mask is the hero asset: it hovers, rotates, and moves its luminous eye line toward the pointer. Two hooded armored characters sit behind it with subtle idle/cape motion.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build:

```bash
npm run build
```

## Project structure

- `src/characters.js` — procedural character builders: `createFloatingMask()`, `createArmoredWarrior()`, `createHoodedSentinel()`.
- `src/main.js` — scene, lighting, fog, particles, pointer interaction, and animation loop.
- `src/style.css` — full-screen cinematic presentation and minimal HUD.

## Integrate into an existing website

1. Install `three` in your website project.
2. Copy `src/characters.js` into your source tree.
3. Import the character functions into your own Three.js scene.
4. Add the returned groups to your scene. Keep the mask group in a pivot group so its hover animation can be independent of the model's local rotations.
5. Reuse the pointer-to-eye logic in `main.js` inside your own render loop.

Example:

```js
import * as THREE from 'three';
import { createFloatingMask, createArmoredWarrior, createHoodedSentinel } from './characters.js';

const maskPivot = new THREE.Group();
const mask = createFloatingMask();
maskPivot.add(mask);
scene.add(maskPivot);
scene.add(createArmoredWarrior());
scene.add(createHoodedSentinel());
```

## Important asset note

These are original **procedural Three.js meshes**, not pre-baked `.glb` files. They are real 3D geometry and can be transformed, lit, animated, and exported through a GLTF exporter, but this first pass uses stylized geometry rather than production-sculpted, photorealistic Blender models. For a highly realistic close-up, the next quality step is sculpting/refining the helmet and armor in Blender and exporting each character as `.glb`.
