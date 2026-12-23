# Install helper

Opt-in. It has no UI of its own and never prompts on its own. Not yet published to npm.

```tsx
"use client";
import { useInstallPrompt } from "@serwist/next/react"; // or "@serwist/turbopack/react"

export function InstallButton() {
  const { status, inAppBrowser, promptInstall } = useInstallPrompt();

  if (status === "installed") return null;
  if (inAppBrowser) return <p>Open this page in your phone's browser to install it.</p>;
  if (status === "ios") return <p>Tap Share, then "Add to Home Screen".</p>;
  if (status !== "prompt") return null;
  return <button type="button" onClick={() => void promptInstall()}>Install app</button>;
}
```

Outside React, use `createInstallManager` from `@serwist/window`.

| `status` | Meaning |
|---|---|
| `unknown` | Server render; render nothing. |
| `installed` | Running as an installed app, or installed during this visit. |
| `prompt` | The browser allows your button to open its install dialog. |
| `ios` | iPhone or iPad. Show instructions. |
| `unavailable` | Nothing to offer from the page. The browser menu may still allow installing. |

`promptInstall()` must be called from a click. It resolves to `accepted`, `dismissed` or `unavailable`. Each browser event works once. A call without a click resolves to `unavailable` and keeps the event.

## Catching an early event

The browser can fire `beforeinstallprompt` before your component loads. To keep it, add this to the root layout (Pages Router: inside `<Head>` in `pages/_document`). It also hides the browser's own install banner, so add it only if you show a button. A strict Content Security Policy needs a nonce or hash for it.

```tsx
<script
  dangerouslySetInnerHTML={{
    __html: 'addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__serwistInstallEvent=e})',
  }}
/>
```

## Limits

- You still need a valid web app manifest with icons, served over HTTPS.
- `beforeinstallprompt` is Chromium-only and non-standard. Firefox and Safari do not fire it.
- A normal browser tab cannot reliably tell that the app was installed earlier.
- An installed app whose manifest uses `display: fullscreen` is not reported as `installed` outside iOS.
- iOS has no install dialog. Menu wording differs between versions and browsers.
- `inAppBrowser` and iOS detection read the user agent and can be wrong.
- Remembering that a visitor dismissed your notice is up to you.
- The newer Web Install API (`navigator.install`) is not used.

## Device testing

| Platform | Result |
|---|---|
| Android phone (real device) | Installation and basic PWA functionality worked, as reported by the project owner on 23 December 2026. The test site was built from commit `bb49447`. Phone model, Android version and browser were not recorded. |
| iPhone and iPad | Not tested on a real device. |
| Automated | Unit tests, and headless Chromium with a simulated install event. |
