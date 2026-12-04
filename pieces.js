// Extra 3D pieces: four service objects, a technology constellation and a footer knot.
//
// All of them are drawn by ONE shared WebGL renderer into an off-screen canvas, and each frame is then
// copied into the piece's own 2D canvas. That keeps the page at two WebGL contexts in total (hero + this),
// lets every piece scroll with the page natively (a fixed overlay canvas lags the scroll by a frame), and
// means a piece costs nothing while it is off screen. Loaded lazily by main.js; never loaded on
// software-rendered WebGL, where the page keeps its original circles and numbers.
import * as THREE from './vendor/three.module.min.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (cur, to, rate, dt) => cur + (to - cur) * (1 - Math.exp(-rate * dt));
const WHITE = 0xffffff;
// Hand the main thread back between set-up stages so no single task runs long enough to block input.
const nextTask = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

/* ---------- shared look: the same dark-red room, black chrome and white softboxes as the hero ---------- */
function makeEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x3a0c0b, side: THREE.BackSide })));
  const panel = (w, h, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(14, 14, new THREE.Color().setScalar(6), 0, 12, 0);
  panel(4, 20, new THREE.Color().setScalar(7), -12, 2, 4);
  panel(6, 16, new THREE.Color(5, 0.7, 0.6), 12, 0, 2);
  panel(18, 5, new THREE.Color().setScalar(2.5), 0, -1, 14);
  const tex = pmrem.fromScene(env, 0.03, 0.1, 100, { size: 128 }).texture;
  pmrem.dispose();
  env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return tex;
}

function makeKit() {
  return {
    chrome: new THREE.MeshStandardMaterial({ color: 0x23252a, metalness: 0.92, roughness: 0.26, flatShading: true, envMapIntensity: 1.4 }),
    smooth: new THREE.MeshStandardMaterial({ color: 0x23252a, metalness: 0.92, roughness: 0.24, envMapIntensity: 1.4 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd8d6d0, metalness: 1, roughness: 0.3 }),
    hot: new THREE.MeshBasicMaterial({ color: 0xe53935, toneMapped: false }),
  };
}

function addLights(scene) {
  scene.add(new THREE.AmbientLight(WHITE, 0.35));
  const key = new THREE.DirectionalLight(WHITE, 2.4);
  key.position.set(3, 5, 5);
  const rim = new THREE.DirectionalLight(0xff6a5f, 2.0);
  rim.position.set(-5, 1, -3);
  const fill = new THREE.DirectionalLight(WHITE, 0.8);
  fill.position.set(0, -3, 6);
  scene.add(key, rim, fill);
}

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

/* ---------- the pieces. Each builder returns { root, R (fit radius), update(p), ... } ---------- */

// Frontend: three layered panes (a browser window pulled apart); the front one carries a tiny interface.
function buildFrontend({ kit, line, glow }) {
  const root = new THREE.Group();
  const W = 1.9, H = 1.25, T = 0.07;
  const geo = new THREE.BoxGeometry(W, H, T);
  const edge = new THREE.EdgesGeometry(geo);
  const panes = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, i === 2 ? kit.chrome : kit.dark), line(edge, 0.7));
    root.add(g);
    return g;
  });
  const front = panes[2];
  const z = T / 2 + 0.012;
  const part = (w, h, mat, x, y) => { const m = box(w, h, 0.024, mat); m.position.set(x, y, z); front.add(m); };
  part(W - 0.26, 0.13, glow(), 0, H / 2 - 0.17); // title bar
  part(0.74, 0.5, kit.steel, -0.46, 0.02);       // image block
  part(0.62, 0.06, kit.steel, 0.5, 0.2);         // text lines
  part(0.46, 0.06, kit.steel, 0.43, 0.06);
  part(0.5, 0.17, glow(), 0.46, -0.3);           // button
  return {
    root,
    R: 1.9,
    update(p) {
      const k = p.k;
      panes.forEach((g, i) => {
        const o = i - 1;
        g.position.set(o * (0.34 + 0.12 * k), -o * (0.26 + 0.1 * k), o * (0.62 + 0.3 * k)); // layers fan out on hover
      });
      root.rotation.set(-0.2 + p.ly * 0.25, 0.5 + Math.sin(p.t * 0.6) * 0.45 + p.lx * 0.5, 0);
    },
  };
}

// Full-stack: screen on top, a hexagonal service in the middle, a database at the bottom, data running between.
function buildFullstack({ kit, line, glow }) {
  const root = new THREE.Group();
  const slabGeo = new THREE.BoxGeometry(1.7, 1.0, 0.08);
  const slab = new THREE.Group();
  slab.add(new THREE.Mesh(slabGeo, kit.chrome), line(new THREE.EdgesGeometry(slabGeo), 0.7));
  const onSlab = (w, h, mat, x, y) => { const m = box(w, h, 0.024, mat); m.position.set(x, y, 0.052); slab.add(m); };
  onSlab(1.44, 0.11, glow(), 0, 0.34);
  onSlab(0.5, 0.36, kit.steel, -0.45, -0.1);
  onSlab(0.5, 0.14, glow(), 0.4, -0.2);
  slab.rotation.x = -0.18;

  const hexGeo = new THREE.CylinderGeometry(0.66, 0.66, 0.5, 6);
  const hex = new THREE.Group();
  hex.add(new THREE.Mesh(hexGeo, kit.chrome), line(new THREE.EdgesGeometry(hexGeo), 0.7));
  hex.rotation.y = Math.PI / 6;
  hex.position.y = 0.05;

  const dbGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.3, 32);
  const dbEdge = new THREE.EdgesGeometry(dbGeo, 20);
  const db = [0, 1].map((i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(dbGeo, i ? kit.chrome : kit.dark), line(dbEdge, 0.7));
    g.position.y = -1.0 - i * 0.36;
    return g;
  });

  const rodGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 8);
  const rodA = new THREE.Mesh(rodGeo, kit.dark);
  const rodB = new THREE.Mesh(rodGeo, kit.dark);
  const beadGeo = new THREE.SphereGeometry(0.075, 12, 8);
  const beads = [0, 1].map(() => new THREE.Mesh(beadGeo, glow()));
  root.add(slab, hex, ...db, rodA, rodB, ...beads);

  const span = (rod, y0, y1) => { rod.scale.y = y0 - y1; rod.position.y = (y0 + y1) / 2; };
  return {
    root,
    R: 1.95,
    update(p) {
      const k = p.k;
      const top = 1.12 + 0.14 * k;
      slab.position.y = top;
      span(rodA, top - 0.5, 0.3);
      span(rodB, -0.2, -0.85);
      const speed = 0.5 + 0.5 * k;
      beads.forEach((b, i) => {
        const ph = (p.t * speed + i * 0.5) % 1;
        b.position.y = top - 0.5 - ph * (top - 0.5 + 0.85); // down the wire, slab to database
      });
      root.rotation.set(0.2 + p.ly * 0.2, p.t * 0.55 + p.lx * 0.6, 0);
    },
  };
}

// Backend: a stack of database discs with a pulse ring travelling up through it.
function buildBackend({ kit, line, glow }) {
  const root = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.95, 0.95, 0.3, 40);
  const edge = new THREE.EdgesGeometry(geo, 20);
  const ledGeo = new THREE.SphereGeometry(0.045, 10, 8);
  const discs = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, i === 3 ? kit.chrome : kit.dark), line(edge, 0.7));
    [-0.22, 0, 0.22].forEach((a, j) => {
      const led = new THREE.Mesh(ledGeo, j === 0 ? glow() : kit.steel);
      led.position.set(Math.sin(a) * 0.955, 0, Math.cos(a) * 0.955);
      g.add(led);
    });
    root.add(g);
    return g;
  });
  const pulseMat = glow(0.9);
  const pulse = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.022, 8, 80), pulseMat);
  pulse.rotation.x = Math.PI / 2;
  root.add(pulse);
  return {
    root,
    R: 1.9,
    update(p) {
      const gap = 0.74 + 0.22 * p.k;
      discs.forEach((g, i) => { g.position.y = (i - 1.5) * gap; });
      const span = gap * 3 + 0.5;
      const ph = (p.t * (0.55 + 0.5 * p.k)) % 1;
      pulse.position.y = -span / 2 + ph * span;
      pulseMat.opacity = Math.sin(Math.PI * ph) * 0.9;
      root.rotation.set(0.38 + p.ly * 0.2, p.t * 0.4 + p.lx * 0.6, 0);
    },
  };
}

// Data & ML: a small neural network with signals hopping from input to output.
function buildMl({ kit, line, glow }) {
  const root = new THREE.Group();
  const layers = [3, 4, 3];
  const xs = [-1.25, 0, 1.25];
  const nodes = layers.map((n, li) => {
    const out = [];
    for (let j = 0; j < n; j++) {
      const pos = new THREE.Vector3(xs[li], (j - (n - 1) / 2) * 0.64, Math.sin((li * 7 + j * 3) * 1.7) * 0.28);
      const m = new THREE.Mesh(new THREE.SphereGeometry(li === 2 ? 0.17 : 0.14, 20, 14), li === 2 ? glow() : kit.smooth);
      m.position.copy(pos);
      root.add(m);
      out.push(pos);
    }
    return out;
  });
  const pts = [];
  for (let li = 0; li < 2; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  root.add(line(eg, 0.5));
  const paths = [[0, 1, 0], [1, 3, 2], [2, 0, 1]]; // one node index per layer
  const signals = paths.map(() => new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glow()));
  signals.forEach((s) => root.add(s));
  return {
    root,
    R: 1.75,
    update(p) {
      signals.forEach((s, i) => {
        const u = (p.t * (0.6 + 0.6 * p.k) + i * 0.7) % 2;
        const seg = Math.floor(u);
        s.position.lerpVectors(nodes[seg][paths[i][seg]], nodes[seg + 1][paths[i][seg + 1]], u - seg);
      });
      root.rotation.set(-0.12 + p.ly * 0.2, Math.sin(p.t * 0.5) * 0.85 + p.lx * 0.5, 0);
    },
  };
}

// Craft: all 19 technologies as nodes in four clusters (Frontend, Backend, Data & AI, Tooling).
// The picked technology lights up and the sculpture turns to face it; drag to look around, tap a node to pick it.
function buildStack({ kit }, p) {
  const root = new THREE.Group();
  const techs = [...document.querySelectorAll('.tech')];
  const centers = [[-1.55, 0.75, 0.35], [1.35, 1.0, -0.45], [-0.95, -1.2, -0.75], [1.45, -0.95, 0.8]].map((a) => new THREE.Vector3(...a));
  const perGroup = [0, 0, 0, 0];
  techs.forEach((t) => { perGroup[Number(t.dataset.g)]++; });
  const used = [0, 0, 0, 0];
  const nodeGeo = new THREE.SphereGeometry(1, 20, 14);
  const stars = [[], [], [], []];
  const nodes = techs.map((t, idx) => {
    const g = Number(t.dataset.g);
    const i = used[g]++;
    const y = 1 - ((i + 0.5) / perGroup[g]) * 2;
    const r = Math.sqrt(1 - y * y);
    const phi = i * 2.39996;
    const pos = new THREE.Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r).multiplyScalar(0.64).add(centers[g]);
    const s = 0.16 + (((idx * 37) % 5) / 5) * 0.06;
    const mesh = new THREE.Mesh(nodeGeo, kit.smooth);
    mesh.scale.setScalar(s);
    mesh.position.copy(pos);
    root.add(mesh);
    stars[g].push(centers[g].x, centers[g].y, centers[g].z, pos.x, pos.y, pos.z);
    return { mesh, pos, g, s };
  });

  const starMats = stars.map((pts) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xc62828, transparent: true, opacity: 0.22, toneMapped: false });
    root.add(new THREE.LineSegments(geo, mat));
    return mat;
  });
  const hubGeo = new THREE.OctahedronGeometry(0.17);
  const links = [];
  centers.forEach((c, i) => {
    const hub = new THREE.Mesh(hubGeo, kit.chrome);
    hub.position.copy(c);
    root.add(hub);
    for (let j = i + 1; j < centers.length; j++) links.push(c.x, c.y, c.z, centers[j].x, centers[j].y, centers[j].z);
  });
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(links, 3));
  root.add(new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.16, toneMapped: false })));

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.7, 40),
    new THREE.MeshBasicMaterial({ color: 0xe53935, transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide, depthTest: false })
  );
  halo.renderOrder = 2;
  root.add(halo);

  let sel = -1;
  const v = new THREE.Vector3();
  const api = {
    root,
    R: 2.7,
    select(i) {
      if (!nodes[i] || i === sel) return;
      if (sel >= 0) { nodes[sel].mesh.material = kit.smooth; nodes[sel].mesh.scale.setScalar(nodes[sel].s); }
      sel = i;
      nodes[i].mesh.material = kit.hot;
      // turn the sculpture so this node sits at the front: yaw first, then pitch
      const q = nodes[i].pos;
      const ty = Math.atan2(-q.x, q.z);
      const d = ((ty - p.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      p.targetY = p.ry + d;
      p.targetX = Math.atan2(q.y, Math.hypot(q.x, q.z));
      p.free = false;
      if (p.reduced) { p.rx = p.targetX; p.ry = p.targetY; }
      p.dirty = true;
    },
    pick(cx, cy) {
      const r = p.canvas.getBoundingClientRect();
      root.updateWorldMatrix(true, false);
      let best = -1;
      let bd = Math.pow(Math.max(16, r.height * 0.07), 2);
      nodes.forEach((n, i) => {
        v.copy(n.pos).applyMatrix4(root.matrixWorld).project(p.camera);
        const dx = (v.x * 0.5 + 0.5) * r.width - (cx - r.left);
        const dy = (-v.y * 0.5 + 0.5) * r.height - (cy - r.top);
        const dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = i; }
      });
      return best;
    },
    update() {
      if (!p.free && p.targetY !== undefined) {
        const f = p.reduced ? 1 : 1 - Math.exp(-3.2 * p.dt);
        p.rx += (p.targetX - p.rx) * f;
        p.ry += (p.targetY - p.ry) * f;
      } else if (!p.drag.on && !p.reduced) {
        p.ry += 0.18 * p.dt;
      }
      const sway = p.free || p.reduced ? 0 : 1;
      root.rotation.set(p.rx + Math.cos(p.t * 0.7) * 0.05 * sway, p.ry + Math.sin(p.t * 0.9) * 0.1 * sway, 0);
      starMats.forEach((m, g) => {
        const to = sel >= 0 && nodes[sel].g === g ? 0.95 : 0.22;
        m.opacity = p.reduced ? to : damp(m.opacity, to, 6, p.dt);
      });
      if (sel >= 0) {
        const n = nodes[sel];
        const s = n.s * (1.6 + (p.reduced ? 0 : 0.1 * Math.sin(p.t * 3)));
        n.mesh.scale.setScalar(s);
        halo.position.copy(n.pos);
        halo.scale.setScalar(s);
        halo.quaternion.copy(root.quaternion).invert(); // keep the ring facing the viewer
      }
    },
  };
  const on = techs.findIndex((t) => t.classList.contains('is-on'));
  p.rx = -0.1;
  p.ry = 0.4;
  api.select(on >= 0 ? on : 0);
  p.rx = p.targetX; // first frame already faces the picked technology
  p.ry = p.targetY;
  return api;
}

// Footer: a chrome knot with two orbiting rings, the hero's twin at the other end of the page.
function buildKnot({ glow }, p) {
  const root = new THREE.Group(); // leans toward the cursor
  const spin = new THREE.Group(); // turned by dragging
  root.add(spin);
  const knotMat = new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.95, roughness: 0.2, envMapIntensity: 1.6 });
  spin.add(new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.33, 280, 32, 2, 3), knotMat));
  const rings = [
    { r: 2.0, tilt: [1.1, 0.25], speed: 0.45, op: 0.55 },
    { r: 2.3, tilt: [-0.6, 0.9], speed: -0.3, op: 0.35 },
  ].map((cfg) => {
    const holder = new THREE.Group();
    holder.rotation.set(cfg.tilt[0], cfg.tilt[1], 0);
    const rot = new THREE.Group();
    rot.add(new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.009, 6, 240), glow(cfg.op)));
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), glow());
    bead.position.set(cfg.r, 0, 0);
    rot.add(bead);
    holder.add(rot);
    spin.add(holder);
    return { rot, speed: cfg.speed };
  });
  p.rx = 0.25;
  p.ry = 0.6;
  return {
    root,
    R: 2.55,
    update() {
      if (!p.drag.on && !p.reduced) {
        const idle = clamp(1 - Math.abs(p.drag.vy) / 0.6, 0, 1); // idle spin fades out while flicked
        p.ry += 0.3 * p.dt * idle;
        p.rx += (0.25 - p.rx) * (1 - Math.exp(-0.6 * p.dt));
        rings.forEach((r) => { r.rot.rotation.z += r.speed * p.dt; });
      }
      spin.rotation.set(p.rx, p.ry, 0);
      root.rotation.set(p.ly * 0.1, p.lx * 0.18, 0);
    },
  };
}

const SPECS = {
  frontend: { build: buildFrontend, kind: 'service' },
  fullstack: { build: buildFullstack, kind: 'service' },
  backend: { build: buildBackend, kind: 'service' },
  ml: { build: buildMl, kind: 'service' },
  stack: { build: buildStack, kind: 'stack' },
  knot: { build: buildKnot, kind: 'knot' },
};

/* ---------- the shared renderer and the loop ---------- */
export async function initPieces(canvases, { reduced = false } = {}) {
  let gl;
  try {
    gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    return null;
  }
  const small = window.matchMedia('(max-width: 899px)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  gl.setPixelRatio(1); // the buffer is sized in real pixels; each piece works out its own density
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  gl.setClearColor(0x000000, 0);
  gl.setScissorTest(true);
  await nextTask();
  const envTex = makeEnvironment(gl);
  const kit = makeKit();
  await nextTask();

  let bufW = 0, bufH = 0;
  const growBuffer = (w, h) => {
    if (w <= bufW && h <= bufH) return;
    bufW = Math.max(bufW, w);
    bufH = Math.max(bufH, h);
    gl.setSize(bufW, bufH, false);
  };

  const pieces = [];
  let raf = 0;

  const disable = (p) => {
    p.dead = true;
    p.canvas.classList.remove('live', 'ready');
    p.host.classList.remove('has-3d');
  };

  function fit(p) {
    const a = p.w / p.h;
    p.camera.aspect = a;
    const half = Math.sin(THREE.MathUtils.degToRad(p.camera.fov / 2));
    p.camera.position.set(0, 0, p.obj.R / half / Math.min(1, a));
    p.camera.lookAt(0, 0, 0);
    p.camera.updateProjectionMatrix();
  }

  function draw(p) {
    if (!p.w || !p.h) return;
    growBuffer(p.w, p.h);
    gl.setViewport(0, 0, p.w, p.h);
    gl.setScissor(0, 0, p.w, p.h);
    gl.render(p.scene, p.camera);
    p.ctx.clearRect(0, 0, p.w, p.h);
    p.ctx.drawImage(gl.domElement, 0, bufH - p.h, p.w, p.h, 0, 0, p.w, p.h);
    if (!p.shown) {
      p.shown = true;
      p.canvas.classList.add('ready');
      p.host.classList.add('has-3d');
    }
  }

  function step(p, now) {
    const dt = reduced ? 0 : Math.min(0.05, (now - p.last) / 1000);
    p.last = now;
    p.dt = dt;
    p.t += dt;
    if (reduced) {
      p.k = p.hover; p.lx = 0; p.ly = 0;
    } else {
      p.k = damp(p.k, p.hover, 8, dt);
      p.lx = damp(p.lx, p.tlx, 6, dt);
      p.ly = damp(p.ly, p.tly, 6, dt);
      if (p.intro < 1) p.intro = Math.min(1, p.intro + dt / 1.1);
      if (p.kind !== 'service' && !p.drag.on) { // let a flick coast to a stop
        p.ry += p.drag.vy * dt;
        p.rx = clamp(p.rx + p.drag.vx * dt, -1.2, 1.2);
        const decay = Math.exp(-3.2 * dt);
        p.drag.vx *= decay;
        p.drag.vy *= decay;
      }
    }
    const e = 1 - Math.pow(1 - p.intro, 3);
    p.wrap.scale.setScalar(0.7 + 0.3 * e);
    p.obj.update(p);
    p.tints.forEach((m) => { m.color.copy(p.idleCol).lerp(p.hoverCol, p.k); });
    draw(p);
    p.dirty = false;
  }

  function tick(now) {
    raf = 0;
    if (document.hidden) return;
    let more = false;
    for (const p of pieces) {
      if (p.dead || !p.visible || !p.ready) continue;
      if (!p.animated && !p.dirty) continue;
      more = true;
      const quiet = p.kind === 'service' ? !(p.hover || p.k > 0.02) : !p.drag.on;
      const minDt = quiet ? (p.kind === 'service' ? 1 / 30 : 1 / 45) : 0;
      if (!p.dirty && (now - p.last) / 1000 < minDt - 0.004) continue; // cap idle pieces at 30 to 45 frames a second
      step(p, now);
    }
    if (more) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  const touch = (p) => { p.dirty = true; wake(); };

  async function ensureBuilt(p) {
    if (p.built) return;
    p.built = true;
    try {
      const spec = SPECS[p.name];
      p.scene = new THREE.Scene();
      p.scene.environment = envTex;
      addLights(p.scene);
      p.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
      const ctx = {
        kit,
        line: (geo, opacity = 0.7) => {
          const m = new THREE.LineBasicMaterial({ color: p.idleCol.clone(), transparent: true, opacity, toneMapped: false });
          p.tints.push(m);
          return new THREE.LineSegments(geo, m);
        },
        glow: (opacity = 1) => {
          const m = new THREE.MeshBasicMaterial({ color: p.idleCol.clone(), transparent: opacity < 1, opacity, toneMapped: false });
          p.tints.push(m);
          return m;
        },
      };
      p.obj = spec.build(ctx, p);
      p.wrap = new THREE.Group();
      p.wrap.add(p.obj.root);
      p.scene.add(p.wrap);
      if (p.w) fit(p);
      await nextTask();
      try { await gl.compileAsync(p.scene, p.camera); } catch { /* compile on the first frame instead */ }
      p.ready = true;
      p.last = performance.now();
      touch(p);
    } catch (err) {
      console.warn('3D piece failed:', p.name, err);
      disable(p);
    }
  }

  /* ----- pointer wiring ----- */
  function wireService(p) {
    const host = p.host;
    host.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { p.hover = 1; touch(p); } });
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduced) return;
      const r = host.getBoundingClientRect();
      p.tlx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      p.tly = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    });
    host.addEventListener('pointerleave', () => { p.hover = host.matches(':focus-within') ? 1 : 0; p.tlx = 0; p.tly = 0; touch(p); });
    host.addEventListener('focusin', () => { p.hover = 1; touch(p); });
    host.addEventListener('focusout', () => { p.hover = host.matches(':hover') ? 1 : 0; touch(p); });
  }

  function wireDrag(p, onTap) {
    const c = p.canvas;
    const d = p.drag;
    let t0 = 0, moved = 0, lastX = 0, lastY = 0, lastT = 0;
    c.addEventListener('pointerdown', (e) => {
      d.on = true;
      lastX = e.clientX; lastY = e.clientY; lastT = t0 = performance.now(); moved = 0;
      d.vx = 0; d.vy = 0;
      p.free = true;
      c.setPointerCapture(e.pointerId);
      touch(p);
    });
    c.addEventListener('pointermove', (e) => {
      if (!d.on) { if (p.kind === 'stack' && e.pointerType === 'mouse' && p.ready) c.style.cursor = p.obj.pick(e.clientX, e.clientY) >= 0 ? 'pointer' : ''; return; }
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastT) / 1000);
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      p.ry += dx * 0.009;
      p.rx = clamp(p.rx + dy * 0.009, -1.2, 1.2);
      d.vy = d.vy * 0.5 + ((dx * 0.009) / dt) * 0.5;
      d.vx = d.vx * 0.5 + ((dy * 0.009) / dt) * 0.5;
      moved += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX; lastY = e.clientY; lastT = now;
      touch(p);
    });
    const end = (e) => {
      if (!d.on) return;
      d.on = false;
      if (e.type === 'pointerup' && moved < 6 && performance.now() - t0 < 450 && onTap) onTap(e);
      touch(p);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('lostpointercapture', end);
  }

  /* ----- set up every piece ----- */
  for (const canvas of canvases) {
    const name = canvas.dataset.piece;
    const spec = SPECS[name];
    const host = canvas.parentElement;
    if (!spec || !host) continue;
    const p = {
      name, kind: spec.kind, canvas, host, ctx: canvas.getContext('2d'),
      w: 0, h: 0, built: false, ready: false, visible: false, dead: false, shown: false,
      dirty: true, animated: !reduced, reduced,
      t: reduced ? 1.4 : 0, dt: 0, last: 0, intro: reduced ? 1 : 0,
      hover: 0, k: 0, tlx: 0, tly: 0, lx: 0, ly: 0,
      rx: 0, ry: 0, free: false,
      drag: { on: false, vx: 0, vy: 0 },
      tints: [],
      idleCol: new THREE.Color(spec.kind === 'knot' ? 0xffffff : 0xc62828),
      hoverCol: new THREE.Color(spec.kind === 'knot' ? 0xffffff : 0xc62828),
    };
    if (spec.kind === 'service') {
      const on = getComputedStyle(host).getPropertyValue('--on').trim();
      if (on) p.hoverCol.set(on);
      wireService(p);
    } else {
      wireDrag(p, spec.kind === 'stack'
        ? (e) => {
            const i = p.obj.pick(e.clientX, e.clientY);
            if (i >= 0) host.dispatchEvent(new CustomEvent('techpick', { detail: { index: i } }));
          }
        : null);
    }
    if (spec.kind === 'stack') {
      host.addEventListener('techselect', (e) => { if (p.obj) p.obj.select(e.detail.index); });
    }
    pieces.push(p);
  }

  if (!reduced) {
    // the footer knot leans toward the mouse, like the hero sculpture
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      for (const p of pieces) if (p.kind === 'knot') { p.tlx = x; p.tly = y; }
    }, { passive: true });
  }

  const sizeObserver = new ResizeObserver((entries) => {
    for (const en of entries) {
      const p = pieces.find((q) => q.canvas === en.target);
      if (!p) continue;
      const cw = p.canvas.clientWidth, ch = p.canvas.clientHeight;
      if (!cw || !ch) continue;
      p.w = Math.round(cw * dpr);
      p.h = Math.round(ch * dpr);
      p.canvas.width = p.w;
      p.canvas.height = p.h;
      if (p.obj) fit(p);
      touch(p);
    }
  });
  const viewObserver = new IntersectionObserver((entries) => {
    for (const en of entries) {
      const p = pieces.find((q) => q.canvas === en.target);
      if (!p) continue;
      p.visible = en.isIntersecting;
      if (p.visible) {
        p.last = performance.now();
        ensureBuilt(p).then(() => wake());
      }
    }
    wake();
  }, { rootMargin: '120px 0px' });

  for (const p of pieces) {
    p.canvas.classList.add('live'); // display:block; the piece fades in after its first frame
    sizeObserver.observe(p.canvas);
    viewObserver.observe(p.canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const now = performance.now();
    pieces.forEach((p) => { p.last = now; });
    wake();
  });
  gl.domElement.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    cancelAnimationFrame(raf);
    pieces.forEach(disable);
  });

  return {
    destroy() {
      cancelAnimationFrame(raf);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      pieces.forEach(disable);
      gl.dispose();
    },
  };
}
