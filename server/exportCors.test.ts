import { describe, expect, it } from "vitest";
import { createLeadCors, parseFrontendOrigins } from "./exportCors";
import { validateApiOrigin } from "../client/src/lib/exportConfig";

function request(path: string, origin?: string, method = "POST") {
  const headers = new Map<string, string>();
  let status = 200;
  let ended = false;
  let nextCalled = false;
  const req = { path, method, headers: { origin } };
  const res = {
    vary: () => res,
    setHeader: (key: string, value: string) => headers.set(key, value),
    status: (code: number) => { status = code; return res; },
    json: () => { ended = true; return res; },
    end: () => { ended = true; return res; },
  };
  createLeadCors(parseFrontendOrigins("https://www.regalremodelersllc.com"))(req as any, res as any, () => { nextCalled = true; });
  return { headers, status, ended, nextCalled };
}

describe("export lead CORS", () => {
  it("permits the exact public submit route for an approved origin", () => {
    const result = request("/api/trpc/leads.submit", "https://www.regalremodelersllc.com");
    expect(result.nextCalled).toBe(true);
    expect(result.headers.get("Access-Control-Allow-Origin")).toBe("https://www.regalremodelersllc.com");
    expect(result.headers.has("Access-Control-Allow-Credentials")).toBe(false);
  });
  it("handles preflight without calling the lead handler", () => {
    const result = request("/api/trpc/leads.submit", "https://www.regalremodelersllc.com", "OPTIONS");
    expect(result.status).toBe(204);
    expect(result.ended).toBe(true);
    expect(result.nextCalled).toBe(false);
  });
  it("rejects unknown origins", () => {
    expect(request("/api/trpc/leads.submit", "https://attacker.example").status).toBe(403);
  });
  it.each(["/api/trpc/leads.list", "/api/trpc/auth.me", "/api/trpc/leads.submit,leads.list", "/api/trpc/system.notifyOwner"])("does not grant CORS to %s", path => {
    const result = request(path, "https://www.regalremodelersllc.com");
    expect(result.headers.size).toBe(0);
    expect(result.nextCalled).toBe(true);
  });
  it("preserves non-browser same-server calls", () => {
    expect(request("/api/trpc/leads.submit").nextCalled).toBe(true);
  });
  it("does not allow GET submission", () => {
    expect(request("/api/trpc/leads.submit", "https://www.regalremodelersllc.com", "GET").status).toBe(405);
  });
});

describe("export origin validation", () => {
  it("allows HTTPS and local development origins", () => {
    expect(validateApiOrigin("https://api.example.test/")).toBe("https://api.example.test");
    expect(validateApiOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(parseFrontendOrigins("https://site.example,https://www.site.example").size).toBe(2);
  });
  it.each(["https://user:password@api.example", "http://api.example", "https://api.example/path", "https://api.example/?key=secret", "https://api.example/#secret"])("rejects %s", value => {
    expect(() => validateApiOrigin(value)).toThrow();
    expect(() => parseFrontendOrigins(value)).toThrow();
  });
  it("defaults to no cross-origin access", () => {
    expect(parseFrontendOrigins().size).toBe(0);
    expect(validateApiOrigin(undefined)).toBe("");
  });
});
