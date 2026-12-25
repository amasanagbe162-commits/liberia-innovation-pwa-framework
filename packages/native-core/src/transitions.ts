import { browserWindow, prefersReducedMotion } from "./store.js";

export type TransitionDirection = "forward" | "back" | "tab";

let latest = 0;

/**
 * Runs `update` inside a view transition where supported. Elsewhere, and for people who
 * ask for reduced motion, it just runs `update`.
 */
export const runTransition = async (
  update: () => void | Promise<void>,
  direction: TransitionDirection,
  win: Window | undefined = browserWindow(),
) => {
  const doc = win?.document;
  if (!doc || !("startViewTransition" in doc) || prefersReducedMotion(win)) {
    await update();
    return;
  }
  const id = ++latest;
  const root = doc.documentElement;
  root.dataset.nativeTransition = direction;
  const transition = doc.startViewTransition(() => update());
  // A skipped transition rejects these; the update has still happened.
  transition.ready.catch(() => {});
  transition.finished
    .catch(() => {})
    .finally(() => {
      if (id === latest) delete root.dataset.nativeTransition;
    });
  // Rejects only if `update` itself failed, which the caller should hear about.
  await transition.updateCallbackDone;
};
