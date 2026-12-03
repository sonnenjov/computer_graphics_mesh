grafika.width = window.innerWidth;
grafika.height = window.innerHeight;
const ctx = grafika.getContext("2d");
const img = ctx.createImageData(grafika.width, grafika.height);

function setPixel(x, y, r, g, b) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= img.width || y < 0 || y >= img.height) {
        return;
    }
    const i = (y * img.width + x) * 4;
    img.data[i]     = r;
    img.data[i + 1] = g;
    img.data[i + 2] = b;
    img.data[i + 3] = 255;
}

function clear() {
    for (let i = 0; i < img.data.length; i += 4) {
        img.data[i]     = 16;
        img.data[i + 1] = 16;
        img.data[i + 2] = 16;
        img.data[i + 3] = 255;
    }
}

function drawLineH(p0, p1) {
    p0 = { x: Math.round(p0.x), y: Math.round(p0.y) };
    p1 = { x: Math.round(p1.x), y: Math.round(p1.y) };
    if (p0.x > p1.x) {
        [p0, p1] = [p1, p0];
    }

    const dx = p1.x - p0.x;
    let dy = p1.y - p0.y;
    const dir = (dy < 0) ? -1 : 1;
    dy *= dir;

    let y = p0.y;
    let p = 2 * dy - dx;
    for (let i = 0; i <= dx; ++i) {
        setPixel(p0.x + i, y, 80, 255, 80);
        if (p >= 0) {
            y += dir;
            p -= 2 * dx;
        }
        p += 2 * dy;
    }
}

function drawLineV(p0, p1) {
    p0 = { x: Math.round(p0.x), y: Math.round(p0.y) };
    p1 = { x: Math.round(p1.x), y: Math.round(p1.y) };
    if (p0.y > p1.y) {
        [p0, p1] = [p1, p0];
    }

    let dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dir = (dx < 0) ? -1 : 1;
    dx *= dir;

    let x = p0.x;
    let p = 2 * dx - dy;
    for (let i = 0; i <= dy; ++i) {
        setPixel(x, p0.y + i, 80, 255, 80);
        if (p >= 0) {
            x += dir;
            p -= 2 * dy;
        }
        p += 2 * dx;
    }
}

function drawLine(p0, p1) {
    if (Math.abs(p1.x - p0.x) > Math.abs(p1.y - p0.y)) {
        drawLineH(p0, p1);
    } else {
        drawLineV(p0, p1);
    }
}

function screen(p) {
    return {
        x: (p.x + 1) / 2 * grafika.width,
        y: (1 - (p.y + 1) / 2) * grafika.height,
    };
}

const FOV = Math.PI / 3;
const f = 1 / Math.tan(FOV / 2);

function project({ x, y, z }) {
    return {
        x: x * f / z,
        y: y * f / z,
    };
}

const cam = { x: 0, y: 0, z: -19.5, yaw: 0, pitch: 0 };

function wTc(p) {
    let x = p.x - cam.x;
    let y = p.y - cam.y;
    let z = p.z - cam.z;

    let c = Math.cos(-cam.yaw);
    let s = Math.sin(-cam.yaw);
    [x, z] = [x * c + z * s, -x * s + z * c];

    c = Math.cos(-cam.pitch);
    s = Math.sin(-cam.pitch);
    [y, z] = [y * c - z * s, y * s + z * c];

    return { x, y, z };
}

const { vs, fs } = mapobj(MODEL);

const keys = new Set();
window.addEventListener("keydown", e => keys.add(e.key.toLowerCase()));
window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));

grafika.addEventListener("click", () => grafika.requestPointerLock());
document.addEventListener("mousemove", e => {
    if (document.pointerLockElement !== grafika) return;
    cam.yaw += e.movementX * 0.0003;
    cam.pitch += e.movementY * 0.0003;
    cam.pitch = Math.max(-1.5, Math.min(1, cam.pitch));
});

const FPS = 60;

function frame() {
    const dt = 1 / FPS;
    const speed = 21 * dt;

    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
    const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    if (keys.has("w")) { cam.x += fx * speed; cam.z += fz * speed; }
    if (keys.has("s")) { cam.x -= fx * speed; cam.z -= fz * speed; }
    if (keys.has("d")) { cam.x += rx * speed; cam.z += rz * speed; }
    if (keys.has("a")) { cam.x -= rx * speed; cam.z -= rz * speed; }

    clear();

    const camVs = vs.map(wTc);

    for (const face of fs) {
        for (let i = 0; i < face.length; ++i) {
            const a = camVs[face[i]];
            const b = camVs[face[(i + 1) % face.length]];
            if (a.z < 0.1 || b.z < 0.1) continue;
            drawLine(screen(project(a)), screen(project(b)));
        }
    }

    ctx.putImageData(img, 0, 0);
    setTimeout(frame, 1000 / FPS);
}

setTimeout(frame, 1000 / FPS);
