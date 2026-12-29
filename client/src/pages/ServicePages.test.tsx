import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { leadSubmissionSchema } from "@shared/leadSubmission";
import { createGhlLeadPayload } from "@shared/leadPayload";

const mocks = vi.hoisted(() => ({ inquiry: vi.fn(() => ({ submitting: false, submitInquiry: vi.fn() })) }));
vi.mock("@/hooks/useMarketingInquiry", () => ({ useMarketingInquiry: mocks.inquiry }));
import Sunrooms from "./Sunrooms";
import RoomAdditions from "./RoomAdditions";
import Flooring from "./Flooring";
import Home from "./Home";
import Kitchens from "./Kitchens";
import Bathrooms from "./Bathrooms";
vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
import { sunroomsConfig, roomAdditionsConfig, flooringConfig } from "@/lib/servicePages";

const fixtures = [[Sunrooms, sunroomsConfig], [RoomAdditions, roomAdditionsConfig], [Flooring, flooringConfig]] as const;
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const count = (html: string, pattern: RegExp) => Array.from(html.matchAll(pattern)).length;
const expectedHeadlines = {
  sunrooms: "Sunrooms That Bring the Outdoors In",
  "room-additions": "Room Additions for Your Next Chapter",
  flooring: "New Flooring. A Whole New Feeling.",
};

for (const [Page, config] of fixtures) {
  describe(`${config.slug} service page`, () => {
    it("uses the approved phone-only header, Google eyebrow and matching hero", () => {
      const html = renderToStaticMarkup(<Page />);
      const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
      expect(count(header, /<a\b/g)).toBe(2);
      expect(header).toContain('href="/"');
      expect(header).toContain('href="tel:+12258103388"');
      expect(count(html, /<h1\b/g)).toBe(1);
      expect(html).toContain(config.headline);
      expect(html).toContain(config.headlineAccent);
      const heroHeading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
      expect(heroHeading.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()).toBe(expectedHeadlines[config.slug]);
      expect(html).not.toMatch(/on time and on budget/i);
      expect(html).toContain("4.7 on Google");
      expect(html).toContain("Baton Rouge &amp; New Orleans");
      expect(html).toContain("Get A Free Estimate");
      expect(html).not.toContain("offer-marquee");
      expect(mocks.inquiry).toHaveBeenCalledWith(config.source, config.title, config.description);
    });

    it("has three responsive forms with exact service options, unique IDs and first-form estimate jumps", () => {
      const html = renderToStaticMarkup(<Page />);
      expect(count(html, /<form\b/g)).toBe(3);
      expect(count(html, /id="contact-form"/g)).toBe(1);
      expect(count(html, /<button[^>]*type="submit"/g)).toBe(3);
      const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const location of ["first", "map", "estimate"]) {
        for (const field of ["name", "phone", "project", "details"]) {
          const id = `${config.slug}-${location}-${field}`;
          expect(html).toContain(`id="${id}"`);
          expect(html).toContain(`for="${id}"`);
        }
      }
      for (const option of config.projectOptions) expect(count(html, new RegExp(`<option[^>]*value="${escapeHtml(option)}"`, "g"))).toBe(3);
      expect(html).toContain("lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]");
      expect(html).toContain("sm:grid-cols-2");
      expect(html).toContain('href="#contact-form"');
      expect(html).not.toContain('href="#estimate-contact-form"');
      expect(html).not.toContain('href="#map-contact-form"');
      expect(html).toContain("Get Started");
    });

    it("keeps beige inspiration, white reviews, then the exact ownership heading and map/form structure", () => {
      const html = renderToStaticMarkup(<Page />);
      expect(html.indexOf(`id="${config.slug}-possibilities"`)).toBeLessThan(html.indexOf(`id="${config.slug}-reviews"`));
      expect(html).toMatch(new RegExp(`id="${config.slug}-possibilities"[^>]*bg-\\[#efe8dc\\]`));
      expect(html).toMatch(new RegExp(`id="${config.slug}-reviews"[^>]*bg-white`));
      expect(count(html, /elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4/g)).toBe(1);
      expect(count(html, /<iframe\b/g)).toBe(1);
      expect(html).toContain("Locally owned in Baton Rouge for over 45 years");
      expect(html.indexOf("Locally owned in Baton Rouge for over 45 years")).toBeLessThan(html.indexOf("<iframe"));
      expect(html).toContain("!1s0x8626bbececb7614f%3A0x4f800e435defd3f4");
      expect(html).toContain('title="Regal Remodelers location in Baton Rouge"');
      expect(html).toContain('referrerPolicy="strict-origin-when-cross-origin"');
      expect(html).toContain('loading="lazy"');
      expect(html).toContain("sm:min-h-[450px]");
      expect(html).not.toContain("elfsightcdn.com/platform.js");
    });

    it("removes image captions and AI disclaimers while preserving images and unrelated financing disclosures", () => {
      const html = renderToStaticMarkup(<Page />);
      expect(config.image).toMatch(/^\/assets\/media\/.*\.webp$/);
      expect(config.imageAlt.length).toBeGreaterThan(10);
      expect(count(html, new RegExp(`src="${config.image}"`, "g"))).toBe(2);
      expect(html).not.toContain("<figcaption");
      expect(html).not.toMatch(/design inspiration|ai-generated|not a completed Regal project|Your design and scope will be tailored to your home/i);
      expect(html).not.toContain("Before &amp; After");
      expect(html).not.toContain("Financing for qualified homeowners, subject to credit approval and lender terms.");
      expect(html).not.toContain("Explore financing");
      expect(html).not.toMatch(/Save \$|guaranteed approval|0% APR|as low as \$/i);
      expect(html).toContain("Subject to credit approval and lender terms");
      expect(html).toContain("Approval and terms are not guaranteed");
      expect(count(html, /<details\b/g)).toBe(5);
      expect(config.inclusions).toHaveLength(6);
      expect(config.steps).toHaveLength(4);
    });

    it("links to all service pages, gallery, financing and privacy", () => {
      const html = renderToStaticMarkup(<Page />);
      for (const path of ["/", "/kitchens", "/bathrooms", "/sunrooms", "/room-additions", "/flooring", "/gallery", "/financing", "/privacy-policy"]) expect(html).toContain(`href="${path}"`);
    });

    it.each(config.projectOptions)("validates and preserves '%s' with distinct CRM source attribution", option => {
      const input = leadSubmissionSchema.parse({ name: "Local Unit Test", phone: "(202) 555-0101", projectType: option, details: "Project planning request.", source: config.source, pagePath: `/${config.slug}`, pageUrl: `https://example.test/${config.slug}`, submissionId: "11111111-1111-4111-8111-111111111111" });
      const payload = createGhlLeadPayload({ ...input, project: input.projectType, submittedAt: "2026-11-21T00:00:00.000Z" });
      expect(payload.projectType).toBe(option);
      expect(payload.project.type).toBe(option);
      expect(payload.page_path).toBe(`/${config.slug}`);
      expect(payload.lead_source).toBe(`Regal Remodelers Website - ${config.source}`);
    });
  });
}

describe("Existing service navigation and new routes", () => {
  it.each([["homepage", Home], ["kitchen", Kitchens], ["bathroom", Bathrooms]] as const)("adds the three services to the %s footer without altering its phone header", (_, Page) => {
    const html = renderToStaticMarkup(<Page />);
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
    for (const path of ["/sunrooms", "/room-additions", "/flooring"]) expect(footer).toContain(`href="${path}"`);
    expect(count(html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "", /<a\b/g)).toBe(2);
  });

  it("registers all three lazy-loaded page entries", () => {
    const app = readFileSync("client/src/App.tsx", "utf8");
    for (const [name, path] of [["Sunrooms", "/sunrooms"], ["RoomAdditions", "/room-additions"], ["Flooring", "/flooring"]]) {
      expect(app).toContain(`lazy(() => import("./pages/${name}"))`);
      expect(app).toContain(`<Route path={"${path}"} component={${name}} />`);
    }
  });
});
