"use client";
import { createInstallManager } from "@serwist/window";
import { useState, useSyncExternalStore } from "react";

let shared: ReturnType<typeof createInstallManager> | undefined;

// One manager per page, created on first use, so the install event survives remounts.
const getManager = () => {
  // Never share state between server requests.
  if (typeof window === "undefined") return createInstallManager();
  shared ??= createInstallManager();
  return shared;
};

/** Install state for your own button or instructions. Never prompts on its own. */
export function useInstallPrompt() {
  const [manager] = useState(getManager);
  const state = useSyncExternalStore(manager.subscribe, manager.getSnapshot, manager.getServerSnapshot);
  return { ...state, promptInstall: manager.promptInstall };
}
