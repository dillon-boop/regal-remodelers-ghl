import { createGhlLeadPayload } from "../shared/leadPayload";
import type { SavedLeadSubmission } from "./db";
import { updateLeadDelivery, updateLeadGhlSync, updateLeadIntroHook, updateLeadScreening } from "./db";
import { notifyOwner } from "./_core/notification";
import { GhlContactSyncError, syncStoredLeadToGhl } from "./ghlContacts";
import { generateIntroHook } from "./introHook";
import { screenLead } from "./leadScreening";

export function getLeadWebhookUrl() {
  // Reuse the existing authorized endpoint while a dedicated server key is optional.
  // This value is consumed on the server only; forms no longer post to GHL directly.
  const value = process.env.GHL_LEAD_WEBHOOK_URL?.trim() || process.env.VITE_GHL_WEBHOOK_URL?.trim();
  if (!value) throw new Error("The server-side lead webhook is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "services.leadconnectorhq.com") {
    throw new Error("The lead webhook must be a secure LeadConnector endpoint.");
  }
  return url;
}

export function createStoredLeadWebhookPayload(lead: SavedLeadSubmission) {
  return {
    ...createGhlLeadPayload({
      name: lead.name,
      phone: lead.phone,
      project: lead.projectType,
      details: lead.details,
      source: lead.source as "Homepage" | "Kitchen Page" | "Bathroom Page" | "Gallery Page" | "Financing Page",
      pageUrl: lead.pageUrl,
      pagePath: lead.pagePath,
      submittedAt: new Date(lead.submittedAt).toISOString(),
      submissionId: lead.submissionId,
    }),
    lead_id: lead.id,
    status: lead.status,
  };
}

export async function sendStoredLeadWebhook(lead: SavedLeadSubmission) {
  const response = await fetch(getLeadWebhookUrl(), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(createStoredLeadWebhookPayload(lead)),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Lead webhook rejected the request (${response.status}).`);
}

export function createLeadOwnerNotification(lead: SavedLeadSubmission) {
  return {
    title: `New Regal Remodelers lead #${lead.id} — ${lead.projectType}`,
    content: [
      "A new website consultation request has been saved.",
      `Lead ID: ${lead.id}`,
      `Name: ${lead.name}`,
      `Phone: ${lead.phone}`,
      `Project type: ${lead.projectType}`,
      `Source: ${lead.source}`,
      `Source page: ${lead.pagePath}`,
      `Page URL: ${lead.pageUrl}`,
      `Status: ${lead.status}`,
      `Submitted (UTC): ${new Date(lead.submittedAt).toISOString()}`,
      "",
      "Project details supplied by the visitor:",
      lead.details || "No additional details supplied.",
    ].join("\n"),
  };
}

async function withDeadline<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Lead notification timed out.")), milliseconds);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function deliverSavedLead(lead: SavedLeadSubmission) {
  if (lead.screeningStatus === "blocked") return;
  if (lead.screeningStatus !== "allowed") {
    const decision = screenLead({ projectType: lead.projectType, details: lead.details });
    // Fail closed for outbound delivery if the screening audit cannot be saved.
    // The router still retains the submission and reports successful capture.
    await updateLeadScreening(lead.id, decision);
    if (decision.status === "blocked") return;
  }
  const contactSync = (async () => {
    let outcome: { status: "sent" | "failed"; contactId?: string; noteId?: string; error?: string };
    try {
      let preparedLead = lead;
      if (!lead.introHook?.trim()) {
        const generated = await generateIntroHook({ projectType: lead.projectType, details: lead.details });
        await updateLeadIntroHook(lead.id, generated);
        preparedLead = { ...lead, introHook: generated.introHook, introHookSource: generated.source };
      }
      const result = await syncStoredLeadToGhl(preparedLead);
      outcome = { status: "sent", ...result };
    } catch (error) {
      outcome = {
        status: "failed",
        ...(error instanceof GhlContactSyncError && error.contactId ? { contactId: error.contactId } : {}),
        error: "Direct GHL contact synchronization was not confirmed. Website submission retained.",
      };
      console.warn(`[Lead delivery] GHL API sync failed for saved lead #${lead.id}; lead retained.`);
    }
    try {
      await updateLeadGhlSync(lead.id, outcome);
    } catch {
      console.warn(`[Lead delivery] Could not record GHL API outcome for lead #${lead.id}.`);
    }
  })();
  const notification = (async () => {
    let status: "sent" | "failed" = "sent";
    try {
      const accepted = await withDeadline(notifyOwner(createLeadOwnerNotification(lead)), 10000);
      if (!accepted) status = "failed";
    } catch {
      status = "failed";
    }
    if (status === "failed") {
      console.warn(`[Lead delivery] Owner notification failed for saved lead #${lead.id}; lead retained.`);
    }
    try {
      await updateLeadDelivery(lead.id, "ownerNotificationStatus", status);
    } catch {
      console.warn(`[Lead delivery] Could not record notification outcome for lead #${lead.id}.`);
    }
  })();
  await Promise.allSettled([contactSync, notification]);
}
