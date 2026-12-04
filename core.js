// Hero sculpture: a black chrome crystal on a rod and plinth, wrapped in a wireframe shell
// with two orbiting rings. Drag to spin it (with inertia); the whole piece leans toward the cursor.
// Loaded lazily by main.js after the first paint. Pauses when off-screen or the tab is hidden.
import * as THREE from './vendor/three.module.min.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const WHITE = 0xffffff;
// Hand the main thread back between set-up stages so no single task runs long enough to block input.
const nextTask = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

export async function initCore(canvas, { reduced = false, onInteract = () => {}, onFail = () => {} } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    onFail(err);
    return null;
  }

  const small = window.matchMedia('(max-width: 899px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  await nextTask();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);

  // ----- environment: a dark red room with white softboxes, so the black metal reflects the page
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
  // 128px faces are plenty: the softboxes are blurred anyway, and this is the costliest GPU step at start-up
  scene.environment = pmrem.fromScene(env, 0.03, 0.1, 100, { size: 128 }).texture;
  pmrem.dispose();
  env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  await nextTask();

  // ----- materials
  const chrome = new THREE.MeshStandardMaterial({ color: 0x23252a, metalness: 0.92, roughness: 0.26, flatShading: true, envMapIntensity: 1.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.8 });
  const plate = new THREE.MeshStandardMaterial({ color: 0xd8d6d0, metalness: 1, roughness: 0.3 });
  const lineMat = new THREE.LineBasicMaterial({ color: WHITE, transparent: true, opacity: 0.5, toneMapped: false });
  const beadMat = new THREE.MeshBasicMaterial({ color: WHITE, toneMapped: false });

  const lean = new THREE.Group();   // tilts toward the pointer
  scene.add(lean);

  // ----- stand: plinth, plaque, rod, soft contact shadow
  const baseY = -2.55;
  const topY = baseY + 0.63;
  const gemY = 0.55;
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, 2.1), dark);
  base.position.y = baseY;
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.5, 1.6), dark);
  step.position.y = baseY + 0.38;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.34), plate);
  plaque.position.set(0, topY + 0.015, 0.45);
  const rodLen = gemY - topY;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, rodLen, 16), dark);
  rod.position.y = topY + rodLen / 2;
  lean.add(base, step, plaque, rod);

  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const g = sc.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(sc);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 3.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = baseY - 0.125;
  lean.add(shadow);

  // ----- the piece itself (rotated by dragging)
  const sculpt = new THREE.Group();
  sculpt.position.y = gemY;
  lean.add(sculpt);

  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), chrome);
  gem.scale.set(1, 1.35, 1);
  sculpt.add(gem);

  const shellGeo = new THREE.IcosahedronGeometry(1.75, 1);
  sculpt.add(new THREE.LineSegments(new THREE.EdgesGeometry(shellGeo), lineMat));

  const pos = shellGeo.attributes.position;
  const seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((n) => n.toFixed(3)).join(',');
    if (!seen.has(key)) seen.set(key, new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  const verts = [...seen.values()];
  const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), beadMat, verts.length);
  const m4 = new THREE.Matrix4();
  verts.forEach((v, i) => {
    const s = 0.8 + 0.7 * (((i * 37) % 10) / 10);
    m4.compose(v, new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    nodes.setMatrixAt(i, m4);
  });
  sculpt.add(nodes);

  const rings = [
    { r: 2.15, tilt: [1.15, 0.2], speed: 0.45, opacity: 0.5 },
    { r: 2.45, tilt: [-0.55, 0.9], speed: -0.3, opacity: 0.32 },
  ].map((cfg) => {
    const holder = new THREE.Group();
    holder.rotation.set(cfg.tilt[0], cfg.tilt[1], 0);
    const spin = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: cfg.opacity, toneMapped: false });
    spin.add(new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.009, 6, 240), mat));
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), beadMat);
    bead.position.set(cfg.r, 0, 0);
    spin.add(bead);
    holder.add(spin);
    sculpt.add(holder);
    return { spin, speed: cfg.speed, mat, base: cfg.opacity };
  });

  // ----- lights (the environment does most of the work)
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(WHITE, 2.6);
  key.position.set(3, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff6a5f, 2.2); // warm red edge light from behind
  rim.position.set(-5, 1, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(WHITE, 0.9);
  fill.position.set(0, -3, 6);
  scene.add(fill);

  // ----- state
  const s = {
    rx: -0.15, ry: 0.5, vx: 0, vy: 0,
    dragging: false, lastX: 0, lastY: 0, lastT: 0,
    px: 0, py: 0,
    intro: reduced ? 1 : 0,
    visible: true, dirty: true, t: 0,
  };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.position.set(0, 0.35, 17 * Math.max(1, 0.95 / aspect));
    camera.lookAt(0, 0.2, 0);
    camera.updateProjectionMatrix();
    s.dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ----- interaction
  canvas.addEventListener('pointerdown', (e) => {
    s.dragging = true;
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now();
    s.vx = 0; s.vy = 0;
    canvas.setPointerCapture(e.pointerId);
    onInteract();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!s.dragging) return;
    const now = performance.now();
    const dt = Math.max(0.008, (now - s.lastT) / 1000);
    const dx = e.clientX - s.lastX, dy = e.clientY - s.lastY;
    s.ry += dx * 0.009;
    s.rx = clamp(s.rx + dy * 0.009, -1.2, 1.2);
    s.vy = s.vy * 0.5 + ((dx * 0.009) / dt) * 0.5;
    s.vx = s.vx * 0.5 + ((dy * 0.009) / dt) * 0.5;
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = now;
    s.dirty = true;
  });
  const end = () => { s.dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);

  if (!reduced) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      s.px = (e.clientX / window.innerWidth - 0.5) * 2;
      s.py = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  // ----- render loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    s.t += dt;

    let animating = s.dragging || s.intro < 1;

    if (!s.dragging && !reduced) {
      s.ry += s.vy * dt;
      s.rx = clamp(s.rx + s.vx * dt, -1.2, 1.2);
      const decay = Math.exp(-3.2 * dt);
      s.vy *= decay; s.vx *= decay;
      const idle = clamp(1 - Math.abs(s.vy) / 0.6, 0, 1); // idle spin fades out while flicked
      s.ry += 0.3 * dt * idle;
      s.rx += (-0.15 - s.rx) * (1 - Math.exp(-0.6 * dt));
      animating = true;
    }

    if (s.intro < 1) s.intro = Math.min(1, s.intro + dt / 1.8);
    const e = 1 - Math.pow(1 - s.intro, 4);
    sculpt.scale.setScalar(0.5 + 0.5 * e);
    sculpt.position.y = gemY - (1 - e) * 0.9;
    lineMat.opacity = 0.5 * e;
    rings.forEach((r) => { r.mat.opacity = r.base * e; });

    sculpt.rotation.set(s.rx, s.ry + (1 - e) * 2.2, 0);
    if (!reduced) {
      lean.rotation.x += (s.py * 0.1 - lean.rotation.x) * (1 - Math.exp(-4 * dt));
      lean.rotation.y += (s.px * 0.18 - lean.rotation.y) * (1 - Math.exp(-4 * dt));
      rings.forEach((r) => { r.spin.rotation.z += r.speed * dt; });
    }

    if (animating || s.dirty) {
      renderer.render(scene, camera);
      s.dirty = false;
    }
  }

  function setRunning() {
    const run = s.visible && !document.hidden;
    renderer.setAnimationLoop(run ? frame : null);
    if (run) last = performance.now();
  }
  const io = new IntersectionObserver((entries) => { s.visible = entries[0].isIntersecting; setRunning(); }, { threshold: 0 });
  io.observe(canvas);
  document.addEventListener('visibilitychange', setRunning);

  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); renderer.setAnimationLoop(null); onFail(new Error('webgl context lost')); });

  await nextTask();
  try { await renderer.compileAsync(scene, camera); } catch { /* fall back to compiling on the first frame */ }
  setRunning();
  return {
    destroy() {
      renderer.setAnimationLoop(null);
      io.disconnect(); ro.disconnect();
      renderer.dispose();
    },
  };
}
