"use client";
import { useInstallPrompt } from "@serwist/next/react";

export function InstallButton() {
  const { status, inAppBrowser, promptInstall } = useInstallPrompt();

  if (status === "installed") return null;
  if (inAppBrowser) return <p>To install, open this page in your phone's browser.</p>;
  if (status === "ios") return <p>To install, tap Share (it may be behind the ••• button), then "Add to Home Screen".</p>;
  if (status !== "prompt") return null;

  return (
    <button type="button" onClick={() => void promptInstall()}>
      Install app
    </button>
  );
}
