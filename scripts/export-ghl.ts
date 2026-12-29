#!/usr/bin/env node
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { SEO_ORIGIN, SEO_PAGES, getCanonicalUrl } from "../shared/seo";
import { createRobotsTxt, createSitemapXml, escapeHtmlAttribute, renderSeoHtml } from "../server/seoHtml";

export const ROOT_ID = "regal-remodelers-root";
export const DRAFT_ASSET_ORIGIN = "https://assets-not-configured.invalid";
const DEFAULT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const HEAD_LIMIT = 5 * 1024 * 1024;

export type ExportOptions = {
  allowDraft: boolean;
  assetBase?: string;
  apiOrigin?: string;
};
export type AssetRecord = { publicPath: string; localPath: string };
export type AssetManifest = { images: AssetRecord[]; fonts: AssetRecord[] };
export type AssetConfiguration = {
  urls: Record<string, string>;
  missing: string[];
};

/** Only public HTTPS URLs are browser configuration; signed/private URLs are not an export. */
export function validateConfiguredUrl(
  value: string,
  kind: "asset" | "asset-base" | "api-origin"
): string {
  if (
    typeof value !== "string" ||
    !/^https:\/\//i.test(value) ||
    /[\s\\<>"'`{}\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new Error(
      `${kind} must be an absolute HTTPS URL without whitespace or backslashes.`
    );
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${kind} must be an absolute HTTPS URL.`);
  }
  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${kind} must be public HTTPS without credentials, query parameters, or fragments.`
    );
  }
  if (
    url.hostname.endsWith(".invalid") ||
    /(?:^|\.)manus(?:cdn)?\.(?:com|computer|space)$/i.test(url.hostname) ||
    /manus-storage/i.test(url.pathname)
  ) {
    throw new Error(
      `${kind} cannot use draft placeholders or the original Manus asset service.`
    );
  }
  if (kind === "api-origin" && url.pathname !== "/")
    throw new Error("api-origin must be an HTTPS origin with no path.");
  return kind === "api-origin"
    ? url.origin
    : kind === "asset-base"
      ? url.href.replace(/\/+$/, "")
      : url.href;
}

export function parseExportOptions(args: string[]): ExportOptions {
  const options: ExportOptions = { allowDraft: false };
  const seen = new Set<string>();
  for (let i = 0; i < args.length; i++) {
    const [flag, ...inline] = args[i].split("=");
    if (
      !["--allow-draft", "--asset-base", "--api-origin"].includes(flag) ||
      seen.has(flag)
    )
      throw new Error(`Unknown or repeated option: ${flag}`);
    seen.add(flag);
    if (flag === "--allow-draft") {
      if (inline.length)
        throw new Error("--allow-draft does not take a value.");
      options.allowDraft = true;
    } else {
      const value = inline.length ? inline.join("=") : args[++i];
      if (!value || value.startsWith("--"))
        throw new Error(`${flag} requires a value.`);
      if (flag === "--asset-base")
        options.assetBase = validateConfiguredUrl(value, "asset-base");
      else options.apiOrigin = validateConfiguredUrl(value, "api-origin");
    }
  }
  return options;
}

export function validateManifest(value: unknown): AssetManifest {
  if (!value || typeof value !== "object")
    throw new Error("asset-manifest.json must be an object.");
  const manifest = value as AssetManifest;
  for (const [category, folder] of [
    ["images", "media"],
    ["fonts", "fonts"],
  ] as const) {
    if (!Array.isArray(manifest[category]) || !manifest[category].length)
      throw new Error(`Asset manifest has no ${category}.`);
    const seen = new Set<string>();
    for (const asset of manifest[category]) {
      if (
        !asset ||
        typeof asset.publicPath !== "string" ||
        !new RegExp(`^/assets/${folder}/[A-Za-z0-9_-][A-Za-z0-9._-]*$`).test(
          asset.publicPath
        ) ||
        asset.localPath !== `client/public${asset.publicPath}` ||
        seen.has(asset.publicPath)
      ) {
        throw new Error(`Invalid or duplicate ${category} manifest entry.`);
      }
      seen.add(asset.publicPath);
    }
  }
  return manifest;
}

/** Flat map keys are /assets/media/NAME or NAME; a map entry takes precedence over asset-base. */
export function configureAssetUrls(
  images: AssetRecord[],
  input: unknown,
  assetBase?: string
): AssetConfiguration {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error(
      "ghl/asset-urls.json must be a flat object mapping image paths or filenames to public HTTPS URLs."
    );
  const known = new Map(
    images.flatMap(asset => [
      [asset.publicPath, asset.publicPath],
      [path.basename(asset.publicPath), asset.publicPath],
    ])
  );
  const configured: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    const publicPath = known.get(key);
    if (!publicPath)
      throw new Error(`Unknown image in ghl/asset-urls.json: ${key}`);
    if (typeof value !== "string")
      throw new Error(`Image URL for ${key} must be a string.`);
    if (configured[publicPath])
      throw new Error(
        `Repeated mapping for ${publicPath}; use either its path or filename.`
      );
    configured[publicPath] = validateConfiguredUrl(value, "asset");
  }
  const base = assetBase
    ? validateConfiguredUrl(assetBase, "asset-base")
    : undefined;
  const missing: string[] = [];
  const urls: Record<string, string> = {};
  for (const asset of images) {
    if (configured[asset.publicPath])
      urls[asset.publicPath] = configured[asset.publicPath];
    else if (base) urls[asset.publicPath] = `${base}${asset.publicPath}`;
    else {
      missing.push(asset.publicPath);
      urls[asset.publicPath] = `${DRAFT_ASSET_ORIGIN}${asset.publicPath}`;
    }
  }
  return { urls, missing };
}

export function requireDraftPermission(
  issues: string[],
  allowDraft: boolean
): void {
  if (issues.length && !allowDraft)
    throw new Error(
      `Export setup is incomplete:\n- ${issues.join("\n- ")}\nConfigure public image URLs and --api-origin, or explicitly pass --allow-draft for non-production output.`
    );
}

/** Raw-text end tags must not be able to terminate generated inline code. */
export function escapeInlineScript(value: string): string {
  return value.replace(/<\/script/gi, token => `<\\/${token.slice(2)}`);
}
export function escapeInlineStyle(value: string): string {
  return value.replace(/<\/style/gi, token => `\\3C /${token.slice(2)}`);
}
export function serializeRuntimeConfig(value: object): string {
  return JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    character =>
      ({
        "<": "\\u003c",
        ">": "\\u003e",
        "&": "\\u0026",
        "\u2028": "\\u2028",
        "\u2029": "\\u2029",
      })[character]!
  );
}

function headContents(html: string): string {
  const match = html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i);
  if (!match) throw new Error("Expected an HTML document with a head element.");
  return match[1];
}
function getAttribute(tag: string, name: string): string | undefined {
  const opening = tag.match(/^<[^>]*>/)?.[0] ?? tag;
  return opening
    .match(
      new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i")
    )
    ?.slice(1)
    .find(value => value !== undefined);
}

/** Read from the safe, tracked client/index.html, never a sibling project or environment. */
export function extractSharedHeadScripts(sourceHtml: string): string {
  const scripts =
    headContents(sourceHtml).match(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi) ??
    [];
  const seen = new Set<string>();
  return scripts
    .filter(script => {
      if (
        getAttribute(script, "type") === "module" ||
        getAttribute(script, "id") === "regal-seo-schema"
      )
        return false;
      const key =
        getAttribute(script, "id") ?? getAttribute(script, "src") ?? script;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join("\n");
}

export function rewriteAssetReferences(
  value: string,
  urls: Record<string, string>
): string {
  // A single pass prevents rewriting the /assets path inside newly inserted CDN URLs.
  const escapeRegex = (text: string) =>
    text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keys = Object.keys(urls).sort((a, b) => b.length - a.length);
  if (!keys.length) return value;
  const expression = new RegExp(
    `(?:${escapeRegex(SEO_ORIGIN)})?(?:${keys.map(escapeRegex).join("|")})(?![A-Za-z0-9._-])`,
    "g"
  );
  return value.replace(
    expression,
    match =>
      urls[
        match.startsWith(SEO_ORIGIN) ? match.slice(SEO_ORIGIN.length) : match
      ]
  );
}

/** Resolve static SEO template URLs before rewriting literals in the minified bundle. */
export function rewriteBundledAssets(
  source: string,
  urls: Record<string, string>
): string {
  const tree = ts.createSourceFile(
    "bundle.js",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS
  );
  const literals = new Map<string, string>();
  const counts = new Map<string, number>();
  const gather = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const name = node.name.text;
      counts.set(name, (counts.get(name) ?? 0) + 1);
      if (
        node.initializer &&
        (ts.isStringLiteral(node.initializer) ||
          ts.isNoSubstitutionTemplateLiteral(node.initializer))
      )
        literals.set(name, node.initializer.text);
    }
    ts.forEachChild(node, gather);
  };
  gather(tree);
  const evaluate = (node: ts.Expression): string | undefined => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
      return node.text;
    if (ts.isIdentifier(node) && counts.get(node.text) === 1)
      return literals.get(node.text);
    if (ts.isTemplateExpression(node)) {
      let result = node.head.text;
      for (const span of node.templateSpans) {
        const part = evaluate(span.expression);
        if (part === undefined) return undefined;
        result += part + span.literal.text;
      }
      return result;
    }
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.PlusToken
    ) {
      const left = evaluate(node.left),
        right = evaluate(node.right);
      if (left !== undefined && right !== undefined) return left + right;
    }
    return undefined;
  };
  const edits: { start: number; end: number; text: string }[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isTemplateExpression(node) || ts.isBinaryExpression(node)) {
      const resolved = evaluate(node);
      const local = resolved?.startsWith(SEO_ORIGIN)
        ? resolved.slice(SEO_ORIGIN.length)
        : resolved;
      if (local && urls[local]) {
        edits.push({
          start: node.getStart(tree),
          end: node.end,
          text: JSON.stringify(urls[local]),
        });
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  let cursor = 0;
  let output = "";
  for (const edit of edits.sort((a, b) => a.start - b.start)) {
    output +=
      rewriteAssetReferences(source.slice(cursor, edit.start), urls) +
      edit.text;
    cursor = edit.end;
  }
  return output + rewriteAssetReferences(source.slice(cursor), urls);
}

export function assertSelfContainedBundle(source: string): void {
  const tree = ts.createSourceFile(
    "bundle.js",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS
  );
  let hasImports = false;
  const visit = (node: ts.Node): void => {
    if (
      ts.isImportDeclaration(node) ||
      (ts.isExportDeclaration(node) && node.moduleSpecifier) ||
      (ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword)
    )
      hasImports = true;
    ts.forEachChild(node, visit);
  };
  visit(tree);
  if (hasImports)
    throw new Error(
      "Bundle still imports another module/chunk. Configure Vite inlineDynamicImports: true and rebuild before exporting."
    );
}

export function assertSafeGeneratedText(value: string): void {
  if (/manus-storage|%VITE_[A-Z0-9_]*%/i.test(value))
    throw new Error(
      "Export contains an original storage URL or unresolved %VITE_ placeholder."
    );
}

export function createBuilderBody(
  css: string,
  javascript: string,
  options: ExportOptions,
  issues: string[]
): string {
  requireDraftPermission(issues, options.allowDraft);
  const config = {
    apiOrigin: options.apiOrigin ?? "",
    requireExternalApi: true,
  };
  const notice = issues.length
    ? `<aside id="regal-export-draft-notice" role="alert" style="display:block!important;position:relative!important;z-index:2147483647;padding:20px!important;background:#fff3cd!important;color:#422006!important;border:3px solid #b45309!important;font:700 16px/1.5 sans-serif!important"><strong>DRAFT — NOT READY TO PUBLISH</strong><p>This is a setup preview, not a connected HighLevel lead form. ${escapeHtmlAttribute(issues.join(" "))}</p><p>Configure public image URLs and a separately hosted lead API, then regenerate this block. Do not treat a preview as proof that an inquiry was saved. Call (225) 810-3388 instead.</p></aside>\n`
    : "";
  return [
    "<!-- HighLevel Sites Websites/Funnels: one universal Custom HTML/JS block per page. -->",
    `<style id="regal-export-styles">${escapeInlineStyle(css)}</style>`,
    notice + `<div id="${ROOT_ID}"></div>`,
    `<script id="regal-export-config">window.REGAL_EXPORT_CONFIG=${serializeRuntimeConfig(config)};</script>`,
    `<script id="regal-export-bundle" type="module">${escapeInlineScript(javascript)}</script>`,
    "",
  ].join("\n");
}

export function exportRoutes() {
  return Object.values(SEO_PAGES).map(page => {
    const filename = page.path === "/" ? "home" : page.path.slice(1);
    return {
      path: page.path,
      filename,
      title: page.title,
      description: page.description,
      keywords: page.keywords.join(", "),
      canonical: getCanonicalUrl(page),
      robots: page.noindex
        ? "noindex,follow"
        : "index,follow,max-image-preview:large",
      body: "body.html",
      head: `heads/${filename}.html`,
      portable: `${filename}.html`,
      portableRoute:
        page.path === "/" ? "index.html" : `${filename}/index.html`,
    };
  });
}

export function createRouteHead(
  sourceHtml: string,
  route: string,
  urls: Record<string, string>
): string {
  const shared = extractSharedHeadScripts(sourceHtml);
  const template = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="theme-color" content="#11110f">\n${shared}\n</head><body></body></html>`;
  const head = rewriteAssetReferences(
    headContents(renderSeoHtml(template, route)),
    urls
  );
  const output = `<!-- Paste once into this page's head tracking/code area. If native HighLevel SEO fields already emit title/meta/canonical, set those fields from pages.json instead of duplicating these tags; retain the schema and shared scripts exactly once. -->\n${head.trim()}\n`;
  if (Buffer.byteLength(output) > HEAD_LIMIT)
    throw new Error(`Head for ${route} exceeds 5 MiB.`);
  assertSafeGeneratedText(output);
  return output;
}

export function createPortablePage(
  sourceHtml: string,
  route: string,
  css: string,
  javascript: string,
  apiOrigin?: string
): string {
  const shared = extractSharedHeadScripts(sourceHtml);
  const config = { apiOrigin: apiOrigin ?? "", requireExternalApi: false };
  const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<meta name="theme-color" content="#11110f">\n${shared}\n<style id="regal-export-styles">${escapeInlineStyle(css)}</style>\n</head>\n<body>\n<div id="${ROOT_ID}"></div>\n<script id="regal-export-config">window.REGAL_EXPORT_CONFIG=${serializeRuntimeConfig(config)};</script>\n<script id="regal-export-bundle" type="module">${escapeInlineScript(javascript)}</script>\n</body>\n</html>\n`;
  const output = renderSeoHtml(html, route).replace(
    new RegExp(
      `${SEO_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=/assets/media/)`,
      "g"
    ),
    ""
  );
  assertSafeGeneratedText(output);
  return output;
}

export function embedFontCss(
  css: string,
  fonts: Record<string, Buffer>
): string {
  return css.replace(/@font-face\s*\{[^}]*\}/gi, rule => {
    let missing = false;
    const embedded = rule.replace(
      /url\(\s*(["']?)(\/assets\/fonts\/[A-Za-z0-9._-]+\.woff2?)\1\s*\)/gi,
      (_match, _quote: string, publicPath: string) => {
        const data = fonts[publicPath];
        if (!data) {
          missing = true;
          return "";
        }
        const type = publicPath.endsWith(".woff2") ? "woff2" : "woff";
        return `url("data:font/${type};base64,${data.toString("base64")}")`;
      }
    );
    return missing
      ? "/* Missing downloaded font: draft uses a system fallback. */"
      : embedded;
  });
}

async function optionalJson(filename: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(filename, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

/** Export only local build products. No network, credentials, CRM, database, or publishing. */
export async function exportGhl(
  projectRoot = DEFAULT_ROOT,
  options: ExportOptions = { allowDraft: false }
) {
  // Validate programmatic callers as strictly as CLI callers.
  if (options.apiOrigin)
    options = {
      ...options,
      apiOrigin: validateConfiguredUrl(options.apiOrigin, "api-origin"),
    };
  if (options.assetBase)
    options = {
      ...options,
      assetBase: validateConfiguredUrl(options.assetBase, "asset-base"),
    };
  const publicDir = path.join(projectRoot, "dist/public");
  let builtHtml: string;
  try {
    builtHtml = await readFile(path.join(publicDir, "index.html"), "utf8");
  } catch {
    throw new Error(
      "Missing dist/public/index.html. Run the configured safe frontend build before this export; the exporter never runs a build itself."
    );
  }
  const sourceHtml = await readFile(
    path.join(projectRoot, "client/index.html"),
    "utf8"
  );
  const manifest = validateManifest(
    JSON.parse(
      await readFile(path.join(projectRoot, "asset-manifest.json"), "utf8")
    )
  );
  const configuration = configureAssetUrls(
    manifest.images,
    await optionalJson(path.join(projectRoot, "ghl/asset-urls.json")),
    options.assetBase
  );
  const moduleTags = (
    builtHtml.match(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi) ?? []
  ).filter(
    tag => getAttribute(tag, "type") === "module" && getAttribute(tag, "src")
  );
  const cssTags = (
    headContents(builtHtml).match(/<link\b[^>]*>/gi) ?? []
  ).filter(
    tag =>
      getAttribute(tag, "rel")?.toLowerCase() === "stylesheet" &&
      getAttribute(tag, "href") !== "/assets/fonts/fonts.css"
  );
  if (moduleTags.length !== 1 || cssTags.length !== 1)
    throw new Error(
      "Expected exactly one Vite module entry and one bundled CSS stylesheet (besides downloaded fonts)."
    );
  const buildAsset = (url: string | undefined) => {
    if (
      !url ||
      !/^\/assets\/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:js|css)$/.test(url)
    )
      throw new Error("Build entry must be a local /assets JS or CSS file.");
    return path.join(publicDir, url.slice(1));
  };
  const javascript = await readFile(
    buildAsset(getAttribute(moduleTags[0], "src")),
    "utf8"
  );
  const css = await readFile(
    buildAsset(getAttribute(cssTags[0], "href")),
    "utf8"
  );
  const topAssets = await readdir(path.join(publicDir, "assets"));
  if (
    topAssets.filter(name => name.endsWith(".js")).length !== 1 ||
    topAssets.filter(name => name.endsWith(".css")).length !== 1
  )
    throw new Error(
      "dist/public/assets must contain exactly one JS bundle and one top-level CSS bundle; remove stale build output and rebuild with inlineDynamicImports."
    );
  assertSelfContainedBundle(javascript);
  assertSafeGeneratedText(javascript + css + sourceHtml);
  const missingLocal: string[] = [];
  const fontBuffers: Record<string, Buffer> = {};
  for (const asset of [...manifest.images, ...manifest.fonts]) {
    try {
      const bytes = await readFile(
        path.join(publicDir, asset.publicPath.slice(1))
      );
      if (!bytes.length) throw new Error("Empty asset");
      if (asset.publicPath.startsWith("/assets/fonts/"))
        fontBuffers[asset.publicPath] = bytes;
    } catch {
      missingLocal.push(asset.publicPath);
    }
  }
  let fontCss = "";
  try {
    fontCss = await readFile(
      path.join(publicDir, "assets/fonts/fonts.css"),
      "utf8"
    );
  } catch {
    missingLocal.push("/assets/fonts/fonts.css");
  }
  const issues = [
    ...(configuration.missing.length
      ? [
          `${configuration.missing.length} image URLs are not configured in ghl/asset-urls.json or --asset-base.`,
        ]
      : []),
    ...(!options.apiOrigin
      ? [
          "External lead API is not configured (--api-origin); HighLevel cannot run the Node/MySQL backend.",
        ]
      : []),
    ...(missingLocal.length
      ? [
          `${missingLocal.length} downloaded image/font files are missing from dist/public/assets.`,
        ]
      : []),
  ];
  requireDraftPermission(issues, options.allowDraft);
  const builderCss = rewriteAssetReferences(
    embedFontCss(fontCss + "\n" + css, fontBuffers),
    configuration.urls
  );
  const builderJs = rewriteBundledAssets(javascript, configuration.urls);
  const body = createBuilderBody(builderCss, builderJs, options, issues);
  assertSafeGeneratedText(body);
  const routes = exportRoutes();
  const heads = routes.map(route =>
    createRouteHead(sourceHtml, route.path, configuration.urls)
  );
  const portablePages = routes.map(route =>
    createPortablePage(
      sourceHtml,
      route.path,
      fontCss + "\n" + css,
      javascript,
      options.apiOrigin
    )
  );
  // Validate everything before touching previous outputs. Never remove the operator's mapping file.
  const portableDir = path.join(projectRoot, "portable-site");
  const generatedDir = path.join(projectRoot, "ghl/generated");
  await rm(portableDir, { recursive: true, force: true });
  await rm(generatedDir, { recursive: true, force: true });
  await mkdir(portableDir, { recursive: true });
  await mkdir(path.join(generatedDir, "heads"), { recursive: true });
  await cp(path.join(publicDir, "assets"), path.join(portableDir, "assets"), {
    recursive: true,
  });
  await writeFile(path.join(portableDir, "robots.txt"), createRobotsTxt());
  await writeFile(path.join(portableDir, "sitemap.xml"), createSitemapXml());
  await writeFile(path.join(generatedDir, "body.html"), body);
  for (const [index, route] of routes.entries()) {
    await writeFile(path.join(generatedDir, route.head), heads[index]);
    await writeFile(
      path.join(portableDir, route.portable),
      portablePages[index]
    );
    const alias = path.join(portableDir, route.portableRoute);
    await mkdir(path.dirname(alias), { recursive: true });
    await writeFile(alias, portablePages[index]);
  }
  await writeFile(
    path.join(portableDir, "_redirects"),
    [
      "/ /home.html 200",
      ...routes
        .filter(route => route.path !== "/")
        .map(route => `${route.path} /${route.portable} ${route.path === "/404" ? 404 : 200}`),
      "/* /404.html 404",
      "",
    ].join("\n")
  );
  const pages = {
    platform:
      "HighLevel Sites Websites/Funnels builder (not WordPress, not native editable sections)",
    status: issues.length
      ? "DRAFT — NOT READY TO PUBLISH"
      : "CONFIGURED — requires hosting, CORS, and manual verification before publishing",
    issues,
    missingImages: configuration.missing,
    missingLocalAssets: missingLocal,
    apiOrigin: options.apiOrigin ?? null,
    assetBase: options.assetBase ?? null,
    assetUrls: configuration.urls,
    instructions: [
      "Create each page at the exact pathname listed below, including homepage /; do not use /home or a nested funnel prefix. The same universal body.html relies on window.location.pathname.",
      "Paste body.html in exactly one Custom HTML/JS element per page. Configure the page/section as full-width with no extra GHL padding. This is a custom React site, not editable native HighLevel sections.",
      "Paste the corresponding heads/NAME.html once in that page's head code area. Do not also inject Google Ads/Elfsight globally. If HighLevel emits native title/meta/canonical, populate native SEO fields from this manifest and remove duplicate snippet tags, keeping schema and shared tracking exactly once.",
      "Map every /assets/media/NAME or NAME to an unsigned public HTTPS URL in ghl/asset-urls.json; alternatively --asset-base https://cdn.example.com/PREFIX means PREFIX/assets/media/NAME. Mapping entries override the base. URLs with credentials, query strings, fragments, or original Manus hosting are rejected. Fonts are embedded in the builder block.",
      "Set --api-origin to the separately hosted original Node backend's HTTPS origin, with matching CORS for the final GHL domain and /api/trpc enabled. A supplied origin is configuration only, not evidence that a lead was saved. No Node/MySQL/CRM secret belongs in a GHL HTML block.",
      "portable-site contains local /assets paths, home.html, index aliases, and a Netlify-compatible _redirects file. Serve over HTTP at domain root (not file://), with internal clean-path rewrites /kitchens -> kitchens.html, etc. Do not navigate to /kitchens.html or /kitchens/index.html: the app requires the original pathname. Configure equivalent rewrites on other hosts. Its API defaults to same-origin /api/trpc; a static server alone cannot process leads. Static files do not inherently reproduce HTTP status handling; the original Node server remains authoritative for crawl/status behavior.",
      "Google Maps, Google Ads conversions, and Elfsight reviews remain live third-party dependencies; the export does not freeze their content or publish anything.",
    ],
    pages: routes,
  };
  const pagesJson = JSON.stringify(pages, null, 2) + "\n";
  assertSafeGeneratedText(pagesJson);
  await writeFile(path.join(generatedDir, "pages.json"), pagesJson);
  await writeFile(path.join(portableDir, "pages.json"), pagesJson);
  return {
    portableDir,
    generatedDir,
    pages: routes,
    issues,
    bodyBytes: Buffer.byteLength(body),
  };
}

const invokedDirectly =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  exportGhl(DEFAULT_ROOT, parseExportOptions(process.argv.slice(2)))
    .then(result => {
      console.log(
        `${result.issues.length ? "DRAFT — NOT READY TO PUBLISH" : "CONFIGURED — verify before publishing"}: exported ${result.pages.length} routes.\nPortable: ${result.portableDir}\nHighLevel Sites builder: ${result.generatedDir}\nBody block: ${result.bodyBytes} bytes`
      );
      for (const issue of result.issues) console.warn(`DRAFT: ${issue}`);
    })
    .catch(error => {
      console.error(`Export failed: ${(error as Error).message}`);
      process.exitCode = 1;
    });
}
