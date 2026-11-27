# Personal Website

This is my personal website, where I showcase my projects, skills, and goals. Feel free to use my site as a template to create your own. Just substitute in your name, skills, goals, and deploy it online!

The project is built with Svelte, SvelteKit, Skeleton UI, hosted on Railway, and deployed on Vercel.

You can visit the live site [here](https://jacksims.dev/)!

---
### How to Build It Yourself

Use Node.js 26.x (recorded in `.nvmrc` and `package.json`) before installing dependencies. The repository uses `engine-strict`, so `npm install` with older Node versions will fail.

1. **Clone the Repository**  
   `git clone https://github.com/simsjack30/PersonalSite.git`

2. **Install Dependencies**  
   Navigate into the project directory and run:  
   `npm install`

3. **Run the Development Server**  
   Start the development server with:  
   `npm run dev`

---
### Vercel deployment

The project uses `@sveltejs/adapter-vercel` 6.x, which supports the existing SvelteKit 2 application and Node.js 26. `package.json` selects Node 26.x for Vercel builds, and `svelte.config.js` selects `nodejs26.x` for the generated server function.

After pushing these changes, create a new Vercel deployment. In **Project Settings → Build and Deployment → Node.js Version**, select **26.x** as well. The package engine setting takes precedence, and already-running deployments keep their original runtime until redeployed. Use the existing `bun.lockb` lockfile when installing dependencies.

### Gallery maintenance

Project content and column order live in `src/lib/projects.json`. The original screenshots remain in `static/`; the gallery serves generated WebP assets from `static/projects/`.

After adding or replacing a screenshot, run `npm run optimize:images`. This generates 384px and 768px color images plus precomputed grayscale previews. It uses the existing Playwright dev dependency and requires Playwright's Chromium or an installed Google Chrome. Generated assets are checked in, so production builds do not need a browser.

The gallery uses CSS viewport sizing, 500ms tile expansion and zoom, and a 200ms offset before its row and column tracks move. Tile frames stay mounted so navigation can animate continuously; nearby image content fades in and out as it enters or leaves the rendered range. Preview color and clarity decrease smoothly with distance from the selected tile, blending into blank ghosts three tiles away. Color and grayscale thumbnails crossfade with opacity; keep grayscale in the generated previews rather than live image filters. Image fades wait for decoding, and columns stay paintable throughout horizontal slides. The edge arrows and SVG bevels share a delayed fade; detail controls stay mounted and crossfade between modes to avoid flashing during touch interaction. Browser scrolling and pinch zoom remain enabled, and reduced-motion preferences disable gallery animation.

Run `npm run check`, `npm run build`, and `npm run test:integration` to verify changes. The browser tests cover phone, tablet, desktop, landscape, rotation, all projects, and interaction while images are still loading. Set the `PLAYWRIGHT_CHANNEL` environment variable to `chrome` to test with installed Chrome; otherwise the tests use Playwright's Chromium.

Check out my other projects on [GitHub](https://github.com/simsjack30?tab=repositories)
