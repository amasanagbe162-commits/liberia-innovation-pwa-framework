"use client";
import type { ReactNode } from "react";
import { useNavigation } from "./hooks.js";
import { BottomNav } from "./navigation.js";
import { useNativeContext } from "./provider.js";
import { Screen } from "./screen.js";

export interface AppShellProps {
  children?: ReactNode;
  /** Title in the app bar. Defaults to the active tab's label. */
  title?: (path: string) => string | undefined;
  /** Passed to `Screen`. Turn off if your router already announces pages. */
  announce?: boolean;
}

/**
 * App bar, screen and tab bar. The bars show only in the installed app; mark your
 * website header and footer with `data-native-web-only` to hide them there.
 */
export function AppShell({ children, title, announce }: AppShellProps) {
  const { tabs } = useNativeContext();
  const { path, activeTab, back } = useNavigation();
  const atTabRoot = tabs.some((tab) => tab.href === path);
  const heading = title?.(path) ?? tabs.find((tab) => tab.id === activeTab)?.label;

  return (
    <div className="native-app-shell">
      <header className="native-app-bar" data-native-app-only>
        {atTabRoot ? null : (
          <button type="button" aria-label="Back" onClick={() => void back()}>
            <span aria-hidden="true">←</span>
          </button>
        )}
        {heading ? <p className="native-app-title">{heading}</p> : null}
      </header>
      <Screen announce={announce}>{children}</Screen>
      <div data-native-app-only>
        <BottomNav />
      </div>
    </div>
  );
}
