import express from "express";
import fs from "node:fs";
import http, { type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createServer as createViteServer } from "vite";
import {
  SEO_ORIGIN,
  SEO_PAGES,
  getCanonicalUrl,
  getSeoPage,
  getStructuredData,
  type SeoPage,
} from "../shared/seo";
import { serveStatic, setupVite } from "./_core/vite";
import {
  createRobotsTxt,
  createSitemapXml,
  escapeHtmlAttribute,
  getSeoStatus,
  isDocumentRequest,
  renderSeoHtml,
  serializeJsonLd,
} from "./seoHtml";

// No running Vite server, plugins, browser, external integrations, or credentials.
vi.mock("../vite.config", () => ({ default: {} }));
vi.mock("vite", () => ({ createServer: vi.fn() }));

const trackingScript = `<script async src="https://www.googletagmanager.com/gtag/js?id=AW-11420410382"></script>
<script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('config', 'AW-11420410382');</script>`;
const resizeScript = `<script id="regal-resize-observer-frame">window.ResizeObserver = window.ResizeObserver;</script>`;
const trickyScript = `<script id="keep-script">const sample = '<meta name="description" content="literal"><title>literal</title></head>'; const another = '<script id="regal-seo-schema">';</script>`;
const body = `<body data-utm="keep&exact">
  <div id="root"><span>Unchanged layout & text</span></div>
  <meta name="description" content="do not edit body metadata">
  <script id="regal-seo-schema" type="application/ld+json">{"body":"untouched"}</script>
  <script type="module" src="/assets/app.js"></script>
  <script defer src="%VITE_ANALYTICS_ENDPOINT%/umami" data-website-id="%VITE_ANALYTICS_WEBSITE_ID%"></script>
</body></html>`;
const template = `<!doctype html><html lang="en"><head data-test=">">
${trackingScript}
${resizeScript}
${trickyScript}
<!-- <title>Comment title</title><meta name="description" content="comment"> -->
<style>.literal::after { content: '<meta name="keywords" content="CSS">'; }</style>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
<meta name="theme-color" content="#11110f" />
<meta name="custom-site-meta" content="untouched" />
<meta property="article:author" content="untouched" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Manrope" rel="stylesheet" />
<script src="https://elfsightcdn.com/platform.js" async></script>
<title>Old title</title><TITLE>Duplicate old title</TITLE>
<meta name="description" content="old"><meta content='duplicate' NAME='DESCRIPTION'>
<META NAME=keywords content='old keywords'>
<meta property="og:title" content="old"><meta name="og:custom" content="old">
<meta name="twitter:card" content="old"><meta property="twitter:extra" content="old">
<meta name="ROBOTS" content="old"><link href='/old' rel='alternate canonical'>
<script type="application/ld+json" id="regal-seo-schema">{"old":true}</script>
<script id="unmanaged-schema" type="application/ld+json">{"preserve":true}</script>
</head>${body}`;

function head(html: string): string {
  // Use the final real closing head; fixtures deliberately contain a literal one in JS.
  return html.slice(html.indexOf("<head"), html.lastIndexOf("</head>"));
}
function schema(html: string): object {
  const json = head(html).match(
    /<script id="regal-seo-schema" type="application\/ld\+json">([\s\S]*?)<\/script>/
  )?.[1];
  expect(json).toBeDefined();
  return JSON.parse(json!);
}
function expectMetadata(html: string, page: SeoPage): void {
  const content = head(html);
  expect(content).toContain(
    `<title>${escapeHtmlAttribute(page.title)}</title>`
  );
  expect(content).toContain(
    `<meta name="description" content="${escapeHtmlAttribute(page.description)}" />`
  );
  expect(content).toContain(
    `<meta name="keywords" content="${escapeHtmlAttribute(page.keywords.join(", "))}" />`
  );
  expect(content).toContain(
    `<link rel="canonical" href="${getCanonicalUrl(page)}" />`
  );
  expect(content).toContain(
    `content="${page.noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}"`
  );
  expect(schema(html)).toEqual(getStructuredData(page));
  for (const [key, value] of Object.entries({
    "og:type": "website",
    "og:title": page.title,
    "og:description": page.description,
    "og:url": getCanonicalUrl(page),
    "og:image": new URL(page.image, SEO_ORIGIN).href,
    "og:image:alt": page.imageAlt,
    "og:site_name": "Regal Remodelers",
    "twitter:card": "summary_large_image",
    "twitter:title": page.title,
    "twitter:description": page.description,
    "twitter:image": new URL(page.image, SEO_ORIGIN).href,
    "twitter:image:alt": page.imageAlt,
  })) {
    expect(content).toContain(
      `="${key}" content="${escapeHtmlAttribute(value)}" />`
    );
  }
}

interface HttpResult {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}
async function listen(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
}
async function close(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
}
async function request(
  server: Server,
  pathname: string,
  method = "GET",
  payload?: string,
  accept = "text/html"
): Promise<HttpResult> {
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Fixture is not listening");
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: "127.0.0.1",
        port: address.port,
        path: pathname,
        method,
        headers: {
          Accept: accept,
          ...(payload ? { "Content-Type": "application/json" } : {}),
        },
      },
      res => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", chunk => {
          responseBody += chunk;
        });
        res.on("end", () =>
          resolve({
            status: res.statusCode!,
            headers: res.headers,
            body: responseBody,
          })
        );
        res.on("error", reject);
      }
    );
    req.on("error", reject);
    req.setTimeout(5000, () =>
      req.destroy(new Error("Fixture request timed out"))
    );
    req.end(payload);
  });
}

describe("server SEO HTML", () => {
  it.each(Object.values(SEO_PAGES))(
    "renders shared metadata for $path with description/keyword limits",
    page => {
      expect(page.title.length).toBeLessThanOrEqual(60);
      expect(page.description.length).toBeGreaterThanOrEqual(50);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(page.keywords.length).toBeGreaterThanOrEqual(3);
      expect(page.keywords.length).toBeLessThanOrEqual(8);
      expect(new Set(page.keywords).size).toBe(page.keywords.length);
      expectMetadata(
        renderSeoHtml(
          template,
          `${page.path}?utm_source=test&gclid=keep#section`
        ),
        page
      );
    }
  );

  it("uses a distinct title, description, and keyword list on every route", () => {
    const pages = Object.values(SEO_PAGES);
    for (const values of [
      pages.map(page => page.title),
      pages.map(page => page.description),
      pages.map(page => page.keywords.join(", ")),
    ]) {
      expect(new Set(values).size).toBe(pages.length);
    }
  });

  it("replaces duplicate managed tags exactly once, case-insensitively", () => {
    const cleanTemplate = template
      .replace(trickyScript, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<style>[\s\S]*?<\/style>/g, "");
    const result = head(renderSeoHtml(cleanTemplate, "/kitchens"));
    expect(result.match(/<title\b/gi)).toHaveLength(1);
    for (const name of [
      "description",
      "keywords",
      "robots",
      "og:type",
      "og:title",
      "og:description",
      "og:url",
      "og:image",
      "og:image:alt",
      "og:site_name",
      "twitter:card",
      "twitter:title",
      "twitter:description",
      "twitter:image",
      "twitter:image:alt",
    ]) {
      expect(
        result.match(new RegExp(`(?:name|property)="${name}"`, "g")),
        name
      ).toHaveLength(1);
    }
    expect(result.match(/rel="canonical"/g)).toHaveLength(1);
    expect(result.match(/id="regal-seo-schema"/g)).toHaveLength(1);
    expect(result).not.toContain("Old title");
    expect(result).not.toContain("og:custom");
    expect(result).not.toContain("twitter:extra");
    expectMetadata(
      renderSeoHtml(renderSeoHtml(cleanTemplate, "/"), "/bathrooms"),
      SEO_PAGES["/bathrooms"]
    );
  });

  it("preserves scripts, styles, fonts, non-SEO metadata, comments, and the exact body", () => {
    const html = renderSeoHtml(template, "/gallery");
    expect(html.slice(html.indexOf("<body"))).toBe(body);
    for (const preserved of [
      trackingScript,
      resizeScript,
      trickyScript,
      '<meta charset="UTF-8" />',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />',
      '<meta name="theme-color" content="#11110f" />',
      '<meta name="custom-site-meta" content="untouched" />',
      '<meta property="article:author" content="untouched" />',
      '<link rel="preconnect" href="https://fonts.googleapis.com" />',
      '<link href="https://fonts.googleapis.com/css2?family=Manrope" rel="stylesheet" />',
      '<script src="https://elfsightcdn.com/platform.js" async></script>',
      '<script id="unmanaged-schema" type="application/ld+json">{"preserve":true}</script>',
      '<!-- <title>Comment title</title><meta name="description" content="comment"> -->',
      `<style>.literal::after { content: '<meta name="keywords" content="CSS">'; }</style>`,
    ])
      expect(html).toContain(preserved);
    expect(html).not.toContain("<noscript");
  });

  it("preserves every actual client template script and its exact body", () => {
    const actual = fs.readFileSync(
      path.resolve(import.meta.dirname, "../client/index.html"),
      "utf-8"
    );
    const rendered = renderSeoHtml(actual, "/flooring");
    expect(rendered.slice(rendered.indexOf("<body"))).toBe(
      actual.slice(actual.indexOf("<body"))
    );
    const scripts = Array.from(
      actual.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi),
      match => match[0]
    );
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      if (!/id=["']regal-seo-schema["']/.test(script))
        expect(rendered).toContain(script);
    }
    expectMetadata(rendered, SEO_PAGES["/flooring"]);
  });

  it("does not edit fragments or mistake literal head strings for a real head", () => {
    for (const fragment of [
      "<div>Body only</div>",
      '<script>const x = "<head><title>fake</title></head>";</script>',
      "<!-- <head><title>fake</title></head> -->",
      "<html><body><head><title>body head</title></head></body></html>",
      "<html><head><title>Unclosed</title><body>Keep</body></html>",
    ]) {
      expect(renderSeoHtml(fragment, "/")).toBe(fragment);
    }
  });

  it("escapes attributes, titles, and JSON-LD without allowing script or tag injection", () => {
    const unsafe = `A "quote" & 'apostrophe' <tag> </script><script>alert(1)</script>\u2028\u2029`;
    const page: SeoPage = {
      ...SEO_PAGES["/"],
      title: unsafe,
      description: unsafe,
      keywords: [unsafe, "two", "three"],
      imageAlt: unsafe,
    };
    const html = renderSeoHtml(
      "<html><head></head><body>Safe body</body></html>",
      page
    );
    expect(html).toContain(`<title>${escapeHtmlAttribute(unsafe)}</title>`);
    expect(html).toContain(
      `name="description" content="${escapeHtmlAttribute(unsafe)}"`
    );
    expect(html).toContain(
      `property="og:image:alt" content="${escapeHtmlAttribute(unsafe)}"`
    );
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(schema(html)).toEqual(getStructuredData(page));
    const json = serializeJsonLd({ unsafe });
    expect(json).not.toMatch(/[<>&\u2028\u2029]/);
    expect(json).toContain("\\u003c/script\\u003e");
    expect(json).toContain("\\u0026");
    expect(json).toContain("\\u2028\\u2029");
    expect(JSON.parse(json)).toEqual({ unsafe });
    expect(escapeHtmlAttribute(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });

  it("normalizes trailing slashes and query/hash while assigning unknown URLs 404 metadata", () => {
    expectMetadata(
      renderSeoHtml(template, "/kitchens/?utm_source=ad&gclid=123#quote"),
      SEO_PAGES["/kitchens"]
    );
    expectMetadata(
      renderSeoHtml(template, "https://preview.example/bathrooms/?gclid=abc"),
      SEO_PAGES["/bathrooms"]
    );
    for (const url of [
      "/missing-route",
      "/404",
      "/404/",
      "/missing-route?utm_source=ad",
    ]) {
      expect(getSeoStatus(getSeoPage(url))).toBe(404);
      expectMetadata(renderSeoHtml(template, url), SEO_PAGES["/404"]);
    }
    expect(getSeoStatus(getSeoPage("/success"))).toBe(200);
  });

  it("generates nine unique indexable canonical sitemap URLs without fabricated dates", () => {
    const xml = createSitemapXml();
    const urls = Array.from(
      xml.matchAll(/<loc>(.*?)<\/loc>/g),
      match => match[1]
    );
    expect(urls).toHaveLength(9);
    expect(new Set(urls).size).toBe(9);
    expect(urls).toEqual(
      Object.values(SEO_PAGES)
        .filter(page => !page.noindex)
        .map(getCanonicalUrl)
    );
    expect(urls.every(url => url.startsWith(`${SEO_ORIGIN}/`))).toBe(true);
    expect(xml).not.toContain("/success");
    expect(xml).not.toContain("/404");
    expect(xml).not.toContain("lastmod");
    expect(createRobotsTxt()).toBe(
      `User-agent: *\nDisallow: /api/\n\nSitemap: ${SEO_ORIGIN}/sitemap.xml\n`
    );
    expect(createRobotsTxt()).not.toContain("Disallow: /success");
  });

  it("only permits GET/HEAD documents, excluding API, storage, tooling and missing assets", () => {
    const candidate = (
      pathname: string,
      method = "GET",
      accept = "text/html"
    ) => ({ method, path: pathname, headers: { accept } });
    for (const pathname of [
      "/",
      "/kitchens/",
      "/success",
      "/404",
      "/unknown",
      "/unknown.html",
    ]) {
      expect(isDocumentRequest(candidate(pathname)), pathname).toBe(true);
      expect(isDocumentRequest(candidate(pathname, "HEAD")), pathname).toBe(
        true
      );
      expect(isDocumentRequest(candidate(pathname, "POST")), pathname).toBe(
        false
      );
    }
    for (const pathname of [
      "/api",
      "/api/trpc",
      "/api/oauth/callback",
      "/manus-storage/missing",
      "/assets/missing",
      "/assets/app.js",
      "/missing.css",
      "/missing.svg",
      "/src/main.tsx",
      "/@vite/client",
      "/__manus__/logs",
      "/%61pi/missing",
      "/missing%2ejs",
      "/%E0%A4%A",
    ]) {
      expect(isDocumentRequest(candidate(pathname)), pathname).toBe(false);
    }
    expect(
      isDocumentRequest(candidate("/unknown", "GET", "application/json"))
    ).toBe(false);
  });
});

describe("production SEO document responses", () => {
  let server: Server;
  let fixture: string;
  beforeAll(async () => {
    fixture = fs.mkdtempSync(path.join(os.tmpdir(), "regal-seo-test-"));
    fs.mkdirSync(path.join(fixture, "assets"));
    fs.writeFileSync(path.join(fixture, "index.html"), template);
    fs.writeFileSync(
      path.join(fixture, "assets", "app.js"),
      "window.regalFixture = true;"
    );
    fs.writeFileSync(path.join(fixture, "robots.txt"), "stale robots");
    fs.writeFileSync(path.join(fixture, "sitemap.xml"), "stale sitemap");
    const app = express();
    app.use(express.json());
    // Stand-ins assert preceding integrations are not intercepted or altered.
    app.post("/api/fixture", (req, res) =>
      res
        .status(201)
        .json({ query: req.query, body: req.body, url: req.originalUrl })
    );
    app.get("/api/oauth/callback", (req, res) =>
      res
        .status(400)
        .json({ error: "existing auth response", query: req.query })
    );
    app.get("/manus-storage/fixture", (_req, res) =>
      res.status(502).send("existing storage response")
    );
    serveStatic(app, fixture);
    app.use((_req, res) =>
      res.status(404).type("text/plain").send("No matching resource")
    );
    server = http.createServer(app);
    await listen(server);
  });
  afterAll(async () => {
    if (server?.listening) await close(server);
    if (fixture) fs.rmSync(fixture, { recursive: true, force: true });
  });

  it.each(Object.values(SEO_PAGES))(
    "serves $path with metadata and the expected HTTP status",
    async page => {
      const response = await request(
        server,
        `${page.path}?utm_source=fixture&gclid=unchanged`
      );
      expect(response.status).toBe(page.path === "/404" ? 404 : 200);
      expect(response.headers["content-type"]).toMatch(/^text\/html/);
      expectMetadata(response.body, page);
      expect(response.body.slice(response.body.indexOf("<body"))).toBe(body);
      expect(response.headers["x-robots-tag"]).toBe(
        page.noindex ? "noindex,follow" : undefined
      );
    }
  );

  it("annotates root/trailing-slash/HTML fallback and returns 404 for unknown document paths", async () => {
    const known = await request(
      server,
      "/kitchens/?utm_source=paid&gclid=test"
    );
    expect(known.status).toBe(200);
    expectMetadata(known.body, SEO_PAGES["/kitchens"]);
    for (const url of [
      "/unknown",
      "/unknown/",
      "/404/",
      "/missing.html",
      "/index%2ehtml",
    ]) {
      const response = await request(server, url);
      expect(response.status, url).toBe(404);
      expect(response.headers["x-robots-tag"]).toBe("noindex,follow");
      expectMetadata(response.body, SEO_PAGES["/404"]);
    }
  });

  it("redirects only GET/HEAD index.html to root while preserving the exact tracking query", async () => {
    for (const method of ["GET", "HEAD"]) {
      const response = await request(
        server,
        "/index.html?utm_source=paid&gclid=A%2BB&other=a+b",
        method
      );
      expect(response.status).toBe(308);
      expect(response.headers.location).toBe(
        "/?utm_source=paid&gclid=A%2BB&other=a+b"
      );
      if (method === "HEAD") expect(response.body).toBe("");
    }
    const post = await request(
      server,
      "/index.html?gclid=stay",
      "POST",
      '{"keep":true}'
    );
    expect(post.status).toBe(404);
    expect(post.headers.location).toBeUndefined();
    expect(post.body).not.toContain("regal-seo-schema");
  });

  it("handles HEAD document requests with the same status and headers, without a body", async () => {
    for (const [url, status] of [
      ["/", 200],
      ["/success", 200],
      ["/404", 404],
      ["/missing", 404],
    ] as const) {
      const response = await request(server, url, "HEAD");
      expect(response.status).toBe(status);
      expect(response.headers["content-type"]).toMatch(/^text\/html/);
      expect(Number(response.headers["content-length"])).toBeGreaterThan(0);
      expect(response.body).toBe("");
    }
  });

  it("serves existing assets normally and never returns app HTML for missing resources or POST", async () => {
    const asset = await request(
      server,
      "/assets/app.js",
      "GET",
      undefined,
      "*/*"
    );
    expect(asset.status).toBe(200);
    expect(asset.headers["content-type"]).toMatch(/javascript/);
    expect(asset.body).toBe("window.regalFixture = true;");
    for (const url of [
      "/assets/missing.js",
      "/assets/missing",
      "/missing.css",
      "/missing.png",
      "/manus-storage/missing",
      "/api/missing",
      "/missing%2ejs",
      "/api%2fmissing",
      "/%E0%A4%A",
      "/assets/%zz.js",
      "/missing%00.js",
      "/missing%0a",
    ]) {
      const response = await request(server, url);
      expect(response.status, url).toBe(404);
      expect(response.headers["content-type"], url).not.toMatch(/^text\/html/);
      expect(response.body).not.toContain("regal-seo-schema");
    }
    const post = await request(
      server,
      "/kitchens",
      "POST",
      '{"untouched":true}'
    );
    expect(post.status).toBe(404);
    expect(post.body).not.toContain("regal-seo-schema");
  });

  it("preserves earlier API/auth/storage handlers, tracking queries, and request bodies", async () => {
    const payload = {
      nested: { gclid: "body-gclid", utm_source: "body-source" },
      project: "kitchen",
    };
    const api = await request(
      server,
      "/api/fixture?utm_source=paid&gclid=original",
      "POST",
      JSON.stringify(payload)
    );
    expect(api.status).toBe(201);
    expect(JSON.parse(api.body)).toEqual({
      query: { utm_source: "paid", gclid: "original" },
      body: payload,
      url: "/api/fixture?utm_source=paid&gclid=original",
    });
    const auth = await request(server, "/api/oauth/callback?state=untouched");
    expect(auth.status).toBe(400);
    expect(JSON.parse(auth.body)).toEqual({
      error: "existing auth response",
      query: { state: "untouched" },
    });
    const storage = await request(server, "/manus-storage/fixture");
    expect(storage.status).toBe(502);
    expect(storage.body).toBe("existing storage response");
  });

  it("registers crawl routes before static files, including HEAD", async () => {
    const robots = await request(server, "/robots.txt");
    expect(robots.status).toBe(200);
    expect(robots.headers["content-type"]).toMatch(/^text\/plain/);
    expect(robots.body).toBe(createRobotsTxt());
    const sitemap = await request(server, "/sitemap.xml");
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers["content-type"]).toMatch(/^application\/xml/);
    expect(sitemap.body).toBe(createSitemapXml());
    for (const url of ["/robots.txt", "/sitemap.xml"]) {
      const response = await request(server, url, "HEAD");
      expect(response.status).toBe(200);
      expect(response.body).toBe("");
    }
  });

  it("does not turn path traversal requests into filesystem reads of request-selected HTML", async () => {
    for (const url of [
      "/%2e%2e/%2e%2e/etc/passwd",
      "/assets/%2e%2e/%2e%2e/seo-secret.txt",
    ]) {
      const response = await request(server, url);
      expect(response.status).toBe(404);
      expect(response.body).not.toContain("root:x:");
    }
  });
});

describe("development SEO integration", () => {
  afterEach(() => vi.restoreAllMocks());
  it("renders SEO after Vite transforms and registers crawl routes before Vite", async () => {
    const transform = vi.fn(async (_url: string, html: string) => {
      const end = html.lastIndexOf("</head>");
      return (
        html.slice(0, end) +
        '<meta name="description" content="Vite old metadata"><script id="vite-injected">window.viteFixture=true;</script>' +
        html.slice(end)
      );
    });
    const middleware = vi.fn((_req, _res, next) => next());
    const fixStacktrace = vi.fn();
    vi.mocked(createViteServer).mockResolvedValue({
      middlewares: middleware,
      transformIndexHtml: transform,
      ssrFixStacktrace: fixStacktrace,
    } as never);
    vi.spyOn(fs.promises, "readFile").mockResolvedValue(template);
    const app = express();
    const server = http.createServer(app);
    await setupVite(app, server);
    app.use((_req, res) =>
      res.status(404).type("text/plain").send("No matching resource")
    );
    await listen(server);
    try {
      const robots = await request(server, "/robots.txt");
      expect(robots.body).toBe(createRobotsTxt());
      expect(middleware).not.toHaveBeenCalled();
      const sitemap = await request(server, "/sitemap.xml");
      expect(sitemap.body).toBe(createSitemapXml());
      expect(middleware).not.toHaveBeenCalled();
      const index = await request(
        server,
        "/index.html?utm_source=paid&gclid=keep",
        "HEAD"
      );
      expect(index.status).toBe(308);
      expect(index.headers.location).toBe("/?utm_source=paid&gclid=keep");
      expect(middleware).not.toHaveBeenCalled();
      const malformed = await request(server, "/%E0%A4%A");
      expect(malformed.status).toBe(404);
      expect(middleware).not.toHaveBeenCalled();
      const url = "/bathrooms/?utm_source=paid&gclid=keep";
      const response = await request(server, url);
      expect(response.status).toBe(200);
      expect(transform).toHaveBeenCalledWith(url, template);
      expectMetadata(response.body, SEO_PAGES["/bathrooms"]);
      expect(response.body).toContain(
        '<script id="vite-injected">window.viteFixture=true;</script>'
      );
      expect(head(response.body)).not.toContain("Vite old metadata");
      expect(response.body.slice(response.body.indexOf("<body"))).toBe(body);
      const unknown = await request(server, "/unknown");
      expect(unknown.status).toBe(404);
      expectMetadata(unknown.body, SEO_PAGES["/404"]);
      const success = await request(server, "/success", "HEAD");
      expect(success.status).toBe(200);
      expect(success.headers["x-robots-tag"]).toBe("noindex,follow");
      expect(success.body).toBe("");
      const asset = await request(server, "/missing.js");
      expect(asset.status).toBe(404);
      expect(asset.body).not.toContain("regal-seo-schema");
      const post = await request(server, "/kitchens", "POST");
      expect(post.status).toBe(404);
      expect(post.body).not.toContain("regal-seo-schema");
      expect(fixStacktrace).not.toHaveBeenCalled();
    } finally {
      await close(server);
    }
  });
});
