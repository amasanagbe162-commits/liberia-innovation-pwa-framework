import { describe, expect, it, vi } from "vitest";
import { createNavigation, matchTab, type NavigationAdapter } from "../../packages/native-core/src/index.js";

const TABS = [
  { id: "home", href: "/" },
  { id: "explore", href: "/explore" },
];

const storage = (data = new Map<string, string>()) => ({
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => void data.set(key, value),
});

const setup = ({ start = "/", sessionStorage = storage(), tabHistory = "push" as "push" | "replace" } = {}) => {
  const history = [start];
  const listeners = new Set<() => void>();
  const win = Object.assign(new EventTarget(), {
    document: { documentElement: { dataset: {} } },
    sessionStorage,
    scrollY: 0,
    scrollTo: vi.fn(),
    matchMedia: () => ({ matches: false }),
  });
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const adapter = {
    getPath: () => history.at(-1)!.split("?")[0]!,
    push: vi.fn((href: string) => {
      history.push(href);
      emit();
    }),
    replace: vi.fn((href: string) => {
      history[history.length - 1] = href;
      emit();
    }),
    back: vi.fn(() => {
      history.pop();
      win.dispatchEvent(new Event("popstate"));
      emit();
    }),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  } satisfies NavigationAdapter;
  const navigation = createNavigation({ adapter, tabs: TABS, tabHistory, win: win as unknown as Window });
  const stop = navigation.start();
  const scroll = (y: number) => {
    win.scrollY = y;
    win.dispatchEvent(new Event("scroll"));
  };
  return { adapter, navigation, win, scroll, stop, history, listeners };
};

describe("matchTab", () => {
  it.each([
    ["/", "home"],
    ["/explore", "explore"],
    ["/explore/7", "explore"],
    ["/explorer", null],
    ["/about", null],
  ])("%s belongs to %s", (path, tab) => {
    expect(matchTab(TABS, path)).toBe(tab);
  });
});

describe("createNavigation", () => {
  it("tracks history and goes back inside the app", async () => {
    const { adapter, navigation } = setup();
    await navigation.navigate("/explore");
    expect(navigation.getSnapshot()).toEqual({ path: "/explore", activeTab: "explore", canGoBack: true });
    await navigation.back();
    expect(adapter.back).toHaveBeenCalledOnce();
    expect(navigation.getSnapshot()).toEqual({ path: "/", activeTab: "home", canGoBack: false });
  });

  it("goes to the parent screen, not out of the app, after a deep link", async () => {
    const { adapter, navigation } = setup({ start: "/explore/7" });
    await navigation.back();
    expect(adapter.back).not.toHaveBeenCalled();
    expect(adapter.replace).toHaveBeenCalledWith("/explore");
    expect(navigation.getSnapshot().canGoBack).toBe(false);
  });

  it("returns each tab to its last screen and scroll position", async () => {
    const { navigation, scroll, win } = setup();
    await navigation.selectTab("explore");
    await navigation.navigate("/explore/7");
    scroll(420);
    await navigation.selectTab("home");
    await navigation.selectTab("explore");
    expect(navigation.getSnapshot().path).toBe("/explore/7");
    expect(win.scrollTo).toHaveBeenLastCalledWith(0, 420);
  });

  it("returns to the first screen, then to the top, when the current tab is tapped", async () => {
    const { navigation, win } = setup();
    await navigation.navigate("/explore/7");
    await navigation.selectTab("explore");
    expect(navigation.getSnapshot().path).toBe("/explore");
    await navigation.selectTab("explore");
    expect(win.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
  });

  it("keeps the active tab on a page outside every tab", async () => {
    const { navigation } = setup();
    await navigation.selectTab("explore");
    await navigation.navigate("/about");
    expect(navigation.getSnapshot().activeTab).toBe("explore");
  });

  it("can switch tabs without adding history", async () => {
    const { navigation, history } = setup({ tabHistory: "replace" });
    await navigation.selectTab("explore");
    expect(history).toEqual(["/explore"]);
    expect(navigation.getSnapshot().canGoBack).toBe(false);
  });

  it("keeps its stack across a reload, without storing query strings", async () => {
    const data = new Map<string, string>();
    const first = setup({ sessionStorage: storage(data) });
    await first.navigation.navigate("/explore?token=secret");
    first.stop();
    expect([...data.values()].join()).not.toContain("secret");
    const second = setup({ start: "/explore", sessionStorage: storage(data) });
    expect(second.navigation.getSnapshot().canGoBack).toBe(true);
  });

  it("survives blocked storage", async () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const { navigation } = setup({ sessionStorage: broken });
    await navigation.navigate("/explore");
    expect(navigation.getSnapshot().path).toBe("/explore");
  });

  it("does not wait forever for a router that never reports back", async () => {
    vi.useFakeTimers();
    const { adapter, navigation } = setup();
    adapter.push.mockImplementation(() => {});
    const done = navigation.navigate("/explore");
    await vi.advanceTimersByTimeAsync(500);
    await done;
    vi.useRealTimers();
  });

  it("does not count one screen twice when it changed before start", () => {
    const { navigation, stop, history } = setup();
    stop();
    history.push("/explore");
    navigation.start();
    expect(navigation.getSnapshot()).toMatchObject({ path: "/explore", canGoBack: false });
  });

  it("ignores a popstate that stays on the same screen", async () => {
    const { navigation, win, adapter } = setup();
    await navigation.navigate("/explore");
    Object.assign(win, { location: { pathname: "/explore" } });
    win.dispatchEvent(new Event("popstate"));
    adapter.push("/");
    expect(navigation.getSnapshot().canGoBack).toBe(true);
  });

  it("unwinds the stack when Back skips several screens", async () => {
    const { navigation, win, history, adapter } = setup();
    await navigation.navigate("/explore");
    await navigation.navigate("/explore/7");
    history.splice(1);
    win.dispatchEvent(new Event("popstate"));
    adapter.replace("/");
    expect(navigation.getSnapshot().canGoBack).toBe(false);
  });

  it.each(["#top", "?sort=new"])("does not wait for a new screen for %s", async (href) => {
    vi.useFakeTimers();
    const { navigation, adapter } = setup();
    await navigation.navigate("/explore");
    adapter.push.mockImplementation(() => {});
    let done = false;
    void navigation.navigate(href).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(true);
    vi.useRealTimers();
  });

  it("releases an earlier navigation when a new one starts", async () => {
    vi.useFakeTimers();
    const { navigation, adapter } = setup();
    adapter.push.mockImplementation(() => {});
    let first = false;
    let second = false;
    void navigation.navigate("/explore").then(() => {
      first = true;
    });
    await vi.advanceTimersByTimeAsync(100);
    void navigation.navigate("/explore/7").then(() => {
      second = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(first).toBe(true);
    await vi.advanceTimersByTimeAsync(500);
    expect(second).toBe(true);
    vi.useRealTimers();
  });

  it("treats a trailing slash as the same screen", async () => {
    const { navigation } = setup({ start: "/explore/" });
    expect(navigation.getSnapshot()).toMatchObject({ path: "/explore", activeTab: "explore" });
  });

  it("reports a router error instead of hiding it", async () => {
    const { navigation, adapter, win } = setup();
    Object.assign(win.document, {
      startViewTransition: (update: () => Promise<void>) => {
        const updateCallbackDone = Promise.resolve().then(update);
        return { updateCallbackDone, ready: updateCallbackDone, finished: updateCallbackDone };
      },
    });
    adapter.push.mockImplementation(() => {
      throw new Error("router failed");
    });
    await expect(navigation.navigate("/explore")).rejects.toThrow("router failed");
  });

  it("stops listening", () => {
    const { stop, listeners } = setup();
    stop();
    expect(listeners.size).toBe(0);
  });
});
