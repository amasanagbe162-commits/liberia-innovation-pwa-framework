"use client";
import { NativeNextProvider } from "@liberia-innovation/native-next";
import { AppShell, useTheme } from "@liberia-innovation/native-react";
import type { ReactNode } from "react";

const TABS = [
  { id: "home", href: "/", label: "Home" },
  { id: "explore", href: "/explore", label: "Explore" },
  { id: "settings", href: "/settings", label: "Settings" },
];

export function Shell({ children }: { children: ReactNode }) {
  // Applies the saved theme on every screen.
  useTheme({ colors: { light: "#ffffff", dark: "#000000" } });
  return (
    <NativeNextProvider tabs={TABS}>
      <header data-native-web-only style={{ padding: "1rem", borderBottom: "1px solid gray" }}>
        Website header
      </header>
      {/* Next.js already announces route changes. */}
      <AppShell announce={false}>{children}</AppShell>
      <footer data-native-web-only style={{ padding: "1rem", borderTop: "1px solid gray" }}>
        Website footer
      </footer>
    </NativeNextProvider>
  );
}
