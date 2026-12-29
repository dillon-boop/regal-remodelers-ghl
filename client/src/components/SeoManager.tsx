import { useEffect } from "react";
import { useLocation } from "wouter";
import { getCanonicalUrl, getSeoImageUrl, getSeoPage, getStructuredData } from "@shared/seo";
import { useReviewImageAltText } from "@/hooks/useReviewImageAltText";

const REVIEW_IMAGES = ".elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4 img";

function setMeta(attribute: "name" | "property", key: string, content: string) {
  // Adopt initial server tags and remove only duplicates of keys we manage.
  const matches = Array.from(document.head.querySelectorAll<HTMLMetaElement>(
    `meta[name="${key}"], meta[property="${key}"]`,
  ));
  const meta = matches.shift() ?? document.createElement("meta");
  matches.forEach(duplicate => duplicate.remove());
  meta.removeAttribute(attribute === "name" ? "property" : "name");
  meta.setAttribute(attribute, key);
  meta.setAttribute("content", content);
  if (!meta.parentNode) document.head.appendChild(meta);
}

/** The sole client metadata owner, mounted outside lazy-route Suspense. */
export default function SeoManager() {
  const [location] = useLocation();
  // Observe a stable ancestor before any lazy review widget is inserted. Only
  // widget images are scanned; native page images retain their authored alts.
  useReviewImageAltText("#root", REVIEW_IMAGES);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const page = getSeoPage(location);
    const canonical = getCanonicalUrl(page);
    const image = getSeoImageUrl(page);
    document.title = page.title;

    setMeta("name", "description", page.description);
    setMeta("name", "keywords", page.keywords.join(", "));
    setMeta("name", "robots", page.noindex ? "noindex,follow" : "index,follow,max-image-preview:large");
    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", "Regal Remodelers");
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", image);
    setMeta("property", "og:title", page.title);
    setMeta("property", "og:description", page.description);
    setMeta("property", "og:image:alt", page.imageAlt);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", page.title);
    setMeta("name", "twitter:description", page.description);
    setMeta("name", "twitter:image", image);
    setMeta("name", "twitter:image:alt", page.imageAlt);

    const links = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel~="canonical"]'));
    const link = links.shift() ?? document.createElement("link");
    links.forEach(duplicate => duplicate.remove());
    link.setAttribute("rel", "canonical");
    link.setAttribute("href", canonical);
    if (!link.parentNode) document.head.appendChild(link);

    const scripts = Array.from(document.head.querySelectorAll<HTMLScriptElement>('script[id="regal-seo-schema"]'));
    const script = scripts.shift() ?? document.createElement("script");
    scripts.forEach(duplicate => duplicate.remove());
    script.setAttribute("id", "regal-seo-schema");
    script.setAttribute("type", "application/ld+json");
    script.textContent = JSON.stringify(getStructuredData(page));
    if (!script.parentNode) document.head.appendChild(script);
    // No cleanup restoring the previous route: it could race the next owner.
  }, [location]);

  return null;
}
