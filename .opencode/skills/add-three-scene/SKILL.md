---
name: add-three-scene
description: |-
  Use when adding or changing a three.js / React Three Fiber scene in apps/web — a new 3D view, a mesh, light, control or animation in an existing one, or a GLSL shader file. Covers the two Scene entry points that keep three.js out of every other route (`@/components/Scene` for pages, `@/components/Scene/canvas` for lazily loaded `_scene/` modules), frames on demand with `useSceneAnimation`, theme tokens as scene colors, `*.vertex.glsl` / `*.fragment.glsl` imports, touch scrolling, reduced motion, browsers without WebGL, and which test layer asserts what. Trigger keywords: "three.js", "R3F", "react-three-fiber", "drei", "3D", "WebGL", "mesh", "useFrame", "OrbitControls", "shader", "GLSL". Not for 2D canvas drawing, SVG or CSS 3D transforms.
license: MIT
compatibility: opencode
metadata:
  category: implementation
  package: web
  stack: three,react-three-fiber,drei,glsl,nextjs-16
---

<Goal>

Add a 3D scene that downloads nothing where it is not shown, draws only when
something changes, follows the theme, and leaves a usable page behind when it
cannot run.

</Goal>

<Scope>

- Foundation: `apps/web/src/components/Scene/`, with two entry points.
  - `@/components/Scene` — for pages and their client components:
    `SceneFrame`, `useReducedMotion`. It never reaches three.
  - `@/components/Scene/canvas` — for scene modules: `SceneCanvas`,
    `useSceneAnimation`, `useSceneColors`, `useCanvasOnScreen`.
- Example to copy from: `apps/web/src/app/(app)/showcase/three/`
  (`_components/` is the page side, `_scene/` the three side).
- Shader imports: `turbopack.rules` in `next.config.ts`, the matching plugin in
  `vitest.config.ts`, the type in `src/types/glsl.d.ts`.
- A new route also needs `add-next-route` and `add-e2e-test`.

</Scope>

<Steps>

1. **Split the route in two folders.** `_components/` holds the DOM side,
   `_scene/` everything that imports `three`, `@react-three/*` or
   `@/components/Scene/canvas`. `_components/` reaches `_scene/` only through a
   dynamic import, so three (about 240 KB compressed) stays in its own chunk;
   `_scene/` may import data and types from `_components/`:

   ```tsx
   'use client';

   import dynamic from 'next/dynamic';
   import { SceneFrame } from '@/components/Scene';

   const ProductScene = dynamic(
     () => import('../_scene/ProductScene').then((module) => module.ProductScene),
     { ssr: false },
   );

   <SceneFrame
     className='h-80 rounded-xl border bg-card'
     placeholder={<ProductPicture className='size-full' />}
     notice='The 3D view is not available in this browser. Use the list instead.'
   >
     <ProductScene selected={selected} onSelect={setSelected} />
   </SceneFrame>;
   ```

   `SceneFrame` shows `placeholder` until the first frame is drawn, and keeps
   it with `notice` when the scene throws. Give it a height: the canvas fills
   it. Use a placeholder that is already in the first HTML, such as an inline
   SVG, drawn from the scene's starting camera so that nothing jumps when the
   scene takes over. Round coordinates you compute: server and browser can
   differ in the last digit, which breaks hydration.

2. **Keep the state on the page side** and pass it down as props. Treat the
   scene as a second view of DOM controls that do the same things, since a
   canvas has no keyboard access and is one image to a screen reader. Where the
   scene is the content itself, say in the page's text what it shows. Hide
   controls that act only on the scene with `SceneFrame`'s `onError`.

3. **Build the scene in `SceneCanvas`**, never in R3F's `Canvas` directly. Give
   it a `label` that says what is shown. Hooks that need the canvas run in a
   component inside it, not in the one that renders it:

   ```tsx
   export const ProductScene = (props: ProductSceneProps) => (
     <SceneCanvas label='The product from the front left' camera={CAMERA}>
       <SceneContents {...props} />
     </SceneCanvas>
   );
   ```

4. **Animate with `useSceneAnimation`.** The canvas draws on demand, so a plain
   `useFrame` stops after one frame. Move objects through a ref, by `delta`
   (seconds, capped at 1/20 so that motion resumes smoothly after an idle
   spell), and return whether they are still on their way:

   ```tsx
   useSceneAnimation((delta) => {
     const mesh = ref.current;
     if (!mesh) return false;
     mesh.position.lerp(target, 1 - Math.exp(-EASE_RATE * delta));
     return mesh.position.distanceTo(target) > ARRIVAL_DISTANCE;
   });
   ```

   - A prop that changes on render (`position={…}`) overrides the animation.
     Pass the starting value once and leave the rest to the ref.
   - With `useReducedMotion()`, place the object at its target at once, and turn
     off the damping of `OrbitControls`.
   - Motion that never ends runs only while `useCanvasOnScreen()` is true, has a
     pause button, and starts off for readers who prefer reduced motion.

5. **Take colors from the theme**: `useSceneColors(['primary', 'secondary'])`
   returns three `Color`s for the CSS variables and follows the theme switch.
   Copy a color before changing it. Lit materials show the token color only
   when the lights add up to about π on the surface (ambient intensity plus
   directional intensity times the cosine of its angle).

6. **Handle pointers.** Call `event.stopPropagation()` in `onClick` and
   `onPointerOver`, or every object behind reacts too. Ignore clicks whose
   `event.delta` is more than a few pixels: releasing an orbit drag also fires
   one. Give `OrbitControls` `enableZoom={false}` in a page that scrolls, or it
   takes the wheel. `SceneCanvas` already keeps vertical swipes for the page.

7. **Put shaders in `_scene/shaders/`** as `<name>.vertex.glsl` and
   `<name>.fragment.glsl`; each imports as a string:

   ```tsx
   import fragmentShader from './shaders/floor.fragment.glsl';
   import vertexShader from './shaders/floor.vertex.glsl';
   ```

   - `#include <common>` and the other names in three's `ShaderChunk` work. A
     relative `#include "./noise.glsl"` does not compile. To share a function,
     register its source once at module level, then include it by that name:
     `Object.assign(ShaderChunk, { noise })` and `#include <noise>`.
   - End a fragment shader with `#include <colorspace_fragment>`: uniform colors
     are linear and the canvas is sRGB.
   - Memoize the `uniforms` object on its inputs. R3F copies its values into the
     material, so new ones reach the shader, but writing to the object later
     does nothing: change a value that moves every frame, such as time, through
     the material's ref (`ref.current.uniforms.uTime.value`).
   - Give the material `key={vertexShader + fragmentShader}`. three compiles a
     material once, so without it an edited shader shows only after a reload.

8. **Serve assets from `public/`.** Some drei helpers download from third-party
   CDNs unless told otherwise: `useGLTF` (Draco decoders; pass a local path as
   its second argument), `Environment` with `preset`, `Text` without `font`, and
   `Cloud`. Check the license of a model before committing it.

9. **Test** per <WhatToAssert>, then look at the scene in both themes and at a
   phone width.

</Steps>

<WhatToAssert>

- **Page side** (Vitest, `src/tests/…/page.test.tsx`): mock the `_scene` module
  with a stub that shows its props and calls its callbacks. Assert that the DOM
  controls and the scene share the state, and that the page still works when
  the stub throws. jsdom has no WebGL, so never render `SceneCanvas` there. A
  test of reduced motion overrides `matchMedia` for itself and restores it.
- **Scene side** (Vitest, `src/tests/…/_scene/*.test.tsx`): render with
  `@react-three/test-renderer` a component that takes its colors as props, like
  `LayerStack`; the one that calls `useSceneColors` needs theme tokens and a 2D
  canvas, which jsdom lacks. Drive it with `fireEvent` and with `advanceFrames`
  in steps of at most 0.05 s, and assert positions, colors and callbacks on the
  three objects. `advanceFrames` runs every step whatever it returned, so a
  forgotten `return true` shows only in a browser.
- **Real browser** (one spec per scene, like `e2e/three.spec.ts`; move helpers
  that two specs need into a file of their own): that motion keeps going and
  stops, hits on the canvas, touch scrolling, the fallback without WebGL, and
  that the scene logs no console error, which is all a broken shader does.
- **Pixels** (`e2e/vrt.spec.ts`): the route's shot sets `reducedMotion: 'reduce'`
  and waits for `[data-drawn]`. A scene that keeps moving never gives two equal
  screenshots, so a shot that needs a tolerance or a mask is a sign that some
  motion ignores the preference.

</WhatToAssert>

<KnownLimits>

- `THREE.Clock: This module has been deprecated` in the console comes from R3F 9
  itself. Do not silence it in the app.
- `SceneFrame` catches what throws while rendering. An error in a frame
  callback or an event handler, and a WebGL context lost later, do not reach it.
- A shader that does not compile throws nothing: its object is missing, the
  placeholder still goes away, and the console error is the only sign.
- three breaks APIs between minor versions. Before raising it, read its
  migration guide and the peer ranges of every `@react-three/*` package and of
  `postprocessing`, and expect new VRT baselines. R3F 9.8 also needs React
  below 19.4.
- R3F 10 removes `state.clock`, `onUpdate` and the `shadows` prop, and reverses
  numeric `useFrame` priorities. Use `delta`, leave priorities out, and keep
  `Canvas` settings in `SceneCanvas`.
- `three/tsl` types can exhaust the memory of the native TypeScript compiler.
  Stay with GLSL and `WebGLRenderer`.

</KnownLimits>

<Verify>

- `nps lint.web`, `nps typecheck.web`, `nps test.web`, `nps build.web`
- `nps test.web.e2e.all` — includes the check that no other route downloads three
- A picture per theme and width, from `apps/web` with a server running:
  `pnpm exec playwright screenshot --device='Pixel 7' --color-scheme=dark --wait-for-selector='[data-drawn]' --wait-for-timeout=500 <url> <file>`

</Verify>

<AntiPatterns>

- Do NOT import `three`, `@react-three/*` or `@/components/Scene/canvas` outside
  `components/Scene/`, a `_scene/` folder and their tests.
- Do NOT export a scene from a `_components/index.ts` barrel: one static import
  puts three back into the page's bundle.
- Do NOT set `frameloop='always'` to make an animation run; return true from
  `useSceneAnimation` while it moves.
- Do NOT keep per-frame values in React state; change them through a ref.
- Do NOT write hex colors in a scene that sits in the themed interface.
- Do NOT make anything but the camera view depend on clicking or dragging on the
  canvas.

</AntiPatterns>
