import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SEO_PAGES } from "@shared/seo";

vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
import Home from "./Home";

const index = readFileSync("client/index.html", "utf8");
const description = "Regal Remodelers offers kitchen, bathroom and whole-home remodeling in Baton Rouge and New Orleans. Get a free in-home estimate for your next project.";
const keywords = ["kitchen remodeling", "bathroom remodeling", "whole-home remodeling", "room additions", "Baton Rouge remodeling", "New Orleans remodeling"];
function content(name: string) {
  const tags = Array.from(index.matchAll(new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"[^>]*>`, "g")));
  expect(tags).toHaveLength(1);
  return tags[0][1];
}

describe("Homepage SEO maximums and image alternatives", () => {
  it("has exactly one description of 150 characters within the strict 50–160 limit", () => {
    const value = content("description");
    expect(value).toBe(description);
    expect(value.length).toBe(150);
    expect(value.length).toBeGreaterThanOrEqual(50);
    expect(value.length).toBeLessThanOrEqual(160);
  });
  it("has exactly six unique relevant keywords within the strict 3–8 limit", () => {
    const values = content("keywords").split(",").map(item => item.trim());
    expect(values).toEqual(keywords);
    expect(values).toHaveLength(6);
    expect(values.length).toBeGreaterThanOrEqual(3);
    expect(values.length).toBeLessThanOrEqual(8);
    expect(new Set(values).size).toBe(values.length);
    expect(values.every(Boolean)).toBe(true);
  });
  it("has a meaningful nonempty alt on every native homepage image, including both logos", () => {
    const html = renderToStaticMarkup(<Home />);
    const images = Array.from(html.matchAll(/<img\b[^>]*>/g), match => match[0]);
    expect(images).toHaveLength(9);
    for (const image of images) {
      const alt = image.match(/\balt="([^"]*)"/)?.[1];
      expect(alt?.trim().length ?? 0).toBeGreaterThan(0);
    }
    expect(images.filter(image => image.includes('alt="Regal Remodelers logo"'))).toHaveLength(2);
    expect(html).toContain('alt="Kitchen 07 before remodeling"');
    expect(html).toContain('alt="Kitchen 07 after remodeling"');
  });
  it("mounts sitewide review image coverage outside lazy Router and removes homepage-only ownership", () => {
    const app = readFileSync("client/src/App.tsx", "utf8");
    const manager = readFileSync("client/src/components/SeoManager.tsx", "utf8");
    const home = readFileSync("client/src/pages/Home.tsx", "utf8");
    expect(app).toContain('import SeoManager from "./components/SeoManager"');
    expect(app).toMatch(/<SeoManager\s*\/>\s*<Router\s*\/>/);
    expect(manager).toContain('useReviewImageAltText("#root", REVIEW_IMAGES)');
    expect(manager).toContain('".elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4 img"');
    expect(home).not.toContain("useReviewImageAltText");
  });
  it("preserves the title and homepage heading rather than adding SEO text to the visible layout", () => {
    expect(index.match(/<title>([^<]+)<\/title>/)?.[1]).toBe(SEO_PAGES["/"].title);
    const html = renderToStaticMarkup(<Home />);
    expect(Array.from(html.matchAll(/<h1\b/g))).toHaveLength(1);
    const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(heading.replace(/<br\b[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()).toBe("Home Remodeling Done On Time and On Budget");
  });
});
