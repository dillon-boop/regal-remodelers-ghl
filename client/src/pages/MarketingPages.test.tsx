vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Gallery from "./Gallery";
import Financing from "./Financing";

for (const [name, Component, prefix] of [["gallery", Gallery, "gallery-inquiry"], ["financing", Financing, "financing-inquiry"]] as const) {
  describe(`${name} page`, () => {
    it("renders a phone-only header and working cross-page escape routes", () => {
      const html = renderToStaticMarkup(<Component />);
      const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
      expect(header).toContain('href="/"');
      expect(header).toContain('href="tel:+12258103388"');
      expect(header.match(/<a\b/g)).toHaveLength(2);
      expect(header).not.toContain("<nav");
      expect(header).not.toContain("<button");
      for (const path of ["/", "/kitchens", "/bathrooms", "/gallery", "/financing"]) expect(html).toContain(`href="${path}"`);
      expect(html).not.toContain("offer-marquee");
      expect(html.match(/<h1\b/g)).toHaveLength(1);
    });

    it("includes one first-form target, all project choices, and a Get Started submit button", () => {
      const html = renderToStaticMarkup(<Component />);
      expect(html.match(/<form\b/g)).toHaveLength(1);
      expect(html.match(/id="contact-form"/g)).toHaveLength(1);
      expect(html).toContain('href="#contact-form"');
      expect(html).toContain(`id="${prefix}-project"`);
      expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*required)[^>]*>/);
      expect(html).toMatch(/<input(?=[^>]*name="phone")(?=[^>]*required)[^>]*>/);
      expect(html).toMatch(/<select(?=[^>]*name="project")(?=[^>]*required)[^>]*>/);
      expect(html).toMatch(/<textarea[^>]*name="details"/);
      for (const option of ["Kitchen Remodel", "Bathroom Remodel", "Room Addition", "Renovate Multiple Rooms"]) expect(html).toMatch(new RegExp(`<option[^>]*value="${option}"`));
      expect(html).toContain("Get Started");
      const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });
}

describe("Gallery content", () => {
  it("renders twelve project cards and three filters using the existing real photography", () => {
    const html = renderToStaticMarkup(<Gallery />);
    expect(html.match(/data-project-id=/g)).toHaveLength(12);
    expect(html).toContain("All Remodels");
    expect(html).toContain("Kitchens");
    expect(html).toContain("Bathrooms");
    expect(html).toContain("/assets/media/7after_56dee190.webp");
    expect(html).toContain("View Before &amp; After");
    expect(html).not.toContain("elfsight-app-");
  });
});

describe("Financing content", () => {
  it("qualifies the existing financing offer without invented terms or a credit application", () => {
    const html = renderToStaticMarkup(<Financing />);
    expect(html).toContain("100% financing available*");
    expect(html).toContain("For qualified homeowners");
    expect(html).toContain("Subject to credit approval and lender terms");
    expect(html).toContain("Approval and terms are not guaranteed");
    expect(html).toContain("A project inquiry—not a loan application");
    expect(html.match(/<details\b/g)).toHaveLength(6);
    expect(html.match(/<summary\b/g)).toHaveLength(6);
    expect(html).toContain("APR");
    expect(html).toContain("total repayment amount");
    expect(html).not.toMatch(/\b0%\s*(?:interest|APR)|guaranteed approval|as low as \$|\$\d+\s*\/month/i);
    expect(html).not.toMatch(/name="(?:ssn|bank|credit|income)"/);
    expect(html).not.toContain("Apply Now");
  });
});
