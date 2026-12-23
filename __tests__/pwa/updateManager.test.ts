import { createUpdateManager } from "@serwist/window";
import { describe, expect, it, vi } from "vitest";

const flush = () => new Promise((resolve) => setTimeout(resolve));

const setup = async ({ waiting = false, controlled = true } = {}) => {
  const worker = Object.assign(new EventTarget(), { postMessage: vi.fn() });
  const registration = Object.assign(new EventTarget(), {
    waiting: waiting ? worker : null,
    installing: null as typeof worker | null,
    update: vi.fn(async () => {}),
  });
  const container = Object.assign(new EventTarget(), {
    controller: controlled ? {} : null,
    ready: Promise.resolve(registration),
  });
  const reload = vi.fn();
  const manager = createUpdateManager({ container: container as unknown as ServiceWorkerContainer, reload });
  const unsubscribe = manager.subscribe(() => {});
  await flush();
  const takeOver = () => container.dispatchEvent(new Event("controllerchange"));
  return { worker, registration, manager, reload, takeOver, unsubscribe };
};

describe("createUpdateManager", () => {
  it("reports an already waiting worker without activating it", async () => {
    const { manager, worker, reload } = await setup({ waiting: true });
    expect(manager.getSnapshot().updateAvailable).toBe(true);
    expect(worker.postMessage).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("reports a worker that installs later", async () => {
    const { manager, registration, worker } = await setup();
    registration.installing = worker;
    registration.dispatchEvent(new Event("updatefound"));
    registration.waiting = worker;
    worker.dispatchEvent(new Event("statechange"));
    expect(manager.getSnapshot().updateAvailable).toBe(true);
  });

  it("reloads once, and only after the user applies the update", async () => {
    const { manager, worker, reload, takeOver } = await setup({ waiting: true });
    manager.applyUpdate();
    manager.applyUpdate();
    expect(worker.postMessage).toHaveBeenCalledExactlyOnceWith({ type: "SKIP_WAITING" });
    expect(reload).not.toHaveBeenCalled();
    takeOver();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("does not reload when another tab activates the update", async () => {
    const { manager, reload, takeOver } = await setup({ waiting: true });
    takeOver();
    expect(reload).not.toHaveBeenCalled();
    expect(manager.getSnapshot()).toMatchObject({ reloadRequired: true, updateAvailable: false });
    manager.applyUpdate();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("ignores the first install claiming the page", async () => {
    const { manager, reload, takeOver } = await setup({ controlled: false });
    takeOver();
    expect(manager.getSnapshot().reloadRequired).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("checks for updates through the registration", async () => {
    const { manager, registration } = await setup();
    await manager.checkForUpdate();
    expect(registration.update).toHaveBeenCalledOnce();
  });

  it("stops listening after unsubscribe", async () => {
    const { manager, takeOver, unsubscribe } = await setup();
    unsubscribe();
    takeOver();
    expect(manager.getSnapshot().reloadRequired).toBe(false);
  });

  it("is inert without service worker support", () => {
    const manager = createUpdateManager({ reload: vi.fn() });
    manager.subscribe(() => {})();
    manager.applyUpdate();
    expect(manager.getSnapshot()).toEqual(manager.getServerSnapshot());
  });
});
