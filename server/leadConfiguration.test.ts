import { describe, expect, it } from "vitest";
import { getGhlApiConfig } from "./ghlContacts";

const configured = process.env.RUN_SERVER_CONFIG_CHECK === "1";

describe.skipIf(!configured)("Server-side lead delivery configuration", () => {
  it("has the server-only direct GHL API configuration", () => {
    const { token, locationId } = getGhlApiConfig();
    expect(token.length).toBeGreaterThan(20);
    expect(locationId).toMatch(/^[a-zA-Z0-9_-]+$/);
  });

  it("retains native database and account-owner notification configuration", () => {
    for (const key of ["DATABASE_URL", "BUILT_IN_FORGE_API_URL", "BUILT_IN_FORGE_API_KEY"]) {
      expect(Boolean(process.env[key]?.trim()), `${key} must be configured`).toBe(true);
    }
  });
});
