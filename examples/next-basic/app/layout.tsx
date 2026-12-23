import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { InstallButton } from "./install-button";
import { UpdateBanner } from "./update-banner";

const APP_NAME = "NJS App";
const APP_DESCRIPTION = "Next.js + Serwist PWA";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_NAME,
    template: "%s - NJS App",
  },
  description: APP_DESCRIPTION,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    shortcut: "/favicon.ico",
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <head>
        {/* Keeps an install event that fires before React loads. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant string, no user input.
          dangerouslySetInnerHTML={{
            __html: 'addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__serwistInstallEvent=e})',
          }}
        />
        <style>{`
            html, body, #__next {
              height: 100%;
            }
            #__next {
              margin: 0 auto;
            }
            h1 {
              text-align: center;
            }
            `}</style>
      </head>
      <body>
        <UpdateBanner />
        <InstallButton />
        {children}
      </body>
    </html>
  );
}
