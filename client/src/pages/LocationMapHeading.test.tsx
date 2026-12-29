vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Home from "./Home";
import Kitchens from "./Kitchens";
import Bathrooms from "./Bathrooms";

const heading = "Locally owned in Baton Rouge for over 45 years";
const pages = [
  { name: "homepage", file: "Home.tsx", Page: Home },
  { name: "kitchens", file: "Kitchens.tsx", Page: Kitchens },
  { name: "bathrooms", file: "Bathrooms.tsx", Page: Bathrooms },
];

describe("Local-ownership heading above every Google map embed", () => {
  it("covers all pages that contain Google map embeds", () => {
    const folder = fileURLToPath(new URL("./", import.meta.url));
    const mapPages = readdirSync(folder)
      .filter(file => file.endsWith(".tsx") && !file.includes(".test."))
      .filter(file => readFileSync(`${folder}/${file}`, "utf8").includes("google.com/maps/embed"))
      .sort();
    expect(mapPages).toEqual(pages.map(page => page.file).sort());
  });

  it.each(pages)("adds the exact heading above the $name map while preserving the form", ({ Page }) => {
    const html = renderToStaticMarkup(<Page />);
    expect(html.split(heading)).toHaveLength(2);
    const mapHeading = html.match(/<h3\b[^>]*>Locally owned in Baton Rouge for over 45 years<\/h3>/)?.[0] ?? "";
    expect(mapHeading).not.toBe("");
    expect(mapHeading).toContain("text-2xl");
    expect(mapHeading).toContain("sm:text-3xl");
    const widgetPosition = html.indexOf("elfsight-app-");
    const headingPosition = html.indexOf(heading);
    const mapPosition = html.indexOf("<iframe");
    const formPosition = html.indexOf('id="map-contact-form"');
    expect(widgetPosition).toBeLessThan(headingPosition);
    expect(headingPosition).toBeLessThan(mapPosition);
    expect(mapPosition).toBeLessThan(formPosition);
    expect(html).toContain('class="flex min-w-0 flex-col"');
    expect(html).toContain("relative min-h-[320px] min-w-0 flex-1");
    expect(html).toContain("sm:min-h-[450px]");
    expect(html).toContain("lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]");
    expect(html.match(/<iframe\b/g)).toHaveLength(1);
    const iframe = html.match(/<iframe\b[^>]*>/)?.[0] ?? "";
    expect(iframe).toContain("https://www.google.com/maps/embed?pb=");
    expect(iframe).toContain("0x4f800e435defd3f4");
    expect(iframe).toContain('title="Regal Remodelers location in Baton Rouge"');
    expect(iframe).toContain('loading="lazy"');
    expect(iframe).toContain('referrerPolicy="strict-origin-when-cross-origin"');
    expect(iframe).toContain("absolute inset-0 block size-full");
    expect(html.match(/<form\b/g)).toHaveLength(3);
    expect(html.match(/href="#contact-form"/g)).toHaveLength(3);
  });
});
