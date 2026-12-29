import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  effects: [] as Array<() => void | (() => void)>,
  dependencies: [] as unknown[][],
}));
vi.mock("react", async importOriginal => ({
  ...await importOriginal<typeof import("react")>(),
  useEffect: (effect: () => void | (() => void), dependencies: unknown[]) => {
    mocks.effects.push(effect);
    mocks.dependencies.push(dependencies);
  },
}));

import { getReviewImageAltText, useReviewImageAltText } from "./useReviewImageAltText";

const SELECTOR = ".elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4";
const REVIEW_IMAGES = `${SELECTOR} img`;
const FALLBACK = "Image accompanying a Regal Remodelers customer review";

function image(attributes: Record<string, string> = {}) {
  const values = { ...attributes };
  return {
    getAttribute: vi.fn((name: string) => values[name] ?? null),
    setAttribute: vi.fn((name: string, value: string) => { values[name] = value; }),
    removeAttribute: (name: string) => { delete values[name]; },
  };
}
type MockImage = ReturnType<typeof image>;
function altFor(attributes: Record<string, string>) {
  return getReviewImageAltText(image(attributes) as unknown as HTMLImageElement);
}

let images: MockImage[];
let root: { querySelectorAll: ReturnType<typeof vi.fn> };
let doc: { querySelector: ReturnType<typeof vi.fn> };
let observerCallback: MutationCallback;
let observe: ReturnType<typeof vi.fn>;
let disconnect: ReturnType<typeof vi.fn>;
let constructed: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.effects = [];
  mocks.dependencies = [];
  images = [];
  root = {
    querySelectorAll: vi.fn((selector: string) => selector === "img" ? images : []),
  };
  doc = { querySelector: vi.fn((selector: string) => selector === SELECTOR ? root : null) };
  observe = vi.fn();
  disconnect = vi.fn();
  constructed = vi.fn();
  vi.stubGlobal("document", doc);
  vi.stubGlobal("MutationObserver", class {
    constructor(callback: MutationCallback) {
      constructed();
      observerCallback = callback;
    }
    observe = observe;
    disconnect = disconnect;
  });
});
afterEach(() => vi.unstubAllGlobals());

function mount(selector = SELECTOR, imageSelector = "img") {
  useReviewImageAltText(selector, imageSelector);
  return mocks.effects[mocks.effects.length - 1]();
}
function notify(type: MutationRecord["type"], attributeName: string | null = null) {
  observerCallback(
    [{ type, attributeName } as MutationRecord],
    {} as MutationObserver,
  );
}

describe("review image descriptions", () => {
  it("prefers the image aria-label, then title, with normalized whitespace", () => {
    expect(altFor({ "aria-label": "  Customer\n review photo  ", title: "Other description" }))
      .toBe("Customer review photo");
    expect(altFor({ "aria-label": " \t ", title: "  Review\t attachment  " }))
      .toBe("Review attachment");
  });

  it.each(["aria-label", "title"])("bounds %s context to 160 characters", attribute => {
    const result = altFor({ [attribute]: "x".repeat(200) });
    expect(result).toHaveLength(160);
    expect(result).toBe("x".repeat(160));
  });

  it.each([
    [{ class: "eapp-reviews-avatar-image" }, "Reviewer profile photo"],
    [{ class: "AuthorPhoto" }, "Reviewer profile photo"],
    [{ src: "/images/profile/photo.png" }, "Reviewer profile photo"],
    [{ class: "eapp-reviews-google-logo" }, "Google logo"],
    [{ src: "/assets/google-logo.svg" }, "Google logo"],
    [{ class: "platform-logo", src: "/assets/google.svg" }, "Google logo"],
    [{ class: "eapp-reviews-platform-logo", src: "/assets/platform.svg" }, "Review platform logo"],
    [{ class: "logo", src: "https://googleusercontent.com/unknown.png" }, "Review platform logo"],
    [{ src: "/assets/logo.svg?platform=google-logo" }, "Review platform logo"],
    [{ class: "eapp-reviews-rating-star" }, "Review rating star"],
    [{ src: "/assets/stars.png" }, "Review rating star"],
    [{ class: "reviewer-star" }, "Review rating star"],
    [{ class: "review-photo", src: "/assets/unidentified-123.jpg" }, FALLBACK],
    [{ src: "/projects/roof.jpg" }, FALLBACK],
    [{ src: "/images/starling.jpg" }, FALLBACK],
    [{ src: "https://googleusercontent.com/123.jpg" }, FALLBACK],
    [{ "aria-label": "   ", title: "\t" }, FALLBACK],
  ] as const)("uses recognizable identifiers conservatively: %j", (attributes, expected) => {
    expect(altFor(attributes)).toBe(expected);
  });
});

describe("useReviewImageAltText", () => {
  it("fills existing missing, empty, and whitespace alts while preserving authored alts", () => {
    images = [
      image({ class: "avatar", src: "/profile.png" }),
      image({ alt: "", title: "Review attachment" }),
      image({ alt: " \n\t " }),
      image({ alt: "  Original accessible description  ", title: "Do not replace" }),
    ];
    mount();
    expect(images.map(item => item.getAttribute("alt"))).toEqual([
      "Reviewer profile photo", "Review attachment", FALLBACK,
      "  Original accessible description  ",
    ]);
    expect(images[3].setAttribute).not.toHaveBeenCalled();
    images.slice(0, 3).forEach(item => {
      expect(item.setAttribute).toHaveBeenCalledOnce();
      expect(item.setAttribute.mock.calls[0][0]).toBe("alt");
    });
    expect(images[0].getAttribute("src")).toBe("/profile.png");
    expect(images[0].getAttribute("class")).toBe("avatar");
  });

  it("observes only the widget subtree and the relevant attributes", () => {
    mount();
    expect(doc.querySelector).toHaveBeenCalledOnce();
    expect(doc.querySelector).toHaveBeenCalledWith(SELECTOR);
    expect(root.querySelectorAll).toHaveBeenCalledOnce();
    expect(root.querySelectorAll).toHaveBeenCalledWith("img");
    expect(observe).toHaveBeenCalledOnce();
    expect(observe).toHaveBeenCalledWith(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["alt", "src", "title", "aria-label", "class"],
    });
    expect(mocks.dependencies).toEqual([[SELECTOR, "img"]]);
  });

  it("watches the stable app root before widget startup and covers widgets replaced on navigation", () => {
    doc.querySelector.mockImplementation((selector: string) => selector === "#root" ? root : null);
    root.querySelectorAll.mockImplementation((selector: string) => selector === REVIEW_IMAGES ? images : []);
    const nativeImage = image({ src: "/native-page-photo.jpg" });
    const cleanup = mount("#root", REVIEW_IMAGES);
    expect(doc.querySelector).toHaveBeenCalledWith("#root");
    expect(observe).toHaveBeenCalledWith(root, expect.objectContaining({ childList: true, subtree: true }));
    expect(mocks.dependencies).toEqual([["#root", REVIEW_IMAGES]]);
    expect(images).toHaveLength(0);

    // The lazy widget and its first image arrive after the app effect mounted.
    images = [image({ class: "author-avatar" }), image({ alt: "Authored review photo" })];
    notify("childList");
    expect(images[0].getAttribute("alt")).toBe("Reviewer profile photo");
    expect(images[1].setAttribute).not.toHaveBeenCalled();

    // Remove one route's widget; a different route inserts a new widget later.
    images = [];
    notify("childList");
    images = [image({ src: "/assets/google-logo.svg" })];
    notify("childList");
    expect(images[0].getAttribute("alt")).toBe("Google logo");
    expect(constructed).toHaveBeenCalledOnce();
    expect(root.querySelectorAll.mock.calls.every(([selector]) => selector === REVIEW_IMAGES)).toBe(true);
    expect(nativeImage.getAttribute("alt")).toBeNull();
    expect(nativeImage.setAttribute).not.toHaveBeenCalled();
    if (typeof cleanup === "function") cleanup();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("fills asynchronously inserted images and lazy rerender replacements", () => {
    mount();
    const lateImage = image({ src: "/assets/star.png" });
    images.push(lateImage);
    notify("childList");
    expect(lateImage.getAttribute("alt")).toBe("Review rating star");
    images = [image({ class: "author-avatar" })];
    notify("childList");
    expect(images[0].getAttribute("alt")).toBe("Reviewer profile photo");
  });

  it.each(["alt", "src", "title", "aria-label", "class"])(
    "fills missing alts after a %s attribute mutation without overwriting existing text",
    attribute => {
      const item = image();
      images.push(item);
      mount();
      item.removeAttribute("alt");
      if (attribute === "alt") item.setAttribute("alt", " \t ");
      if (attribute === "src") item.setAttribute("src", "/assets/google-logo.svg");
      if (attribute === "title") item.setAttribute("title", "Customer review attachment");
      if (attribute === "aria-label") item.setAttribute("aria-label", "Customer review attachment");
      if (attribute === "class") item.setAttribute("class", "profile-image");
      notify("attributes", attribute);
      const expected = attribute === "src" ? "Google logo"
        : attribute === "class" ? "Reviewer profile photo"
        : attribute === "alt" ? FALLBACK : "Customer review attachment";
      expect(item.getAttribute("alt")).toBe(expected);
      item.setAttribute.mockClear();
      notify("attributes", "alt");
      notify("attributes", attribute);
      expect(item.setAttribute).not.toHaveBeenCalled();
    },
  );

  it("does not change an existing alt when lazy loading changes the image source", () => {
    const item = image({ alt: "Existing review image", src: "/placeholder.png" });
    images.push(item);
    mount();
    item.setAttribute("src", "/assets/profile.png");
    item.setAttribute.mockClear();
    notify("attributes", "src");
    expect(item.getAttribute("alt")).toBe("Existing review image");
    expect(item.setAttribute).not.toHaveBeenCalled();
  });

  it("leaves page images, inline SVGs, and iframes outside the img scan untouched", () => {
    const pageImage = image({ src: "/homepage.jpg" });
    const svg = image({ title: "Rating graphic" });
    const iframe = image({ title: "Reviews" });
    images.push(image());
    mount();
    notify("childList");
    expect(pageImage.getAttribute("alt")).toBeNull();
    [pageImage, svg, iframe].forEach(item => expect(item.setAttribute).not.toHaveBeenCalled());
    expect(root.querySelectorAll.mock.calls.every(([selector]) => selector === "img")).toBe(true);
    expect(doc.querySelector.mock.calls).toEqual([[SELECTOR]]);
  });

  it("disconnects the observer on unmount", () => {
    const cleanup = mount();
    expect(disconnect).not.toHaveBeenCalled();
    if (typeof cleanup === "function") cleanup();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("safely returns when the widget root is missing", () => {
    expect(mount(".absent-widget")).toBeUndefined();
    expect(root.querySelectorAll).not.toHaveBeenCalled();
    expect(constructed).not.toHaveBeenCalled();
  });

  it("is safe when document is absent during SSR", () => {
    vi.stubGlobal("document", undefined);
    expect(() => mount()).not.toThrow();
    expect(constructed).not.toHaveBeenCalled();
  });

  it("still fills existing images when MutationObserver is unavailable", () => {
    vi.stubGlobal("MutationObserver", undefined);
    images.push(image());
    expect(mount()).toBeUndefined();
    expect(images[0].getAttribute("alt")).toBe(FALLBACK);
    expect(constructed).not.toHaveBeenCalled();
  });
});
