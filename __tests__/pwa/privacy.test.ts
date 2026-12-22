import { clearRuntimeCaches } from "@serwist/window";
import { createPrivacyCache, NetworkOnly, type PrivacyCacheOptions } from "serwist";
import { afterEach, describe, expect, it, vi } from "vitest";

const ORIGIN = "https://app.test";

/** Returns the cache name the preset would use for a request, or "network". */
const route = (path: string, headers: Record<string, string> = {}, options?: PrivacyCacheOptions) => {
  const url = new URL(path, ORIGIN);
  const request = new Request(url, { headers });
  const entry = createPrivacyCache(options).find(({ matcher }) =>
    (matcher as (o: unknown) => boolean)({ url, request, sameOrigin: url.origin === ORIGIN }),
  )!;
  return entry.handler instanceof NetworkOnly ? "network" : (entry.handler as unknown as { cacheName: string }).cacheName;
};

describe("createPrivacyCache", () => {
  it("never caches pages, RSC payloads or API responses", () => {
    for (const path of ["/", "/dashboard", "/api/me", "/_next/data/x/me.json", "/_next/image?url=%2Fme.png", "/avatar.png"]) {
      expect(route(path)).toBe("network");
    }
    expect(route("/dashboard", { RSC: "1" })).toBe("network");
  });

  it("never caches cross-origin requests such as Supabase", () => {
    expect(route("https://abc.supabase.co/rest/v1/profiles", { apikey: "anon" })).toBe("network");
    expect(route("https://abc.supabase.co/_next/static/a.js")).toBe("network");
  });

  it("never caches requests carrying Authorization", () => {
    expect(route("/_next/static/a.js", { Authorization: "Bearer t" })).toBe("network");
  });

  it("caches build output and listed public paths only", () => {
    const options = { publicPaths: ["/", "/docs/"] };
    expect(route("/_next/static/a.js")).toBe("privacy-immutable");
    expect(route("/", {}, options)).toBe("privacy-public");
    expect(route("/docs/intro", {}, options)).toBe("privacy-public");
    expect(route("/account", {}, options)).toBe("network");
    expect(route("/docs/intro?user=1", {}, options)).toBe("network");
    expect(route("/docs/intro", { RSC: "1" }, options)).toBe("network");
  });

  it("refuses responses that vary by credentials", async () => {
    const handler = createPrivacyCache({ publicPaths: ["/"] })[1]!.handler as unknown as {
      plugins: { cacheWillUpdate?: (o: { response: Response }) => Promise<Response | null> }[];
    };
    const filter = handler.plugins.find((plugin) => plugin.cacheWillUpdate)!.cacheWillUpdate!;
    const check = (vary: string) => filter({ response: new Response("x", { headers: { Vary: vary } }) });
    expect(await check("Cookie")).toBeNull();
    expect(await check("Accept-Encoding, cookie")).toBeNull();
    expect(await check("Authorization")).toBeNull();
    expect(await check("*")).toBeNull();
    expect(await check("Accept-Encoding, RSC")).toBeInstanceOf(Response);
  });

  it("refuses responses marked private or no-store", async () => {
    const handler = createPrivacyCache()[0]!.handler as unknown as {
      plugins: { cacheWillUpdate?: (o: { response: Response }) => Promise<Response | null> }[];
    };
    const filter = handler.plugins.find((plugin) => plugin.cacheWillUpdate)!.cacheWillUpdate!;
    const check = (cacheControl: string, status = 200) =>
      filter({ response: new Response("x", { status, headers: { "Cache-Control": cacheControl } }) });
    expect(await check("private, max-age=60")).toBeNull();
    expect(await check("no-store")).toBeNull();
    expect(await check("public", 401)).toBeNull();
    expect(await check("public")).toBeInstanceOf(Response);
  });
});

describe("clearRuntimeCaches", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("deletes runtime caches but keeps precaches and requested names", async () => {
    const remove = vi.fn(async () => true);
    vi.stubGlobal("caches", { keys: async () => ["serwist-precache-v2-https://app.test/", "pages", "apis", "mine"], delete: remove });
    expect(await clearRuntimeCaches((name) => name === "mine")).toEqual(["pages", "apis"]);
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it("does nothing without Cache Storage", async () => {
    vi.stubGlobal("caches", undefined);
    expect(await clearRuntimeCaches()).toEqual([]);
  });
});
