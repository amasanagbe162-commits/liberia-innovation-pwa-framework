import { browserWindow, createStore } from "./store.js";

export type ThemePreference = "light" | "dark" | "system";

export interface ThemeState {
  preference: ThemePreference;
  resolved: "light" | "dark";
}

export interface ThemeOptions {
  /** Colors for the browser's status bar, where the browser uses `theme-color`. */
  colors?: { light: string; dark: string };
  storageKey?: string;
  /** Used until the person chooses. Set `dark` or `light` for an app with one look. */
  defaultPreference?: ThemePreference;
  win?: Window;
}

const INITIAL: ThemeState = { preference: "system", resolved: "light" };

export const createTheme = ({ colors, storageKey = "native-theme", defaultPreference = "system", win = browserWindow() }: ThemeOptions = {}) => {
  const initial: ThemeState = defaultPreference === "system" ? INITIAL : { preference: defaultPreference, resolved: defaultPreference };
  const query = () => win?.matchMedia("(prefers-color-scheme: dark)");

  const apply = (preference: ThemePreference) => {
    if (!win) return;
    const resolved = preference === "system" ? (query()?.matches ? "dark" : "light") : preference;
    const root = win.document.documentElement;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    if (colors) {
      let metas = [...win.document.querySelectorAll('meta[name="theme-color"]')];
      if (metas.length === 0) {
        const meta = win.document.createElement("meta");
        meta.setAttribute("name", "theme-color");
        win.document.head.appendChild(meta);
        metas = [meta];
      }
      for (const meta of metas) meta.setAttribute("content", colors[resolved]);
    }
    store.set({ preference, resolved });
  };

  const stored = (): ThemePreference => {
    try {
      const value = win?.localStorage.getItem(storageKey);
      return value === "light" || value === "dark" || value === "system" ? value : defaultPreference;
    } catch {
      return defaultPreference;
    }
  };

  const store = createStore<ThemeState>(initial, () => {
    const media = query();
    const onChange = () => apply(store.get().preference);
    media?.addEventListener("change", onChange);
    apply(stored());
    return () => media?.removeEventListener("change", onChange);
  });

  return {
    subscribe: store.subscribe,
    getSnapshot: store.get,
    getServerSnapshot: () => initial,
    setPreference: (preference: ThemePreference) => {
      try {
        win?.localStorage.setItem(storageKey, preference);
      } catch {
        // Private mode or blocked storage: the choice lasts for this visit only.
      }
      apply(preference);
    },
  };
};
