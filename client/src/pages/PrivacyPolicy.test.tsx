import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PrivacyPolicy from "./PrivacyPolicy";
import Home from "./Home";
import Kitchens from "./Kitchens";
import Bathrooms from "./Bathrooms";
import Gallery from "./Gallery";
import Financing from "./Financing";
import Success from "./Success";
import FormPrivacyNotice from "@/components/FormPrivacyNotice";

vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));

const render = () => renderToStaticMarkup(<PrivacyPolicy />);

describe("Privacy policy page", () => {
  it("has the exact public route, branded layout, fixed update date, and working escape links", () => {
    const source = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
    expect(source).toContain('const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"))');
    expect(source).toContain('<Route path={"/privacy-policy"} component={PrivacyPolicy} />');
    const html = render();
    const headline = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "").replace(/<[^>]*>/g, "");
    expect(headline).toBe("Privacy Policy");
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('dateTime="2026-10-14"');
    expect(html).toContain("October 14, 2026");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/#contact-form"');
    expect(html).not.toContain('href="#contact-form"');
    expect(html).not.toContain("<form");
  });

  it("provides eleven real accessible table-of-contents destinations without duplicate IDs", () => {
    const html = render();
    const navigation = html.match(/<nav\b[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(navigation).toContain('aria-label="Privacy policy contents"');
    const anchors = Array.from(navigation.matchAll(/href="#([^\"]+)"/g), match => match[1]);
    expect(anchors).toHaveLength(11);
    for (const id of anchors) {
      expect(html).toContain(`id="${id}"`);
      expect(html).toContain(`aria-labelledby="${id}-heading"`);
      expect(html).toContain(`id="${id}-heading"`);
    }
    const ids = Array.from(html.matchAll(/\bid="([^\"]+)"/g), match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html).toContain("lg:grid-cols-[250px_minmax(0,1fr)]");
  });

  it("describes the currently collected fields, stored leads, owner alerts, and CRM delivery", () => {
    const html = render();
    for (const value of ["name, phone number, selected project type", "optional project details", "submission identifier", "application database", "HighLevel/LeadConnector", "Manus project-owner notification", "No fixed automatic deletion period", "project inquiry, not a loan application"]) expect(html).toContain(value);
    expect(html).toContain("Social Security numbers");
    expect(html).toContain("No internet transmission or storage system can be guaranteed completely secure");
    expect(html).not.toMatch(/100% secure|GDPR compliant|CCPA compliant|we never share|we never sell/i);
    expect(html).toContain("AI-assisted processing");
    expect(html).toContain("short project-summary phrase");
    expect(html).toContain("do not include the separate name or phone-number fields in the AI request");
  });

  it("discloses existing Google Ads conversion tracking, maps, fonts, reviews, and provider policies", () => {
    const html = render();
    for (const text of ["Google Ads", "conversion", "success page", "Google Maps", "Elfsight", "website fonts", "cookies"]) expect(html).toContain(text);
    for (const url of ["https://manus.im/privacy", "https://www.gohighlevel.com/privacy-policy", "https://policies.google.com/privacy", "https://elfsight.com/privacy-policy/", "https://policies.google.com/technologies/partner-sites", "https://myadcenter.google.com/"]) expect(html).toContain(`href="${url}"`);
    expect(html).toContain("does not disable tracking");
    expect(html).not.toContain("gtag(");
    expect(html).not.toContain("elfsight-app-");
  });

  it("provides verified contact methods and qualified privacy requests rather than invented commitments", () => {
    const html = render();
    expect(html).toContain("11636 Industriplex Blvd");
    expect(html).toContain("Baton Rouge, LA 70809");
    expect(html).toContain('href="tel:+12258103388"');
    expect(html).toContain("request access to, correction of, or deletion");
    expect(html).toContain("reply STOP");
    expect(html).toContain("children under 13");
    expect(html).not.toContain("mailto:");
    expect(html).not.toMatch(/deleted within \d+ days|guaranteed deletion/i);
  });
});

describe("Privacy navigation across existing pages", () => {
  it.each([
    ["homepage", Home, 3], ["kitchens", Kitchens, 3], ["bathrooms", Bathrooms, 3],
    ["gallery", Gallery, 1], ["financing", Financing, 1], ["success", Success, 0],
  ] as const)("links the %s footer and every contact form to the policy", (_, Page, formCount) => {
    const html = renderToStaticMarkup(<Page />);
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
    expect(footer.match(/href="\/privacy-policy"/g)).toHaveLength(1);
    const forms = Array.from(html.matchAll(/<form\b[\s\S]*?<\/form>/g), match => match[0]);
    expect(forms).toHaveLength(formCount);
    for (const form of forms) {
      expect(form).toContain('href="/privacy-policy"');
      expect(form).toContain("about your project");
      expect(form).not.toContain("Your information is private and secure");
    }
  });

  it.each([true, false])("keeps the privacy link keyboard accessible and readable in light=%s form variants", light => {
    const html = renderToStaticMarkup(<FormPrivacyNotice light={light} />);
    expect(html).toContain(light ? "text-[#666158]" : "text-white/65");
    expect(html).toContain("focus-visible:outline-2");
    expect(html).toContain('href="/privacy-policy"');
    expect(html).not.toContain("checkbox");
  });
});
