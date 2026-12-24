import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { createLifecycle, createTheme, getCapabilities, getPlatform, onBackRequest, runTransition } from "../../packages/native-core/src/index.js";

const fakeWindow = ({ dark = false, reduced = false, userAgent = "Android" } = {}) => {
  const data = new Map<string, string>();
  const meta = { content: "", setAttribute: (name: string, value: string) => name === "content" && (meta.content = value) };
  const document = Object.assign(new EventTarget(), {
    visibilityState: "visible",
    documentElement: { dataset: {} as Record<string, string>, style: {} as Record<string, string> },
    querySelectorAll: () => [meta],
  });
  const win = Object.assign(new EventTarget(), {
    document,
    navigator: { userAgent, maxTouchPoints: 0 },
    localStorage: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) },
    matchMedia: (query: string) =>
      Object.assign(new EventTarget(), { matches: (dark && query.includes("dark")) || (reduced && query.includes("motion")) }),
  });
  return { win: win as unknown as Window, document, meta };
};

describe("capabilities", () => {
  it("reports nothing on the server", () => {
    expect(new Set(Object.values(getCapabilities(undefined)))).toEqual(new Set(["unavailable"]));
  });

  it("separates browser features from imitations", () => {
    const capabilities = getCapabilities(fakeWindow().win);
    expect(capabilities).toMatchObject({ viewTransitions: "unavailable", closeRequests: "simulated", bottomNavigation: "simulated" });
    expect(getPlatform(fakeWindow().win)).toEqual({ os: "android", standalone: false });
  });
});

describe("lifecycle", () => {
  it("follows visibility, freeze and back/forward cache restores", () => {
    const { win, document } = fakeWindow();
    const lifecycle = createLifecycle(win);
    const stop = lifecycle.subscribe(() => {});
    document.visibilityState = "hidden";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(lifecycle.getSnapshot().phase).toBe("hidden");
    document.dispatchEvent(new Event("freeze"));
    expect(lifecycle.getSnapshot().phase).toBe("frozen");
    win.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    expect(lifecycle.getSnapshot()).toEqual({ phase: "active", restored: true });
    stop();
  });
});

describe("theme", () => {
  it("follows the system until a choice is saved", () => {
    const { win, document, meta } = fakeWindow({ dark: true });
    const theme = createTheme({ win, colors: { light: "#fff", dark: "#000" } });
    const stop = theme.subscribe(() => {});
    expect(theme.getSnapshot()).toEqual({ preference: "system", resolved: "dark" });
    theme.setPreference("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(meta.content).toBe("#fff");
    stop();
    const again = createTheme({ win });
    again.subscribe(() => {})();
    expect(again.getSnapshot().preference).toBe("light");
  });
});

describe("overlays and transitions", () => {
  it("falls back to Escape without CloseWatcher", () => {
    const { win } = fakeWindow();
    const handler = vi.fn();
    const stop = onBackRequest(handler, win);
    win.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
    stop();
    win.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
    expect(handler).toHaveBeenCalledOnce();
  });

  it.each([false, true])("skips animation without support or with reduced motion (%s)", async (reduced) => {
    const { win, document } = fakeWindow({ reduced });
    const start = vi.fn();
    if (reduced) Object.assign(document, { startViewTransition: start });
    const update = vi.fn();
    await runTransition(update, "forward", win);
    expect(update).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });
});

describe("size budget", () => {
  it("keeps the built core under 8 KB compressed", () => {
    const built = readFileSync(new URL("../../packages/native-core/dist/index.mjs", import.meta.url));
    expect(gzipSync(built).length).toBeLessThan(8 * 1024);
  });
});
