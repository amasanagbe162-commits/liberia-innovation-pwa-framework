import { browserWindow } from "./store.js";

interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy(): void;
}

/**
 * Calls `handler` on a close request: Android Back where `CloseWatcher` exists, otherwise Escape.
 * For overlays built without `<dialog>`, which already handles this itself.
 */
export const onBackRequest = (handler: () => void, win: Window | undefined = browserWindow()) => {
  if (!win) return () => {};
  const Watcher = (win as Window & { CloseWatcher?: new () => CloseWatcherLike }).CloseWatcher;
  if (Watcher) {
    const watcher = new Watcher();
    watcher.onclose = handler;
    return () => watcher.destroy();
  }
  const onKey = (event: Event) => {
    if ((event as KeyboardEvent).key === "Escape") handler();
  };
  win.addEventListener("keydown", onKey);
  return () => win.removeEventListener("keydown", onKey);
};
