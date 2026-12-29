import { describe, expect, it } from "vitest";
import { getCanonicalUrl, getSeoImageUrl, getSeoPage, getStructuredData, normalizeSeoPath, SEO_ORIGIN, SEO_PAGES } from "../shared/seo";
import { readFileSync } from "node:fs";

const routes = ["/", "/kitchens", "/bathrooms", "/sunrooms", "/room-additions", "/flooring", "/gallery", "/financing", "/privacy-policy", "/success", "/404"];

describe("Sitewide Regal SEO contract", () => {
  it("covers every explicit public route and has distinct titles and descriptions", () => {
    const app = readFileSync("client/src/App.tsx", "utf8");
    const appRoutes = Array.from(app.matchAll(/<Route path=\{"([^"]+)"\}/g), match => match[1]);
    expect(Object.keys(SEO_PAGES).sort()).toEqual(appRoutes.sort());
    expect(new Set(Object.values(SEO_PAGES).map(p => p.title)).size).toBe(routes.length);
    expect(new Set(Object.values(SEO_PAGES).map(p => p.description)).size).toBe(routes.length);
  });
  it.each(routes)("keeps %s within strict metadata limits with a trusted canonical and image", path => {
    const page = getSeoPage(path);
    expect(page.title.length).toBeGreaterThan(0);
    expect(page.title.length).toBeLessThanOrEqual(60);
    expect(page.description.length).toBeGreaterThanOrEqual(50);
    expect(page.description.length).toBeLessThanOrEqual(160);
    expect(page.keywords.length).toBeGreaterThanOrEqual(3);
    expect(page.keywords.length).toBeLessThanOrEqual(8);
    expect(new Set(page.keywords).size).toBe(page.keywords.length);
    expect(page.keywords.every(k => Boolean(k.trim()) && !k.includes(","))).toBe(true);
    expect(getCanonicalUrl(page)).toBe(`${SEO_ORIGIN}${path}`);
    expect(new URL(getSeoImageUrl(page)).origin).toBe(SEO_ORIGIN);
    expect(page.imageAlt.trim().length).toBeGreaterThan(0);
  });
  it("keeps the approved homepage description exactly 150 characters and six phrases", () => {
    expect(SEO_PAGES["/"].description).toBe("Regal Remodelers offers kitchen, bathroom and whole-home remodeling in Baton Rouge and New Orleans. Get a free in-home estimate for your next project.");
    expect(SEO_PAGES["/"].description.length).toBe(150);
    expect(SEO_PAGES["/"].keywords).toHaveLength(6);
  });
  it("canonicalizes query/hash and trailing slash variants without trusting incoming hosts", () => {
    for (const url of ["/kitchens/?utm_campaign=test&gclid=example#contact-form", "https://untrusted.example/kitchens?utm_source=test", "/kitchens/"]) {
      expect(getCanonicalUrl(getSeoPage(url))).toBe(`${SEO_ORIGIN}/kitchens`);
    }
    expect(normalizeSeoPath("/?gclid=example#contact-form")).toBe("/");
  });
  it("marks only success, explicit error and unknown routes noindex", () => {
    expect(Object.values(SEO_PAGES).filter(p => p.noindex).map(p => p.path)).toEqual(["/success", "/404"]);
    expect(getSeoPage("/missing-page")).toBe(SEO_PAGES["/404"]);
    expect(getSeoPage("/privacy-policy").noindex).toBe(false);
  });
  it.each(routes)("uses grounded business/page schema on %s with no invented review or financing data", path => {
    const schema = getStructuredData(getSeoPage(path)) as { "@context": string; "@graph": Array<Record<string, any>> };
    expect(schema["@context"]).toBe("https://schema.org");
    const business = schema["@graph"].find(item => item["@type"] === "HomeAndConstructionBusiness")!;
    expect(business.name).toBe("Regal Remodelers");
    expect(business.telephone).toBe("+12258103388");
    expect(business.address).toEqual({ "@type": "PostalAddress", streetAddress: "11636 Industriplex Blvd", addressLocality: "Baton Rouge", addressRegion: "LA", postalCode: "70809", addressCountry: "US" });
    expect(business.aggregateRating).toBeUndefined();
    expect(business.review).toBeUndefined();
    expect(business.openingHoursSpecification).toBeUndefined();
    expect(business.priceRange).toBeUndefined();
    const page = schema["@graph"].find(item => ["WebPage", "CollectionPage"].includes(item["@type"]))!;
    expect(page.url).toBe(getCanonicalUrl(getSeoPage(path)));
    const service = schema["@graph"].find(item => item["@type"] === "Service");
    if (SEO_PAGES[path].service) expect(service?.provider).toEqual({ "@id": `${SEO_ORIGIN}/#business` });
    else expect(service).toBeUndefined();
    expect(JSON.stringify(schema)).not.toMatch(/aggregateRating|Review|LoanOrCredit|FinancialService|priceRange/);
  });
});
