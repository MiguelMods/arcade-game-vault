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

# Type-check; typegen first, because route types such as LayoutProps are generated
npx --no-install next typegen && npx --no-install tsc --noEmit
```

No test runner is configured. Run commands from the repo root: `next typegen` writes a `.next/` folder into whatever directory it runs in.

## Architecture

Next.js 16 App Router, React 19, TypeScript (strict) and Tailwind CSS 4. The app is still the unmodified `create-next-app` template: a single route (`app/page.tsx`) under the root layout. There is no `src/` directory; `@/*` maps to the repo root.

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
