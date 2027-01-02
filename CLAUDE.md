# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

<!-- @ClaudeCode: touch here (file created via /init) -->

@AGENTS.md

## Commands

```bash
# Type-check; typegen first, because route types such as LayoutProps are generated
npx --no-install next typegen && npx --no-install tsc --noEmit

# Supabase. CLI 3 works on a local stack by default, so always pass --remote
npx supabase migration new <name>
npx supabase db push --remote --dry-run   # review, then ask the user before the real push
npx supabase db push --remote
npx supabase migration list --remote

# After each migration. Run it from Git Bash: PowerShell may add a BOM
npx supabase gen types typescript --remote --schema public > lib/supabase/database.types.ts
```

The `--remote` commands need `npx supabase login` and `npx supabase link --project-ref <ref>` once per machine; the user runs both.

No test runner is configured. Run commands from the repo root: `next typegen` writes a `.next/` folder into whatever directory it runs in.

## Architecture

<!-- Claude Touch This: refreshed after SPEC 01 -->
Every screen of both prototypes is ported, visuals only (`specs/01-mvp-pantallas-visuales.md`, and `specs/02-inicio-y-acerca-de.md` for the landing and about pages). SPEC 02 wins where they differ: the library is no longer at `/`. The contact form is the exception to "visuals only": it sends real email (`specs/03-envio-de-contacto-con-resend.md`, which wins over SPEC 02 on that form). Only ROCAS is playable (`specs/04-rocas-jugable.md`, which wins over SPEC 01 on its player). The other seven games are simulated: their score goes up on a timer. Accounts and ROCAS scores are real (`specs/06-login-y-roles.md`, which wins over SPEC 01 on access and saving, and over SPEC 04 on the end modal).

- `app/` holds thin routes: `/` (landing), `/biblioteca`, `/juego/[id]`, `/juego/[id]/jugar`, `/acceso`, `/salon`, `/acerca`, plus a themed `not-found.tsx`. Screens live in `components/`, except the detail and about screens, which are Server Components inside their routes. "Back" links go to `/biblioteca`, not `/`.
- `/acceso?modo=registro` opens the sign up tab. With a session, `/acceso` shows the account card instead of the form.
- `lib/games.ts`, `lib/scores.ts` and `lib/activity.ts` (landing activity) hold the mock data: every leaderboard is still simulated, except the player's own best score in `/salon`. Nothing uses `localStorage`.
- `lib/session.ts` holds the session: `useSession()` returns `loading`, `guest` or `signedIn`, plus `signUp`, `signIn` and `signOut` (this browser only). Without the Supabase variables everyone is a guest. `lib/auth.ts` has the field rules and the Spanish error texts.
- `lib/playerScores.ts` saves and reads the scores of the signed in player. Only ROCAS saves: the `scores` table rejects any other game. Scores can be faked through the API, so solve that before making real global leaderboards.
- `lib/rocas.ts` is the ROCAS engine: rules and canvas drawing in an 800×600 space, with no React, `window`, `document` or `localStorage`. `components/RocasGame.tsx` runs it: frame loop, keyboard, focus and touch buttons. A new match is a new `key`.
- `components/GamePlayer.tsx` serves all eight games and checks `game.id === "rocas"` for the real one. It owns the phase (`ready`, `playing`, `paused`, `over`); only ROCAS starts in `ready` and pauses by itself when the window loses focus.
- Library and hall of fame keep their state on navigation on purpose. The player, the auth form and the contact form reset theirs in a `useLayoutEffect` cleanup, because hidden routes are not unmounted.
- The contact form emails the team through Resend and stores nothing. `components/ContactForm.tsx` calls the Server Action in `app/acerca/actions.ts`; both validate with `lib/contact.ts`. The hidden `website` field is a honeypot: when filled, the action answers `ok: true` without sending.
- That action needs two server-only variables in `.env.local` (names in `.env.example`): `RESEND_API_KEY` and `CONTACT_TO_EMAIL`. Without them the build passes and the form shows its send error. The test sender only delivers to the owner of the Resend account.
- Supabase is connected (`specs/05-conexion-con-supabase.md`). Accounts and scores use the browser client; the server one is only used by `GET /api/salud`: 200 `{"ok":true}`, or 503 `{"ok":false}` with the reason only in the server log, prefixed `[supabase]`.
- `lib/supabase/server.ts` and `lib/supabase/client.ts` each export `createClient()`, for the server (async) and the browser. Create the server one on every request, never at module level. `database.types.ts` is generated; do not edit it.
- Both clients need `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. They are public on purpose and fixed at build time. Never use a secret key. Without them the build passes and `/api/salud` answers 503.
- `components/Reveal.tsx` shows a block on scroll. Its hiding rule in `app/globals.css` only applies with JavaScript on and without reduced motion.
- Read `params` and `searchParams` inside `<Suspense>`, even with `generateStaticParams`; otherwise `next dev` logs an error.

### Accounts and roles

- Roles are `player` and `admin`, in `profiles.role`. Every new account is a `player`, and the app cannot change a role. The only difference today is the ADMIN badge. Permissions live in the database (RLS and grants), not in the UI.
- A trigger on `auth.users` creates the profile from the `player_name` sent at sign up. Create accounts only from `/acceso`: one created in the dashboard fails, because it has no `player_name`.
- In the Supabase dashboard, **Confirm email** must be off and passwords need at least 8 characters with a lowercase letter, an uppercase letter, a digit and a symbol. `lib/auth.ts` repeats that rule: change both together. There is no email confirmation because there is no domain to send from yet; turn it on before opening the app to the public, and build its screens again.
- There is no `proxy.ts`: no server screen reads the session, and the browser client refreshes it. Add it with the first server page that needs a session.

### Database rules

- Change the database only with migrations in `supabase/migrations/`, never from the dashboard or through MCP (the server in `.mcp.json` is read only). This wins over the `supabase` skill, which suggests `execute_sql`. Never edit an applied migration; add a new one.
- Only exception: the user makes an admin by hand in the SQL Editor, since it changes data and the name must not end up in git: `update public.profiles set role = 'admin' where player_name = '<NAME>';`
- Every new table enables RLS and sets its explicit `grant` in the same migration. The publishable key is visible, so a table without RLS may be open to everyone.
- SQL names use `snake_case`; TypeScript stays in camelCase and PascalCase. <!-- Claude Touch This -->

### Product spec and prototype

<!-- Claude Touch This: prototype removed from the repo after the port -->
`README.md` is the product spec (screens, visual direction, interactions), not setup docs. All UI text must be in Spanish. It still asks for things no spec covers yet, such as a sandboxed iframe or canvas that loads external HTML games.

The landing and about prototype is in `.resources/home-about/`; never import from it. The original prototype was deleted after the port. It is archived in the `template-resources` branch, under `.resources/templates/`; read a file with `git show origin/template-resources:.resources/templates/app.jsx` (in Git Bash, prefix it with `MSYS_NO_PATHCONV=1`). Where it differs from `README.md`, SPEC 01 follows the prototype.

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

Tailwind 4 runs through the `@tailwindcss/turbopack` loader declared in `next.config.ts`, not PostCSS. There is no `tailwind.config.*`: theme tokens live in `app/globals.css` under `@theme inline`, backed by the neon palette in `:root` (dark only). Preflight is deliberately not imported: its reset would change the prototype's headings and margins. Prototype rules sit in `@layer components` so utilities can override them. Fonts load in `app/layout.tsx` and map to `font-pixel` / `font-mono`.

Do not name keyframes `spin`, `ping`, `pulse` or `bounce`: Tailwind's own win over them. Several prototype styles overflow at 375 px, so check that width on every screen. The navbar is tight too: check it at 841 px, with and without a session. <!-- Claude Touch This -->
