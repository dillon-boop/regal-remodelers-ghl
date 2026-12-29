import type { Express, Request } from "express";
import {
  SEO_ORIGIN,
  SEO_PAGES,
  getCanonicalUrl,
  getSeoPage,
  getStructuredData,
  type SeoPage,
} from "../shared/seo";

/** Escape text and quoted HTML/XML attributes without trusting configuration values. */
export function escapeHtmlAttribute(value: string): string {
  return value.replace(/[&<>"']/g, character => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

/** JSON is data, never executable markup, even if it contains a closing script tag. */
export function serializeJsonLd(value: object): string {
  const escapes: Record<string, string> = {
    "<": "\\u003c",
    ">": "\\u003e",
    "&": "\\u0026",
    "\u2028": "\\u2028",
    "\u2029": "\\u2029",
  };
  return JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    character => escapes[character]
  );
}

// Consume comments and raw-text elements as complete tokens. In particular, SEO-like
// strings inside analytics scripts, CSS, or comments must never be edited.
const HTML_TOKEN_SOURCE = String.raw`<!--[\s\S]*?-->|<![^>]*>|<(script|style|title|textarea)\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?<\/\1\s*>|<\/?[a-z][^\s/>]*(?:"[^"]*"|'[^']*'|[^'">])*?>`;
const OPENING_TAG = /^<[a-z][^\s/>]*(?:"[^"]*"|'[^']*'|[^'">])*?>/i;

function attributes(token: string): Record<string, string> {
  const opening = token.match(OPENING_TAG)?.[0] ?? "";
  const source = opening.replace(/^<[^\s/>]+/, "").replace(/\/?>$/, "");
  const result: Record<string, string> = {};
  const attribute =
    /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of Array.from(source.matchAll(attribute))) {
    const name = match[1].toLowerCase();
    // HTML uses the first attribute if invalid markup repeats an attribute name.
    if (!(name in result))
      result[name] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return result;
}

function isManagedHeadToken(token: string): boolean {
  if (/^<title\b/i.test(token)) return true;
  if (/^<script\b/i.test(token)) {
    return attributes(token).id === "regal-seo-schema";
  }
  if (/^<meta\b/i.test(token)) {
    const attrs = attributes(token);
    return [attrs.name, attrs.property].some(value => {
      const name = value?.toLowerCase();
      return (
        name === "description" ||
        name === "keywords" ||
        name === "robots" ||
        name?.startsWith("og:") ||
        name?.startsWith("twitter:")
      );
    });
  }
  if (/^<link\b/i.test(token)) {
    return (attributes(token).rel ?? "")
      .toLowerCase()
      .split(/\s+/)
      .includes("canonical");
  }
  return false;
}

export function getSeoStatus(page: SeoPage): number {
  return page.path === "/404" ? 404 : 200;
}

export function getRobotsContent(page: SeoPage): string {
  return page.noindex
    ? "noindex,follow"
    : "index,follow,max-image-preview:large";
}

/** Replace only managed tags within the actual head; leave the body byte-for-byte intact. */
export function renderSeoHtml(
  template: string,
  pathOrPage: string | SeoPage
): string {
  let headStart: number | undefined;
  let headEnd: number | undefined;
  for (const match of Array.from(
    template.matchAll(new RegExp(HTML_TOKEN_SOURCE, "gi"))
  )) {
    if (/^<body\b/i.test(match[0])) break;
    if (headStart === undefined && /^<head\b/i.test(match[0])) {
      headStart = match.index! + match[0].length;
    } else if (headStart !== undefined && /^<\/head\s*>/i.test(match[0])) {
      headEnd = match.index;
      break;
    }
  }
  // Never invent a head or risk rewriting a fragment, script, or body-only document.
  if (headStart === undefined || headEnd === undefined) return template;

  const page =
    typeof pathOrPage === "string" ? getSeoPage(pathOrPage) : pathOrPage;
  const canonical = getCanonicalUrl(page);
  const image = new URL(page.image, SEO_ORIGIN).href;
  const escape = escapeHtmlAttribute;
  const meta = (key: string, value: string, property = false) =>
    `    <meta ${property ? "property" : "name"}="${key}" content="${escape(value)}" />`;
  const tags = [
    `    <title>${escape(page.title)}</title>`,
    meta("description", page.description),
    meta("keywords", page.keywords.join(", ")),
    `    <link rel="canonical" href="${escape(canonical)}" />`,
    meta("robots", getRobotsContent(page)),
    meta("og:type", "website", true),
    meta("og:title", page.title, true),
    meta("og:description", page.description, true),
    meta("og:url", canonical, true),
    meta("og:image", image, true),
    meta("og:image:alt", page.imageAlt, true),
    meta("og:site_name", "Regal Remodelers", true),
    meta("twitter:card", "summary_large_image"),
    meta("twitter:title", page.title),
    meta("twitter:description", page.description),
    meta("twitter:image", image),
    meta("twitter:image:alt", page.imageAlt),
    `    <script id="regal-seo-schema" type="application/ld+json">${serializeJsonLd(getStructuredData(page))}</script>`,
  ];
  const head = template
    .slice(headStart, headEnd)
    .replace(new RegExp(HTML_TOKEN_SOURCE, "gi"), token =>
      isManagedHeadToken(token) ? "" : token
    );
  return (
    template.slice(0, headStart) +
    head +
    "\n" +
    tags.join("\n") +
    "\n  " +
    template.slice(headEnd)
  );
}

export function createRobotsTxt(): string {
  return `User-agent: *\nDisallow: /api/\n\nSitemap: ${SEO_ORIGIN}/sitemap.xml\n`;
}

export function createSitemapXml(): string {
  const urls = Array.from(
    new Set(
      Object.values(SEO_PAGES)
        .filter(page => !page.noindex)
        .map(page => getCanonicalUrl(page))
    )
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(url => `  <url><loc>${escapeHtmlAttribute(url)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
}

/** Register before Vite/static so public files cannot override current shared config. */
export function registerSeoRoutes(app: Express): void {
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    try {
      if (/[\u0000-\u001f\u007f]/.test(decodeURIComponent(req.path))) {
        res.status(404).type("text/plain").send("Not found");
        return;
      }
    } catch {
      res.status(404).type("text/plain").send("Not found");
      return;
    }
    next();
  });
  app.get("/index.html", (req, res) => {
    const queryStart = req.originalUrl.indexOf("?");
    const query = queryStart === -1 ? "" : req.originalUrl.slice(queryStart);
    // Preserve ad attribution exactly; this alias does not rewrite hosts or other URLs.
    res.redirect(308, `/${query}`);
  });
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(createRobotsTxt());
  });
  app.get("/sitemap.xml", (_req, res) => {
    res.type("application/xml").send(createSitemapXml());
  });
}

/** Keep API, tooling, storage, and missing asset requests out of the document fallback. */
export function isDocumentRequest(
  req: Pick<Request, "method" | "path" | "headers">
): boolean {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  let pathname: string;
  try {
    pathname = decodeURIComponent(req.path);
  } catch {
    return false;
  }
  if (
    /^\/(?:api|auth|storage|manus-storage|assets|images|fonts|src|node_modules|@vite|@id|@fs|__vite|__manus__)(?:\/|$)/i.test(
      pathname
    )
  ) {
    return false;
  }
  if (getSeoPage(req.path).path !== "/404") return true;
  // HTML URLs are document requests (but unknown ones still receive 404 metadata).
  if (/\.[^/]+\/*$/.test(pathname) && !/\.html?\/*$/i.test(pathname))
    return false;
  const accept = req.headers.accept;
  return (
    !accept || /(?:text\/html|application\/xhtml\+xml|\*\/\*)/i.test(accept)
  );
}
