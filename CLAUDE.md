# Smart Closet AI: project conventions

@AGENTS.md

Style assistant prototype (MBA project, UCEMA), final delivered version. Next.js App Router + TypeScript (strict) + Tailwind v4. No backend beyond route handlers, no database, no login. Paid API calls (Claude Haiku 5.5): AI cataloging / garment detection (`/api/catalog`) and AI outfit picking (`/api/recommend`). Rules build every candidate outfit; the AI always makes the final pick.

## Languages
- **User-facing text: Spanish (Río de la Plata), voseo** ("elegí", "agregá", "tenés", "probá otra"). Short, warm, no hype.
- **Everything else in English:** identifiers, file names, comments, commit messages.
- **All UI strings live in `src/copy/es-AR.ts`.** Never hardcode Spanish in components. Recommendation explanations are structured codes (`Reason`, `RuleViolation` in `src/types/outfit.ts`) formatted by `formatReason` / `formatViolation` in the copy file.

## Status labeling (graded by the course)
Working is the default and has **no badge** on screens. Use `StatusBadge` (`src/components/StatusBadge.tsx`) only for `comingSoon` → "Próximamente": a visible concept that does nothing (disabled or shows a toast). There is no "Simulado" state anymore.
- If AI is not configured or unreachable, show an error message (`copy.garmentForm.aiNote`, `copy.studio.error.*`) and keep the manual path working; never a badge.
- There is no sample wardrobe: users always load their own clothes. `src/lib/recommendation/testWardrobe.ts` is a test fixture only.
The `/about` page lists every capability, including the working ones, with its state.

When you add, change or promote a feature, update **both** its badge and the capability list in `copy.about.capabilities` (rendered at `/about`), plus the README tables.

## Structure
```
src/app/            routes (/, /wardrobe, /saved, /shopping, /about) and /api/weather, /api/geocode
src/components/     UI; studio/ and wardrobe/ hold screen-specific pieces
src/copy/es-AR.ts   all user-facing copy
src/lib/recommendation/  pure scoring rules, candidate pool, LlmRecommender (no React imports)
src/lib/avatar/     2D avatar: SVG geometry, garment layers and patterns, settings, last worn outfit
src/lib/weather/    Open-Meteo URL builders/parsers, client fetchers, useWeather hook, manual fallback
src/lib/storage/    localStorage store (memory fallback), IndexedDB photos (memory fallback)
src/lib/image/      client-side photo resize/compression
src/lib/catalog/    AI cataloging: output schema + normalization, JPEG checks, limits, client fetchers (pure, tested)
src/lib/server/     server-only helpers: upstream fetch/cache, daily quota (Upstash), Anthropic catalog call
src/lib/store/      persistent app state via useSyncExternalStore
src/types/          domain types
docs/decision-log.md  append an entry for every relevant technical decision
```

## Recommendation engine
- UI depends only on `OutfitRecommender` (`src/lib/recommendation/types.ts`), obtained via `getRecommender()` in `src/lib/recommendation/index.ts`.
- `LlmRecommender` is the only engine. It posts to `/api/recommend`: the server runs the rules once per occasion, keeps up to 3 varied candidates each (15 total; short ids, no garment ids, no photos), and Claude picks the occasion and up to 2 outfits. `applyAiPicks` keeps only valid candidate ids.
- There is no rules fallback: any AI failure returns a `RecommendationFailure` and the UI shows `copy.studio.error.*` and offers dressing the avatar by hand.
- Call `getRecommender().recommend` only after the UI confirmed AI is enabled and showed the notice of what is sent.
- Keep rules pure and deterministic (inject `now`). Add a test for every new rule or edge case.

## Commands
- `npm run dev`: local dev server.
- `npm test`: Vitest (recommendation, keyword detection, forecast parsing, image sizing).
- `npm run lint`, `npm run build`: both must pass before committing.

## Gotchas
- Next.js 16 with `cacheComponents: true`: read the docs in `node_modules/next/dist/docs/` before using caching APIs. Route handlers that read the request are dynamic; caching is done with an in-memory map + `Cache-Control: s-maxage`.
- The React lint rules forbid synchronous `setState` inside effects; derive state or set it from async callbacks.
- A `<fieldset>` with a horizontal scroller needs `min-w-0`, or it widens the page on phones.
- Open-Meteo free tier: non-commercial, rate-limited per IP, requires the CC BY 4.0 attribution link in the footer. Do not call it from the client directly.
- Env vars (all optional for the base app): `ANTHROPIC_API_KEY`, `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_*`), `CATALOG_DAILY_LIMIT`, `RECOMMEND_DAILY_LIMIT`. Never commit them; `.env*` is gitignored.
- AI cataloging must stay bounded: validate the image before any paid call, reserve the daily slot first, keep the prompt fixed (no user text reaches the model), and fail closed in production without Redis. Any new paid call needs the same treatment and a decision-log entry.
- Data leaving the device must be announced in the UI before it is sent and listed in `copy.about.privacy`.
