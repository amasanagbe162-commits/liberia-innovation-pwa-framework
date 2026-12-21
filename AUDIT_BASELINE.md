# Audit baseline (Stage 0), 2026-12-21

No runtime code, manifests or dependencies were changed.

## Verified facts

**Provenance.** At extraction, the source matched upstream `serwist/serwist` at `e38875b` (2026-11-24); only the handoff documents and README differed.

**Environment.** Linux, Node 22.24.0 (`.nvmrc`: 22.11.0), pnpm 12.9.0.

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Passed |
| `pnpm build` | 25/25 tasks passed |
| `pnpm typecheck` | 24/24 passed |
| `pnpm lint` | 24/24 passed (infos only) |
| `pnpm code-check` | **Failed**: 5 `noSvgWithoutTitle` errors on test/example SVGs; Biome schema version mismatch (2.4.13 vs 2.5.15) |
| `pnpm test --continue` | 15/15 tasks passed; 23 tests reported |
| `pnpm audit` | 72 advisories (5 critical, 29 high) |
| `pnpm audit --prod` | 22 (3 critical, 2 high), including paths through `next` in an example and `vite` under the Nuxt package |

## Architecture

```
page:  next / turbopack React provider -> window -> messages to worker
sw:    app sw.ts -> serwist (core) + next/turbopack defaultCache
build: webpack-plugin | turbopack route | cli | vite -> build -> precache manifest
```

## Packages (all 9.6.0)

- `core` (`serwist`): service-worker runtime, routing, strategies, precaching.
- `window`: registration and lifecycle in the page.
- `next`, `turbo`, `webpack-plugin`, `vite`, `nuxt`, `svelte`: integrations.
- `build`, `cli`: manifest injection and command line.
- `streams`, `recipes`, `utils`: helpers.
- `$legacy/*` (12): compatibility packages.

## Compatibility

| Item | Declared | Exercised here |
|---|---|---|
| Next.js | >=14 | 16.3.8 only (latest is 16.5.3) |
| React | >=18 | 19.3.0 in examples |
| Node | >=18 (CLI: ^20.19 or >=21.7) | 22.24.0 |

Next 14 and 15, real browsers and real devices are untested.

**Security note.** Next.js 16.3.8, used by the examples and tests, has critical and high advisories (fixed in 16.4.1) and moderate ones (fixed in 16.4.5). Upgrade to at least 16.4.5.

## Licences

Root MIT `LICENSE` is intact. `vite` and `nuxt` have their own `LICENSE` files. The `nuxt` manifest has no `license` field. A dependency licence report and SBOM are still to be done.

## Risks in current defaults (from reading the code; not yet reproduced)

1. `defaultCache` stores same-origin `GET /api/*` (except `/api/auth/*`), HTML and RSC responses for up to 24 hours, and cross-origin GETs for 1 hour. Signed-in users' data (including from services such as Supabase) can stay on the device after logout.
2. `reloadOnOnline` defaults to `true`, reloading the page when the connection returns. Unsaved form input can be lost.
3. `cacheOnNavigation` patches `history.pushState` and `replaceState`.

## Platform limits (secondary sources; re-check against MDN and WebKit)

iOS Safari has no install prompt and no Background Sync or Background Fetch. Web push works only for Home Screen apps (16.4+). A PWA can be app-like, but not a native app.

## Top 10 opportunities

| # | Work | User value | Risk | Effort |
|---|---|---|---|---|
| 1 | Privacy-safe cache preset (opt-in first) and logout cleanup | High | Medium | Medium |
| 2 | Safe update prompt; opt-in instead of surprise reload | High | Medium | Small |
| 3 | Install helper with iOS instructions | High | Low | Small |
| 4 | Manifest helpers and `doctor` checks | High | Low | Medium |
| 5 | App shell: safe areas, standalone detection, bottom navigation | High | Low | Medium |
| 6 | Offline fallback and connection status | High | Low | Small |
| 7 | Queued actions with foreground retry | High | High | Large |
| 8 | Push helpers | Medium | Medium | Medium |
| 9 | Next 14/15/16 and real-browser test matrix | High | Low | Large |
| 10 | Dependency updates and green `code-check` | Medium | Low | Small |

Recommended order: 10, 1, 2, 3, 5, 6, 4, 9, 7, 8.
