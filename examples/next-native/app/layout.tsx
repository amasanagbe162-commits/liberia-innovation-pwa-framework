import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@liberia-innovation/native-core/styles.css";
import { Shell } from "./shell";

export const metadata: Metadata = { title: "Native layer example" };

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
