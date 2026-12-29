import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  location: "/",
  effects: [] as Array<() => void | (() => void)>,
  dependencies: [] as unknown[][],
  reviewAlt: vi.fn(),
}));
vi.mock("react", async importOriginal => ({
  ...await importOriginal<typeof import("react")>(),
  useEffect: (effect: () => void | (() => void), dependencies: unknown[]) => {
    mocks.effects.push(effect);
    mocks.dependencies.push(dependencies);
  },
}));
vi.mock("wouter", () => ({ useLocation: () => [mocks.location, vi.fn()] }));
vi.mock("@/hooks/useReviewImageAltText", () => ({ useReviewImageAltText: mocks.reviewAlt }));

import SeoManager from "./SeoManager";
import * as seo from "@shared/seo";

// A deliberately small DOM mock: no browser environment or extra dependency.
class HeadElement {
  attributes: Record<string, string> = {};
  textContent = "";
  parentNode: MockHead | null = null;
  constructor(public tagName: string) {}
  setAttribute(name: string, value: string) { this.attributes[name] = value; }
  getAttribute(name: string) { return this.attributes[name] ?? null; }
  removeAttribute(name: string) { delete this.attributes[name]; }
  remove() {
    if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(item => item !== this);
    this.parentNode = null;
  }
  // Any unsafe HTML setter makes the test fail instead of silently succeeding.
  set innerHTML(_value: string) { throw new Error("Metadata must never use innerHTML"); }
}
class MockHead {
  children: HeadElement[] = [];
  appendChild(element: HeadElement) {
    element.parentNode = this;
    this.children.push(element);
    return element;
  }
  querySelectorAll(selector: string) {
    const selectors = selector.split(",").map(item => item.trim());
    return this.children.filter(element => selectors.some(part => {
      const match = part.match(/^(\w+)\[(\w+)(~=|=)"([^"]*)"\]$/);
      if (!match) throw new Error(`Unsupported selector: ${part}`);
      const [, tag, name, operator, value] = match;
      const actual = element.getAttribute(name);
      return element.tagName === tag && (operator === "~=" ? actual?.split(/\s+/).includes(value) : actual === value);
    }));
  }
}
let head: MockHead;
let doc: { title: string; head: MockHead; createElement: ReturnType<typeof vi.fn> };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.location = "/";
  mocks.effects = [];
  mocks.dependencies = [];
  head = new MockHead();
  doc = { title: "Initial server title", head, createElement: vi.fn((tag: string) => new HeadElement(tag)) };
  vi.stubGlobal("document", doc);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function add(tag: string, attributes: Record<string, string>, text = "") {
  const element = new HeadElement(tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  element.textContent = text;
  return head.appendChild(element);
}
function renderRoute(location: string) {
  mocks.location = location;
  expect(SeoManager()).toBeNull();
  return mocks.effects[mocks.effects.length - 1]();
}
function meta(key: string) {
  const elements = head.querySelectorAll(`meta[name="${key}"], meta[property="${key}"]`);
  expect(elements).toHaveLength(1);
  return elements[0];
}
function expectMetadata(location: string) {
  const page = seo.getSeoPage(location);
  const canonical = seo.getCanonicalUrl(page);
  const image = seo.getSeoImageUrl(page);
  expect(doc.title).toBe(page.title);
  const expected: Record<string, string> = {
    description: page.description,
    keywords: page.keywords.join(", "),
    robots: page.noindex ? "noindex,follow" : "index,follow,max-image-preview:large",
    "og:type": "website",
    "og:site_name": "Regal Remodelers",
    "og:url": canonical,
    "og:image": image,
    "og:title": page.title,
    "og:description": page.description,
    "og:image:alt": page.imageAlt,
    "twitter:card": "summary_large_image",
    "twitter:title": page.title,
    "twitter:description": page.description,
    "twitter:image": image,
    "twitter:image:alt": page.imageAlt,
  };
  for (const [key, value] of Object.entries(expected)) {
    const element = meta(key);
    expect(element.getAttribute("content")).toBe(value);
    const attribute = key.startsWith("og:") ? "property" : "name";
    expect(element.getAttribute(attribute)).toBe(key);
    expect(element.getAttribute(attribute === "name" ? "property" : "name")).toBeNull();
  }
  const links = head.querySelectorAll('link[rel~="canonical"]');
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("href")).toBe(canonical);
  const scripts = head.querySelectorAll('script[id="regal-seo-schema"]');
  expect(scripts).toHaveLength(1);
  expect(scripts[0].getAttribute("type")).toBe("application/ld+json");
  expect(JSON.parse(scripts[0].textContent)).toEqual(seo.getStructuredData(page));
}

describe("SeoManager", () => {
  it.each([
    "/", "/kitchens", "/bathrooms", "/sunrooms", "/room-additions", "/flooring",
    "/gallery", "/financing", "/privacy-policy", "/success", "/404",
  ])("sets complete shared metadata for %s", location => {
    renderRoute(location);
    expectMetadata(location);
    expect(mocks.dependencies).toEqual([[location]]);
  });

  it("updates kitchen → home without cleanup restoring stale page metadata", () => {
    const cleanup = renderRoute("/kitchens");
    expectMetadata("/kitchens");
    renderRoute("/");
    if (typeof cleanup === "function") cleanup();
    expectMetadata("/");
    expect(cleanup).toBeUndefined();
  });

  it("restores indexable robots after leaving the noindex success page", () => {
    renderRoute("/success");
    expect(meta("robots").getAttribute("content")).toBe("noindex,follow");
    renderRoute("/bathrooms");
    expectMetadata("/bathrooms");
    expect(meta("robots").getAttribute("content")).toBe("index,follow,max-image-preview:large");
  });

  it("uses shared not-found metadata and noindex for unknown paths", () => {
    renderRoute("/not-a-real-route?utm_source=ads#contact-form");
    expectMetadata("/not-a-real-route?utm_source=ads#contact-form");
    expect(doc.title).toBe(seo.getSeoPage("/404").title);
    expect(meta("robots").getAttribute("content")).toBe("noindex,follow");
  });

  it("adopts and deduplicates server tags, strips query/hash canonicals, and preserves unrelated head content", () => {
    const page = seo.getSeoPage("/kitchens");
    const managedKeys = [
      "description", "keywords", "robots", "og:type", "og:site_name", "og:url", "og:image",
      "og:title", "og:description", "og:image:alt", "twitter:card", "twitter:title",
      "twitter:description", "twitter:image", "twitter:image:alt",
    ];
    const originals = managedKeys.map(key => add("meta", { name: key, content: "Server content" }));
    managedKeys.forEach(key => add("meta", { property: key, content: "Duplicate content" }));
    const originalLink = add("link", { rel: "canonical", href: "https://example.com/old" });
    add("link", { rel: "alternate canonical", href: "https://example.com/duplicate" });
    const originalScript = add("script", { id: "regal-seo-schema", type: "application/ld+json" }, "{}");
    add("script", { id: "regal-seo-schema", type: "application/ld+json" }, "{}");
    const unrelated = [
      add("meta", { name: "viewport", content: "width=device-width" }),
      add("meta", { name: "google-site-verification", content: "Keep verification" }),
      add("link", { rel: "stylesheet", href: "/styles.css" }),
      add("script", { id: "analytics", src: "/analytics.js" }),
      add("script", { id: "unrelated-schema", type: "application/ld+json" }, '{"@type":"Thing"}'),
    ];
    const snapshots = unrelated.map(element => ({ attributes: { ...element.attributes }, textContent: element.textContent }));

    renderRoute("/kitchens?utm_source=google&gclid=test#contact-form");
    expectMetadata("/kitchens");
    expect(head.querySelectorAll('link[rel~="canonical"]')[0]).toBe(originalLink);
    expect(originalLink.getAttribute("href")).toBe(seo.getCanonicalUrl(page));
    expect(head.querySelectorAll('script[id="regal-seo-schema"]')[0]).toBe(originalScript);
    managedKeys.forEach((key, index) => expect(meta(key)).toBe(originals[index]));
    renderRoute("/kitchens?utm_source=other");
    renderRoute("/");
    expectMetadata("/");
    unrelated.forEach((element, index) => {
      expect(head.children).toContain(element);
      expect({ attributes: element.attributes, textContent: element.textContent }).toEqual(snapshots[index]);
    });
  });

  it("writes JSON-LD as inert text even when JSON contains HTML-like characters", () => {
    const payload = { "@context": "https://schema.org", name: '</script><script>alert("x")</script>&<>' };
    vi.spyOn(seo, "getStructuredData").mockReturnValueOnce(payload);
    renderRoute("/");
    const scripts = head.querySelectorAll('script[id="regal-seo-schema"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].textContent).toBe(JSON.stringify(payload));
    expect(JSON.parse(scripts[0].textContent)).toEqual(payload);
  });

  it("uses the review-image hook once with a stable root and only the approved widget image selector", () => {
    renderRoute("/");
    expect(mocks.reviewAlt).toHaveBeenCalledOnce();
    expect(mocks.reviewAlt).toHaveBeenCalledWith("#root", ".elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4 img");
  });

  it("does not access document during SSR", () => {
    vi.stubGlobal("document", undefined);
    expect(() => renderRoute("/kitchens")).not.toThrow();
  });

  it("keeps assigned pages and inquiry hooks from becoming competing metadata owners", () => {
    for (const path of [
      "client/src/pages/Home.tsx", "client/src/pages/Kitchens.tsx", "client/src/pages/Bathrooms.tsx",
      "client/src/pages/PrivacyPolicy.tsx", "client/src/pages/Success.tsx", "client/src/hooks/useMarketingInquiry.ts",
    ]) {
      const source = readFileSync(path, "utf8");
      expect(source).not.toMatch(/document\.title\s*=|meta\[name=["']description|previousTitle|previousDescription/);
    }
    const success = readFileSync("client/src/pages/Success.tsx", "utf8");
    expect(success).toContain('gtag?.("event", "conversion", {\n      send_to: "AW-11420410382/F7MQCPvx6vUcEI7E1sUq",\n      value: 1.0,\n      currency: "USD",\n    });');
    expect(success).toContain("window.scrollTo(0, 0);");
    for (const page of ["Home", "Kitchens", "Bathrooms"]) {
      const source = readFileSync(`client/src/pages/${page}.tsx`, "utf8");
      expect(source).not.toContain('aria-label="5 out of 5 stars"');
      expect(source).toContain('className="flex gap-0.5" aria-hidden="true"');
      expect(source).toContain("4.7 on Google");
    }
    for (const path of [
      "client/src/pages/Kitchens.tsx", "client/src/pages/Bathrooms.tsx", "client/src/pages/Success.tsx",
      "client/src/components/MarketingLayout.tsx",
    ]) {
      expect(readFileSync(path, "utf8")).toContain('src="/assets/media/regal-construction-emblem-bw_70e236ef.png" alt="Regal Remodelers logo"');
    }
  });
});
