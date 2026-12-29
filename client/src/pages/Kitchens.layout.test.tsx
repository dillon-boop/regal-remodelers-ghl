vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Kitchens from "./Kitchens";

const render = () => renderToStaticMarkup(<Kitchens />);
const section = (html: string, id: string) => html.match(new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?<\\/section>`))?.[0] ?? "";

describe("Kitchen page matching layout", () => {
  it("has only a logo and phone in the header, and one hero CTA to the first form", () => {
    const html = render();
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    expect(header).toContain("REGAL");
    expect(header).toContain('href="tel:+12258103388"');
    expect(header.match(/<a\b/g)).toHaveLength(2);
    expect(header).not.toContain("<nav");
    expect(header).not.toContain("<button");
    expect(html).not.toContain("offer-marquee");
    expect(html).not.toContain("Current kitchen savings");
    const hero = html.match(/<main[^>]*>\s*(<section[\s\S]*?<\/section>)/)?.[1] ?? "";
    const headline = hero.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(headline.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim()).toBe("Kitchen Remodeling with Zero Surprise Costs or Delays");
    const supportingCopy = hero.match(/<\/h1>\s*<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
    expect(supportingCopy).toBe("Built to perfection by certified craftsmen, delivered on schedule, and backed by a full warranty.");
    expect(hero.match(/<a\b/g)).toHaveLength(1);
    expect(hero).toContain('href="#contact-form"');
    expect(hero).toContain("Get A Free Estimate");
    expect(hero).toContain("4.7 on Google");
    expect(hero).toContain("Licensed &amp; Insured");
    expect(hero).toContain("Full warranty");
    expect(hero).toContain("100% financing available");
    expect(hero).not.toContain("100% financing available*");
  });

  it("puts the square slider and form under the hero, with white reviews immediately afterward", () => {
    const html = render();
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
    const ids = Array.from(main.matchAll(/<section\b[^>]*\bid="([^"]+)"/g), match => match[1]);
    expect(ids).toEqual(["kitchen-results", "kitchen-reviews", "included", "process", "faqs", "estimate"]);
    expect(main).toMatch(/<\/section><section[^>]*id="kitchen-results"/);
    const results = section(html, "kitchen-results");
    expect(results).toContain("bg-[#efe8dc]");
    expect(results).toContain("See Recent");
    expect(results).toContain("Transformations");
    expect(results).not.toContain("Compare seven completed");
    expect(results).toContain("lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]");
    expect(results).toContain("aspect-square");
    expect(results).toContain("/assets/media/7before_f9cd442e.webp");
    expect(results).toContain("/assets/media/7after_56dee190.webp");
    expect(results.indexOf('aria-roledescription="carousel"')).toBeLessThan(results.indexOf('id="contact-form"'));
    expect(results).not.toContain("Get a Free Kitchen Consultation");
    const reviews = section(html, "kitchen-reviews");
    expect(reviews).toContain("bg-white");
    expect(reviews).toContain("elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4");
    expect(reviews.indexOf("elfsight-app-")).toBeLessThan(reviews.indexOf("<iframe"));
    expect(reviews.indexOf("<iframe")).toBeLessThan(reviews.indexOf('id="map-contact-form"'));
    expect(reviews).not.toContain("Read all reviews on Google");
  });

  it("renders three unique kitchen forms and directs estimate links to the first one", () => {
    const html = render();
    expect(html.match(/<form\b/g)).toHaveLength(3);
    expect(html.match(/href="#contact-form"/g)).toHaveLength(3);
    expect(html).not.toContain('href="#estimate"');
    expect(html).toContain('id="estimate-contact-form"');
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const option of ["Complete Kitchen Remodel", "Cabinetry &amp; Countertops", "Layout Reconfiguration", "Kitchen Update", "Other"]) {
      expect(html.match(new RegExp(`<option[^>]*value="${option}"`, "g"))).toHaveLength(3);
    }
    expect(html.match(/Get Started/g)).toHaveLength(3);
    expect(html.match(/Speak with a certified design consultant/g)).toHaveLength(3);
    expect(html).toContain("What is included in a complete kitchen remodel?");
    expect(html).toContain("Custom cabinetry");
    expect(html).toContain("A clear kitchen remodeling");
    expect(html).toContain('href="/"');
  });

  it("uses the same responsive location iframe beneath reviews and left of the second form", () => {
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
