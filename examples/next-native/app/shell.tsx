"use client";
import { NativeNextProvider } from "@liberia-innovation/native-next";
import { BottomNav, Screen, useTheme } from "@liberia-innovation/native-react";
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
      {/* Next.js already announces route changes. */}
      <Screen announce={false}>{children}</Screen>
      <BottomNav />
    </NativeNextProvider>
  );
}
