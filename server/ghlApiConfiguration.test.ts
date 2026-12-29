import { describe, expect, it } from "vitest";

const enabled = process.env.RUN_GHL_API_CONFIG_CHECK === "1";

function config() {
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN?.trim();
  const locationId = process.env.GHL_LOCATION_ID?.trim();
  if (!token) throw new Error("GHL_PRIVATE_INTEGRATION_TOKEN is required. Enter the raw sub-account Private Integration Token in the secure project-secret form.");
  if (!locationId) throw new Error("GHL_LOCATION_ID is required. Enter the Regal Remodelers sub-account location ID.");
  if (token.startsWith("Bearer ")) throw new Error("Enter the token only, without the Bearer prefix.");
  return { token, locationId };
}

async function readGhl(path: string) {
  const { token } = config();
  const response = await fetch(`https://services.leadconnectorhq.com${path}`, {
    headers: { Authorization: `Bearer ${token}`, Version: "v3", Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`GHL read-only authorization check returned HTTP ${response.status}. Check the token, sub-account ID, and requested read permissions.`);
  return response.json();
}

describe.skipIf(!enabled)("Direct GHL API credential validation (read-only)", () => {
  it("has server-only token and location configuration", () => {
    const { token, locationId } = config();
    expect(token.length).toBeGreaterThan(20);
    expect(locationId).toMatch(/^[a-zA-Z0-9_-]+$/);
  });

  it("authorizes the exact destination sub-account", async () => {
    const { locationId } = config();
    const data = await readGhl(`/locations/${encodeURIComponent(locationId)}`);
    expect(data.location?.id ?? data.id).toBe(locationId);
  }, 20000);

  it("can read contacts for contact-sync verification without modifying records", async () => {
    const { locationId } = config();
    const data = await readGhl(`/contacts/?locationId=${encodeURIComponent(locationId)}&limit=1`);
    expect(Array.isArray(data.contacts)).toBe(true);
  }, 20000);

  it("can inspect contact custom fields for project-type mapping", async () => {
    const { locationId } = config();
    const data = await readGhl(`/locations/${encodeURIComponent(locationId)}/customFields?model=contact`);
    expect(Array.isArray(data.customFields)).toBe(true);
  }, 20000);
});
