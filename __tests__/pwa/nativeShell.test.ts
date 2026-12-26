import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createAppManifest, createTheme } from "../../packages/native-core/src/index.js";

const css = readFileSync(new URL("../../packages/native-core/src/styles.css", import.meta.url), "utf8");

const themeWindow = (stored: string | null, systemDark = false) => {
  const data = new Map(stored ? [["native-theme", stored]] : []);
  return {
    document: { documentElement: { dataset: {}, style: {} } },
    localStorage: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) },
    matchMedia: () => Object.assign(new EventTarget(), { matches: systemDark }),
  } as unknown as Window;
};

const resolve = (stored: string | null, systemDark = false) => {
  const theme = createTheme({ defaultPreference: "dark", win: themeWindow(stored, systemDark) });
  theme.subscribe(() => {})();
  return theme.getSnapshot();
};

describe("app theme default", () => {
  it("keeps a dark app dark on a light phone", () => {
    expect(resolve(null)).toEqual({ preference: "dark", resolved: "dark" });
  });

  it("respects a saved choice, including following the system", () => {
    expect(resolve("light").resolved).toBe("light");
    expect(resolve("system")).toEqual({ preference: "system", resolved: "light" });
  });
});

describe("createAppManifest", () => {
  it("builds a standalone manifest with maskable icons", () => {
    const manifest = createAppManifest({
      name: "App",
      color: "#000000",
      icons: { small: "/s.png", large: "/l.png", maskableSmall: "/ms.png", maskableLarge: "/ml.png" },
    });
    expect(manifest).toMatchObject({ display: "standalone", background_color: "#000000", theme_color: "#000000", start_url: "/" });
    expect(manifest.icons.filter((icon) => icon.purpose === "maskable").map((icon) => icon.sizes)).toEqual(["192x192", "512x512"]);
  });
});

describe("shell styles", () => {
  it("separates the installed app from the browser tab", () => {
    expect(css).toMatch(/@media \(display-mode: browser\) \{\s*\[data-native-app-only\]/);
    expect(css).toMatch(/@media not all and \(display-mode: browser\) \{\s*\[data-native-web-only\]/);
  });

  it("lets apps color the bars, with system colors as the fallback", () => {
    expect(css).toContain("var(--native-bar-background, Canvas)");
    expect(css).toContain("env(safe-area-max-inset-bottom");
  });

  it("does not restrict zoom", () => {
    expect(css).not.toMatch(/user-scalable|maximum-scale|touch-action:\s*(none|pan)/);
  });
});
