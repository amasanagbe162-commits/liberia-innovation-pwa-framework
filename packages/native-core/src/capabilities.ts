import { browserWindow } from "./store.js";

/**
 * - `native`: the browser provides it.
 * - `simulated`: this library imitates it with ordinary page content.
 * - `unavailable`: there is nothing to offer.
 */
export type Support = "native" | "simulated" | "unavailable";

export interface Capabilities {
  viewTransitions: Support;
  navigationApi: Support;
  /** Closing an overlay with Android Back or Escape. */
  closeRequests: Support;
  vibration: Support;
  pageFreeze: Support;
  bottomNavigation: Support;
  tabState: Support;
}

export const getCapabilities = (win: Window | undefined = browserWindow()): Capabilities => {
  if (!win) {
    return {
      viewTransitions: "unavailable",
      navigationApi: "unavailable",
      closeRequests: "unavailable",
      vibration: "unavailable",
      pageFreeze: "unavailable",
      bottomNavigation: "unavailable",
      tabState: "unavailable",
    };
  }
  const has = (value: boolean): Support => (value ? "native" : "unavailable");
  return {
    viewTransitions: has("startViewTransition" in win.document),
    navigationApi: has("navigation" in win),
    closeRequests: "CloseWatcher" in win ? "native" : "simulated",
    vibration: has("vibrate" in win.navigator),
    pageFreeze: has("onfreeze" in win.document),
    bottomNavigation: "simulated",
    tabState: "simulated",
  };
};

export interface Platform {
  os: "android" | "ios" | "other";
  standalone: boolean;
}

/** Best-effort, based partly on the user agent. Prefer `getCapabilities` for decisions. */
export const getPlatform = (win: Window | undefined = browserWindow()): Platform => {
  if (!win) return { os: "other", standalone: false };
  const { userAgent, maxTouchPoints } = win.navigator;
  const ios = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return {
    os: ios ? "ios" : /Android/.test(userAgent) ? "android" : "other",
    standalone: (win.navigator as Navigator & { standalone?: boolean }).standalone === true || win.matchMedia("(display-mode: standalone)").matches,
  };
};
