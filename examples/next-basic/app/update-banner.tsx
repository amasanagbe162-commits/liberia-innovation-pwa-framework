"use client";

import { useServiceWorkerUpdate } from "@serwist/next/react";

export function UpdateBanner() {
  const { updateAvailable, reloadRequired, applying, applyUpdate } = useServiceWorkerUpdate();
  if (!updateAvailable && !reloadRequired) return null;
  return (
    <div role="status">
      A new version is available. Save your work, then{" "}
      <button type="button" onClick={applyUpdate} disabled={applying}>
        refresh
      </button>
    </div>
  );
}
