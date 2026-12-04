# Software Rasterizer in Plain JavaScript

A 3D renderer written from scratch in JavaScript, with **no WebGL**: every pixel is computed in JS and written into a `canvas` `ImageData` buffer. The project is built step by step. Each file adds one concept from computer graphics: the synthetic camera, visibility and texture mapping.

<p align="center">
  <img src="docs/images/hero.png" width="620" alt="Textured kangaroo rendered by korak9.js">
  <br><sub>A textured kangaroo (9,438 triangles) rendered by <code>korak9.js</code>, with no GPU API.</sub>
</p>

This was built as a project for the course *Computer Graphics* (seminar paper: *Additional Topics in Computer Graphics: Synthetic Camera Model, Textures, Visibility*). The theory follows chapters 5–7 of [1].

---

## Contents

- [Features](#features)
- [Running it](#running-it)
- [Project structure](#project-structure)
- [The steps](#the-steps)
  - [index.js: the first projection](#indexjs-the-first-projection)
  - [mesh.js: wireframe and Bresenham lines](#meshjs-wireframe-and-bresenham-lines)
  - [The camera: `wTc()`, `project()` and `screen()`](#the-camera-wtc-project-and-screen)
  - [korak5.js: z-buffer](#korak5js-z-buffer)
  - [korak6.js: back-face culling and lighting](#korak6js-back-face-culling-and-lighting)
  - [korak7.js / korak8.js: near-plane clipping](#korak7js--korak8js-near-plane-clipping)
  - [korak8.js: perspective-correct texturing](#korak8js-perspective-correct-texturing)
  - [korak9.js: image textures](#korak9js-image-textures)
- [Known issues and roadmap](#known-issues-and-roadmap)
- [References and credits](#references-and-credits)

> *Korak* is Serbian for *step*, so `korak5.js` means "step 5".

---

## Features

- OBJ loader (`v`, `vt`, `f v/vt/vn`) with fan triangulation
- First-person camera: WASD to move, mouse to look (pointer lock)
- Perspective projection with a 60° field of view
- Bresenham line drawing
- Triangle rasterization with edge functions and barycentric weights
- Z-buffer
- Back-face culling and Lambert shading
- Near-plane clipping (a triangle becomes 0, 1 or 2 triangles)
- Perspective-correct interpolation of texture coordinates
- Procedural (checkerboard) texture and image texture

## Running it

The page needs a local web server. Reading image pixels with `getImageData` does not work reliably from `file://`.

```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
python -m http.server 8000
# open http://localhost:8000
```

To switch between steps, uncomment exactly one model script and one step script in `index.html`:

```html
<script src="obj.js"></script>          <!-- model: kangaroo -->
<script src="./mapobj.js"></script>
<script src="./korak9.js"></script>     <!-- step -->
```

| Control | Action |
|---|---|
| Click on canvas | lock the mouse pointer |
| Mouse | yaw / pitch |
| `W` `A` `S` `D` | move forward / left / back / right |
| `Shift` / `Ctrl` | move up / down (steps 7–9) |

## Project structure

| File | What it adds |
|---|---|
| `index.html` | canvas `#grafika`, picks the model and the step |
| `mapobj.js` | OBJ parser → `vs`, `fs`, `vts`, `fts` |
| `obj.js`, `objkrava.js`, `bunny_model.js` | models stored as a JS string `MODEL` (kangaroo, cow, Stanford bunny) |
| `Kangaroo_texture.png` | texture atlas for the kangaroo |
| `index.js` | rotating cube, projection `x/z`, drawn with canvas lines |
| `mesh.js` | camera, own `setPixel`, Bresenham wireframe |
| `korak5.js` | filled triangles, barycentric weights, z-buffer |
| `korak6.js` | normals, back-face culling, Lambert shading |
| `korak7.js` | near-plane clipping |
| `korak8.js` | texture coordinates, perspective-correct interpolation, checkerboard |
| `korak9.js` | texture from an image |

<p align="center">
  <img src="docs/images/steps.png" width="900" alt="The same view of the kangaroo in each step">
  <br><sub>The same camera view in each step. All images in this README are produced by the project's own code.</sub>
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

## Known issues and roadmap

- **Aspect ratio.** The same `f` is used for x and y, so on a non-square canvas the image is stretched horizontally. The fix is $x' = x f / (a z)$ with $a = W/H$.
- **Depth interpolation.** The z-buffer interpolates $z$ linearly in screen space, but $1/z$ is the quantity that is linear on screen. `iz` is already computed in step 8 and could be stored instead.
- **Light vector.** $(0.7, 0.6, -0.7)$ is not normalized ($\lVert L \rVert \approx 1.16$), so brightness can exceed 1.
- **Texture sampling.** A 2048² texture is shown on about 400 × 230 pixels. Nearest-neighbour sampling aliases (moiré near the horizon). Bilinear filtering and MIP maps [9] would help.
- **Frustum culling.** Only the near plane is clipped. There is no far plane or side-plane culling.
- **Next step: WebGL.** Replace `wTc` and `project` with 4 × 4 view and projection matrices and move the z-test, culling and texturing to shaders:

```math
P = \begin{bmatrix} f/a & 0 & 0 & 0\\ 0 & f & 0 & 0\\ 0 & 0 & \frac{z_f+z_n}{z_f-z_n} & -\frac{2 z_f z_n}{z_f-z_n}\\ 0&0&1&0\end{bmatrix}
```

<p align="center">
  <img src="docs/images/z_compression.png" width="440" alt="Z compression">
  <br><sub>With a projection matrix, depth is no longer linear (z-compression), so a near plane at 0.1 can cause z-fighting.</sub>
</p>

---

## References and credits

1. V. Marinković, *Računarska grafika* (Computer Graphics). Belgrade: Faculty of Mathematics, University of Belgrade, 2023, ch. 5–7.
2. J. E. Bresenham, "Algorithm for computer control of a digital plotter," *IBM Systems Journal*, vol. 4, no. 1, pp. 25–30, 1965.
3. A. Morell, *Camera Obscura*. https://www.abelardomorell.net/projects/camera-obscura
4. J. Pineda, "A parallel algorithm for polygon rasterization," *SIGGRAPH '88*, pp. 17–20, 1988.
5. E. Catmull, "A subdivision algorithm for computer display of curved surfaces," Ph.D. thesis, University of Utah, 1974.
6. I. E. Sutherland, G. W. Hodgman, "Reentrant polygon clipping," *Communications of the ACM*, vol. 17, no. 1, pp. 32–42, 1974.
7. Scratchapixel, *Perspective Correct Interpolation and Vertex Attributes*. https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/perspective-correct-interpolation-vertex-attributes.html
8. MDN Web Docs, *CanvasRenderingContext2D: getImageData()*. https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/getImageData
9. L. Williams, "Pyramidal parametrics," *SIGGRAPH '83*, pp. 1–11, 1983.

**Models:** Stanford Bunny from the [Stanford 3D Scanning Repository](https://graphics.stanford.edu/data/3Dscanrep/). Kangaroo model and texture: *add the source and license here*.

**Author:** Nenad Jovanović
