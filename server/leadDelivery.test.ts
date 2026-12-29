import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedLeadSubmission } from "./db";

vi.mock("./db", () => ({
  updateLeadDelivery: vi.fn(),
  updateLeadGhlSync: vi.fn(),
  updateLeadIntroHook: vi.fn(),
  updateLeadScreening: vi.fn(),
}));

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn(),
}));

vi.mock("./introHook", () => ({
  generateIntroHook: vi.fn(),
}));

vi.mock("./leadScreening", () => ({
  screenLead: vi.fn(),
}));

vi.mock("./ghlContacts", () => {
  class GhlContactSyncError extends Error {
    contactId?: string;
  }
  return {
    GhlContactSyncError,
    syncStoredLeadToGhl: vi.fn(),
  };
});

import { updateLeadDelivery, updateLeadGhlSync, updateLeadIntroHook, updateLeadScreening } from "./db";
import { notifyOwner } from "./_core/notification";
import { GhlContactSyncError, syncStoredLeadToGhl } from "./ghlContacts";
import { generateIntroHook } from "./introHook";
import { screenLead } from "./leadScreening";
import {
  createLeadOwnerNotification,
  deliverSavedLead,
  getLeadWebhookUrl,
  sendStoredLeadWebhook,
} from "./leadDelivery";

const mockedUpdateLeadDelivery = vi.mocked(updateLeadDelivery);
const mockedUpdateLeadGhlSync = vi.mocked(updateLeadGhlSync);
const mockedUpdateLeadIntroHook = vi.mocked(updateLeadIntroHook);
const mockedUpdateLeadScreening = vi.mocked(updateLeadScreening);
const mockedNotifyOwner = vi.mocked(notifyOwner);
const mockedSyncStoredLeadToGhl = vi.mocked(syncStoredLeadToGhl);
const mockedGenerateIntroHook = vi.mocked(generateIntroHook);
const mockedScreenLead = vi.mocked(screenLead);
const fetchMock = vi.fn();
const originalServerWebhookUrl = process.env.GHL_LEAD_WEBHOOK_URL;
const originalViteWebhookUrl = process.env.VITE_GHL_WEBHOOK_URL;

const serverWebhookUrl = "https://services.leadconnectorhq.com/hooks/fake-server-webhook";
const viteWebhookUrl = "https://services.leadconnectorhq.com/hooks/fake-vite-webhook";
const defaultIntroHookResult = {
  introHook: "replacing your tub with a curbless shower",
  source: "ai" as const,
};
const allowedScreeningDecision = {
  status: "allowed" as const,
  reason: null,
  evidence: null,
};

function restoreEnvironment(name: "GHL_LEAD_WEBHOOK_URL" | "VITE_GHL_WEBHOOK_URL", value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

function configureServerWebhook() {
  process.env.GHL_LEAD_WEBHOOK_URL = serverWebhookUrl;
  delete process.env.VITE_GHL_WEBHOOK_URL;
}

function makeSavedLead(overrides: Partial<SavedLeadSubmission> = {}): SavedLeadSubmission {
  return {
    id: 918,
    submissionId: "44444444-4444-4444-8444-444444444444",
    name: "Morgan Example",
    phone: "(202) 555-0102",
    projectType: "Accessible primary bathroom",
    details: "Replace tub with a curbless shower and add grab bars.",
    source: "Bathroom Page",
    pageUrl: "https://www.example.test/bathrooms?origin=unit-test",
    pagePath: "/bathrooms",
    submittedAt: Date.UTC(2026, 2, 4, 5, 6, 7),
    status: "new",
    webhookStatus: "pending",
    ownerNotificationStatus: "pending",
    ghlSyncStatus: "not_sent",
    ghlContactId: null,
    ghlNoteId: null,
    ghlSyncError: null,
    introHook: null,
    introHookSource: null,
    screeningStatus: "pending",
    screeningReason: null,
    screeningEvidence: null,
    ...overrides,
  };
}

function withIntroHook(
  lead: SavedLeadSubmission,
  result: { introHook: string; source: "ai" | "fallback" } = defaultIntroHookResult,
): SavedLeadSubmission {
  return {
    ...lead,
    introHook: result.introHook,
    introHookSource: result.source,
  };
}

function response(ok: boolean, status = ok ? 200 : 500): Response {
  return { ok, status } as Response;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  configureServerWebhook();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  mockedGenerateIntroHook.mockResolvedValue(defaultIntroHookResult);
  mockedUpdateLeadIntroHook.mockResolvedValue(undefined);
  mockedScreenLead.mockReturnValue(allowedScreeningDecision);
  mockedUpdateLeadScreening.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  restoreEnvironment("GHL_LEAD_WEBHOOK_URL", originalServerWebhookUrl);
  restoreEnvironment("VITE_GHL_WEBHOOK_URL", originalViteWebhookUrl);
});

describe("lead webhook configuration and payload", () => {
  it("prefers the server-side webhook environment variable", () => {
    process.env.GHL_LEAD_WEBHOOK_URL = serverWebhookUrl;
    process.env.VITE_GHL_WEBHOOK_URL = viteWebhookUrl;

    expect(getLeadWebhookUrl().toString()).toBe(serverWebhookUrl);
  });

  it("falls back to the existing VITE webhook environment variable", () => {
    delete process.env.GHL_LEAD_WEBHOOK_URL;
    process.env.VITE_GHL_WEBHOOK_URL = viteWebhookUrl;

    expect(getLeadWebhookUrl().toString()).toBe(viteWebhookUrl);
  });

  it("keeps project type and contact-name aliases in the stored lead webhook payload", async () => {
    const lead = makeSavedLead();
    fetchMock.mockResolvedValueOnce(response(true));

    await expect(sendStoredLeadWebhook(lead)).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, request] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(serverWebhookUrl);
    expect(request).toMatchObject({ method: "POST" });
    const payload = JSON.parse(String(request.body));

    expect(payload).toMatchObject({
      name: lead.name,
      full_name: lead.name,
      fullName: lead.name,
      first_name: "Morgan",
      firstName: "Morgan",
      last_name: "Example",
      lastName: "Example",
      project: { type: lead.projectType, details: lead.details },
      projectType: lead.projectType,
      project_type: lead.projectType,
      projectName: lead.projectType,
      project_name: lead.projectType,
      details: lead.details,
      source: lead.source,
      submission_id: lead.submissionId,
    });
  });
});

describe("deliverSavedLead", () => {
  it("syncs the saved lead through the Contacts API and alerts the owner without posting the legacy webhook", async () => {
    const lead = makeSavedLead();
    mockedSyncStoredLeadToGhl.mockResolvedValueOnce({ contactId: "contact-918", noteId: "note-918" });
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedScreenLead).toHaveBeenCalledOnce();
    expect(mockedScreenLead).toHaveBeenCalledWith({
      details: lead.details,
      projectType: lead.projectType,
    });
    expect(mockedUpdateLeadScreening).toHaveBeenCalledOnce();
    expect(mockedUpdateLeadScreening).toHaveBeenCalledWith(lead.id, allowedScreeningDecision);
    expect(mockedGenerateIntroHook).toHaveBeenCalledOnce();
    expect(mockedGenerateIntroHook).toHaveBeenCalledWith({
      projectType: lead.projectType,
      details: lead.details,
    });
    expect(mockedUpdateLeadIntroHook).toHaveBeenCalledOnce();
    expect(mockedUpdateLeadIntroHook).toHaveBeenCalledWith(lead.id, defaultIntroHookResult);
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledOnce();
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledWith(withIntroHook(lead));
    expect(mockedGenerateIntroHook.mock.invocationCallOrder[0]).toBeLessThan(
      mockedUpdateLeadIntroHook.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(mockedUpdateLeadIntroHook.mock.invocationCallOrder[0]).toBeLessThan(
      mockedSyncStoredLeadToGhl.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(mockedUpdateLeadScreening.mock.invocationCallOrder[0]).toBeLessThan(
      mockedGenerateIntroHook.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(mockedUpdateLeadScreening.mock.invocationCallOrder[0]).toBeLessThan(
      mockedNotifyOwner.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(mockedNotifyOwner).toHaveBeenCalledOnce();
    expect(mockedNotifyOwner).toHaveBeenCalledWith(createLeadOwnerNotification(lead));
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, {
      status: "sent",
      contactId: "contact-918",
      noteId: "note-918",
    });
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "sent");
  });

  it.each([
    ["spam", { status: "blocked" as const, reason: "spam" as const, evidence: "Repeated promotional links." }],
    ["job seeker", { status: "blocked" as const, reason: "job_seeker" as const, evidence: "Asks about an employment opening." }],
  ])("persists a clearly %s submission before stopping all hook, GHL, and owner delivery work", async (_caseName, decision) => {
    const lead = makeSavedLead({ id: 926 });

    mockedScreenLead.mockReturnValueOnce(decision);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(mockedScreenLead).toHaveBeenCalledWith({ details: lead.details, projectType: lead.projectType });
    expect(mockedUpdateLeadScreening).toHaveBeenCalledWith(lead.id, decision);
    expect(mockedScreenLead.mock.invocationCallOrder[0]).toBeLessThan(
      mockedUpdateLeadScreening.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(mockedGenerateIntroHook).not.toHaveBeenCalled();
    expect(mockedUpdateLeadIntroHook).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).not.toHaveBeenCalled();
    expect(mockedNotifyOwner).not.toHaveBeenCalled();
    expect(mockedUpdateLeadGhlSync).not.toHaveBeenCalled();
    expect(mockedUpdateLeadDelivery).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns immediately for an already blocked lead without screening, writes, or outbound delivery", async () => {
    const lead = makeSavedLead({
      id: 927,
      screeningStatus: "blocked",
      screeningReason: "spam",
      screeningEvidence: "Known spam pattern.",
    });

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(mockedScreenLead).not.toHaveBeenCalled();
    expect(mockedUpdateLeadScreening).not.toHaveBeenCalled();
    expect(mockedGenerateIntroHook).not.toHaveBeenCalled();
    expect(mockedUpdateLeadIntroHook).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).not.toHaveBeenCalled();
    expect(mockedNotifyOwner).not.toHaveBeenCalled();
    expect(mockedUpdateLeadGhlSync).not.toHaveBeenCalled();
    expect(mockedUpdateLeadDelivery).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips screening persistence for an already allowed lead and performs normal outbound delivery", async () => {
    const lead = makeSavedLead({
      id: 928,
      introHook: "turning your dated hall bath into a spa-like retreat",
      introHookSource: "ai",
      screeningStatus: "allowed",
    });
    mockedSyncStoredLeadToGhl.mockResolvedValueOnce({ contactId: "contact-928", noteId: "note-928" });
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(mockedScreenLead).not.toHaveBeenCalled();
    expect(mockedUpdateLeadScreening).not.toHaveBeenCalled();
    expect(mockedGenerateIntroHook).not.toHaveBeenCalled();
    expect(mockedUpdateLeadIntroHook).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledWith(lead);
    expect(mockedNotifyOwner).toHaveBeenCalledWith(createLeadOwnerNotification(lead));
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, {
      status: "sent",
      contactId: "contact-928",
      noteId: "note-928",
    });
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "sent");
  });

  it("propagates screening-persistence failure without starting hook, GHL, or owner delivery", async () => {
    const lead = makeSavedLead({ id: 929 });
    mockedUpdateLeadScreening.mockRejectedValueOnce(new Error("screening storage unavailable"));

    await expect(deliverSavedLead(lead)).rejects.toThrow("screening storage unavailable");

    expect(mockedScreenLead).toHaveBeenCalledWith({ details: lead.details, projectType: lead.projectType });
    expect(mockedUpdateLeadScreening).toHaveBeenCalledWith(lead.id, allowedScreeningDecision);
    expect(mockedGenerateIntroHook).not.toHaveBeenCalled();
    expect(mockedUpdateLeadIntroHook).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).not.toHaveBeenCalled();
    expect(mockedNotifyOwner).not.toHaveBeenCalled();
    expect(mockedUpdateLeadGhlSync).not.toHaveBeenCalled();
    expect(mockedUpdateLeadDelivery).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("persists and syncs a fallback intro hook when AI generation falls back", async () => {
    const lead = makeSavedLead({ id: 923 });
    const fallbackResult = {
      introHook: "making your bathroom safer and easier to use",
      source: "fallback" as const,
    };
    mockedGenerateIntroHook.mockResolvedValueOnce(fallbackResult);
    mockedSyncStoredLeadToGhl.mockResolvedValueOnce({ contactId: "contact-923", noteId: "note-923" });
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(mockedGenerateIntroHook).toHaveBeenCalledWith({
      projectType: lead.projectType,
      details: lead.details,
    });
    expect(mockedUpdateLeadIntroHook).toHaveBeenCalledWith(lead.id, fallbackResult);
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledWith(withIntroHook(lead, fallbackResult));
  });

  it("reuses a saved intro hook without regenerating or persisting it again", async () => {
    const lead = makeSavedLead({
      id: 924,
      introHook: "turning your dated hall bath into a spa-like retreat",
      introHookSource: "ai",
    });
    mockedSyncStoredLeadToGhl.mockResolvedValueOnce({ contactId: "contact-924", noteId: "note-924" });
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(mockedGenerateIntroHook).not.toHaveBeenCalled();
    expect(mockedUpdateLeadIntroHook).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledWith(lead);
  });

  it("records a failed GHL sync without calling the API when intro-hook persistence fails, while still alerting the owner", async () => {
    const lead = makeSavedLead({ id: 925 });
    mockedUpdateLeadIntroHook.mockRejectedValueOnce(new Error("intro-hook storage unavailable"));
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(mockedGenerateIntroHook).toHaveBeenCalledWith({
      projectType: lead.projectType,
      details: lead.details,
    });
    expect(mockedUpdateLeadIntroHook).toHaveBeenCalledWith(lead.id, defaultIntroHookResult);
    expect(mockedSyncStoredLeadToGhl).not.toHaveBeenCalled();
    expect(mockedNotifyOwner).toHaveBeenCalledWith(createLeadOwnerNotification(lead));
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, expect.objectContaining({
      status: "failed",
      error: expect.any(String),
    }));
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "sent");
  });

  it.each([
    ["returns false", () => Promise.resolve(false)],
    ["rejects", () => Promise.reject(new Error("notification unavailable"))],
  ])("records a failed owner-notification status when notifyOwner %s without breaking the GHL contact sync", async (_caseName, notifyResult) => {
    const lead = makeSavedLead({ id: 919 });
    mockedSyncStoredLeadToGhl.mockResolvedValueOnce({ contactId: "contact-919", noteId: "note-919" });
    mockedNotifyOwner.mockImplementationOnce(notifyResult);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledWith(withIntroHook(lead));
    expect(mockedNotifyOwner).toHaveBeenCalledOnce();
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, {
      status: "sent",
      contactId: "contact-919",
      noteId: "note-919",
    });
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "failed");
  });

  it("still alerts the owner and records a safe failed sync when the Contacts API rejects", async () => {
    const lead = makeSavedLead({ id: 920 });
    mockedSyncStoredLeadToGhl.mockRejectedValueOnce(new Error("upstream diagnostic that must not be stored"));
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedSyncStoredLeadToGhl).toHaveBeenCalledWith(withIntroHook(lead));
    expect(mockedNotifyOwner).toHaveBeenCalledOnce();
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, expect.objectContaining({
      status: "failed",
      error: expect.any(String),
    }));
    const [, failedSync] = mockedUpdateLeadGhlSync.mock.calls[0] ?? [];
    expect(failedSync?.error).not.toContain("upstream diagnostic");
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "sent");
  });

  it("captures a contact ID when note creation partially fails", async () => {
    const lead = makeSavedLead({ id: 921 });
    const partialFailure = new GhlContactSyncError("Note creation rejected");
    partialFailure.contactId = "contact-921";
    mockedSyncStoredLeadToGhl.mockRejectedValueOnce(partialFailure);
    mockedNotifyOwner.mockResolvedValueOnce(true);
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedNotifyOwner).toHaveBeenCalledOnce();
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, expect.objectContaining({
      status: "failed",
      contactId: "contact-921",
      error: expect.any(String),
    }));
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "sent");
  });

  it("includes the saved lead identity, project, details, source, and UTC timestamp in the owner alert", () => {
    const lead = makeSavedLead();

    expect(createLeadOwnerNotification(lead)).toEqual({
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
        lead.details,
      ].join("\n"),
    });
  });

  it("tracks GHL sync and owner-notification outcomes independently when both fail", async () => {
    const lead = makeSavedLead({ id: 922 });
    mockedSyncStoredLeadToGhl.mockRejectedValueOnce(new Error("GHL unavailable"));
    mockedNotifyOwner.mockRejectedValueOnce(new Error("notification rejected"));
    mockedUpdateLeadDelivery.mockResolvedValue(undefined);
    mockedUpdateLeadGhlSync.mockResolvedValue(undefined);

    await expect(deliverSavedLead(lead)).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedUpdateLeadGhlSync).toHaveBeenCalledWith(lead.id, expect.objectContaining({
      status: "failed",
      error: expect.any(String),
    }));
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledTimes(1);
    expect(mockedUpdateLeadDelivery).toHaveBeenCalledWith(lead.id, "ownerNotificationStatus", "failed");
  });
});
