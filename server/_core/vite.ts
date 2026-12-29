import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";
import { getSeoPage } from "../../shared/seo";
import {
  getSeoStatus,
  isDocumentRequest,
  registerSeoRoutes,
  renderSeoHtml,
} from "../seoHtml";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };
  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: serverOptions,
    appType: "custom",
  });
  registerSeoRoutes(app);
  app.use(vite.middlewares);
  // app.get also handles HEAD, but does not turn POST/API requests into documents.
  app.get("*", async (req, res, next) => {
    if (!isDocumentRequest(req)) return next();
    const url = req.originalUrl;
    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );
      // Always reload the index.html file from disk in case it changes.
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const transformed = await vite.transformIndexHtml(url, template);
      const seoPage = getSeoPage(url);
      const html = renderSeoHtml(transformed, seoPage);
      if (seoPage.noindex) res.set("X-Robots-Tag", "noindex,follow");
      res.status(getSeoStatus(seoPage)).type("html").send(html);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(
  app: Express,
  distPath = process.env.NODE_ENV === "development"
    ? path.resolve(import.meta.dirname, "../..", "dist", "public")
    : path.resolve(import.meta.dirname, "public")
) {
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  registerSeoRoutes(app);
  const staticFiles = express.static(distPath, { index: false });
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD")
      return staticFiles(req, res, next);
    // Do not expose an unannotated index.html (or other HTML) through static serving.
    // All document responses use the same fixed template; request paths never become
    // filesystem paths. Non-HTML assets retain Express's existing static behavior.
    if (/\.html?\/*$/i.test(decodeURIComponent(req.path))) return next();
    return staticFiles(req, res, next);
  });
  let template: string | undefined;
  app.get("*", (req, res, next) => {
    if (!isDocumentRequest(req)) return next();
    try {
      template ??= fs.readFileSync(
        path.resolve(distPath, "index.html"),
        "utf-8"
      );
      const seoPage = getSeoPage(req.originalUrl);
      const html = renderSeoHtml(template, seoPage);
      if (seoPage.noindex) res.set("X-Robots-Tag", "noindex,follow");
      res.status(getSeoStatus(seoPage)).type("html").send(html);
    } catch (error) {
      next(error);
    }
  });
}
