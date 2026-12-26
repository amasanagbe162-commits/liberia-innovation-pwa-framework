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
- `back()` uses browser Back only when the previous history entry is one the app showed. Otherwise, such as after a deep link or arriving from another page, it goes to the tab's first screen, or `/`.
- This applies to the app's own Back controls. The device or browser Back button is never intercepted and can leave the app.
- `tabHistory="push"` (default) lets Back return to the previous tab. `"replace"` adds no history.
- Pathnames and scroll positions are kept in `sessionStorage`. Query strings are not.

## Limits

- Browser Back is not animated, and Android's predictive Back preview cannot be controlled.
- Only window scroll is remembered, not scrolling inside containers. Content that loads late may not restore.
- Memory lasts for the browser session. If the system closes the app, it may be lost.
- Without the Navigation API, `back()` errs on the side of staying: it may go to the parent screen where real Back would have been safe, for example after using Forward.
- A saved theme that differs from the system can flash on first load.
- No gestures, pull to refresh, haptics, splash images or push yet.

## Real-device checklist (Android, not yet done)

These cover the React and Next.js components as well as the core.

- [ ] `NativeNextProvider`: navigation works and transitions look right.
- [ ] `BottomNav`: tab switching, current-tab tap, safe area and touch targets.
- [ ] `NativeLink`: in-app and external links.
- [ ] `Screen`: focus moves after navigation (check with TalkBack).
- [ ] `Sheet`: opens, closes on backdrop tap but not on its own padding, and closes on Android Back.
- [ ] App Back and Android Back, including arriving from another website.
- [ ] Deep links, reload and return after leaving the app.
- [ ] Scroll restoration.
- [ ] Theme switching.
- [ ] Portrait, landscape and large text.

## Testing

Unit tests cover the core. The React and Next.js layers were driven by hand-run scripts in headless Chromium on Next 15.5 (React 18) and 16.5 (React 19); those scripts are not in CI. **Not tested on a real phone.** Android Back, touch feel and iOS behavior are unverified.

## App shell (Stage 1)

`AppShell` adds an app bar and the tab bar, shown only in the installed app. Put it inside the provider.

- Mark the website header and footer with `data-native-web-only`. Use `data-native-app-only` for app-only content. CSS decides, so there is no flash.
- Color the bars with `--native-bar-background` and `--native-bar-color`. Set `--native-content-top` if your pages already leave room for a header.
- An app with one look passes `defaultPreference: "dark"` (or `"light"`) to the theme.
- `createAppManifest` builds a standalone manifest, including maskable icons and shortcuts.
- Make sure every page reachable from your website header is also reachable in the app.

Not yet verified on a real device: safe areas, system bar colors, landscape, 3-button navigation, large text.
