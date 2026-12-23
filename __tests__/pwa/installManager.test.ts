import { createInstallManager } from "@serwist/window";
import { describe, expect, it, vi } from "vitest";

const ANDROID = "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";

const installEvent = (outcome: "accepted" | "dismissed" = "accepted") =>
  Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome }),
  });

const fakeWindow = ({
  userAgent = ANDROID,
  maxTouchPoints = 0,
  displayMode = "browser",
  standalone = false,
  early = undefined as Event | undefined,
} = {}) =>
  Object.assign(new EventTarget(), {
    navigator: { userAgent, maxTouchPoints, standalone },
    matchMedia: (query: string) => ({ matches: query === `(display-mode: ${displayMode})` }),
    __serwistInstallEvent: early,
  });

const setup = (options?: Parameters<typeof fakeWindow>[0]) => {
  const target = fakeWindow(options);
  const manager = createInstallManager({ target: target as unknown as Window });
  return { target, manager };
};

describe("createInstallManager", () => {
  it("is inert without a window", async () => {
    const manager = createInstallManager();
    expect(manager.getSnapshot().status).toBe("unknown");
    expect(await manager.promptInstall()).toBe("unavailable");
  });

  it("offers a prompt only after the browser does, and never opens it by itself", () => {
    const { target, manager } = setup();
    const listener = vi.fn();
    manager.subscribe(listener);
    expect(manager.getSnapshot().status).toBe("unavailable");
    const event = installEvent();
    target.dispatchEvent(event);
    expect(manager.getSnapshot().status).toBe("prompt");
    expect(listener).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
    expect(event.prompt).not.toHaveBeenCalled();
  });

  it.each(["accepted", "dismissed"] as const)("uses the event once (%s)", async (outcome) => {
    const { target, manager } = setup();
    const event = installEvent(outcome);
    target.dispatchEvent(event);
    const [first, second] = await Promise.all([manager.promptInstall(), manager.promptInstall()]);
    expect([first, second]).toEqual([outcome, "unavailable"]);
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(manager.getSnapshot().status).toBe("unavailable");
  });

  it("recovers when the browser refuses to prompt", async () => {
    const { target, manager } = setup();
    const event = installEvent();
    event.prompt.mockRejectedValue(new Error("already used"));
    target.dispatchEvent(event);
    expect(await manager.promptInstall()).toBe("unavailable");
    expect(manager.getSnapshot().status).toBe("unavailable");
  });

  it("keeps the event when it was called without a user gesture", async () => {
    const { target, manager } = setup();
    const event = installEvent();
    event.prompt.mockRejectedValueOnce(new DOMException("no user gesture", "NotAllowedError"));
    target.dispatchEvent(event);
    expect(await manager.promptInstall()).toBe("unavailable");
    expect(manager.getSnapshot().status).toBe("prompt");
    expect(await manager.promptInstall()).toBe("accepted");
  });

  it("trusts the browser over the in-app guess once it offers a prompt", () => {
    const { target, manager } = setup({ userAgent: `${ANDROID} Instagram 400.0` });
    target.dispatchEvent(installEvent());
    expect(manager.getSnapshot()).toEqual({ status: "prompt", inAppBrowser: false });
  });

  it("picks up an event captured before it was created", () => {
    const { manager } = setup({ early: installEvent() });
    expect(manager.getSnapshot().status).toBe("prompt");
  });

  it("reports installed after appinstalled", () => {
    const { target, manager } = setup({ early: installEvent() });
    target.dispatchEvent(new Event("appinstalled"));
    expect(manager.getSnapshot().status).toBe("installed");
    expect(target.__serwistInstallEvent).toBeNull();
  });

  it.each([{ displayMode: "standalone" }, { displayMode: "minimal-ui" }, { userAgent: IPHONE, standalone: true }])(
    "detects an installed app %o",
    (options) => {
      expect(setup(options).manager.getSnapshot().status).toBe("installed");
    },
  );

  it.each([{ userAgent: IPHONE }, { userAgent: IPAD, maxTouchPoints: 5 }])("asks for instructions on iOS and iPadOS", (options) => {
    expect(setup(options).manager.getSnapshot()).toEqual({ status: "ios", inAppBrowser: false });
  });

  it("does not treat a desktop Mac as iOS", () => {
    expect(setup({ userAgent: IPAD }).manager.getSnapshot().status).toBe("unavailable");
  });

  it.each([`${IPHONE} Instagram 400.0`, IPHONE.replace(" Safari/604.1", ""), `${ANDROID} [FB_IAB/FB4A]`])("flags in-app browsers", (userAgent) => {
    expect(setup({ userAgent }).manager.getSnapshot().inAppBrowser).toBe(true);
  });

  it("stops listening when destroyed", () => {
    const { target, manager } = setup();
    manager.destroy();
    target.dispatchEvent(installEvent());
    expect(manager.getSnapshot().status).toBe("unavailable");
  });
});
