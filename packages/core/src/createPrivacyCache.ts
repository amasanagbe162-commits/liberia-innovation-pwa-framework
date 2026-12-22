import { ExpirationPlugin } from "./lib/expiration/ExpirationPlugin.js";
import { CacheFirst } from "./lib/strategies/CacheFirst.js";
import { NetworkOnly } from "./lib/strategies/NetworkOnly.js";
import { StaleWhileRevalidate } from "./lib/strategies/StaleWhileRevalidate.js";
import type { RouteMatchCallbackOptions, RuntimeCaching, SerwistPlugin } from "./types.js";

export interface PrivacyCacheOptions {
  /**
   * Same-origin path prefixes holding content-hashed build output.
   *
   * @default ["/_next/static/"]
   */
  immutablePaths?: string[];
  /**
   * Same-origin paths whose response is identical for every visitor. An entry ending
   * in "/" is a prefix, except "/" itself, which only matches the home page.
   * Requests with a query string are never cached.
   *
   * @default []
   */
  publicPaths?: string[];
}

const rejectPrivateResponses: SerwistPlugin = {
  cacheWillUpdate: async ({ response }) => {
    if (response.status !== 200) return null;
    if (/\b(private|no-store)\b/i.test(response.headers.get("Cache-Control") ?? "")) return null;
    // A response that varies by credentials is personalised, and the cache cannot tell cookies apart.
    const varies = (response.headers.get("Vary") ?? "").split(",").map((name) => name.trim().toLowerCase());
    return varies.some((name) => name === "*" || name === "cookie" || name === "authorization") ? null : response;
  },
};

const isAnonymousSameOrigin = ({ request, sameOrigin }: RouteMatchCallbackOptions) => sameOrigin && !request.headers.has("Authorization");

/**
 * A deny-by-default `runtimeCaching` preset: only build output and the paths you
 * list are stored. Pages, RSC payloads, API responses and every cross-origin
 * request (such as Supabase) always go to the network.
 */
export const createPrivacyCache = ({ immutablePaths = ["/_next/static/"], publicPaths = [] }: PrivacyCacheOptions = {}): RuntimeCaching[] => [
  {
    matcher: (options) => isAnonymousSameOrigin(options) && immutablePaths.some((path) => options.url.pathname.startsWith(path)),
    handler: new CacheFirst({
      cacheName: "privacy-immutable",
      plugins: [rejectPrivateResponses, new ExpirationPlugin({ maxEntries: 128, maxAgeSeconds: 30 * 24 * 60 * 60 })],
    }),
  },
  {
    matcher: (options) => {
      const { pathname, search } = options.url;
      return (
        isAnonymousSameOrigin(options) &&
        !search &&
        !options.request.headers.has("RSC") &&
        publicPaths.some((path) => (path !== "/" && path.endsWith("/") ? pathname.startsWith(path) : pathname === path))
      );
    },
    handler: new StaleWhileRevalidate({
      cacheName: "privacy-public",
      plugins: [rejectPrivateResponses, new ExpirationPlugin({ maxEntries: 64, maxAgeSeconds: 24 * 60 * 60 })],
    }),
  },
  {
    matcher: () => true,
    handler: new NetworkOnly(),
  },
];
