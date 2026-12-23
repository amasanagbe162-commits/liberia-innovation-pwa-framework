export interface UpdateState {
  /** A new service worker is installed and waiting for the user's approval. */
  updateAvailable: boolean;
  /** `applyUpdate` was called and the new worker is taking over. */
  applying: boolean;
  /** A new worker took over without this tab asking. Reload when convenient. */
  reloadRequired: boolean;
}

export interface UpdateManagerOptions {
  /** @default navigator.serviceWorker */
  container?: ServiceWorkerContainer;
  /** @default () => location.reload() */
  reload?: () => void;
}

const INITIAL_STATE: UpdateState = { updateAvailable: false, applying: false, reloadRequired: false };

/**
 * Watches for service worker updates and never reloads unless `applyUpdate` is
 * called. The worker must be created with `skipWaiting: false`.
 */
export const createUpdateManager = (options: UpdateManagerOptions = {}) => {
  const container = options.container ?? (typeof navigator === "undefined" ? undefined : navigator.serviceWorker);
  const reload = options.reload ?? (() => location.reload());
  const listeners = new Set<() => void>();
  let state = INITIAL_STATE;
  let registration: ServiceWorkerRegistration | undefined;
  let stop: (() => void) | undefined;

  const setState = (next: Partial<UpdateState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };

  const start = (sw: ServiceWorkerContainer) => {
    const abort = new AbortController();
    const { signal } = abort;
    let hasController = !!sw.controller;

    const check = () => {
      if (registration?.waiting && sw.controller) setState({ updateAvailable: true });
    };
    const watch = (worker: ServiceWorker | null | undefined) => worker?.addEventListener("statechange", check, { signal });

    sw.addEventListener(
      "controllerchange",
      () => {
        // The first worker claiming an uncontrolled page is not an update.
        if (!hasController) {
          hasController = true;
          return;
        }
        if (state.applying) reload();
        else setState({ updateAvailable: false, reloadRequired: true });
      },
      { signal },
    );

    void sw.ready.then((ready) => {
      if (signal.aborted) return;
      registration = ready;
      ready.addEventListener("updatefound", () => watch(ready.installing), { signal });
      watch(ready.installing);
      check();
    });

    return () => abort.abort();
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (container && !stop) stop = start(container);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stop?.();
          stop = undefined;
        }
      };
    },
    getSnapshot: () => state,
    getServerSnapshot: () => INITIAL_STATE,
    applyUpdate: () => {
      if (state.reloadRequired) return reload();
      const waiting = registration?.waiting;
      if (!waiting || state.applying) return;
      setState({ applying: true });
      waiting.postMessage({ type: "SKIP_WAITING" });
    },
    checkForUpdate: async () => {
      await (registration ?? (await container?.getRegistration()))?.update();
    },
  };
};
