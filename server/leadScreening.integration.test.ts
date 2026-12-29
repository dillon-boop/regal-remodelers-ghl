import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import superjson from "superjson";
import { describe, expect, it } from "vitest";
import type { AppRouter } from "./routers";
import { getDb } from "./db";
import { leadSubmissions } from "../drizzle/schema";

const enabled = process.env.RUN_LIVE_SCREENING_CHECK === "1";

describe.skipIf(!enabled)("Live conservative screening gate (no GHL access or notifications)", () => {
  it("stores both blocked categories and skips outbound processing and retries", async () => {
    const origin = process.env.TEST_LEAD_ORIGIN || "http://127.0.0.1:3000";
    const client = createTRPCProxyClient<AppRouter>({ links: [httpBatchLink({ url: `${origin}/api/trpc`, transformer: superjson })] });
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for verification.");
    const records = [];
    for (const sample of [
      { reason: "spam", details: "We offer SEO services and high quality backlinks for your website." },
      { reason: "job_seeker", details: "I am looking for a job. Are you hiring? My resume is attached." },
    ]) {
      const input = {
        name: `TEST ONLY - Blocked ${sample.reason} verification`, phone: "(225) 555-0101",
        projectType: "Bathroom Remodel", details: sample.details,
        source: "Homepage" as const, pagePath: "/" as const, pageUrl: `${origin}/`, submissionId: randomUUID(),
      };
      const result = await client.leads.submit.mutate(input);
      expect(result.success).toBe(true);
      const rows = await db.select().from(leadSubmissions).where(eq(leadSubmissions.submissionId, input.submissionId));
      expect(rows).toHaveLength(1);
      const saved = rows[0];
      expect(saved).toMatchObject({
        screeningStatus: "blocked", screeningReason: sample.reason,
        ghlSyncStatus: "not_sent", ghlContactId: null, ghlNoteId: null,
        introHook: null, introHookSource: null, ownerNotificationStatus: "pending", webhookStatus: "pending",
      });
      expect(saved.screeningEvidence).toBeTruthy();
      const retry = await client.leads.submit.mutate(input);
      expect(retry).toMatchObject({ success: true, duplicate: true, leadId: saved.id });
      const [after] = await db.select().from(leadSubmissions).where(eq(leadSubmissions.id, saved.id));
      expect(after).toMatchObject({ screeningStatus: "blocked", ghlSyncStatus: "not_sent", ownerNotificationStatus: "pending", introHook: null });
      records.push({ leadId: saved.id, submissionId: saved.submissionId, screeningStatus: saved.screeningStatus, screeningReason: saved.screeningReason, evidence: saved.screeningEvidence, ghlSyncStatus: saved.ghlSyncStatus, duplicateSuppressed: retry.duplicate });
      console.log(`Labeled ${sample.reason} test #${saved.id}: stored and blocked; no contact, note, personalized hook, or owner alert; retry suppressed.`);
    }
    writeFileSync("/home/ubuntu/webdev-static-assets/lead-screening-live-verification.json", JSON.stringify(records, null, 2) + "\n");
  }, 40000);
});
