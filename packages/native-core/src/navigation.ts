import { browserWindow, createStore, prefersReducedMotion } from "./store.js";
import { runTransition, type TransitionDirection } from "./transitions.js";

/** What a router must provide. Paths are pathnames without a base path. */
export interface NavigationAdapter {
  getPath(): string;
  push(href: string): void;
  replace(href: string): void;
  back(): void;
  /** Called after the router has rendered a new path. */
  subscribe(listener: () => void): () => void;
  /** Turns a path into the value for an anchor's `href`, for example to add a base path. */
  createHref?(path: string): string;
}

export interface Tab {
  id: string;
  href: string;
}

export interface NavigationState {
  path: string;
  activeTab: string | null;
  /** Whether Back stays inside the app. */
  canGoBack: boolean;
}

export interface NavigationOptions {
  adapter: NavigationAdapter;
  tabs?: readonly Tab[];
  /** `push`: Back returns to the previous tab. `replace`: switching tabs adds no history. */
  tabHistory?: "push" | "replace";
  transitions?: boolean;
  storageKey?: string;
  win?: Window;
}

interface Memory {
  stack: string[];
  tabs: Record<string, string>;
  scroll: Record<string, number>;
  /** Navigation API ids of the history entries this app has shown. */
  entries: string[];
  length: number;
}

/** The parts of the Navigation API used here. */
interface HistoryApi extends EventTarget {
  currentEntry: { id: string; index: number } | null;
  entries(): { id: string }[];
}

const RENDER_TIMEOUT = 500;

const trim = (path: string) => path.replace(/\/+$/, "") || "/";

export const matchTab = (tabs: readonly Tab[], path: string): string | null => {
  let match: Tab | undefined;
  const current = trim(path);
  for (const tab of tabs) {
    const href = trim(tab.href);
    // The home tab matches only itself, or it would claim every page.
    const inside = href !== "/" && current.startsWith(`${href}/`);
    if ((current === href || inside) && (!match || href.length > trim(match.href).length)) match = tab;
  }
  return match?.id ?? null;
};

export const createNavigation = ({
  adapter,
  tabs = [],
  tabHistory = "push",
  transitions = true,
  storageKey = "native-navigation",
  win = browserWindow(),
}: NavigationOptions) => {
  // Routers differ on trailing slashes; treat both forms as one screen.
  const getPath = () => trim(adapter.getPath());
  const initialPath = getPath();
  const initial: NavigationState = { path: initialPath, activeTab: matchTab(tabs, initialPath), canGoBack: false };
  const store = createStore(initial);
  // Only pathnames and scroll offsets are kept: query strings can hold private values.
  let memory: Memory = { stack: [initialPath], tabs: {}, scroll: {}, entries: [], length: 0 };
  let loaded = false;
  let pushing = false;
  let length = 0;
  let popped = false;
  let replacing = false;
  let restore: string | undefined;
  let waiter: (() => void) | undefined;

  const save = () => {
    try {
      memory.length = win?.history?.length ?? 0;
      win?.sessionStorage.setItem(storageKey, JSON.stringify(memory));
    } catch {
      // Storage is optional.
    }
  };

  const load = () => {
    // A restart within one page keeps what is already known.
    if (loaded) return;
    loaded = true;
    length = win?.history?.length ?? 0;
    try {
      const stored = JSON.parse(win?.sessionStorage.getItem(storageKey) ?? "null") as Memory | null;
      if (!stored || !Array.isArray(stored.stack)) return;
      const path = getPath();
      // Trust the old stack only if the browser says this is the same history entry again.
      // A link from outside the app looks identical apart from that.
      const type = (win?.performance?.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
      const same = (type === "reload" || type === "back_forward") && stored.length === length && stored.stack.at(-1) === path;
      memory = {
        stack: same ? stored.stack : [path],
        tabs: { ...stored.tabs },
        scroll: { ...stored.scroll },
        entries: Array.isArray(stored.entries) ? stored.entries : [],
        length,
      };
    } catch {
      // Ignore damaged or blocked storage.
    }
  };

  const historyApi = () => (win as (Window & { navigation?: HistoryApi }) | undefined)?.navigation;

  const record = () => {
    const id = historyApi()?.currentEntry?.id;
    if (id && !memory.entries.includes(id)) memory.entries = [...memory.entries, id].slice(-200);
  };

  // The browser's own `canGoBack` also counts pages that are not part of this app.
  const canGoBack = () => {
    const api = historyApi();
    if (api?.currentEntry) {
      const previous = api.entries()[api.currentEntry.index - 1];
      return previous !== undefined && memory.entries.includes(previous.id);
    }
    return memory.stack.length > 1;
  };

  const publish = (path: string) => {
    const activeTab = matchTab(tabs, path) ?? store.get().activeTab;
    if (activeTab) memory.tabs[activeTab] = path;
    record();
    store.set({ path, activeTab, canGoBack: canGoBack() });
    save();
  };

  const onPath = () => {
    const path = getPath();
    if (path === store.get().path) return;
    // Without the Navigation API, count only entries known to have been added by this page.
    const grew = (win?.history?.length ?? 0) > length;
    length = win?.history?.length ?? 0;
    if (popped) {
      // Back can skip several screens at once. An unknown destination starts again.
      const earlier = memory.stack.lastIndexOf(path, memory.stack.length - 2);
      if (earlier >= 0) memory.stack.length = earlier + 1;
      else memory.stack = [path];
    } else if (!replacing && (pushing || grew)) {
      if (memory.stack.at(-1) !== path) memory.stack.push(path);
    } else memory.stack[memory.stack.length - 1] = path;
    popped = false;
    replacing = false;
    pushing = false;
    publish(path);

    if (restore === path) {
      const top = memory.scroll[path] ?? 0;
      win?.scrollTo(0, top);
      // Again after layout, for content that arrives with the next frame.
      win?.requestAnimationFrame?.(() => win.scrollTo(0, top));
    }
    restore = undefined;
    waiter?.();
  };

  const rendered = () =>
    new Promise<void>((resolve) => {
      // A newer navigation replaces the one still being waited for.
      waiter?.();
      const done = () => {
        clearTimeout(timer);
        if (waiter === done) waiter = undefined;
        resolve();
      };
      // Never leave the screen frozen if the router does not report back.
      const timer = setTimeout(done, RENDER_TIMEOUT);
      waiter = done;
    });

  const move = async (change: () => void, direction: TransitionDirection) => {
    const update = () => {
      const next = rendered();
      change();
      return next;
    };
    if (transitions) await runTransition(update, direction, win);
    else await update();
  };

  const navigate = async (href: string, { replace = false, direction = "forward" as TransitionDirection } = {}) => {
    if (href === store.get().path) return;
    popped = false;
    // A change of query or hash only does not change the screen.
    const target = href.split(/[?#]/)[0];
    if (!target || trim(target) === store.get().path) {
      if (replace) adapter.replace(href);
      else adapter.push(href);
      return;
    }
    await move(() => {
      replacing = replace;
      pushing = !replace;
      if (replace) adapter.replace(href);
      else adapter.push(href);
    }, direction);
  };

  return {
    subscribe: store.subscribe,
    getSnapshot: store.get,
    getServerSnapshot: () => initial,
    createHref: (path: string) => adapter.createHref?.(path) ?? path,
    /** Starts listening. Returns a function that stops. */
    start: () => {
      load();
      const abort = new AbortController();
      const { signal } = abort;
      win?.addEventListener(
        "popstate",
        () => {
          // Hash and query entries also fire popstate, without leaving the screen.
          const here = trim(adapter.createHref?.(store.get().path) ?? store.get().path);
          popped = !win.location || trim(win.location.pathname) !== here;
        },
        { signal },
      );
      win?.addEventListener(
        "scroll",
        () => {
          memory.scroll[getPath()] = win.scrollY;
        },
        { signal, passive: true },
      );
      win?.addEventListener("pagehide", save, { signal });
      historyApi()?.addEventListener(
        "currententrychange",
        () => {
          record();
          save();
        },
        { signal },
      );
      const unsubscribe = adapter.subscribe(onPath);
      const path = getPath();
      if (path !== store.get().path) onPath();
      else publish(path);
      return () => {
        abort.abort();
        unsubscribe();
      };
    },
    navigate,
    selectTab: async (id: string) => {
      const tab = tabs.find((item) => item.id === id);
      if (!tab) return;
      const { path, activeTab } = store.get();
      if (win) memory.scroll[path] = win.scrollY;
      if (activeTab === id) {
        // Tapping the current tab goes to its first screen, then to the top.
        if (path !== trim(tab.href)) await navigate(tab.href, { direction: "back" });
        else win?.scrollTo({ top: 0, behavior: prefersReducedMotion(win) ? "auto" : "smooth" });
        return;
      }
      const target = memory.tabs[id] ?? trim(tab.href);
      restore = target;
      await navigate(target, { direction: "tab", replace: tabHistory === "replace" });
    },
    /** Goes back inside the app. After a deep link, goes to the parent screen instead. */
    back: async (fallback?: string) => {
      if (canGoBack()) {
        await move(() => {
          popped = true;
          adapter.back();
        }, "back");
        return;
      }
      const { path, activeTab } = store.get();
      const root = tabs.find((tab) => tab.id === activeTab)?.href;
      await navigate(fallback ?? (root && trim(root) !== path ? root : "/"), { replace: true, direction: "back" });
    },
  };
};

export type Navigation = ReturnType<typeof createNavigation>;
