# Technical research notes

Research checked for this handoff on 2026-12-21. Claude must re-check official documentation and browser compatibility before implementing or making support claims.

## Upstream baseline

- Upstream repository: https://github.com/serwist/serwist
- Upstream documentation: https://serwist.pages.dev/
- Next.js integration guide: https://serwist.pages.dev/docs/next/getting-started
- Next.js configurator mode: https://serwist.pages.dev/docs/next/config
- Current upstream source at time of this handoff describes Serwist as a JavaScript library collection for PWAs and identifies its upstream origins. Keep that provenance visible.
- The repository includes multiple packages and integrations, not only Next.js. Preserve the existing scope unless a deliberate, tested product decision is made later.

## Web platform facts and constraints

- A PWA is still a web application. A web app manifest supplies install-related metadata such as app name and icons; a service worker is commonly used for offline behaviour but is not itself the entire PWA.
- Service workers run separately from the page and can intercept network requests and use Cache Storage. Browsers can stop and restart service workers; they are event-driven and must not be treated as always-running background processes.
- Background Sync is not supported consistently across all major browsers. Treat it as progressive enhancement with a visible fallback and never promise guaranteed delivery while the app is closed.
- Push notifications require secure contexts and permission; implementation and user experience vary by browser and operating system.
- Do not disable browser zoom globally. If the product offers an app-like interaction mode, preserve accessibility and allow user scaling; avoid restrictive viewport settings that prevent zoom.
- Offline caching must be explicit and safe. Do not cache authenticated/private API responses by default, and define cache expiry, invalidation, storage limits, and logout cleanup.

## Sources to re-check

- Serwist repository: https://github.com/serwist/serwist
- Serwist Next.js getting started: https://serwist.pages.dev/docs/next/getting-started
- Serwist Next.js configurator mode: https://serwist.pages.dev/docs/next/config
- MDN PWA overview: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/What_is_a_progressive_web_app
- MDN offline and background operation: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation
- MDN Background Synchronization API support: https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API
- Open Source Initiative MIT licence: https://opensource.org/license/mit/
- Open Source Initiative open-source FAQ (copyright and licence notices): https://opensource.org/faq

## Engineering implications

The framework should expose optional modules and safe defaults, not force every website into one UI. App-like navigation, install prompts, offline fallbacks, connection awareness, update prompts, and accessibility helpers should be opt-in or configurable. Core service-worker functionality should remain independent from UI components. Any feature that relies on browser APIs must feature-detect support and document limitations.
