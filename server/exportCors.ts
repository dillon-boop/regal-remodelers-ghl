import type { Express, RequestHandler } from "express";

export function parseFrontendOrigins(value = ""): Set<string> {
  const result = new Set<string>();
  for (const entry of value.split(",").map(value => value.trim()).filter(Boolean)) {
    const url = new URL(entry);
    if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
        (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))) {
      throw new Error("PUBLIC_FRONTEND_ORIGINS must contain HTTPS origins only (localhost HTTP is allowed).");
    }
    result.add(url.origin);
  }
  return result;
}

export function createLeadCors(allowed: Set<string>): RequestHandler {
  return (req, res, next) => {
    // Never expose admin, auth, system, or mixed/batched procedures cross-origin.
    if (req.path !== "/api/trpc/leads.submit") return next();
    const origin = req.headers.origin;
    if (!origin) return next();
    if (!allowed.has(origin)) {
      res.status(403).json({ error: "This website is not authorized to submit leads to this backend." });
      return;
    }
    res.vary("Origin");
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    if (req.method !== "POST") {
      res.status(405).end();
      return;
    }
    next();
  };
}

export function registerExportCors(app: Express): void {
  app.use(createLeadCors(parseFrontendOrigins(process.env.PUBLIC_FRONTEND_ORIGINS)));
}
