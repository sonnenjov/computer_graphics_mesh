# Software Rasterizer in Plain JavaScript

A 3D renderer written from scratch in JavaScript, with **no WebGL**: every pixel is computed in JS and written into a `canvas` `ImageData` buffer. The project is built step by step. Each file adds one concept from computer graphics, from the synthetic camera and the z-buffer to soft shadows, half-edge meshes, fur and spline curves.

<p align="center">
  <img src="docs/images/hero_fur.png" width="720" alt="Furry kangaroo rendered by korak25.js">
  <br><sub>The final step (<code>korak25.js</code>): 24 fur shells, silhouette fins, 3,000 Bézier hair strands, Kajiya-Kay shading and ray-traced soft shadows. No GPU API is used.</sub>
</p>

This was built as a project for the course *Computer Graphics* and accompanies three seminar papers:

1. *Synthetic Camera Model, Textures, Visibility* (steps 1–9, chapters 5–7 of [1]),
2. *Lighting and Shading, Color, Spatial Data Structures* (steps 10–16, chapters 8–10),
3. *Shape Representation, Curves and Surfaces, Advanced Shading* (steps 17–25, chapters 11–12 and 7.3).

---

## Contents

- [Features](#features)
- [Running it](#running-it)
- [Controls](#controls)
- [Project structure](#project-structure)
- [The steps](#the-steps)
  - Steps 1–9: [projection](#indexjs-the-first-projection), [wireframe](#meshjs-wireframe-and-bresenham-lines), [camera](#the-camera-wtc-project-and-screen), [z-buffer](#korak5js-z-buffer), [culling](#korak6js-back-face-culling-and-lighting), [clipping](#korak7js--korak8js-near-plane-clipping), [perspective-correct texturing](#korak8js-perspective-correct-texturing), [image textures](#korak9js-image-textures)
  - Steps 10–16: [lighting, shading, color, shadows, BVH, picking](#steps-1016-lighting-color-shadows-and-the-bvh)
  - [Step 17: soft shadows](#korak17js-soft-shadows)
  - [Step 18: half-edges and mesh analysis](#korak18js-half-edges-and-mesh-analysis)
  - [Step 20: tangents and bump mapping](#korak20js-tangent-space-and-bump-mapping)
  - [Step 21: Kajiya-Kay hair shading](#korak21js-kajiya-kay-hair-shading)
  - [Step 22: fur shells and fins](#korak22js-fur-shells-and-fins)
  - [Step 23: Bézier hair strands](#step-23-bézier-hair-strands)
  - [Step 24: camera on a spline](#step-24-camera-on-a-spline)
  - [Step 25: Bézier-patch terrain](#step-25-bézier-patch-terrain)
  - [Optimizations](#optimizations)
- [Performance](#performance)
- [Known issues and roadmap](#known-issues-and-roadmap)
- [References and credits](#references-and-credits)

> *Korak* is Serbian for *step*, so `korak5.js` means "step 5". Identifiers and comments in the code are in Serbian; the glossary in each section gives the English meaning.

---

## Features

- OBJ loader (`v`, `vt`, `f v/vt/vn`) with fan triangulation
- First-person camera, perspective projection (60° FOV), near-plane clipping, back-face culling
- Triangle rasterization with edge functions, z-buffer, perspective-correct interpolation
- Image textures, gamma-correct (sRGB) shading and `c/(1+c)` tone mapping
- Point lights, a spotlight with a smooth cone edge, colored lights (HSV)
- Gouraud and Phong shading, Blinn-Phong, Kajiya-Kay (one and two highlights)
- Projective shadows and ray-traced shadows through a BVH, soft shadows from a disk light with stratified and adaptive sampling, a cached floor shadow texture
- Mouse picking by ray casting
- Half-edge mesh structure: manifold checks, Euler characteristic, valence and triangle-shape histograms, wireframe and valence views
- Tangent space (Lengyel), procedural height map, bump mapping
- Fur: linear color buffer with alpha blending, 4–32 shells, gravity, wind, silhouette fins, level of detail
- Up to 6,000 cubic Bézier hair strands, evaluated with Horner's scheme, de Casteljau or adaptive recursive subdivision
- Camera flight along a closed Catmull-Rom spline (with tension) or a uniform cubic B-spline, with constant-speed arc-length parametrization
- Terrain made of 3 × 3 bicubic Bézier patches with analytic normals and shadows
- On-screen panel (Tab) with frame time per phase and every option

## Running it

The page needs a local web server. Reading image pixels with `getImageData` does not work reliably from `file://`.

```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
python -m http.server 8000
# open http://localhost:8000
```

`index.html` loads the final step. To run an earlier step, uncomment exactly one model script and one step script:

```html
<script src="./obj.js"></script>         <!-- model: kangaroo -->
<script src="./mapobj.js"></script>
<script src="./korak25.js"></script>     <!-- step -->
```

Steps 17–25 build a 2048 × 2048 height map and a hair map at start-up, which takes under a second.

## Controls

All of these work in `korak25.js`. Earlier steps have the subset that existed at that point. **Tab** shows the same list on screen, with the current value of every option.

| Key | Action | Key | Action |
|---|---|---|---|
| click | lock the mouse pointer | mouse | yaw / pitch |
| `W` `A` `S` `D` | move | `Shift` / `Ctrl` | up / down |
| right click | move the light to the picked point | `L` | pause the light / release it |
| arrows | light orbit height and radius | `H` / `J` | light hue / saturation |
| `2` | second (blue) light | `Space` | spotlight |
| `-` / `=` | spotlight cone angle | `[` / `]` | specular exponent |
| `K` | gamma correction | `T` | tone mapping |
| `R` | ray-traced shadows | `P` | projective shadows |
| `B` | show BVH boxes (depth) | `N` | print measurements to the console |
| `4` | mesh analysis: off / wireframe / valence | `E` | bump mapping |
| `Z` / `X` | bump strength | `Y` | Blinn-Phong / Kajiya-Kay / two highlights |
| `F` | fur shells | `5` / `6` | number of shells (4–32) |
| `7` / `8` | hair length | `V` / `I` | gravity / wind |
| `U` | silhouette fins | `O` | optimizations (for comparison) |
| `G` | Bézier hair strands | `1` | number of strands (1,000 / 3,000 / 6,000) |
| `3` | curve evaluation: Horner / de Casteljau / subdivision | `C` | camera on the spline: off / by parameter / constant speed |
| `9` | Catmull-Rom / B-spline | `Q` | spline tension τ: 0.5 / 1 / 0 |
| `0` | draw the spline and its control polygon | `M` | floor / Bézier terrain / terrain with control net |
| `Tab` | show / hide the panel | | |

<p align="center">
  <img src="docs/images/menu.png" width="760" alt="On-screen panel">
  <br><sub>The Tab panel: frames per second, time per phase (shadows, body, fur, strands, rest), BVH statistics and all options grouped by topic.</sub>
</p>

## Project structure

| File | What it adds |
|---|---|
| `index.html` | canvas `#grafika`, picks the model and the step |
| `mapobj.js` | OBJ parser → `vs`, `fs`, `vts`, `fts` |
| `obj.js`, `objkrava.js`, `bunny_model.js` | models stored as a JS string `MODEL` (kangaroo, cow, Stanford bunny) |
| `Kangaroo_texture.png` | texture atlas for the kangaroo |
| `index.js`, `mesh.js` | rotating cube, then camera, `setPixel` and Bresenham wireframe |
| `korak5.js` – `korak9.js` | z-buffer, culling, clipping, perspective-correct and image textures |
| `korak10.js` | point light on an orbit, attenuation |
| `korak11.js` | vertex normals, Gouraud shading |
| `korak12.js` | Blinn-Phong, Phong shading (per-pixel lighting) |
| `korak13.js` | colored lights (HSV), second light, gamma, tone mapping |
| `korak14.js` | floor, projective shadows with a mask |
| `korak15.js` | BVH, Möller-Trumbore, ray-traced shadows, speed comparison |
| `korak16.js` | mouse picking, light placed on the picked point |
| `korak17.js` | spotlight, soft shadows, floor shadow texture, speed-ups |
| `korak18.js` | half-edges, mesh analysis and its views |
| `korak20.js` | tangents, height map, bump mapping |
| `korak21.js` | Kajiya-Kay |
| `korak22.js` | linear color buffer, fur shells, gravity and wind |
| `korak25.js` | **final version**: everything above plus two highlights, fins, Bézier strands, spline camera, Bézier terrain, optimizations and the Tab panel |

There is no `korak19.js` and no `korak23.js` / `korak24.js`: step 19 (Loop subdivision, edge collapse) was left out, and steps 23 and 24 were developed directly in `korak25.js`.

<p align="center">
  <img src="docs/images/steps.png" width="900" alt="The same view of the kangaroo in each step">
  <br><sub>The same camera view in steps 1–9. All images in this README are produced by the project's own code.</sub>
</p>

---

## The steps

### index.js: the first projection

The simplest perspective: divide by depth. The cube is rotated around the y axis and pushed away from the camera by `dz = 1`.

```math
x' = \frac{x}{z}, \qquad y' = \frac{y}{z}
```

```math
x' = x\cos\theta - z\sin\theta, \qquad z' = x\sin\theta + z\cos\theta
```

```js
function project({x, y, z}) { return { x: x/z, y: y/z }; }

function rotate_xz({x, y, z}, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: x*c - z*s, y, z: x*s + z*c };
}
```

### mesh.js: wireframe and Bresenham lines

From here on, nothing is drawn with `ctx.lineTo`. Pixels are written directly into `ImageData`, where pixel $(x, y)$ starts at index

```math
i = 4\,(y \cdot W + x)
```

Lines use Bresenham's integer algorithm [2]. For a gentle slope, the decision parameter is

```math
p_0 = 2\Delta y - \Delta x, \qquad
p_{i+1} = \begin{cases} p_i + 2\Delta y - 2\Delta x, & p_i \ge 0 \\ p_i + 2\Delta y, & p_i < 0 \end{cases}
```

```js
let p = 2*dy - dx;
for (let i = 0; i <= dx; ++i) {
    setPixel(p0.x + i, y, 80, 255, 80);
    if (p >= 0) { y += dir; p -= 2*dx; }
    p += 2*dy;
}
```

Steep lines swap the roles of the axes (`drawLineV`).

### The camera: `wTc()`, `project()` and `screen()`

<p align="center">
  <img src="docs/images/camera_obscura.png" width="720" alt="Camera obscura vs synthetic camera">
</p>

A camera obscura is a dark room with a small hole. The scene is projected **upside down** onto the opposite wall. The photographer Abelardo Morell turns hotel rooms into camera obscuras this way [3]. A synthetic camera uses the same geometry, but it places the projection plane **in front of** the center of projection, so the image is upright:

```math
x' = -d\,\frac{x}{z} \quad\longrightarrow\quad x' = d\,\frac{x}{z}
```

**World → camera (`wTc`).** The camera has a position and two angles, yaw $\psi$ and pitch $\varphi$. A point is translated by the camera position and then rotated by $-\psi$ around $y$ and by $-\varphi$ around $x$:

```math
\mathbf{p}_c = R_x(\varphi)\,R_y(\psi)\,(\mathbf{p} - \mathbf{c})
```

```math
R_y(\psi)=\begin{bmatrix}\cos\psi & 0 & -\sin\psi\\ 0&1&0\\ \sin\psi & 0 & \cos\psi\end{bmatrix},\qquad
R_x(\varphi)=\begin{bmatrix}1&0&0\\ 0&\cos\varphi & \sin\varphi\\ 0 & -\sin\varphi & \cos\varphi\end{bmatrix}
```

```js
function wTc(p) {
    let x = p.x - cam.x, y = p.y - cam.y, z = p.z - cam.z;
    let c = Math.cos(-cam.yaw), s = Math.sin(-cam.yaw);
    [x, z] = [x*c + z*s, -x*s + z*c];
    c = Math.cos(-cam.pitch); s = Math.sin(-cam.pitch);
    [y, z] = [y*c - z*s, y*s + z*c];
    return { x, y, z };
}
```

WASD movement uses the horizontal forward and right vectors $\vec f = (\sin\psi, 0, \cos\psi)$ and $\vec r = (\cos\psi, 0, -\sin\psi)$.

**Projection and screen mapping.** With FOV = 60°:

```math
x' = \frac{x \cdot f}{z}, \qquad y' = \frac{y \cdot f}{z}, \qquad f = \frac{1}{\tan(\mathrm{FOV}/2)} = \sqrt{3} \approx 1.732
```

```math
x_s = \frac{x' + 1}{2}\,W, \qquad y_s = \left(1 - \frac{y' + 1}{2}\right) H
```

A point on the edge of the field of view lands exactly on $\pm 1$. `screen()` flips $y$ because canvas rows grow downward. That flip does the same job as the prism Morell uses to turn his image upright.

<p align="center">
  <img src="docs/images/view_frustum.png" width="560" alt="View frustum of the project">
</p>

| Camera parameter (book [1]) | In this project |
|---|---|
| eye position | `cam.x`, `cam.y`, `cam.z` |
| look vector | `cam.yaw`, `cam.pitch` |
| up vector | always $(0, 1, 0)$ |
| field of view | `FOV = π/3` for both axes |
| near plane | `NEAR = 0.1` |
| far plane | none |

### korak5.js: z-buffer

Each triangle is rasterized over its bounding box. For every pixel center $P$, three edge functions are evaluated [4]. Dividing them by the doubled triangle area $S$ gives barycentric weights:

```math
w_0 = (c_x - b_x)(P_y - b_y) - (c_y - b_y)(P_x - b_x)
```

```math
\alpha = \frac{w_0}{S}, \quad \beta = \frac{w_1}{S}, \quad \gamma = \frac{w_2}{S}, \qquad \alpha + \beta + \gamma = 1
```

The pixel is inside if all three have the same sign. Its depth is interpolated and tested against the z-buffer [5]:

```math
d = \alpha z_a + \beta z_b + \gamma z_c, \qquad d < Z[i] \;\Rightarrow\; Z[i] \leftarrow d
```

```js
const zBuff = new Float32Array(img.width * img.height);   // clear(): zBuff.fill(Infinity)

if (dubina_piksela < zBuff[zi]) {
    zBuff[zi] = dubina_piksela;
    setPixel(x, y, r, g, bl);
}
```

The draw order no longer matters, so the painter's-algorithm sort was removed. In the side view, 4,057 of 30,117 depth tests reject a pixel that is already covered.

### korak6.js: back-face culling and lighting

The normal is computed in camera space. The camera sits at the origin there, so the view vector to the triangle is simply vertex $a$:

```math
\vec N = \frac{(b - a)\times(c - a)}{\lVert (b - a)\times(c - a) \rVert}, \qquad \vec N \cdot \vec a > 0 \;\Rightarrow\; \text{cull}
```

```math
I = 0.1 + 0.9 \cdot \max(0,\ \vec N \cdot \vec L)
```

<p align="center">
  <img src="docs/images/backface_culling.png" width="520" alt="Front and back faces">
</p>

**53 % of the kangaroo's triangles (5,013 of 9,438) are culled** before rasterization, close to the "about half" that the theory predicts.

### korak7.js / korak8.js: near-plane clipping

Dividing by $z$ breaks for $z \le 0$. Steps 5 and 6 drop any triangle with a vertex behind the near plane, which leaves holes. Step 7 clips each edge against $z = \mathrm{NEAR}$ (a one-plane Sutherland–Hodgman [6]):

```math
t = \frac{\mathrm{NEAR} - p_z}{q_z - p_z}, \qquad X = p + t\,(q - p)
```

```js
function presek(p, q) {
    const t = (NEAR - p.z) / (q.z - p.z);
    return { x: p.x + t*(q.x - p.x), y: p.y + t*(q.y - p.y), z: p.z + t*(q.z - p.z),
             u: p.u + t*(q.u - p.u), v: p.v + t*(q.v - p.v) };
}
```

One vertex in front gives one smaller triangle. Two vertices in front give a quad, which is split into $(p_0, p_1, p_2)$ and $(p_0, p_2, p_3)$.

<p align="center">
  <img src="docs/images/near_plane_clipping.png" width="720" alt="Clipping cases">
  <br>
  <img src="docs/images/clipping_floor.png" width="900" alt="Camera standing on a floor in steps 6, 7 and 8">
  <br><sub>Camera standing on a floor plane. Step 6 leaves a hole. Step 7 has a crack because the second triangle of the quad repeats the first one (<code>poligon[0], [1], [2]</code>). Step 8 fixes it with <code>poligon[0], [2], [3]</code>.</sub>
</p>

### korak8.js: perspective-correct texturing

`mapobj.js` reads `vt` lines and the `v/vt` indices of each face. Faces are fan-triangulated:

```math
(i_0, i_1, \ldots, i_{m-1}) \;\rightarrow\; (i_0, i_k, i_{k+1}), \qquad k = 1, \ldots, m-2
```

The kangaroo has 4,721 positions but 6,716 texture coordinates. Vertices on the UV seams have several $(u, v)$ pairs, so positions (`fs`) and UVs (`fts`) are indexed separately.

Screen-space barycentric weights are **not** the weights of the 3D point, because perspective does not preserve ratios. Interpolating $u, v$ directly makes the texture bend along triangle diagonals. Interpolating $u/z$, $v/z$ and $1/z$ (which are linear on screen) and dividing fixes it [1], [7]:

```math
u = \frac{\alpha\,\frac{u_a}{z_a} + \beta\,\frac{u_b}{z_b} + \gamma\,\frac{u_c}{z_c}}
         {\alpha\,\frac{1}{z_a} + \beta\,\frac{1}{z_b} + \gamma\,\frac{1}{z_c}}
```

```js
const iz = tezina_a*iza + tezina_b*izb + tezina_c*izc;   // 1/z
const uz = tezina_a*uza + tezina_b*uzb + tezina_c*uzc;   // u/z
const vz = tezina_a*vza + tezina_b*vzb + tezina_c*vzc;   // v/z
const u = uz / iz, v = vz / iz;
```

<p align="center">
  <img src="docs/images/interpolation.png" width="900" alt="Affine vs perspective-correct interpolation">
  <br><sub>A floor of only four triangles. Left: affine interpolation (a modified copy of step 8). Right: the project's perspective-correct version.</sub>
</p>

The procedural texture is a 50 × 50 checkerboard:

```math
s(u, v) = \left(\lfloor 50u \rfloor + \lfloor 50v \rfloor\right) \bmod 2
```

### korak9.js: image textures

The image is drawn onto an invisible canvas and read back with `getImageData` [8]. The nearest texel is picked. $v$ is flipped because image rows go top-down while $v$ grows bottom-up:

```math
x_t = \lfloor u\,W_t \rfloor, \qquad y_t = \lfloor (1 - v)\,H_t \rfloor, \qquad i_t = 4\,(y_t W_t + x_t)
```

```js
function tekstura(u, v) {
    let x = Math.floor(u * tex.width);
    let y = Math.floor((1 - v) * tex.height);
    x = Math.max(0, Math.min(tex.width - 1, x));
    y = Math.max(0, Math.min(tex.height - 1, y));
    const i = (y * tex.width + x) * 4;
    return [tex.data[i], tex.data[i+1], tex.data[i+2]];
}
```

<p align="center">
  <img src="docs/images/uv_atlas.jpg" width="320" alt="Kangaroo UV atlas">
  <br><sub>The kangaroo's UV atlas: the mesh is cut along seams and unfolded into the plane.</sub>
</p>

---


---

### Steps 10–16: lighting, color, shadows and the BVH

These steps are described in detail in the second seminar paper, so here is only a summary.

- **Step 10.** A point light orbits the model. Attenuation follows [1, p. 131]: $f_{att} = \min\left(1,\ 1/(c_1 + c_2 d + c_3 d^2)\right)$.
- **Step 11.** Vertex normals are the normalized sum of unnormalized face normals. Gouraud shading interpolates the vertex brightness.
- **Step 12.** Blinn-Phong with $\vec H = (\vec L + \vec V)/\lVert\vec L + \vec V\rVert$. Phong shading interpolates the position and the normal (both divided by $z$, perspective-correct) and lights every pixel (`osvetliPiksel`, `dodajSvetlo`).
- **Step 13.** Colored lights from HSV, a second static blue light, sRGB decoding of the texture and encoding of the output through lookup tables, and tone mapping $c' = c/(1+c)$.
- **Step 14.** A floor of 60 × 60 quads and projective shadows: every triangle is projected from the light onto the plane $y = y_{pod}$ and written into a mask.
- **Step 15.** A BVH (median split on the longest axis, at most 4 triangles per leaf) and the Möller-Trumbore ray-triangle test. Shadow rays from every vertex need about 600 times fewer triangle tests than without the BVH.
- **Step 16.** A ray through the clicked pixel finds the nearest triangle (or the floor) and moves the light above it.

### korak17.js: soft shadows

The light becomes a disk of radius $r$ (`disk_R`) facing the shaded point. Visibility is the fraction of unblocked rays. Samples are stratified on an $n \times n$ grid in polar coordinates, and the pattern is rotated by a per-point hash so that the banding turns into fine noise:

```math
\rho = r\sqrt{\tfrac{i + 0.5}{n}},\qquad \varphi = 2\pi\,\tfrac{j + 0.5}{n} + \varphi_0,\qquad v = \frac{\#\{\text{rays that reach the light}\}}{n^2}
```

With adaptive sampling (`adapt_uzork`), 4 rays toward the rim of the disk are traced first. If all four agree, the point is fully lit or fully in shadow; only points in the penumbra get all $n^2$ rays. The floor gets a 256 × 256 shadow texture, computed only inside the projected footprint of the model and read bilinearly. The same step adds a spotlight with a smoothstep edge between the inner and the outer cone, and the first speed-ups: a smaller off-screen canvas (`skala = 0.89`) stretched with `drawImage`, writes through a `Uint32Array` view, and a per-vertex transform into typed arrays.

### korak18.js: half-edges and mesh analysis

Every triangle `t` owns half-edges `3t`, `3t+1`, `3t+2`. `polazno[h]` is the start vertex, the next half-edge in the triangle is computed arithmetically, and `suprotna[h]` is the twin, found through a `Map` keyed by `a·V + b` [1, p. 193].

<p align="center">
  <img src="docs/images/mesh_analysis.png" width="760" alt="Wireframe and valence views">
  <br><sub>Key 4: z-tested Bresenham wireframe (yellow edges belong to triangles with an aspect ratio above 3) and vertex valence (green 6, blue 5 or 7, red other).</sub>
</p>

| Quantity | Kangaroo mesh |
|---|---|
| V / E / F | 4,721 / 14,157 / 9,438 |
| boundary edges, inconsistent orientations, twin errors | 0 / 0 / 0 |
| Euler characteristic V − E + F | 2 (closed, orientable, genus 0) |
| mean valence | 5.997 (87 % of vertices have valence 5, 6 or 7) |
| triangles with longest/shortest edge > 3 | 2,321 (24.6 %) |

### korak20.js: tangent space and bump mapping

Per-triangle tangents come from the edge vectors and the UV differences (Lengyel's method). They are summed per vertex, made orthogonal to the normal (Gram-Schmidt), and the sign of the bitangent is stored in `tanW`:

```math
\vec T = \frac{\Delta v_2\,\vec e_1 - \Delta v_1\,\vec e_2}{\Delta u_1 \Delta v_2 - \Delta u_2 \Delta v_1},\qquad
\vec T' = \frac{\vec T - (\vec N\cdot\vec T)\vec N}{\lVert\vec T - (\vec N\cdot\vec T)\vec N\rVert},\qquad
\vec N' = \frac{\vec N - k\,(h_u \vec T' + h_v \vec B)}{\lVert\cdot\rVert}
```

The height map is 2048 × 2048 value noise with 3 octaves and 4 times more cells along $u$ than along $v$, so it looks like short hair. Where the UV atlas has a seam, the summed tangents of the two sides cancel out. When the interpolated tangent is too short or points away from the triangle's own tangent, the triangle tangent (`tanTrX`…) is used instead.

<p align="center">
  <img src="docs/images/bump.png" width="760" alt="Bump mapping">
</p>

### korak21.js: Kajiya-Kay hair shading

A hair is a thin cylinder along $\vec T$, so it has no single normal [10]. Diffuse light uses $\sin(\vec T, \vec L)$, the highlight uses $\sin(\vec T, \vec H)^p$, mixed half and half with Lambert so that the body keeps its shape. In `korak25.js`, key Y has a third state with two highlights [11]: a sharp, light-colored one with $\vec T$ tilted one way along the normal, and a wider one in the color of the hair, tilted the other way. Both tilts are modulated by the height map.

```math
I_d = \tfrac12\max(0, \vec N\cdot\vec L) + \tfrac12\sqrt{1 - (\vec T\cdot\vec L)^2},\qquad
I_s = \left(\sqrt{1 - (\vec T\cdot\vec H)^2}\right)^{p},\qquad \vec T_{1,2} = \frac{\vec T \pm s\,\vec N}{\lVert\cdot\rVert}
```

<p align="center">
  <img src="docs/images/kajiya_kay.png" width="900" alt="Blinn-Phong vs Kajiya-Kay">
</p>

### korak22.js: fur shells and fins

The body is drawn once into a **linear** color buffer (`bojaRBuff`, `bojaGBuff`, `bojaBBuff`). Then $S$ shells are drawn from the inside out [12]. Shell $k$ is the mesh pushed along the normals by $h = k/S$ of the hair length, bent by gravity ($-g h^2$) and wind. A shell pixel is drawn only if the hair in its cell of a 512 × 512 hair map is at least $h$ long, it is depth-tested without writing the z-buffer, and it is blended before gamma encoding:

```math
C \leftarrow (1 - \alpha_h)\,C + \alpha_h\,C_{tex}\,L\,(0.4 + 0.6h),\qquad \alpha_h = 0.6\,(1 - 0.7h)
```

Light for the shells is computed once per vertex (with soft-shadow visibility and Kajiya-Kay) and interpolated. Eyes, nose and claws are masked out by the darkness of the texture.

Shells are nearly parallel to the view direction at the silhouette, so the outline stays thin there. **Fins** fix that: an edge lies on the silhouette when its two triangles face different ways (`suprotna[h]` gives the neighbour). Along such an edge a quad of hair length is raised and filled with the same hair map.

<p align="center">
  <img src="docs/images/fur_shells.png" width="900" alt="Fur shells">
  <br>
  <img src="docs/images/fins.png" width="760" alt="Fins">
</p>

### Step 23: Bézier hair strands

Up to 6,000 longer hairs are added on top of the shells. Roots are chosen with probability proportional to triangle area, at uniform barycentric coordinates $(1-\sqrt{r_1},\ \sqrt{r_1}(1 - r_2),\ \sqrt{r_1} r_2)$, and skipped where the texture is dark. Every strand is a cubic Bézier curve [1, p. 200]: $P_0$ is the root, $P_1 = P_0 + \tfrac{L}{3}\vec N$, and $P_2$, $P_3$ bend toward the tangent and under gravity and wind. Key 3 switches between the three ways of computing points that the book describes [1, p. 204]:

- **iterative**, as a cubic polynomial in Horner form: $\gamma(t) = ((c_3 t + c_2) t + c_1) t + P_0$, with $c_1 = 3(P_1 - P_0)$, $c_2 = 3(P_0 - 2P_1 + P_2)$, $c_3 = -P_0 + 3P_1 - 3P_2 + P_3$;
- **de Casteljau** for every $t$ (six linear interpolations per coordinate);
- **recursive de Casteljau subdivision** at $t = 1/2$ until the control polygon is flat to within 0.4 % of the hair length.

Strands are drawn as depth-tested lines into the linear buffer, with alpha fading toward the tip.

<p align="center">
  <img src="docs/images/strands.png" width="760" alt="Bézier strands">
</p>

### Step 24: camera on a spline

Key C flies the camera along a closed curve through 8 control points around the model, always looking at its center. Key 9 switches the curve type [1, pp. 202–204]:

```math
\text{Catmull-Rom: } \gamma_i(s) = c_0 + c_1 s + c_2 s^2 + c_3 s^3,\quad c_0 = P_i,\ c_1 = \tau(P_{i+1} - P_{i-1}),\ \dots \qquad
\text{B-spline: } \gamma_i(s) = \tfrac16\left[(1-s)^3 P_{i-1} + (3s^3 - 6s^2 + 4) P_i + (-3s^3 + 3s^2 + 1) P_{i+1} + s^3 P_{i+2}\right]
```

Catmull-Rom passes through the points but is only $C^1$. The B-spline does not pass through them but is $C^2$. This is visible in the measured jump of $\lVert\gamma''\rVert$ at the joints (`N` prints it): 15.0 for Catmull-Rom with $\tau = 0.5$ (114.9 for $\tau = 0$, 89.6 for $\tau = 1$), and 0 for the B-spline. The book points out exactly this: a Catmull-Rom camera path looks jerky [1, p. 203]. Pressing C twice moves at constant speed: a table of 1,600 chord lengths is built and the parameter for a given arc length is found by binary search.

<p align="center">
  <img src="docs/images/splines.png" width="900" alt="Catmull-Rom vs B-spline">
  <br>
  <img src="docs/images/tension.png" width="900" alt="Tension">
</p>

### Step 25: Bézier-patch terrain

Key M replaces the flat floor with 3 × 3 bicubic Bézier patches on a 10 × 10 control net, $\gamma(s,t) = G(t)\cdot M\cdot S(s)$ [1, p. 206]. The inner control points stay at floor height so the model stands on flat ground. Points on the shared patch borders are the averages of their neighbours, which makes the joins $C^1$. The floor grid keeps its 61 × 61 vertices; their heights and analytic normals come from the Bernstein polynomials and their derivatives:

```math
h(s,t) = \sum_{k=0}^{3}\sum_{l=0}^{3} B_k(t)\,B_l(s)\,H_{kl},\qquad \vec N \propto \left(-\frac{\partial h}{\partial s},\ 2a,\ -\frac{\partial h}{\partial t}\right)
```

The floor shadow texture now takes the height of every texel from the surface. Projective shadows (P) still project onto the plane $y = y_{pod}$, so on terrain they float off the slopes. This is a good illustration of why they only work for planar receivers.

<p align="center">
  <img src="docs/images/terrain.png" width="900" alt="Bézier terrain">
</p>

### Optimizations

Key O switches all of these off, so they can be measured.

- **Shadow cache.** Vertex visibility, the floor shadow texture and the floor vertex light are recomputed only when something that affects them changes (light position or color, spotlight, sample count, terrain…).
- **Span rasterization.** Edge functions are linear in $x$, so for each row the exact span inside the triangle is computed from the three half-planes. Pixels of the bounding box that lie outside are never visited (both in `fillTriangle` and for the shells).
- **Incremental shell rasterizer** (`fillLjuskaBrzo`). Depth, $1/z$, $u/z$, $v/z$ and the three light channels over $z$ are linear on screen, so they are stepped by one addition per pixel. The texture is read inline, and triangles with no fur are skipped.
- **Level of detail for fur.** The number of shells is limited to about 1.5 times the hair length in pixels, and alpha is corrected so that the total opacity stays the same: $\alpha' = 1 - (1 - \alpha)^{S/S'}$.
- **One write per pixel** to clear the frame (`Uint32Array.fill`).

The optimized rasterizer was checked against the original: with the same random seed, 157 of 1.28 million pixels differ, all of them near the eyes, where the per-triangle fur mask is coarser than the per-pixel one.

## Performance

Measured in Node.js with a small browser shim, window 1700 × 950 (rendered at 1513 × 845), kangaroo in a close-up. Each number is the fastest of 8–9 frames. A browser on another machine will give different absolute values, but similar ratios.

| Frame, 16 shells | shadows | body | fur | total |
|---|---|---|---|---|
| optimizations off (O) | 68 ms | 69 ms | 295 ms | 450 ms |
| optimizations on, light moving | 73 ms | 64 ms | 131 ms | 298 ms |
| optimizations on, light paused | 0.4 ms | 63 ms | 127 ms | 204 ms |

| Fur time | 4 shells | 8 | 16 | 32 |
|---|---|---|---|---|
| original `fillLjuska` | 77 ms | 150 ms | 323 ms | 611 ms |
| fast rasterizer + LOD | 34 ms | 91 ms | 121 ms | 215 ms (27 shells) |

| Fur with 32 shells, by distance | close | medium | far |
|---|---|---|---|
| always 32 shells | 617 ms | 289 ms | 81 ms |
| LOD | 207 ms (27) | 65 ms (16) | 10 ms (6) |

| Soft shadows, samples N | 4 | 9 | 16 | 36 |
|---|---|---|---|---|
| all rays | 38 ms, 111 k rays | 75 ms, 249 k | 124 ms, 443 k | 257 ms, 997 k |
| adaptive | 48 ms, 118 k | 59 ms, 127 k | 72 ms, 139 k | 110 ms, 174 k |

| 3,000 Bézier strands | points per curve | time to compute | max. error |
|---|---|---|---|
| Horner, 8 segments | 9 | 0.30 ms | 0.42 % of length |
| de Casteljau, 8 segments | 9 | 0.39 ms | 0.42 % (same points, difference 2·10⁻¹⁵) |
| recursive subdivision | 11.5 on average | 2.84 ms | 0.30 % |

Fins add about 10 ms (769 silhouette edges). Drawing 3,000 strands takes 4–8 ms. The error of uniform sampling falls with the square of the number of segments: 1.65 %, 0.42 %, 0.10 % and 0.026 % for 4, 8, 16 and 32 segments.

## Known issues and roadmap

- **Everything runs on one CPU core.** Fur close up still runs at 4–5 frames per second. The natural next step is WebGL: shells and fins map directly to instanced draws with alpha blending, and Kajiya-Kay to a fragment shader.
- **Shells at grazing angles.** Very close to the head, shells seen nearly edge-on show visible layers. Fins help only on the true silhouette.
- **UV seams.** The triangle-tangent fallback removes most seam artifacts, but highlights still change direction slightly across a seam.
- **Fins use the mesh silhouette.** Shells are pushed out along the normals, so the outer silhouette of the fur is slightly larger than the mesh silhouette where the fins stand.
- **Step 19 was not done.** Loop subdivision and quadric edge collapse on the half-edge structure would give smoother silhouettes and a level of detail for the mesh itself.
- **Older items** from steps 1–9 still apply: the same `f` is used for x and y (stretching on non-square canvases), depth is interpolated linearly in screen space, there is no MIP-mapping and no far-plane culling.

```math
P = \begin{bmatrix} f/a & 0 & 0 & 0\\ 0 & f & 0 & 0\\ 0 & 0 & \frac{z_f+z_n}{z_f-z_n} & -\frac{2 z_f z_n}{z_f-z_n}\\ 0&0&1&0\end{bmatrix}
```

<p align="center">
  <img src="docs/images/z_compression.png" width="440" alt="Z compression">
  <br><sub>With a projection matrix, depth is no longer linear (z-compression), so a near plane at 0.1 can cause z-fighting.</sub>
</p>

---

## References and credits

1. V. Marinković, *Računarska grafika* (Computer Graphics). Belgrade: Faculty of Mathematics, University of Belgrade, 2023, ch. 5–12.
2. J. E. Bresenham, "Algorithm for computer control of a digital plotter," *IBM Systems Journal*, vol. 4, no. 1, pp. 25–30, 1965.
3. A. Morell, *Camera Obscura*. https://www.abelardomorell.net/projects/camera-obscura
4. J. Pineda, "A parallel algorithm for polygon rasterization," *SIGGRAPH '88*, pp. 17–20, 1988.
5. E. Catmull, "A subdivision algorithm for computer display of curved surfaces," Ph.D. thesis, University of Utah, 1974.
6. I. E. Sutherland, G. W. Hodgman, "Reentrant polygon clipping," *Communications of the ACM*, vol. 17, no. 1, pp. 32–42, 1974.
7. Scratchapixel, *Perspective Correct Interpolation and Vertex Attributes*. https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/perspective-correct-interpolation-vertex-attributes.html
8. MDN Web Docs, *CanvasRenderingContext2D: getImageData()*. https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/getImageData
9. L. Williams, "Pyramidal parametrics," *SIGGRAPH '83*, pp. 1–11, 1983.
10. J. T. Kajiya, T. L. Kay, "Rendering fur with three dimensional textures," *SIGGRAPH '89*, pp. 271–280, 1989.
11. T. Scheuermann, "Hair rendering and shading," *GDC 2004* / *ShaderX³*, 2004.
12. J. Lengyel, E. Praun, A. Finkelstein, H. Hoppe, "Real-time fur over arbitrary surfaces," *Proc. ACM Symposium on Interactive 3D Graphics*, pp. 227–232, 2001.
13. E. Lengyel, "Computing tangent space basis vectors for an arbitrary mesh," Terathon Software, 2001.
14. E. Catmull, R. Rom, "A class of local interpolating splines," in *Computer Aided Geometric Design*, Academic Press, pp. 317–326, 1974.
15. T. Möller, B. Trumbore, "Fast, minimum storage ray-triangle intersection," *Journal of Graphics Tools*, vol. 2, no. 1, pp. 21–28, 1997.

**Models:** Kangaroo model and texture by [Creazilla.com](https://creazilla.com), under the Creazilla Open-Source License (see `license.txt`). Stanford Bunny from the [Stanford 3D Scanning Repository](https://graphics.stanford.edu/data/3Dscanrep/).

**Author:** Nenad Jovanović
