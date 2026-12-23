import { createUpdateManager } from "@serwist/window";
import { useState, useSyncExternalStore } from "react";

/**
 * Opt-in update notifications. Use with `skipWaiting: false` in the service
 * worker and `reloadOnOnline={false}` on `SerwistProvider`.
 */
export const useServiceWorkerUpdate = () => {
  const [manager] = useState(() => createUpdateManager());
  const state = useSyncExternalStore(manager.subscribe, manager.getSnapshot, manager.getServerSnapshot);
  return { ...state, applyUpdate: manager.applyUpdate, checkForUpdate: manager.checkForUpdate };
};
