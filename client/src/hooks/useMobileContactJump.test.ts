import { afterEach, describe, expect, it, vi } from "vitest";

const effectState = vi.hoisted(() => ({ cleanup: undefined as (() => void) | undefined }));
vi.mock("react", () => ({
  useEffect: (callback: () => void | (() => void)) => {
    const cleanup = callback();
    effectState.cleanup = typeof cleanup === "function" ? cleanup : undefined;
  },
}));

import { useMobileContactJump } from "./useMobileContactJump";

function setup(mobile = true) {
  vi.useFakeTimers();
  let listener: ((event: MouseEvent) => void) | undefined;
  const scrollIntoView = vi.fn();
  const replaceState = vi.fn();
  class MockElement {
    constructor(private href: string) {}
    closest() {
      return { getAttribute: () => this.href };
    }
  }
  vi.stubGlobal("Element", MockElement);
  vi.stubGlobal("window", {
    matchMedia: vi.fn(() => ({ matches: mobile })),
    location: { href: "https://regal.example/bathrooms" },
    history: { replaceState },
    setTimeout,
    clearTimeout,
  });
  vi.stubGlobal("document", {
    getElementById: vi.fn((id: string) => id === "contact-form" ? { scrollIntoView } : null),
    addEventListener: vi.fn((_type: string, callback: (event: MouseEvent) => void) => { listener = callback; }),
    removeEventListener: vi.fn(),
  });
  useMobileContactJump("contact-form");
  function click(href: string) {
    const preventDefault = vi.fn();
    listener?.({ target: new MockElement(href), preventDefault } as unknown as MouseEvent);
    return preventDefault;
  }
  return { click, scrollIntoView, replaceState };
}

afterEach(() => {
  effectState.cleanup?.();
  effectState.cleanup = undefined;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useMobileContactJump", () => {
  it("aligns a direct first-form link to the top of the form on mobile", () => {
    const { click, scrollIntoView, replaceState } = setup();
    expect(click("#contact-form")).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(scrollIntoView).toHaveBeenCalledTimes(5);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "auto", block: "start" });
    expect((replaceState.mock.calls[0][2] as URL).hash).toBe("#contact-form");
  });

  it("preserves the existing homepage and kitchen mobile estimate-link behavior", () => {
    const { click, scrollIntoView, replaceState } = setup();
    expect(click("#estimate")).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(scrollIntoView).toHaveBeenCalledTimes(5);
    expect((replaceState.mock.calls[0][2] as URL).hash).toBe("#estimate");
  });

  it("does not intercept phone or project-gallery links", () => {
    const { click, scrollIntoView, replaceState } = setup();
    expect(click("tel:+12258103388")).not.toHaveBeenCalled();
    expect(click("#bathroom-results")).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(replaceState).not.toHaveBeenCalled();
  });

  it("leaves desktop links to their native anchor behavior", () => {
    const { click, scrollIntoView, replaceState } = setup(false);
    expect(click("#contact-form")).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(replaceState).not.toHaveBeenCalled();
  });
});
