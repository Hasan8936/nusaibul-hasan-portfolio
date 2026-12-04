# Nusaibul Hasan - portfolio

Static site. No build step, no dependencies to install. Red hero with a draggable 3D sculpture,
then a cream editorial page: Selected Work, About, Services, Craft and a closing Let's Talk footer.

## Files
- `index.html` - all content lives here. Edit text directly. Each project is one `<article class="project">`,
  each service one `<article class="card">`, each technology one `<button class="tech" data-desc="...">`.
- `style.css` - design tokens at the top (`:root`), then one block per section.
- `main.js` - preloader, nav state, rotating role, project preview, craft panel, scroll reveals
  (IntersectionObserver decides when, GSAP plays the tween), lazy 3D.
- `core.js` - the 3D sculpture in the hero (three.js). Loaded after first paint.
- `assistant.js` - the "Ask about my work" panel. A keyword FAQ with hand-written answers, not an AI model.
  To add a topic, add an entry to `KB` at the top of the file.
- `vendor/` - three.js and GSAP (pinned versions, committed so there is no CDN dependency).
- `fonts/` - Geist and Geist Mono (self-hosted). The serif accents use the system serif stack.
- `assets/` - `photo.webp` (replace this one file to change your photo), `Nusaibul_Hasan_Resume.pdf`
  (public once deployed, and it contains a phone number), project screenshots, and `core-poster.webp`
  (shown only if WebGL is unavailable).

## Run locally
```
python -m http.server 5173
```
Then open http://127.0.0.1:5173/ (ES modules need http, not file://).

## Deploy
Import the folder into Vercel as a static site (framework preset: Other, no build command, output directory: `.`).

## Notes
- The preloader plays once per browser tab session. It is skipped for `prefers-reduced-motion`.
- `prefers-reduced-motion` turns off every animation, the preloader and the spinning; the page shows its final state.
- If GSAP or the 3D module fails to load, everything stays visible and the poster image replaces the canvas.
- Software-rendered WebGL (no GPU, hardware acceleration switched off, and most automated page-speed test
  runners) is detected in `main.js` and gets the static poster instead of the live scene, because a live scene
  there blocks the page for seconds. Add `?3d=on` to the URL to force the live scene anyway.
- Measured locally with Lighthouse on that software-rendered setup (poster mode): performance 81 to 82,
  accessibility 100, best practices 100, SEO 100. Forcing the live scene there raises total blocking time to
  1.4 s (desktop) and 4.2 s (mobile), which a real GPU does not reproduce.
- The project preview card that follows the cursor only runs on mouse and trackpad devices wider than 900px.
  On phones each project shows its screenshot inline instead.
- The previous dark, slide-style version of this site is kept in the sibling `portfolio-dark/` folder.
