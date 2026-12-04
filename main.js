// Page behaviour: preloader, nav state, role cycler, project preview, craft panel, scroll reveals,
// the lazy 3D sculpture and the lazy FAQ assistant. No window scroll listeners:
// IntersectionObserver drives every scroll-based state and reveal, GSAP only plays the tweens.

window.__ok = true; // tells the inline fallback in index.html that this module loaded

const html = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- preloader: counts to 100, then the curtain lifts ---------- */
function preloader() {
  const pl = $('#preloader');
  if (!pl) return Promise.resolve();
  if (reduce || html.classList.contains('seen')) {
    pl.remove();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const num = $('#plNum');
    const bar = $('#plBar');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      num.textContent = '100';
      bar.style.transform = 'scaleX(1)';
      pl.classList.add('out');
      try { sessionStorage.setItem('seen', '1'); } catch { /* storage blocked */ }
      setTimeout(() => { pl.remove(); resolve(); }, 850);
    };
    const t0 = performance.now();
    const DURATION = 1300;
    const tick = (now) => {
      if (finished) return;
      const p = Math.min(1, (now - t0) / DURATION);
      const e = 1 - Math.pow(1 - p, 3);
      num.textContent = String(Math.round(e * 100)).padStart(3, '0');
      bar.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick); else finish();
    };
    requestAnimationFrame(tick);
    setTimeout(finish, 3500); // a background tab pauses rAF; never get stuck behind the curtain
  });
}

/* ---------- top-left role cycles with a blur swap ---------- */
function setupRole() {
  const el = $('#role');
  if (!el || reduce) return;
  const roles = el.dataset.roles.split('|');
  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    el.classList.add('swap');
    setTimeout(() => {
      i = (i + 1) % roles.length;
      el.textContent = roles[i];
      el.classList.remove('swap');
    }, 320);
  }, 3200);
}

/* ---------- nav tone (red over the hero and footer), active link, assistant label ---------- */
const ASK_LABELS = {
  top: 'Ask about my work',
  work: 'Which project fits you?',
  about: 'Why hire me?',
  services: 'What can I build?',
  craft: 'What is my stack?',
  contact: 'Say hello',
};

function setupNav(onSection) {
  const nav = $('#nav');
  const live = new Set();
  const watch = (el, rootMargin) => {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? live.add(en.target) : live.delete(en.target)));
      nav.classList.toggle('on-red', live.size > 0);
    }, { rootMargin }).observe(el);
  };
  // hero: red nav until about 45% of the first screen has scrolled away (watch the lower 45% of the viewport)
  watch($('.hero'), '-55% 0px 0px 0px');
  // footer: red nav once the footer reaches the top edge (watch a thin band under the nav)
  watch($('.contact'), '0px 0px -92% 0px');

  const links = $$('.links a');
  const active = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const key = en.target.dataset.sec;
      links.forEach((a) => a.classList.toggle('is-active', !!key && a.dataset.nav === key));
      onSection(en.target.id);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('[data-sec]').forEach((el) => active.observe(el));
}

/* ---------- project rows: a preview card follows the cursor (mouse and trackpad only) ---------- */
function setupPeek() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)').matches) return;
  const peek = $('#peek');
  const items = $$('[data-peek-for]', peek);
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false;
  const target = () => ({
    px: Math.min(tx + 28, window.innerWidth - peek.offsetWidth - 16),
    py: clamp(ty - peek.offsetHeight / 2, 90, window.innerHeight - peek.offsetHeight - 16),
  });
  const step = () => {
    const { px, py } = target();
    const lagX = px - x, lagY = py - y;
    x += lagX * 0.18;
    y += lagY * 0.18;
    // the card tilts in 3D toward the way it is being dragged (CSS only, so it works without WebGL)
    const ry = reduce ? 0 : clamp(lagX * 0.09, -16, 16);
    const rx = reduce ? 0 : clamp(-lagY * 0.09, -12, 12);
    peek.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    raf = on || Math.abs(px - x) > 0.5 || Math.abs(py - y) > 0.5 ? requestAnimationFrame(step) : 0;
  };
  $$('.project').forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      items.forEach((it) => it.classList.toggle('is-on', it.dataset.peekFor === row.dataset.peek));
      tx = e.clientX; ty = e.clientY;
      if (!on) { const t = target(); x = t.px; y = t.py; }
      on = true;
      peek.classList.add('on');
      if (!raf) raf = requestAnimationFrame(step);
    });
    row.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
    row.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
  });
}

/* ---------- craft: pick a technology, the feature panel follows ---------- */
function setupCraft() {
  const techs = $$('.tech');
  if (!techs.length) return;
  const groups = ['Frontend', 'Backend', 'Data & AI', 'Tooling'];
  const feature = $('#feature');
  $('#techCount').textContent = String(techs.length);
  const select = (btn) => {
    techs.forEach((t) => { t.classList.toggle('is-on', t === btn); t.setAttribute('aria-pressed', String(t === btn)); });
    const g = Number(btn.dataset.g);
    $('#fName').textContent = btn.textContent;
    $('#fDesc').textContent = btn.dataset.desc;
    $('#fGroup').textContent = groups[g];
    $('#fNum').textContent = String(g + 1).padStart(2, '0');
    feature.classList.remove('swap');
    void feature.offsetWidth; // restart the CSS animation
    feature.classList.add('swap');
    // the 3D constellation (pieces.js) turns to this technology
    feature.dispatchEvent(new CustomEvent('techselect', { detail: { index: techs.indexOf(btn) } }));
  };
  // ...and tapping a node in the constellation picks that technology here
  feature.addEventListener('techpick', (e) => { const t = techs[e.detail.index]; if (t) select(t); });
  techs.forEach((t) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('focus', () => select(t));
    t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') select(t); });
  });
  select(techs[0]);
  feature.classList.remove('swap'); // no animation on first paint
}

/* ---------- back to top ---------- */
function setupTop() {
  $('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
}

/* ---------- assistant: panel is static HTML; the FAQ logic loads on first use ---------- */
function setupAsk() {
  const ask = $('#ask');
  const btn = $('#askBtn');
  const panel = $('#askPanel');
  const label = $('#askLabel');
  let ready = null;
  const load = () => (ready ||= import('./assistant.js').then((m) => m.initAssistant()));

  const open = async () => {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    ask.classList.remove('show-label');
    try { await load(); } catch (err) { console.warn('Assistant failed to load:', err); }
    $('#askInput').focus();
  };
  const close = () => {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.focus();
  };
  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  btn.addEventListener('pointerenter', () => { load().catch(() => {}); }, { once: true });
  $('#askClose').addEventListener('click', close);
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  let timer = 0;
  return (sectionId) => {
    if (!panel.hidden || !ASK_LABELS[sectionId]) return;
    label.textContent = ASK_LABELS[sectionId];
    ask.classList.add('show-label');
    clearTimeout(timer);
    timer = setTimeout(() => ask.classList.remove('show-label'), 4200);
  };
}

/* ---------- motion (GSAP) ---------- */
function setupMotion() {
  const { gsap } = window;
  if (reduce) return;

  // hero entrance
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.fromTo('#nav', { yPercent: -100 }, { yPercent: 0, duration: 0.9, clearProps: 'transform' }, 0)
    .fromTo('.hero .watermark', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1.5 }, 0)
    .fromTo('[data-hero]', { y: 44, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12, clearProps: 'transform' }, 0.15);

  // Scroll reveals. One IntersectionObserver instead of ~40 scroll triggers: it never reads layout,
  // never needs a refresh after fonts or images load, and hands over everything that crossed the line
  // in the same frame, so the stagger still reads as a batch.
  const headings = new Map($$('.t1, .t2').map((h) => [h, $$('.ln > span', h)]));
  const reveal = new IntersectionObserver((entries) => {
    const fades = [];
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      reveal.unobserve(en.target);
      const lines = headings.get(en.target);
      if (lines) {
        // giant headings: each line slides up out of its mask
        gsap.fromTo(lines, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: 'power4.out', stagger: 0.1 });
      } else {
        fades.push(en.target);
      }
    });
    if (fades.length) {
      gsap.fromTo(fades, { y: 32, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'transform' });
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  headings.forEach((_, h) => reveal.observe(h));
  $$('[data-reveal]').forEach((el) => reveal.observe(el));
}

/* ---------- 3D sculpture (lazy) ---------- */
// Software-rendered WebGL (no GPU, blocklisted driver, hardware acceleration switched off, and the
// machines that run automated page-speed tests) is far too slow for a live scene: it would stall the
// page. Browsers report that case through failIfMajorPerformanceCaveat, and some (Chromium run with
// SwiftShader allowed) only reveal it in the renderer name, so we check both and show the static poster
// of the same scene instead. Add ?3d=on to the URL to force the live scene anyway.
const SOFTWARE_GL = /swiftshader|llvmpipe|softpipe|software|basic render/i;
function hasHardwareGL() {
  if (new URLSearchParams(location.search).get('3d') === 'on') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return !SOFTWARE_GL.test(name);
  } catch { return false; }
}

async function setupCore(liveOK) {
  const canvas = $('#core');
  const poster = $('.poster');
  const hint = $('#hint');
  const showPoster = () => {
    if (poster) { poster.loading = 'eager'; poster.hidden = false; }
    canvas.style.display = 'none';
    hint.classList.add('gone');
  };
  if (poster) poster.addEventListener('error', () => poster.remove());
  if (!(await liveOK)) { showPoster(); return; }
  try {
    const { initCore } = await import('./core.js');
    const api = await initCore(canvas, {
      reduced: reduce,
      onInteract: () => hint.classList.add('gone'),
      onFail: showPoster,
    });
    if (api) canvas.classList.add('ready');
  } catch (err) {
    console.warn('3D sculpture unavailable:', err);
    showPoster();
  }
}

/* ---------- extra 3D pieces (lazy): service objects, technology constellation, footer knot ---------- */
// pieces.js is only fetched once one of their sections is within ~700px of the viewport, and never on
// software-rendered WebGL (same check as the hero), where the page keeps its original circles and numbers.
function setupPieces(liveOK) {
  const canvases = $$('canvas.piece');
  if (!canvases.length) return;
  let started = false;
  const watcher = new IntersectionObserver(async (entries) => {
    if (started || !entries.some((en) => en.isIntersecting)) return;
    started = true;
    watcher.disconnect();
    if (!(await liveOK)) return;
    try {
      const { initPieces } = await import('./pieces.js');
      await initPieces(canvases, { reduced: reduce });
    } catch (err) {
      console.warn('3D pieces unavailable:', err);
    }
  }, { rootMargin: '700px 0px' });
  // the canvases are display:none until they are ready, so watch the elements that hold them
  new Set(canvases.map((c) => c.parentElement)).forEach((el) => watcher.observe(el));
}

/* ---------- boot ---------- */
const onSection = setupAsk();
setupNav(onSection);
setupRole();
setupPeek();
setupCraft();
setupTop();

const startMotion = () => {
  if (window.gsap) {
    try { setupMotion(); } catch (err) { console.warn(err); html.classList.remove('js'); }
  } else {
    html.classList.remove('js'); // libraries blocked: show everything, no animation
  }
};

const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));

// decide early (while the preloader plays) whether the live scene is worth loading
const liveOK = new Promise((resolve) => idle(() => resolve(hasHardwareGL())));

preloader().then(() => {
  html.classList.add('ready');
  // let the browser paint the revealed page before GSAP does its setup work
  requestAnimationFrame(() => setTimeout(startMotion, 0));
  idle(() => setupCore(liveOK));
  idle(() => setupPieces(liveOK));
});
