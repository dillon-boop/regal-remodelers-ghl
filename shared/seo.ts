export const SEO_ORIGIN = "https://www.regalremodelersllc.com";

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  noindex: boolean;
  image: string;
  imageAlt: string;
  type?: string;
  service?: string;
};

const kitchenImage = "/assets/media/regal-hero-kitchen_b10a6be8.jpg";
const kitchenAlt = "Kitchen with custom cabinetry and brass fixtures";
const page = (path: string, title: string, description: string, keywords: string[], options: Partial<SeoPage> = {}): SeoPage => ({ path, title, description, keywords, noindex: false, image: kitchenImage, imageAlt: kitchenAlt, ...options });

// A single source of truth for server responses and client-side route navigation.
// All descriptions remain 50–160 characters and keyword lists contain 3–8 phrases.
export const SEO_PAGES: Record<string, SeoPage> = {
  "/": page("/", "Regal Remodelers | Baton Rouge & New Orleans Remodeling", "Regal Remodelers offers kitchen, bathroom and whole-home remodeling in Baton Rouge and New Orleans. Get a free in-home estimate for your next project.", ["kitchen remodeling", "bathroom remodeling", "whole-home remodeling", "room additions", "Baton Rouge remodeling", "New Orleans remodeling"]),
  "/kitchens": page("/kitchens", "Kitchen Remodeling in Baton Rouge | Regal Remodelers", "Regal Remodelers plans kitchen remodeling in Baton Rouge and New Orleans, from layout and cabinetry to finishes. Request a free in-home estimate.", ["Baton Rouge kitchen remodeling", "New Orleans kitchen remodeling", "kitchen layout planning", "custom kitchen cabinetry", "kitchen countertops and backsplash", "complete kitchen remodeling"], { service: "Kitchen remodeling" }),
  "/bathrooms": page("/bathrooms", "Bathroom Remodeling Baton Rouge | Regal Remodelers", "Regal Remodelers offers bathroom remodeling in Baton Rouge and New Orleans, including showers, tubs, tile and vanities. Get a free in-home estimate.", ["bathroom remodeling Baton Rouge", "bathroom remodeling New Orleans", "complete bathroom remodeling", "walk-in shower remodeling", "tub-to-shower conversion", "bathroom tile remodeling"], { service: "Bathroom remodeling", image: "/assets/media/regal-bathroom_e7e5194b.jpg", imageAlt: "Bathroom with custom tile and modern fixtures" }),
  "/sunrooms": page("/sunrooms", "Sunrooms in Baton Rouge & New Orleans | Regal Remodelers", "Plan new sunrooms, patio conversions and sunroom renovations in Baton Rouge and New Orleans with Regal Remodelers. Get a free in-home estimate.", ["sunroom construction", "sunroom additions", "patio-to-sunroom conversions", "sunroom renovations", "Baton Rouge sunrooms", "New Orleans sunrooms"], { service: "Sunrooms", image: "/assets/media/regal-sunroom-inspiration_69c6be69.webp", imageAlt: "Bright sunroom seating area with backyard views" }),
  "/room-additions": page("/room-additions", "Room Additions Baton Rouge & New Orleans | Regal Remodelers", "Plan bedroom, family room, home office or multi-room additions in Baton Rouge and New Orleans. Request a free in-home estimate from Regal Remodelers.", ["Baton Rouge room additions", "New Orleans room additions", "bedroom additions", "family room additions", "home office additions", "multi-room home additions"], { service: "Room additions", image: "/assets/media/regal-room-addition-inspiration_cccdaed9.webp", imageAlt: "Expanded family living space with large windows and neutral furnishings" }),
  "/flooring": page("/flooring", "Flooring in Baton Rouge & New Orleans | Regal Remodelers", "Regal Remodelers installs luxury vinyl plank, tile, hardwood and engineered wood flooring in Baton Rouge and New Orleans. Request a free estimate.", ["flooring installation Baton Rouge", "flooring installation New Orleans", "luxury vinyl plank flooring", "tile flooring installation", "hardwood flooring installation", "engineered wood flooring"], { service: "Flooring", image: "/assets/media/regal-flooring-inspiration_c3985e74.webp", imageAlt: "Warm wood flooring across an open living and dining space" }),
  "/gallery": page("/gallery", "Kitchen & Bathroom Gallery | Regal Remodelers", "Explore Regal Remodelers' kitchen and bathroom gallery with before-and-after comparisons. Find ideas for your Baton Rouge or New Orleans remodel.", ["kitchen remodeling gallery", "bathroom remodeling gallery", "kitchen before and after", "bathroom before and after", "Baton Rouge remodeling inspiration", "New Orleans remodeling inspiration"], { type: "CollectionPage", image: "/assets/media/7after_56dee190.webp", imageAlt: "Kitchen 07 after remodeling" }),
  "/financing": page("/financing", "Home Remodeling Financing | Regal Remodelers", "Explore home remodeling financing with Regal Remodelers in Baton Rouge and New Orleans. Financing is subject to credit approval and lender terms.", ["home remodeling financing", "kitchen remodeling financing", "bathroom remodeling financing", "room addition financing", "Baton Rouge remodeling financing", "New Orleans remodeling financing"], { image: "/assets/media/7after_56dee190.webp", imageAlt: "Kitchen 07 after remodeling" }),
  "/privacy-policy": page("/privacy-policy", "Privacy Policy | Regal Remodelers", "Read Regal Remodelers’ privacy policy for details on website inquiries, contact information, cookies, advertising, data retention, and privacy requests.", ["Regal Remodelers privacy policy", "website inquiry privacy", "contact information handling", "cookies and advertising", "inquiry data retention", "privacy requests"]),
  "/success": page("/success", "Thank You | Regal Remodelers", "Thank you for contacting Regal Remodelers. Our team will review your project details, answer your questions, and discuss the next step for your remodel.", ["remodeling request confirmation", "Regal Remodelers contact", "remodeling project inquiry", "remodeling consultation", "remodeling project planning", "remodeling next steps"], { noindex: true, image: "/assets/media/regal-consultation_d034ea60.jpg", imageAlt: "People reviewing home renovation plans" }),
  "/404": page("/404", "Page Not Found (404) | Regal Remodelers", "The page you requested could not be found or may have moved. Return to the Regal Remodelers homepage using Go Home to continue browsing the website.", ["Regal Remodelers page not found", "Regal Remodelers 404", "Regal Remodelers missing page", "Regal Remodelers unavailable page", "Regal Remodelers homepage", "Regal Remodelers site navigation"], { noindex: true }),
};

export function normalizeSeoPath(pathOrUrl: string): string {
  try {
    const path = new URL(pathOrUrl, SEO_ORIGIN).pathname;
    return path.length > 1 ? path.replace(/\/+$/, "") : path;
  } catch { return "/404"; }
}

export function getSeoPage(pathOrUrl: string): SeoPage {
  return SEO_PAGES[normalizeSeoPath(pathOrUrl)] ?? SEO_PAGES["/404"];
}

export function getCanonicalUrl(page: SeoPage): string {
  return `${SEO_ORIGIN}${page.path}`;
}

export function getSeoImageUrl(page: SeoPage): string {
  return new URL(page.image, SEO_ORIGIN).href;
}

export function getStructuredData(page: SeoPage): object {
  const canonical = getCanonicalUrl(page);
  const businessId = `${SEO_ORIGIN}/#business`;
  const websiteId = `${SEO_ORIGIN}/#website`;
  const graph: object[] = [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": businessId,
      name: "Regal Remodelers",
      url: `${SEO_ORIGIN}/`,
      telephone: "+12258103388",
      logo: `${SEO_ORIGIN}/assets/media/regal-construction-emblem-bw_70e236ef.png`,
      image: `${SEO_ORIGIN}${kitchenImage}`,
      address: { "@type": "PostalAddress", streetAddress: "11636 Industriplex Blvd", addressLocality: "Baton Rouge", addressRegion: "LA", postalCode: "70809", addressCountry: "US" },
      areaServed: ["Baton Rouge", "New Orleans", "Laplace", "Denham Springs", "Gonzales", "Prairieville"].map(name => ({ "@type": "City", name })),
      sameAs: ["https://www.google.com/maps/place/Regal+Remodelers/data=!4m2!3m1!1s0x0:0x4f800e435defd3f4"],
    },
    { "@type": "WebSite", "@id": websiteId, url: `${SEO_ORIGIN}/`, name: "Regal Remodelers", publisher: { "@id": businessId }, inLanguage: "en-US" },
    { "@type": page.type ?? "WebPage", "@id": `${canonical}#webpage`, url: canonical, name: page.title, description: page.description, isPartOf: { "@id": websiteId }, about: { "@id": businessId }, inLanguage: "en-US", ...(page.service ? { mainEntity: { "@id": `${canonical}#service` } } : {}) },
  ];
  if (page.service) graph.push({ "@type": "Service", "@id": `${canonical}#service`, name: page.service, serviceType: page.service, url: canonical, provider: { "@id": businessId }, areaServed: [{ "@type": "City", name: "Baton Rouge" }, { "@type": "City", name: "New Orleans" }] });
  // No self-serving review ratings, invented hours, prices or financing offers.
  return { "@context": "https://schema.org", "@graph": graph };
}
