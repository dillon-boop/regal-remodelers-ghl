import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import superjson from "superjson";
import { describe, expect, it } from "vitest";
import type { AppRouter } from "./routers";
import { getDb } from "./db";
import { leadSubmissions } from "../drizzle/schema";

const enabled = process.env.RUN_LIVE_STORAGE_CHECK === "1";
const recordPath = "/home/ubuntu/webdev-static-assets/direct-ghl-api-live-check.json";

async function readGhl(path: string) {
  const response = await fetch(`https://services.leadconnectorhq.com${path}`, {
    headers: {
      Authorization: `Bearer ${process.env.GHL_PRIVATE_INTEGRATION_TOKEN}`,
      Version: "v3", Accept: "application/json",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`GHL verification returned HTTP ${response.status}.`);
  return response.json();
}

describe.skipIf(!enabled)("Live saved-lead, GHL Contacts API, and owner-alert verification", () => {
  it("saves one labeled setup request, creates the contact and note through the API, and suppresses identical retry delivery", async () => {
    const origin = process.env.TEST_LEAD_ORIGIN || "http://127.0.0.1:3000";
    const existing = existsSync(recordPath) ? JSON.parse(readFileSync(recordPath, "utf8")) as { submissionId: string } : undefined;
    const submissionId = existing?.submissionId || randomUUID();
    writeFileSync(recordPath, JSON.stringify({ submissionId, purpose: "Clearly labeled direct GHL API setup test" }, null, 2) + "\n");
    const input = {
      name: "TEST ONLY - Direct GHL API verification",
      phone: "(225) 555-0101",
      projectType: "Renovate Multiple Rooms",
      details: "SETUP TEST ONLY. Not a customer inquiry. Verifying direct API contact creation, project.type mapping, submission notes, website storage, and Manus owner alerts.",
      source: "Homepage" as const,
      pageUrl: `${origin}/`, pagePath: "/" as const, submissionId,
    };
    const client = createTRPCProxyClient<AppRouter>({
      links: [httpBatchLink({ url: `${origin}/api/trpc`, transformer: superjson })],
    });
    const result = await client.leads.submit.mutate(input);
    expect(result.success).toBe(true);
    expect(result.leadId).toBeGreaterThan(0);
    const db = await getDb();
    if (!db) throw new Error("Database is not available for verification.");
    const rows = await db.select().from(leadSubmissions).where(eq(leadSubmissions.submissionId, submissionId));
    expect(rows).toHaveLength(1);
    const saved = rows[0];
    expect(saved).toMatchObject({
      id: result.leadId, name: input.name, phone: input.phone,
      projectType: input.projectType, details: input.details,
      source: "Homepage", pagePath: "/", status: "new",
      webhookStatus: "pending", ghlSyncStatus: "sent", ownerNotificationStatus: "sent", ghlSyncError: null,
    });
    expect(saved.ghlContactId).toBeTruthy();
    expect(saved.ghlNoteId).toBeTruthy();
    const contactResponse = await readGhl(`/contacts/${encodeURIComponent(saved.ghlContactId!)}`);
    const contact = contactResponse.contact;
    expect(contact.id).toBe(saved.ghlContactId);
    expect(contact.locationId).toBe(process.env.GHL_LOCATION_ID);
    expect(contact.phone).toBe("+12255550101");
    expect(contact.firstName).toBe("TEST");
    const definitions = await readGhl(`/locations/${encodeURIComponent(process.env.GHL_LOCATION_ID!)}/customFields?model=contact`);
    const projectId = definitions.customFields.find((field: { id: string; fieldKey: string }) => field.fieldKey === "contact.projecttype")?.id;
    const descriptionId = definitions.customFields.find((field: { id: string; fieldKey: string }) => field.fieldKey === "contact.project_description")?.id;
    const fieldValue = (id: string) => {
      const field = contact.customFields.find((field: { id: string }) => field.id === id);
      return field?.value ?? field?.fieldValue;
    };
    expect(fieldValue(projectId)).toBe(input.projectType);
    expect(fieldValue(descriptionId)).toBe(input.details);
    const notesBefore = await readGhl(`/contacts/${encodeURIComponent(saved.ghlContactId!)}/notes`);
    const matching = (notes: { id: string; body: string }[]) => notes.filter(note => note.body.includes(submissionId));
    expect(matching(notesBefore.notes)).toHaveLength(1);
    expect(matching(notesBefore.notes)[0].id).toBe(saved.ghlNoteId);
    const repeated = await client.leads.submit.mutate(input);
    expect(repeated).toMatchObject({ success: true, leadId: result.leadId, duplicate: true });
    const remaining = await db.select().from(leadSubmissions).where(eq(leadSubmissions.submissionId, submissionId));
    expect(remaining).toHaveLength(1);
    expect(remaining[0].ghlNoteId).toBe(saved.ghlNoteId);
    const notesAfter = await readGhl(`/contacts/${encodeURIComponent(saved.ghlContactId!)}/notes`);
    expect(matching(notesAfter.notes)).toHaveLength(1);
    writeFileSync(recordPath, JSON.stringify({
      submissionId, leadId: result.leadId, testName: input.name,
      projectType: saved.projectType, submittedAt: saved.submittedAt,
      ghlSyncStatus: saved.ghlSyncStatus, ghlContactId: saved.ghlContactId, ghlNoteId: saved.ghlNoteId,
      ownerNotificationStatus: saved.ownerNotificationStatus, duplicateSuppressed: repeated.duplicate,
      verifiedOrigin: origin,
    }, null, 2) + "\n");
    console.log(`Verified labeled setup lead #${result.leadId}: GHL contact and submission note confirmed, project fields confirmed, owner alert accepted, duplicate suppressed. No webhook was sent.`);
  }, 75000);
});
