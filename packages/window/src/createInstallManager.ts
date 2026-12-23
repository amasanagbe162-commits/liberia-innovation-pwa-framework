/** `unknown` until the browser has been inspected (server render). */
export type InstallStatus = "unknown" | "installed" | "prompt" | "ios" | "unavailable";

export interface InstallState {
  /**
   * - `installed`: running as an installed app, or installed during this visit.
   * - `prompt`: call `promptInstall` from a click to open the browser's dialog.
   * - `ios`: show your own "Add to Home Screen" instructions.
   * - `unavailable`: the page cannot offer installation. The browser menu may still.
   */
  status: InstallStatus;
  /** Best-effort guess that the page is inside another app, where installing usually is not possible. */
  inAppBrowser: boolean;
}

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface InstallManagerOptions {
  /** @default window */
  target?: Window;
}

const INITIAL_STATE: InstallState = { status: "unknown", inAppBrowser: false };

const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|BytedanceWebview|musical_ly|TikTok|Snapchat|; wv\)/;

/**
 * Tracks whether the page can be installed. It never shows anything on its own.
 *
 * It starts listening as soon as it is created, and suppresses the browser's
 * default install banner so that your own button can open the dialog.
 */
export const createInstallManager = (options: InstallManagerOptions = {}) => {
  const target = options.target ?? (typeof window === "undefined" ? undefined : window);
  // An early inline script may have stored the event before this code loaded.
  const stash = target as (Window & { __serwistInstallEvent?: InstallPromptEvent | null }) | undefined;
  const listeners = new Set<() => void>();
  const abort = new AbortController();
  let event = stash?.__serwistInstallEvent ?? undefined;
  let state = INITIAL_STATE;

  const setStatus = (status: InstallStatus) => {
    state = { ...state, status };
    for (const listener of listeners) listener();
  };

  const forgetEvent = () => {
    event = undefined;
    if (stash) stash.__serwistInstallEvent = null;
  };

  if (target) {
    const { userAgent, maxTouchPoints } = target.navigator;
    // iPadOS identifies itself as a Mac, but Macs have no touch screen.
    const ios = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
    const installed =
      (target.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      ["standalone", "minimal-ui", "window-controls-overlay"].some((mode) => target.matchMedia(`(display-mode: ${mode})`).matches);

    state = {
      status: installed ? "installed" : event ? "prompt" : ios ? "ios" : "unavailable",
      // iOS web views usually leave out the "Safari/" token.
      inAppBrowser: !installed && (IN_APP.test(userAgent) || (ios && !userAgent.includes("Safari/"))),
    };

    target.addEventListener(
      "beforeinstallprompt",
      (e) => {
        e.preventDefault();
        event = e as InstallPromptEvent;
        if (state.status === "installed") return;
        // A browser that offers to install is not a limited in-app browser.
        state = { ...state, inAppBrowser: false };
        setStatus("prompt");
      },
      { signal: abort.signal },
    );
    target.addEventListener(
      "appinstalled",
      () => {
        forgetEvent();
        setStatus("installed");
      },
      { signal: abort.signal },
    );
  }

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    getServerSnapshot: () => INITIAL_STATE,
    /** Opens the browser's install dialog. Must be called from a user gesture. */
    promptInstall: async (): Promise<InstallOutcome> => {
      const current = event;
      if (!current || state.status !== "prompt") return "unavailable";
      // Each event can be used once.
      forgetEvent();
      try {
        await current.prompt();
        const { outcome } = await current.userChoice;
        if (state.status === "prompt" && !event) setStatus("unavailable");
        return outcome;
      } catch (error) {
        // Without a user gesture the browser does not use up the event, so keep it.
        if (!event && (error as Error).name === "NotAllowedError") {
          event = current;
          if (stash) stash.__serwistInstallEvent = current;
        }
        if (!event) setStatus("unavailable");
        return "unavailable";
      }
    },
    /** Stops listening. */
    destroy: () => abort.abort(),
  };
};
