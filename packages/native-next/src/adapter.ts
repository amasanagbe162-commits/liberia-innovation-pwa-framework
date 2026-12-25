"use client";
import type { NavigationAdapter } from "@liberia-innovation/native-core";
import { usePathname, useRouter } from "next/navigation.js";
import { useEffect, useLayoutEffect, useState } from "react";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Connects the App Router. Set `basePath` to the same value as in `next.config`. */
export function useNextAdapter({ basePath = "" }: { basePath?: string } = {}): NavigationAdapter {
  const router = useRouter();
  const pathname = usePathname();
  const [bridge] = useState(() => {
    const listeners = new Set<() => void>();
    const current = { path: pathname, router };
    const adapter: NavigationAdapter = {
      getPath: () => current.path,
      // Scrolling is left to Next.js; saved tab positions are restored afterwards.
      push: (href) => current.router.push(href),
      replace: (href) => current.router.replace(href),
      back: () => current.router.back(),
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      createHref: (path) => `${basePath}${path}`,
    };
    return { adapter, current, listeners };
  });

  useIsomorphicLayoutEffect(() => {
    bridge.current.router = router;
    if (bridge.current.path === pathname) return;
    bridge.current.path = pathname;
    for (const listener of bridge.listeners) listener();
  }, [bridge, pathname, router]);

  return bridge.adapter;
}
