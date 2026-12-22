# Privacy-safe caching and user-controlled updates

Both features are opt-in. `defaultCache` and existing defaults are unchanged. They ship in this repository's source and are not yet published to npm.

## Privacy-safe caching

```ts
// app/sw.ts
import { clearRuntimeCaches, createPrivacyCache } from "@serwist/next/worker"; // or "@serwist/turbopack/worker"

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: false,
  runtimeCaching: createPrivacyCache({ publicPaths: ["/~offline"] }),
});

// Remove anything an earlier caching setup may have stored.
self.addEventListener("activate", (event) => {
  event.waitUntil(clearRuntimeCaches((name) => name.startsWith("privacy-")));
});

serwist.addEventListeners();
```

Only `/_next/static/` and the `publicPaths` you list are cached at runtime. Pages, RSC payloads, APIs and all cross-origin requests go to the network. So pages are **not** available offline unless precached or listed.

You are still responsible for these:

- **Turn off `cacheOnNavigation` with `@serwist/next`** (`next.config`). It writes pages to Cache Storage directly, bypassing these rules.
- **Turn off `cacheOnNavigation` on `SerwistProvider` as well** (`@serwist/turbopack`). With this preset it only repeats every page request.
- With a `basePath`, pass `immutablePaths: ["/<basePath>/_next/static/"]`, or build files will not be cached.
- List a path in `publicPaths` only if every visitor gets the same response. Responses sent with `Cache-Control: private` or `no-store`, or a `Vary` of `Cookie`, `Authorization` or `*`, are never stored.
- Precached entries (`public/`, `additionalPrecacheEntries`) are stored regardless. Do not put private content there.
- Do not add other `runtimeCaching` rules before the preset that match private data.
- The browser's HTTP cache is separate. Send `Cache-Control: no-store` for private responses.

## Logout

```ts
import { clearRuntimeCaches } from "@serwist/next/react"; // or "@serwist/turbopack/react"

await supabase.auth.signOut();
await clearRuntimeCaches();
location.assign("/login"); // a full load also drops in-memory state
```

It deletes all non-precache caches on the origin, including ones your own code created (use the `keep` argument). It does not clear IndexedDB (including background sync queues), localStorage or cookies.

## User-controlled updates

1. Set `skipWaiting: false` in the worker.
2. Set `reloadOnOnline: false` in `next.config` (`@serwist/next`), or `reloadOnOnline={false}` on `SerwistProvider`.
3. Render a notice:

```tsx
"use client";
import { useServiceWorkerUpdate } from "@serwist/next/react"; // or "@serwist/turbopack/react"

export function UpdateBanner() {
  const { updateAvailable, reloadRequired, applyUpdate } = useServiceWorkerUpdate();
  if (!updateAvailable && !reloadRequired) return null;
  return <button type="button" onClick={applyUpdate}>Save your work, then refresh</button>;
}
```

Only the tab where the user clicks reloads. Other tabs get `reloadRequired`. Those older tabs may fail to load a lazy chunk after the new worker takes over, so show the notice prominently. Outside React, use `createUpdateManager` from `@serwist/window`.
