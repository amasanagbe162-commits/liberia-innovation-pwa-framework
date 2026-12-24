import { browserWindow, createStore } from "./store.js";

export interface LifecycleState {
  phase: "active" | "hidden" | "frozen";
  /** The page came back from the back/forward cache. */
  restored: boolean;
}

const INITIAL: LifecycleState = { phase: "active", restored: false };

/** There is no reliable "app closed" event on the web: save work when `hidden`. */
export const createLifecycle = (win: Window | undefined = browserWindow()) => {
  const store = createStore<LifecycleState>(INITIAL, () => {
    if (!win) return () => {};
    const doc = win.document;
    const abort = new AbortController();
    const { signal } = abort;
    const update = (phase: LifecycleState["phase"], restored = false) => {
      const current = store.get();
      if (current.phase !== phase || current.restored !== restored) store.set({ phase, restored });
    };
    const fromVisibility = () => update(doc.visibilityState === "hidden" ? "hidden" : "active");

    doc.addEventListener("visibilitychange", fromVisibility, { signal });
    doc.addEventListener("freeze", () => update("frozen"), { signal });
    doc.addEventListener("resume", fromVisibility, { signal });
    win.addEventListener("pagehide", () => update("hidden"), { signal });
    win.addEventListener("pageshow", (event) => update("active", (event as PageTransitionEvent).persisted), { signal });
    fromVisibility();
    return () => abort.abort();
  });

  return { subscribe: store.subscribe, getSnapshot: store.get, getServerSnapshot: () => INITIAL };
};
