# Native experience layer (N1 and N2)

Opt-in packages that make a web app behave more like a mobile app. Nothing changes until you use them. They are private and not published to npm; `@liberia-innovation` is a placeholder scope.

| Package | Contents |
|---|---|
| `native-core` | No framework: capabilities, lifecycle, theme, navigation, transitions, close requests, optional CSS |
| `native-react` | `NativeProvider`, `BottomNav`, `NativeLink`, `Screen`, `Sheet`, hooks |
| `native-next` | `NativeNextProvider` for the Next.js App Router |

## Use with Next.js

See `examples/next-native`. Import `@liberia-innovation/native-core/styles.css`, then:

```tsx
"use client";
<NativeNextProvider tabs={[{ id: "home", href: "/", label: "Home" }]}>
  <Screen announce={false}>{children}</Screen>
  <BottomNav />
</NativeNextProvider>
```

Add `viewportFit: "cover"` to the viewport so safe areas work. With a `basePath`, pass the same value to the provider.

Other routers implement `NavigationAdapter`: `getPath`, `push`, `replace`, `back`, `subscribe`, and optionally `createHref`.

## Real or simulated

| Feature | Kind | Notes |
|---|---|---|
| Transitions | Browser API | View Transitions. Without it, or with reduced motion, screens just switch. |
| Sheet and Back | Browser API where present | `<dialog>`. Android Back closes it in browsers with close requests; Escape elsewhere. |
| Lifecycle | Browser events | `freeze` is not available everywhere. There is no reliable "app closed" event. |
| Theme | Browser API, partial | `color-scheme` and `theme-color`. Each browser decides what it colors. |
| Bottom navigation | Simulated | Page content, not a system bar. |
| Tab and scroll memory | Simulated | The browser has one history, not one per tab. |

`getCapabilities()` reports what the current browser provides.

## Behavior

- Tapping the current tab goes to its first screen, then scrolls to the top.
- `back()` stays inside the app. After a deep link it goes to the tab's first screen, or `/`.
- `tabHistory="push"` (default) lets Back return to the previous tab. `"replace"` adds no history.
- Pathnames and scroll positions are kept in `sessionStorage`. Query strings are not.

## Limits

- Browser Back is not animated, and Android's predictive Back preview cannot be controlled.
- Only window scroll is remembered, not scrolling inside containers. Content that loads late may not restore.
- Memory lasts for the browser session. If the system closes the app, it may be lost.
- Without the Navigation API, knowing whether Back stays in the app is a best guess.
- A saved theme that differs from the system can flash on first load.
- No gestures, pull to refresh, haptics, splash images or push yet.

## Testing

Unit tests cover the core. The React and Next.js layers were driven by hand-run scripts in headless Chromium on Next 15.5 (React 18) and 16.5 (React 19); those scripts are not in CI. **Not tested on a real phone.** Android Back, touch feel and iOS behavior are unverified.
