/** A small external store. `connect` runs while there is at least one listener. */
export const createStore = <T>(initial: T, connect?: () => () => void) => {
  let state = initial;
  let disconnect: (() => void) | undefined;
  const listeners = new Set<() => void>();

  return {
    get: () => state,
    set: (next: T) => {
      state = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) disconnect = connect?.();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) disconnect?.();
      };
    },
  };
};

export const browserWindow = (): Window | undefined => (typeof window === "undefined" ? undefined : window);

export const prefersReducedMotion = (win: Window | undefined) => win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
