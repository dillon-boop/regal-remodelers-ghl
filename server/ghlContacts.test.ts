import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedLeadSubmission } from "./db";

const fetchMock = vi.fn();
const fields = [
  { id: "project-field", fieldKey: "contact.projecttype", dataType: "TEXT" },
  { id: "description-field", fieldKey: "contact.project_description", dataType: "TEXT" },
  { id: "hook-field", fieldKey: "contact.intro_hook", dataType: "TEXT" },
];
const lead: SavedLeadSubmission = {
  id: 12, submissionId: "44b5c992-cd36-4ed6-a132-31b499ebf01e",
  name: "Morgan Van Example", phone: "(225) 555-0101", projectType: "Renovate Multiple Rooms",
  details: "Update the kitchen and bathroom.", source: "Homepage",
  pageUrl: "https://example.test/", pagePath: "/", submittedAt: 1792027241551,
  status: "new", webhookStatus: "pending", ownerNotificationStatus: "pending",
  ghlSyncStatus: "not_sent", ghlContactId: null, ghlNoteId: null, ghlSyncError: null,
  introHook: "updating your kitchen and bathroom", introHookSource: "ai",
  screeningStatus: "pending", screeningReason: null, screeningEvidence: null,
};

function ok(data: unknown) {
  return { ok: true, status: 200, json: async () => data } as Response;
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("GHL_PRIVATE_INTEGRATION_TOKEN", "unit-test-token-not-a-real-secret");
  vi.stubEnv("GHL_LOCATION_ID", "test-location");
  vi.stubEnv("GHL_PROJECT_TYPE_FIELD_KEY", "");
  vi.stubEnv("GHL_PROJECT_DETAILS_FIELD_KEY", "");
  vi.stubEnv("GHL_INTRO_HOOK_FIELD_KEY", "");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Direct GHL Contacts API", () => {
  it("normalizes US phone formats consistently for phone-based duplicate matching", async () => {
    const { normalizeGhlPhone } = await import("./ghlContacts");
    for (const value of ["2255550101", "(225) 555-0101", "12255550101", "+1 225 555 0101"]) {
      expect(normalizeGhlPhone(value)).toBe("+12255550101");
    }
    expect(normalizeGhlPhone("+44 20 7946 0000")).toBe("+442079460000");
    expect(() => normalizeGhlPhone("1234567")).toThrow();
  });

  it.each(["Kitchen Remodel", "Bathroom Remodel", "Room Addition", "Renovate Multiple Rooms"])("sends the exact selected project %s to the existing GHL project.type field", async projectType => {
    const { createGhlContactPayload } = await import("./ghlContacts");
    const payload = createGhlContactPayload({ ...lead, projectType }, { projectTypeId: "project-field", projectDetailsId: "description-field", introHookId: "hook-field" });
    expect(payload).toMatchObject({
      locationId: "test-location", firstName: "Morgan", lastName: "Van Example", name: lead.name,
      phone: "+12255550101", source: "Regal Remodelers Website - Homepage", createNewIfDuplicateAllowed: false,
      customFields: [{ id: "project-field", fieldValue: projectType }, { id: "description-field", fieldValue: lead.details }, { id: "hook-field", fieldValue: lead.introHook }],
    });
    expect(payload).not.toHaveProperty("tags");
    expect(payload).not.toHaveProperty("dnd");
    expect(payload).not.toHaveProperty("assignedTo");
  });

  it("upserts a confirmed contact then adds a distinct submission note without any webhook request", async () => {
    const { syncStoredLeadToGhl } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce(ok({ customFields: fields }))
      .mockResolvedValueOnce(ok({ contact: { id: "contact-1", locationId: "test-location" }, new: true }))
      .mockResolvedValueOnce(ok({ note: { id: "note-1" } }));
    await expect(syncStoredLeadToGhl(lead)).resolves.toEqual({ contactId: "contact-1", noteId: "note-1" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [contactUrl, contactRequest] = fetchMock.mock.calls[1];
    expect(contactUrl).toBe("https://services.leadconnectorhq.com/contacts/upsert");
    expect(contactRequest.headers).toMatchObject({ Authorization: "Bearer unit-test-token-not-a-real-secret", Version: "v3" });
    const [noteUrl, noteRequest] = fetchMock.mock.calls[2];
    expect(noteUrl).toBe("https://services.leadconnectorhq.com/contacts/contact-1/notes");
    const body = JSON.parse(noteRequest.body).body;
    for (const value of [lead.submissionId, lead.projectType, lead.details, lead.pagePath, lead.pageUrl, lead.name]) expect(body).toContain(value);
    expect(body).toContain(`Intro Hook: ${lead.introHook}`);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/hooks/"))).toBe(false);
  });

  it("retains a separate note for each submission by the same contact and caches field definitions only", async () => {
    const { syncStoredLeadToGhl } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce(ok({ customFields: fields }))
      .mockResolvedValueOnce(ok({ contact: { id: "same-contact" } }))
      .mockResolvedValueOnce(ok({ note: { id: "note-1" } }))
      .mockResolvedValueOnce(ok({ contact: { id: "same-contact" }, new: false }))
      .mockResolvedValueOnce(ok({ note: { id: "note-2" } }));
    const first = await syncStoredLeadToGhl(lead);
    const second = await syncStoredLeadToGhl({ ...lead, id: 13, submissionId: "946d56b3-9587-4d1e-9eb7-ec8064ba8bde", projectType: "Bathroom Remodel" });
    expect(first.contactId).toBe(second.contactId);
    expect(first.noteId).not.toBe(second.noteId);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("fails before contact creation if required project field mapping is missing", async () => {
    const { syncStoredLeadToGhl } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce(ok({ customFields: [] }));
    await expect(syncStoredLeadToGhl(lead)).rejects.toThrow("mapping");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not expose sensitive provider errors when authorization is rejected", async () => {
    const { syncStoredLeadToGhl } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: vi.fn() });
    await expect(syncStoredLeadToGhl(lead)).rejects.toThrow("HTTP 401");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("requires the provider to confirm a contact ID before reporting success", async () => {
    const { syncStoredLeadToGhl } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce(ok({ customFields: fields })).mockResolvedValueOnce(ok({ success: true }));
    await expect(syncStoredLeadToGhl(lead)).rejects.toThrow("contact ID");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retains the confirmed contact ID if note creation fails", async () => {
    const { syncStoredLeadToGhl, GhlContactSyncError } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce(ok({ customFields: fields }))
      .mockResolvedValueOnce(ok({ contact: { id: "saved-contact" } }))
      .mockResolvedValueOnce({ ok: false, status: 503 });
    const error = await syncStoredLeadToGhl(lead).catch(error => error);
    expect(error).toBeInstanceOf(GhlContactSyncError);
    expect(error.contactId).toBe("saved-contact");
  });

  it("rejects an unexpected contact account and does not create a note", async () => {
    const { syncStoredLeadToGhl } = await import("./ghlContacts");
    fetchMock.mockResolvedValueOnce(ok({ customFields: fields }))
      .mockResolvedValueOnce(ok({ contact: { id: "wrong-contact", locationId: "other-account" } }));
    await expect(syncStoredLeadToGhl(lead)).rejects.toThrow("unexpected account");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not attempt writes with invalid credentials or an unnormalizable phone", async () => {
    const { syncStoredLeadToGhl, getGhlApiConfig } = await import("./ghlContacts");
    vi.stubEnv("GHL_LOCATION_ID", "test-location/settings");
    expect(() => getGhlApiConfig()).toThrow("Location ID");
    await expect(syncStoredLeadToGhl({ ...lead, phone: "invalid" })).rejects.toThrow("phone");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
