import { useEffect } from "react";

const MAX_CONTEXT_LENGTH = 160;
const FALLBACK_ALT = "Image accompanying a Regal Remodelers customer review";

/** Use existing context or recognizable asset identifiers, never inferred review details. */
export function getReviewImageAltText(image: HTMLImageElement): string {
  for (const attribute of ["aria-label", "title"]) {
    const context = image.getAttribute(attribute)?.replace(/\s+/g, " ").trim();
    if (context) return context.slice(0, MAX_CONTEXT_LENGTH).trimEnd();
  }

  // Inspect identifiers only; do not load or follow image URLs.
  const source = (image.getAttribute("src") ?? "").split(/[?#]/)[0];
  const identifiers = `${image.getAttribute("class") ?? ""} ${source}`
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();

  if (/(?:^|[^a-z0-9])(?:logo|logotype)(?:[^a-z0-9]|$)/.test(identifiers)) {
    const googleLogo = /(?:^|[^a-z0-9])(?:google[-_ ](?:logo|logotype)|(?:logo|logotype)[-_ ]google)(?:[^a-z0-9]|$)/.test(identifiers)
      || /(?:^|\/)google\.(?:svg|png|webp|jpe?g|gif)$/i.test(source);
    return googleLogo ? "Google logo" : "Review platform logo";
  }

  if (/(?:^|[^a-z0-9])stars?(?:[^a-z0-9]|$)/.test(identifiers)) {
    return "Review rating star";
  }

  if (/(?:^|[^a-z0-9])(?:avatar|author|profile)(?:[^a-z0-9]|$)/.test(identifiers)) {
    return "Reviewer profile photo";
  }

  return FALLBACK_ALT;
}

/** Observe a stable root and fill only absent or blank alts on selected images. */
export function useReviewImageAltText(selector: string, imageSelector = "img"): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.querySelector(selector);
    if (!root) return;

    const fillMissingAlts = () => {
      root.querySelectorAll<HTMLImageElement>(imageSelector).forEach(image => {
        // Preserve authored alts, including their original whitespace. This also
        // prevents our own attribute mutations from triggering repeated writes.
        if (!image.getAttribute("alt")?.trim()) {
          image.setAttribute("alt", getReviewImageAltText(image));
        }
      });
    };

    fillMissingAlts();
    if (typeof MutationObserver === "undefined") return;

    const observer = new MutationObserver(fillMissingAlts);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["alt", "src", "title", "aria-label", "class"],
    });

    return () => observer.disconnect();
  }, [selector, imageSelector]);
}
