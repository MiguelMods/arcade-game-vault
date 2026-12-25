# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

<!-- @ClaudeCode: touch here (file created via /init) -->

@AGENTS.md

## Commands

```bash
npm run dev      # dev server at http://localhost:3000
npm run build    # production build
npm run start    # serve the production build
npm run lint     # ESLint (flat config, core-web-vitals + typescript)
npx eslint app   # lint only the real app

# Type-check; typegen first, because route types such as LayoutProps are generated
npx --no-install next typegen && npx --no-install tsc --noEmit
```

`npm run lint` currently fails with errors that all come from `.resources/templates/*.jsx` (prototype files relying on browser globals), not from the app.

No test runner is configured. Run commands from the repo root: `next typegen` writes a `.next/` folder into whatever directory it runs in.

## Architecture

Next.js 16 App Router, React 19, TypeScript (strict) and Tailwind CSS 4. The app code is still the unmodified `create-next-app` template: a single route (`app/page.tsx`) under the root layout. There is no `src/` directory; `@/*` maps to the repo root.

### Product spec and prototype

Arcade Vault is a retro arcade game portal. Two sources define what to build:

- `README.md` is the product spec (screens, visual direction, interactions), not setup docs. All UI text must be in Spanish.
- `.resources/templates/` is a reference prototype: React 18 UMD + in-browser Babel, loaded by `Arcade Vault.html`. The app does not import it. Files share code through `window.*` globals and script order, so port them to modules rather than copying them.

How the prototype fits together:

- `app.jsx` holds the shell: a `route` object (`{ name, id }`) serialized in `location.hash`, passed down with a `navigate` prop. Screens: `biblioteca`, `detalle`, `player`, `auth`, `salon`. Player and detail take a game `id`.
- `data.jsx` holds the mock data: `GAMES`, `CATS`, and `seededScores()`, which generates deterministic fake leaderboards.
- `styles.css` holds the theme: neon palette and font variables in `:root`, the background layers (`.av-bg`, `.av-noise`), and pure-CSS cover art. A game's `cover` field is the class name of its art (e.g. `cover-bricks`).
- State lives in `localStorage`: `av_user` (session) and `av_scores` (saved scores). Leaderboards never read `av_scores`.
- Login is fake (any input is accepted), and `reproductor.jsx` runs no real game: the score rises on a timer. The spec calls for a sandboxed iframe or canvas that loads external HTML games.

### Rendering and caching (`next.config.ts`)

`cacheComponents` and `partialPrefetching` are both enabled, which changes the usual App Router defaults:

- Data fetching is dynamic by default. Opt into caching with the `use cache` directive, plus `cacheLife` / `cacheTag`.
- Routes prerender a static shell and stream dynamic content into it.
- The `runtime` route segment config is not supported; do not export it.
- Client navigation hides recent routes with React `<Activity>` instead of unmounting them. Component state survives navigation, while effects are cleaned up and re-created.
- Links prefetch only a per-route App Shell. Content that depends on `params` / `searchParams` resolves after navigation unless the link sets `prefetch={true}`.
- `partialPrefetching` requires `cacheComponents`; disabling only the latter makes `dev` and `build` throw.

Relevant docs, under `node_modules/next/dist/docs/app/`: `getting-started/caching.md`, `guides/preserving-ui-state.md`, `guides/optimizing-prefetching.md`.

### Styling

Tailwind 4 runs through the `@tailwindcss/turbopack` loader declared in `next.config.ts`, not PostCSS. There is no `tailwind.config.*`: theme tokens live in `app/globals.css` under `@theme inline`, backed by CSS variables that switch with `prefers-color-scheme`. The Geist fonts are exposed as CSS variables in `app/layout.tsx` and mapped to `font-sans` / `font-mono` in that same `@theme` block.
