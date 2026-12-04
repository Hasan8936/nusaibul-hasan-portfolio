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
- `pieces.js` - the extra 3D pieces: four service objects (Services cards), a 19-node technology
  constellation (Craft panel) and a chrome knot (footer). They share ONE WebGL renderer that draws off-screen
  and copies each frame into the piece's own 2D canvas, so the page uses two WebGL contexts in total (hero +
  this) and a piece costs nothing while it is off screen. Loaded only when one of those sections is within
  about 700px of the viewport. To add or change a piece, edit its `build...` function and the `SPECS` table,
  then add a `<canvas class="piece" data-piece="name" aria-hidden="true">` where it should appear.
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
- The extra pieces follow the same rules as the hero: none are loaded on software-rendered WebGL (the Services
  cards then keep their numbered circles and Craft and the footer show nothing extra; `?3d=on` forces them),
  `prefers-reduced-motion` gets one still frame of each, idle pieces draw at 30 to 45 frames a second, and they
  are hidden from screen readers (the technology buttons remain the way to pick one by keyboard).
- The constellation talks to the technology list through two DOM events on `#feature`: `techselect`
  (the list picked something, so turn to that node) and `techpick` (a node was tapped, so pick it in the list).
- The project preview card that follows the cursor tilts in 3D (CSS only) as it moves. It only runs on mouse and trackpad devices wider than 900px.
  On phones each project shows its screenshot inline instead.
- The previous dark, slide-style version of this site is kept in the sibling `portfolio-dark/` folder.
