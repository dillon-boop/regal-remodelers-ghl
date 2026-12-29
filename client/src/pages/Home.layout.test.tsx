vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "./Home";

function render() {
  return renderToStaticMarkup(<Home />);
}

describe("Homepage bathroom-style layout", () => {
  it("starts with a logo-and-phone header and one estimate-focused hero CTA", () => {
    const html = render();
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    expect(header).toContain('href="tel:+12258103388"');
    expect(header).toContain("REGAL");
    expect(header.match(/<a\b/g)).toHaveLength(2);
    expect(header).not.toContain("<nav");
    expect(header).not.toContain("<button");
    expect(html).not.toContain("offer-marquee");
    expect(html).not.toContain("Current remodeling savings");
    const hero = html.match(/<main[^>]*>\s*(<section[\s\S]*?<\/section>)/)?.[1] ?? "";
    const headline = (hero.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "")
      .replace(/<br\b[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    expect(headline).toBe("Home Remodeling Done On Time and On Budget");
    expect(hero).toMatch(/<em[^>]*class="font-normal text-\[#d8b874\]"[^>]*>On Time<\/em>/);
    expect(hero).toContain("whole-home remodeling, and room additions");
    expect(hero.match(/<a\b/g)).toHaveLength(1);
    expect(hero).toContain('href="#contact-form"');
    expect(hero).toContain("Get A Free Estimate");
    expect(hero).toContain("4.7 on Google");
    expect(hero).toContain("Licensed &amp; Insured");
    expect(hero).toContain("100% financing available");
    expect(hero).not.toContain("100% financing available*");
    expect(hero).toContain("Full warranty");
  });

  it("places beige transformations immediately below the hero and white reviews directly afterward", () => {
    const html = render();
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
    const sectionIds = Array.from(main.matchAll(/<section\b[^>]*\bid="([^"]+)"/g), match => match[1]);
    expect(sectionIds).toEqual(["transformations", "reviews", "services", "why-regal", "process", "service-area", "estimate"]);
    expect(main).toMatch(/<\/section><section[^>]*id="transformations"/);
    const transformations = main.match(/<section[^>]*id="transformations"[\s\S]*?<\/section>/)?.[0] ?? "";
    expect(transformations).toContain("bg-[#efe8dc]");
    expect(transformations).toContain("aspect-square");
    expect(transformations).toContain("lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]");
    expect(transformations.indexOf('id="transformation-slideshow"')).toBeLessThan(transformations.indexOf('id="contact-form"'));
    const reviews = main.match(/<section[^>]*id="reviews"[\s\S]*?<\/section>/)?.[0] ?? "";
    expect(reviews).toContain("bg-white");
    expect(reviews).toContain("elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4");
    expect(reviews.indexOf("elfsight-app-")).toBeLessThan(reviews.indexOf("<iframe"));
    expect(reviews.indexOf("<iframe")).toBeLessThan(reviews.indexOf('id="map-contact-form"'));
    expect(reviews).not.toContain("Read all reviews on Google");
  });

  it("renders three accessible broad-scope forms and keeps estimate CTAs pointed to the first form", () => {
    const html = render();
    expect(html.match(/<form\b/g)).toHaveLength(3);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html.match(/href="#contact-form"/g)).toHaveLength(3);
    expect(html).not.toContain('href="#estimate"');
    expect(html).toContain('id="estimate-contact-form"');
    for (const option of ["Kitchen Remodel", "Bathroom Remodel", "Room Addition", "Renovate Multiple Rooms"]) {
      const escaped = option.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      expect(html.match(new RegExp(`<option[^>]*value="${escaped}"`, "g"))).toHaveLength(3);
    }
    expect(html.match(/Get Started/g)).toHaveLength(3);
    expect(html.match(/Speak with a certified design consultant/g)).toHaveLength(3);
    expect(html).toContain('href="/kitchens"');
    expect(html).toContain('href="/bathrooms"');
  });

  it("includes one responsive location map with the requested embed privacy and loading attributes", () => {
    const html = render();
    expect(html.match(/<iframe\b/g)).toHaveLength(1);
    const iframe = html.match(/<iframe[^>]*>/)?.[0] ?? "";
    expect(iframe).toContain("https://www.google.com/maps/embed?pb=");
    expect(iframe).toContain("0x4f800e435defd3f4");
    expect(iframe).toContain('title="Regal Remodelers location in Baton Rouge"');
    expect(iframe).toContain('loading="lazy"');
    expect(iframe).toContain('referrerPolicy="strict-origin-when-cross-origin"');
    expect(iframe).toContain("absolute inset-0 block size-full");
    expect(html).toContain("sm:min-h-[450px]");
  });
});
