import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import superjson from "superjson";
import { describe, expect, it } from "vitest";
import type { AppRouter } from "./routers";
import { getDb } from "./db";
import { leadSubmissions } from "../drizzle/schema";

const enabled = process.env.RUN_LIVE_INTRO_HOOK_DELIVERY_CHECK === "1";
const recordPath = "/home/ubuntu/webdev-static-assets/personalized-intro-hook-live-check.json";

async function readGhl(path: string) {
  const response = await fetch(`https://services.leadconnectorhq.com${path}`, {
    headers: { Authorization: `Bearer ${process.env.GHL_PRIVATE_INTEGRATION_TOKEN}`, Version: "v3", Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`GHL verification returned HTTP ${response.status}.`);
  return response.json();
}

describe.skipIf(!enabled)("Live personalized hook persistence and GHL delivery", () => {
  it("saves a grounded phrase before contact sync, writes Intro Hook with project fields, and reuses it on identical retries", async () => {
    const origin = process.env.TEST_LEAD_ORIGIN || "http://127.0.0.1:3000";
    const previous = existsSync(recordPath) ? JSON.parse(readFileSync(recordPath, "utf8")) as { submissionId: string } : undefined;
    const submissionId = previous?.submissionId || randomUUID();
    writeFileSync(recordPath, JSON.stringify({ submissionId, purpose: "Clearly labeled personalized Intro Hook verification" }, null, 2) + "\n");
    const input = {
      name: "TEST ONLY - Personalized Intro Hook verification", phone: "(225) 555-0101",
      projectType: "Tub-to-Shower Conversion",
      details: "Remove the bathtub and replace it with a walk-in shower.",
      source: "Bathroom Page" as const, pagePath: "/bathrooms" as const,
      pageUrl: `${origin}/bathrooms`, submissionId,
    };
    const client = createTRPCProxyClient<AppRouter>({ links: [httpBatchLink({ url: `${origin}/api/trpc`, transformer: superjson })] });
    const result = await client.leads.submit.mutate(input);
    expect(result.success).toBe(true);
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for verification.");
    const [saved] = await db.select().from(leadSubmissions).where(eq(leadSubmissions.submissionId, submissionId));
    expect(saved).toMatchObject({ projectType: input.projectType, details: input.details, ghlSyncStatus: "sent", ownerNotificationStatus: "sent", introHookSource: "ai" });
    expect(saved.introHook).toMatch(/shower/i);
    expect(saved.introHook).toMatch(/your/i);
    expect(saved.introHook).not.toMatch(/test|regal|dillon|noticed|reply|cancel/i);
    const definitions = await readGhl(`/locations/${encodeURIComponent(process.env.GHL_LOCATION_ID!)}/customFields?model=contact`);
    const fieldId = (key: string) => definitions.customFields.find((field: { id: string; fieldKey: string }) => field.fieldKey === key)?.id;
    const response = await readGhl(`/contacts/${encodeURIComponent(saved.ghlContactId!)}`);
    const value = (key: string) => {
      const field = response.contact.customFields.find((field: { id: string }) => field.id === fieldId(key));
      return field?.value ?? field?.fieldValue;
    };
    expect(value("contact.intro_hook")).toBe(saved.introHook);
    expect(value("contact.projecttype")).toBe(input.projectType);
    expect(value("contact.project_description")).toBe(input.details);
    const notesBefore = await readGhl(`/contacts/${encodeURIComponent(saved.ghlContactId!)}/notes`);
    const matching = (notes: { id: string; body: string }[]) => notes.filter(note => note.body.includes(submissionId));
    expect(matching(notesBefore.notes)).toHaveLength(1);
    expect(matching(notesBefore.notes)[0].body).toContain(`Intro Hook: ${saved.introHook}`);
    const retry = await client.leads.submit.mutate(input);
    expect(retry).toMatchObject({ leadId: saved.id, success: true, duplicate: true });
    const notesAfter = await readGhl(`/contacts/${encodeURIComponent(saved.ghlContactId!)}/notes`);
    expect(matching(notesAfter.notes)).toHaveLength(1);
    const [after] = await db.select().from(leadSubmissions).where(eq(leadSubmissions.submissionId, submissionId));
    expect(after.introHook).toBe(saved.introHook);
    writeFileSync(recordPath, JSON.stringify({
      submissionId, leadId: saved.id, testName: input.name, introHook: saved.introHook,
      introHookSource: saved.introHookSource, ghlSyncStatus: saved.ghlSyncStatus,
      ghlContactId: saved.ghlContactId, ghlNoteId: saved.ghlNoteId,
      ownerNotificationStatus: saved.ownerNotificationStatus,
      duplicateSuppressed: retry.duplicate, verifiedOrigin: origin,
    }, null, 2) + "\n");
    console.log(`Verified labeled lead #${saved.id}: Intro Hook = ${saved.introHook}; website copy and GHL field match exactly; project fields and owner alert preserved; duplicate note suppressed. No SMS was sent by this integration.`);
  }, 75000);
});
