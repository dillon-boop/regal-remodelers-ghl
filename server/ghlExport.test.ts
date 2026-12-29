import { afterEach, describe, expect, it } from "vitest";
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { runInNewContext } from "node:vm";
import { SEO_ORIGIN, SEO_PAGES, getCanonicalUrl } from "../shared/seo";
import { escapeHtmlAttribute } from "./seoHtml";
import {
  DRAFT_ASSET_ORIGIN,
  ROOT_ID,
  assertSafeGeneratedText,
  assertSelfContainedBundle,
  configureAssetUrls,
  createBuilderBody,
  createPortablePage,
  createRouteHead,
  embedFontCss,
  escapeInlineScript,
  escapeInlineStyle,
  exportGhl,
  exportRoutes,
  extractSharedHeadScripts,
  parseExportOptions,
  requireDraftPermission,
  rewriteAssetReferences,
  rewriteBundledAssets,
  serializeRuntimeConfig,
  validateConfiguredUrl,
  validateManifest,
  type AssetManifest,
} from "../scripts/export-ghl";

const root = path.resolve(import.meta.dirname, "..");
const temporaryDirectories: string[] = [];
afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map(dir => rm(dir, { recursive: true, force: true }))
  );
});

const sampleImage = {
  publicPath: "/assets/media/hero.jpg",
  localPath: "client/public/assets/media/hero.jpg",
};
const sampleFont = {
  publicPath: "/assets/fonts/font-01.woff2",
  localPath: "client/public/assets/fonts/font-01.woff2",
};
const sampleHtml = `<!doctype html><html><head>
<script async src="https://www.googletagmanager.com/gtag/js?id=AW-11420410382"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('config','AW-11420410382');</script>
<script id="regal-click-to-call-conversion">function gtag_report_conversion(){return false;}</script>
<script id="regal-resize-observer-frame">window.frame=true;</script>
<script src="https://elfsightcdn.com/platform.js" async></script>
<title>Old</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope">
<link href="/assets/fonts/fonts.css" rel="stylesheet"><script type="module" src="/assets/app.js"></script>
</head><body><div id="root"></div></body></html>`;

function configBeforeBundle(html: string): void {
  expect(html.match(new RegExp(`<div id="${ROOT_ID}"`, "g"))).toHaveLength(1);
  const rootIndex = html.indexOf(`<div id="${ROOT_ID}"`);
  const configIndex = html.indexOf('<script id="regal-export-config">');
  const bundleIndex = html.indexOf(
    '<script id="regal-export-bundle" type="module">'
  );
  expect(rootIndex).toBeLessThan(configIndex);
  expect(configIndex).toBeLessThan(bundleIndex);
}

async function fixture() {
  const project = await mkdtemp(path.join(tmpdir(), "regal-ghl-export-"));
  temporaryDirectories.push(project);
  const manifest = JSON.parse(
    await readFile(path.join(root, "asset-manifest.json"), "utf8")
  ) as AssetManifest;
  const originalHtml = await readFile(
    path.join(root, "client/index.html"),
    "utf8"
  );
  await mkdir(path.join(project, "client"), { recursive: true });
  await mkdir(path.join(project, "dist/public/assets"), { recursive: true });
  await writeFile(path.join(project, "client/index.html"), originalHtml);
  await writeFile(
    path.join(project, "asset-manifest.json"),
    JSON.stringify(manifest)
  );
  await writeFile(
    path.join(project, "dist/public/index.html"),
    '<html><head><link rel="stylesheet" href="/assets/style.css"><link href="/assets/fonts/fonts.css" rel="stylesheet"><script type="module" src="/assets/index.js"></script></head><body></body></html>'
  );
  await writeFile(
    path.join(project, "dist/public/assets/index.js"),
    'const logo="/assets/media/regal-construction-emblem-bw_70e236ef.png";window.exportFixture=true;'
  );
  await writeFile(
    path.join(project, "dist/public/assets/style.css"),
    "#regal-remodelers-root{color:#11110f}"
  );
  for (const asset of [...manifest.images, ...manifest.fonts]) {
    const file = path.join(project, "dist/public", asset.publicPath.slice(1));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from("safe-test-asset"));
  }
  await writeFile(
    path.join(project, "dist/public/assets/fonts/fonts.css"),
    "@font-face{font-family:'Manrope';src:url(/assets/fonts/font-11.woff2) format('woff2')}"
  );
  return { project, manifest, originalHtml };
}

describe("HighLevel export URL validation", () => {
  it("accepts public HTTPS asset paths and normalizes API origins", () => {
    expect(
      validateConfiguredUrl("https://cdn.example.com/media/a.webp", "asset")
    ).toBe("https://cdn.example.com/media/a.webp");
    expect(
      validateConfiguredUrl("https://cdn.example.com/public/", "asset-base")
    ).toBe("https://cdn.example.com/public");
    expect(
      validateConfiguredUrl("https://api.example.com/", "api-origin")
    ).toBe("https://api.example.com");
    expect(
      validateConfiguredUrl("https://api.example.com:8443", "api-origin")
    ).toBe("https://api.example.com:8443");
  });
  it.each([
    "http://cdn.example.com/a.webp",
    "//cdn.example.com/a.webp",
    "/assets/a.webp",
    "javascript:alert(1)",
    "data:image/png;base64,AAA",
    "https://user:secret@cdn.example.com/a.webp",
    "https://cdn.example.com/a.webp?token=secret",
    "https://cdn.example.com/a.webp#secret",
    " https://cdn.example.com/a.webp",
    "https://cdn.example.com/a b.webp",
    "https://cdn.example.com\\a.webp",
    "https://cdn.example.com/a\n.webp",
    "https://assets-not-configured.invalid/assets/media/a.webp",
    "https://files.manuscdn.com/a.webp",
    "https://foo.manus.computer/a.webp",
    "https://cdn.example.com/manus-storage/a.webp",
    'https://cdn.example.com/a".webp',
    "https://cdn.example.com/${window.secret}.webp",
  ])(
    "rejects unsafe/private/draft configured URL %s even for draft exports",
    url => {
      expect(() => validateConfiguredUrl(url, "asset")).toThrow();
      expect(() =>
        parseExportOptions(["--allow-draft", "--asset-base", url])
      ).toThrow();
    }
  );
  it("rejects API paths and parses only authorized flags", () => {
    expect(() =>
      validateConfiguredUrl("https://api.example.com/api/trpc", "api-origin")
    ).toThrow(/no path/);
    expect(
      parseExportOptions([
        "--allow-draft",
        "--asset-base=https://cdn.example.com/site",
        "--api-origin",
        "https://api.example.com",
      ])
    ).toEqual({
      allowDraft: true,
      assetBase: "https://cdn.example.com/site",
      apiOrigin: "https://api.example.com",
    });
    for (const args of [
      ["--publish"],
      ["--api-origin"],
      ["--allow-draft=true"],
      ["--allow-draft", "--allow-draft"],
    ])
      expect(() => parseExportOptions(args)).toThrow();
  });
  it("supports filename and public path mapping with base fallback", () => {
    const other = {
      publicPath: "/assets/media/other.webp",
      localPath: "client/public/assets/media/other.webp",
    };
    expect(
      configureAssetUrls(
        [sampleImage, other],
        { "hero.jpg": "https://media.example.com/uploaded.jpg" },
        "https://cdn.example.com/site"
      )
    ).toEqual({
      urls: {
        [sampleImage.publicPath]: "https://media.example.com/uploaded.jpg",
        [other.publicPath]:
          "https://cdn.example.com/site/assets/media/other.webp",
      },
      missing: [],
    });
    expect(configureAssetUrls([sampleImage], {}, undefined)).toEqual({
      urls: {
        [sampleImage.publicPath]: `${DRAFT_ASSET_ORIGIN}${sampleImage.publicPath}`,
      },
      missing: [sampleImage.publicPath],
    });
    expect(() =>
      configureAssetUrls([sampleImage], {
        unknown: "https://cdn.example.com/a.jpg",
      })
    ).toThrow(/Unknown/);
    expect(() => configureAssetUrls([sampleImage], { "hero.jpg": 42 })).toThrow(
      /string/
    );
    expect(() =>
      configureAssetUrls([sampleImage], {
        "hero.jpg": "https://a.example.com/a",
        [sampleImage.publicPath]: "https://a.example.com/b",
      })
    ).toThrow(/Repeated/);
    expect(() => configureAssetUrls([sampleImage], [])).toThrow(/flat object/);
  });
});

describe("inline safety and bundle helpers", () => {
  it("escapes case-insensitive raw script end tokens and preserves JavaScript string semantics", () => {
    const text = "</ScRiPt><p>bad</p><script>danger()";
    const escaped = escapeInlineScript(`window.text=${JSON.stringify(text)};`);
    expect(escaped).not.toMatch(/<\/script/i);
    const context: { window: { text?: string } } = { window: {} };
    runInNewContext(escaped, context);
    expect(context.window.text).toBe(text);
    expect(escapeInlineScript("const ok=1;")).toBe("const ok=1;");
  });
  it("escapes raw style endings with CSS escapes", () => {
    expect(escapeInlineStyle('a::after{content:"</STYLE><script>"}')).toBe(
      'a::after{content:"\\3C /STYLE><script>"}'
    );
    expect(escapeInlineStyle("a{color:red}")).toBe("a{color:red}");
  });
  it("serializes config as safe JSON rather than executable HTML", () => {
    const value = {
      apiOrigin: "</script>&\u2028\u2029",
      requireExternalApi: true,
    };
    const serialized = serializeRuntimeConfig(value);
    expect(serialized).not.toMatch(/[<>&\u2028\u2029]/);
    expect(JSON.parse(serialized)).toEqual(value);
  });
  it("maps complete URLs exactly once, leaving unrelated image and live service URLs intact", () => {
    const urls = {
      [sampleImage.publicPath]:
        "https://cdn.example.com/site/assets/media/hero.jpg",
    };
    const text = `${SEO_ORIGIN}${sampleImage.publicPath}|${sampleImage.publicPath}|/assets/media/hero.jpg.extra|https://elfsightcdn.com/platform.js`;
    expect(rewriteAssetReferences(text, urls)).toBe(
      `${urls[sampleImage.publicPath]}|${urls[sampleImage.publicPath]}|/assets/media/hero.jpg.extra|https://elfsightcdn.com/platform.js`
    );
  });
  it("resolves bundled static template/concatenated SEO images before mapping literals", () => {
    const urls = {
      [sampleImage.publicPath]: `${DRAFT_ASSET_ORIGIN}${sampleImage.publicPath}`,
      "/assets/media/logo.png": "https://cdn.example.com/assets/media/logo.png",
    };
    const js = `const O=${JSON.stringify(SEO_ORIGIN)},I=${JSON.stringify(sampleImage.publicPath)};window.result={image:\`\${O}\${I}\`,logo:\`\${O}/assets/media/logo.png\`,other:O+I};`;
    const rewritten = rewriteBundledAssets(js, urls);
    const context: {
      window: { result?: { image: string; logo: string; other: string } };
    } = { window: {} };
    runInNewContext(rewritten, context);
    expect(context.window.result).toEqual({
      image: urls[sampleImage.publicPath],
      logo: urls["/assets/media/logo.png"],
      other: urls[sampleImage.publicPath],
    });
    expect(rewritten).not.toContain(`${SEO_ORIGIN}${DRAFT_ASSET_ORIGIN}`);
    expect(rewritten).not.toContain("https://cdn.example.comhttps://");
  });
  it("uses AST import detection without mistaking text/comments for dependencies", () => {
    expect(() =>
      assertSelfContainedBundle(
        'const x="import(\\\"./chunk.js\\\")";/* import("./other.js") */'
      )
    ).not.toThrow();
    for (const js of [
      'import "./chunk.js";',
      'export { x } from "./chunk.js";',
      'const x=import("./chunk.js");',
    ])
      expect(() => assertSelfContainedBundle(js)).toThrow(/chunk/);
  });
  it("rejects residual original storage and Vite interpolation", () => {
    for (const text of [
      "/manus-storage/image.webp",
      "https://cdn.example.com/manus-storage/a",
      "%VITE_ANALYTICS_ENDPOINT%/umami",
    ])
      expect(() => assertSafeGeneratedText(text)).toThrow();
    expect(() =>
      assertSafeGeneratedText("https://elfsightcdn.com/platform.js")
    ).not.toThrow();
  });
  it("embeds fonts and drops incomplete font faces instead of requesting missing files", () => {
    const css =
      "@font-face{font-family:Test;src:url('/assets/fonts/font-01.woff2') format('woff2')}@font-face{font-family:Other;src:url(/assets/fonts/missing.woff)}";
    const result = embedFontCss(css, {
      [sampleFont.publicPath]: Buffer.from("font"),
    });
    expect(result).toContain("data:font/woff2;base64,Zm9udA==");
    expect(result).not.toContain("/assets/fonts/");
    expect(result).toContain("system fallback");
  });
  it("validates only known safe manifest paths", () => {
    expect(
      validateManifest({ images: [sampleImage], fonts: [sampleFont] })
    ).toEqual({ images: [sampleImage], fonts: [sampleFont] });
    for (const input of [
      null,
      { images: [], fonts: [sampleFont] },
      { images: [sampleImage, sampleImage], fonts: [sampleFont] },
      {
        images: [{ ...sampleImage, localPath: "../../secret" }],
        fonts: [sampleFont],
      },
    ])
      expect(() => validateManifest(input)).toThrow();
  });
});

describe("all 11 routes and builder/portable markup", () => {
  it("enumerates all approved routes, with home filename and original pathnames", () => {
    const routes = exportRoutes();
    expect(routes).toHaveLength(11);
    expect(routes.map(route => route.path)).toEqual([
      "/",
      "/kitchens",
      "/bathrooms",
      "/sunrooms",
      "/room-additions",
      "/flooring",
      "/gallery",
      "/financing",
      "/privacy-policy",
      "/success",
      "/404",
    ]);
    expect(routes[0]).toMatchObject({
      filename: "home",
      path: "/",
      head: "heads/home.html",
      portable: "home.html",
      portableRoute: "index.html",
    });
    expect(
      routes
        .filter(route => route.robots === "noindex,follow")
        .map(route => route.path)
    ).toEqual(["/success", "/404"]);
  });
  it("keeps shared tracking only once in head and omits all bundle/font links", () => {
    const shared = extractSharedHeadScripts(sampleHtml);
    expect(shared).toContain("gtag_report_conversion");
    expect(shared).toContain("regal-resize-observer-frame");
    expect(shared).not.toContain('type="module"');
    const twice = sampleHtml.replace(
      "</head>",
      '<script src="https://elfsightcdn.com/platform.js" async></script></head>'
    );
    expect(
      extractSharedHeadScripts(twice).match(/elfsightcdn\.com/g)
    ).toHaveLength(1);
    for (const page of Object.values(SEO_PAGES)) {
      const head = createRouteHead(sampleHtml, page.path, {
        [page.image]: "https://media.example.com/og.webp",
      });
      expect(head).toContain(
        `<title>${escapeHtmlAttribute(page.title)}</title>`
      );
      expect(head).toContain(
        `content="${escapeHtmlAttribute(page.description)}"`
      );
      expect(head).toContain(`href="${getCanonicalUrl(page)}"`);
      expect(head).toContain('id="regal-seo-schema"');
      expect(head).toContain('content="https://media.example.com/og.webp"');
      expect(head.match(/googletagmanager\.com\/gtag/g)).toHaveLength(1);
      expect(head.match(/elfsightcdn\.com/g)).toHaveLength(1);
      expect(head.match(/id="regal-click-to-call-conversion"/g)).toHaveLength(
        1
      );
      expect(head).not.toMatch(
        /fonts\.googleapis|fonts\.gstatic|fonts\.css|\/assets\/app\.js|<body|<head>/
      );
      expect(head).toContain("native HighLevel SEO fields");
      expect(Buffer.byteLength(head)).toBeLessThan(5 * 1024 * 1024);
    }
  });
  it("requires explicit draft permission and displays a conspicuous notice only when incomplete", () => {
    const issues = ["Images are missing.", "Lead API is missing."];
    expect(() => requireDraftPermission(issues, false)).toThrow(
      /--allow-draft/
    );
    expect(() =>
      createBuilderBody("", "", { allowDraft: false }, issues)
    ).toThrow();
    const draft = createBuilderBody(
      "a{color:red}",
      "window.mounted=true;",
      { allowDraft: true },
      issues
    );
    expect(draft).toContain("DRAFT — NOT READY TO PUBLISH");
    expect(draft).toContain('role="alert"');
    expect(draft).toContain('"requireExternalApi":true');
    expect(draft).toContain('"apiOrigin":""');
    expect(draft).not.toContain("gtag_report_conversion");
    expect(draft).not.toMatch(/<script[^>]*\bsrc=|<link[^>]*stylesheet/);
    configBeforeBundle(draft);
    const ready = createBuilderBody(
      "",
      "window.mounted=true;",
      { allowDraft: true, apiOrigin: "https://api.example.com" },
      []
    );
    expect(ready).not.toContain("regal-export-draft-notice");
    expect(ready).toContain('"apiOrigin":"https://api.example.com"');
    configBeforeBundle(ready);
  });
  it("portable pages retain local assets and same-origin API defaults before bundle execution", () => {
    const page = createPortablePage(
      sampleHtml,
      "/kitchens",
      "a{background:url(/assets/media/hero.jpg)}",
      'window.asset="/assets/media/hero.jpg";'
    );
    expect(page).toContain(
      "<title>Kitchen Remodeling in Baton Rouge | Regal Remodelers</title>"
    );
    expect(page).toContain('"requireExternalApi":false');
    expect(page).toContain('"apiOrigin":""');
    expect(page).toContain("/assets/media/hero.jpg");
    expect(page).not.toContain(`${SEO_ORIGIN}/assets/media/`);
    expect(page).not.toContain("fonts.googleapis.com");
    expect(page).not.toContain('id="root"');
    configBeforeBundle(page);
  });
});

describe("filesystem exporter without browser/network/build", () => {
  it("fails before deleting existing output when API/image setup is missing", async () => {
    const { project } = await fixture();
    await mkdir(path.join(project, "ghl/generated"), { recursive: true });
    await writeFile(path.join(project, "ghl/generated/sentinel"), "keep");
    await expect(exportGhl(project)).rejects.toThrow(/--allow-draft/);
    expect(
      await readFile(path.join(project, "ghl/generated/sentinel"), "utf8")
    ).toBe("keep");
  });
  it("generates a draft universal body, all metadata heads, complete portable assets and rewrites", async () => {
    const { project, manifest, originalHtml } = await fixture();
    const result = await exportGhl(project, { allowDraft: true });
    expect(result.pages).toHaveLength(11);
    expect(result.issues).toHaveLength(2);
    const body = await readFile(
      path.join(result.generatedDir, "body.html"),
      "utf8"
    );
    expect(body).toContain("DRAFT — NOT READY TO PUBLISH");
    expect(body).toContain(
      `${DRAFT_ASSET_ORIGIN}/assets/media/regal-construction-emblem-bw_70e236ef.png`
    );
    expect(body).toContain("data:font/woff2;base64,");
    expect(body).not.toMatch(
      /manus-storage|%VITE_|fonts\.googleapis|\/assets\/index\.js|\/assets\/style\.css/
    );
    configBeforeBundle(body);
    expect(
      (await readdir(path.join(result.generatedDir, "heads"))).sort()
    ).toEqual(
      exportRoutes()
        .map(route => `${route.filename}.html`)
        .sort()
    );
    const originalScripts = extractSharedHeadScripts(originalHtml);
    for (const route of result.pages) {
      const head = await readFile(
        path.join(result.generatedDir, route.head),
        "utf8"
      );
      expect(head).toContain(originalScripts);
      expect(head.match(/elfsightcdn\.com\/platform\.js/g)).toHaveLength(1);
      expect(head.match(/googletagmanager\.com\/gtag\/js/g)).toHaveLength(1);
      expect(head).not.toMatch(
        /manus-storage|%VITE_|fonts\.googleapis|fonts\.css/
      );
      const html = await readFile(
        path.join(result.portableDir, route.portable),
        "utf8"
      );
      expect(html).toContain(
        `<link rel="canonical" href="${route.canonical}" />`
      );
      expect(html).not.toContain(DRAFT_ASSET_ORIGIN);
      configBeforeBundle(html);
      expect(
        await readFile(
          path.join(result.portableDir, route.portableRoute),
          "utf8"
        )
      ).toBe(html);
    }
    for (const asset of [...manifest.images, ...manifest.fonts])
      expect(
        await readFile(
          path.join(result.portableDir, asset.publicPath.slice(1)),
          "utf8"
        )
      ).toBe("safe-test-asset");
    expect(await readdir(result.generatedDir)).not.toContain("assets");
    const pages = JSON.parse(
      await readFile(path.join(result.generatedDir, "pages.json"), "utf8")
    );
    expect(pages.status).toBe("DRAFT — NOT READY TO PUBLISH");
    expect(pages.missingImages).toHaveLength(32);
    expect(pages.pages[0].filename).toBe("home");
    const redirects = await readFile(
      path.join(result.portableDir, "_redirects"),
      "utf8"
    );
    expect(redirects).toContain("/kitchens /kitchens.html 200");
    expect(redirects).toContain("/* /404.html 404");
    expect(redirects).toContain("/404 /404.html 404");
    const sitemap = await readFile(path.join(result.portableDir, "sitemap.xml"), "utf8");
    expect(sitemap.match(/<loc>/g)).toHaveLength(9);
    expect(sitemap).not.toContain(`${SEO_ORIGIN}/success`);
    expect(sitemap).not.toContain(`${SEO_ORIGIN}/404`);
    const robots = await readFile(path.join(result.portableDir, "robots.txt"), "utf8");
    expect(robots).toContain(`Sitemap: ${SEO_ORIGIN}/sitemap.xml`);
    expect(robots).toContain("Disallow: /api/");
  });
  it("configured mode omits draft notice and retains operator image mapping file", async () => {
    const { project } = await fixture();
    await mkdir(path.join(project, "ghl"), { recursive: true });
    const mapping = {
      "regal-construction-emblem-bw_70e236ef.png":
        "https://media.example.com/logo.png",
    };
    await writeFile(
      path.join(project, "ghl/asset-urls.json"),
      JSON.stringify(mapping)
    );
    const result = await exportGhl(project, {
      allowDraft: false,
      assetBase: "https://cdn.example.com/site",
      apiOrigin: "https://api.example.com",
    });
    expect(result.issues).toEqual([]);
    const body = await readFile(
      path.join(result.generatedDir, "body.html"),
      "utf8"
    );
    expect(body).not.toContain("regal-export-draft-notice");
    expect(body).not.toContain(DRAFT_ASSET_ORIGIN);
    expect(body).toContain('"apiOrigin":"https://api.example.com"');
    expect(body).toContain("https://media.example.com/logo.png");
    expect(
      JSON.parse(
        await readFile(path.join(project, "ghl/asset-urls.json"), "utf8")
      )
    ).toEqual(mapping);
  });
  it("fails on missing local assets without --allow-draft and reports missing files in draft mode", async () => {
    const { project, manifest } = await fixture();
    await rm(
      path.join(project, "dist/public", manifest.images[0].publicPath.slice(1))
    );
    await rm(
      path.join(project, "dist/public", manifest.fonts[0].publicPath.slice(1))
    );
    await expect(
      exportGhl(project, {
        allowDraft: false,
        assetBase: "https://cdn.example.com",
        apiOrigin: "https://api.example.com",
      })
    ).rejects.toThrow(/downloaded image\/font/);
    const result = await exportGhl(project, {
      allowDraft: true,
      assetBase: "https://cdn.example.com",
      apiOrigin: "https://api.example.com",
    });
    expect(result.issues).toHaveLength(1);
    const pages = JSON.parse(
      await readFile(path.join(result.generatedDir, "pages.json"), "utf8")
    );
    expect(pages.missingLocalAssets).toEqual([
      manifest.images[0].publicPath,
      manifest.fonts[0].publicPath,
    ]);
  });
  it("rejects dynamic chunks and never invokes a build when dist is missing", async () => {
    const { project } = await fixture();
    await writeFile(
      path.join(project, "dist/public/assets/index.js"),
      'import("./lazy.js");'
    );
    await expect(exportGhl(project, { allowDraft: true })).rejects.toThrow(
      /inlineDynamicImports/
    );
    await rm(path.join(project, "dist/public/index.html"));
    await expect(exportGhl(project, { allowDraft: true })).rejects.toThrow(
      /never runs a build/
    );
  });
});
