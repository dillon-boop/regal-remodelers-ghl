import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));
vi.mock("@/hooks/useMarketingInquiry", () => ({ useMarketingInquiry: () => ({ submitting: false, submitInquiry: vi.fn() }) }));
import Home from "./Home";
import Kitchens from "./Kitchens";
import Bathrooms from "./Bathrooms";
import Gallery from "./Gallery";
import Financing from "./Financing";
import Sunrooms from "./Sunrooms";
import RoomAdditions from "./RoomAdditions";
import Flooring from "./Flooring";
import PrivacyPolicy from "./PrivacyPolicy";
import Success from "./Success";
import NotFound from "./NotFound";

const pages = [["/", Home], ["/kitchens", Kitchens], ["/bathrooms", Bathrooms], ["/gallery", Gallery], ["/financing", Financing], ["/sunrooms", Sunrooms], ["/room-additions", RoomAdditions], ["/flooring", Flooring], ["/privacy-policy", PrivacyPolicy], ["/success", Success]] as const;

describe("Sitewide source-rendered SEO accessibility", () => {
  it.each(pages)("gives every native image on %s a nonempty alternative and preserves one H1", (_, Page) => {
    const html = renderToStaticMarkup(<Page />);
    const images = Array.from(html.matchAll(/<img\b[^>]*>/g), match => match[0]);
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(image.match(/\balt="([^"]*)"/)?.[1]?.trim().length ?? 0).toBeGreaterThan(0);
    expect(Array.from(html.matchAll(/<h1\b/g))).toHaveLength(1);
  });
  it("uses a real homepage link on the 404 page while preserving the approved label", () => {
    const html = renderToStaticMarkup(<NotFound />);
    expect(html).toMatch(/<a\b[^>]*href="\/"[^>]*>[\s\S]*?Go Home[\s\S]*?<\/a>/);
    expect(html).toContain("Page Not Found");
    expect(html).toContain("404");
  });
});
