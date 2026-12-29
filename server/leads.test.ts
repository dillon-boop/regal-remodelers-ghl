import { afterEach, describe, expect, it, vi } from "vitest";
import type { SavedLeadSubmission } from "./db";
import type { TrpcContext } from "./_core/context";
import type { LeadSubmissionInput } from "../shared/leadSubmission";

vi.mock("./db", () => ({
  saveLeadSubmission: vi.fn(),
}));

vi.mock("./leadDelivery", () => ({
  deliverSavedLead: vi.fn(),
}));

import { saveLeadSubmission } from "./db";
import { deliverSavedLead } from "./leadDelivery";
import { leadsRouter } from "./routers/leads";

const mockedSaveLeadSubmission = vi.mocked(saveLeadSubmission);
const mockedDeliverSavedLead = vi.mocked(deliverSavedLead);

const pageFixtures = [
  { source: "Homepage", pagePath: "/", projectType: "Whole-home refresh" },
  { source: "Kitchen Page", pagePath: "/kitchens", projectType: "Chef's kitchen" },
  { source: "Bathroom Page", pagePath: "/bathrooms", projectType: "Primary bathroom" },
  { source: "Gallery Page", pagePath: "/gallery", projectType: "Design inspiration consultation" },
  { source: "Financing Page", pagePath: "/financing", projectType: "Financed remodel" },
  { source: "Sunroom Page", pagePath: "/sunrooms", projectType: "New Sunroom" },
  { source: "Room Addition Page", pagePath: "/room-additions", projectType: "Bedroom Addition" },
  { source: "Flooring Page", pagePath: "/flooring", projectType: "Tile Flooring" },
] as const;

function makeInput(
  fixture: (typeof pageFixtures)[number],
  submissionId = "11111111-1111-4111-8111-111111111111",
): LeadSubmissionInput {
  return {
    name: "Taylor Example",
    phone: "(202) 555-0101",
    projectType: fixture.projectType,
    details: `Details for ${fixture.projectType}`,
    source: fixture.source,
    pageUrl: `https://www.example.test${fixture.pagePath === "/" ? "" : fixture.pagePath}`,
    pagePath: fixture.pagePath,
    submissionId,
  };
}

function makeSavedLead(input: LeadSubmissionInput, id = 741): SavedLeadSubmission {
  return {
    id,
    ...input,
    submittedAt: Date.UTC(2026, 0, 2, 3, 4, 5),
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
  };
}

function createPublicCaller() {
  const ctx: TrpcContext = {
    user: null,
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
  return leadsRouter.createCaller(ctx);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe("leads.submit", () => {
  it.each(pageFixtures)("saves complete $source form data before delivering the $pagePath lead", async fixture => {
    const input = makeInput(fixture);
    const lead = makeSavedLead(input);
    mockedSaveLeadSubmission.mockResolvedValueOnce({ lead, created: true });
    mockedDeliverSavedLead.mockResolvedValueOnce(undefined);

    await expect(createPublicCaller().submit(input)).resolves.toEqual({
      success: true,
      leadId: lead.id,
      duplicate: false,
    });

    expect(mockedSaveLeadSubmission).toHaveBeenCalledOnce();
    expect(mockedSaveLeadSubmission).toHaveBeenCalledWith(input);
    expect(mockedDeliverSavedLead).toHaveBeenCalledOnce();
    expect(mockedDeliverSavedLead).toHaveBeenCalledWith(lead);
    expect(mockedSaveLeadSubmission.mock.invocationCallOrder[0]).toBeLessThan(
      mockedDeliverSavedLead.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
  });

  it("does not report success or deliver when storage rejects the request", async () => {
    const input = makeInput(pageFixtures[0]);
    mockedSaveLeadSubmission.mockRejectedValueOnce(new Error("storage unavailable"));

    await expect(createPublicCaller().submit(input)).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Your request could not be saved. Please try again or call (225) 810-3388.",
    });

    expect(mockedDeliverSavedLead).not.toHaveBeenCalled();
  });

  it("does not redeliver a duplicate submission ID", async () => {
    const input = makeInput(pageFixtures[1], "22222222-2222-4222-8222-222222222222");
    const lead = makeSavedLead(input, 742);
    mockedSaveLeadSubmission
      .mockResolvedValueOnce({ lead, created: true })
      .mockResolvedValueOnce({ lead, created: false });
    mockedDeliverSavedLead.mockResolvedValue(undefined);

    const caller = createPublicCaller();
    await expect(caller.submit(input)).resolves.toEqual({ success: true, leadId: lead.id, duplicate: false });
    await expect(caller.submit(input)).resolves.toEqual({ success: true, leadId: lead.id, duplicate: true });

    expect(mockedSaveLeadSubmission).toHaveBeenCalledTimes(2);
    expect(mockedDeliverSavedLead).toHaveBeenCalledTimes(1);
    expect(mockedDeliverSavedLead).toHaveBeenCalledWith(lead);
  });

  it("returns saved-lead success even when best-effort delivery fails", async () => {
    const input = makeInput(pageFixtures[4], "33333333-3333-4333-8333-333333333333");
    const lead = makeSavedLead(input, 743);
    mockedSaveLeadSubmission.mockResolvedValueOnce({ lead, created: true });
    mockedDeliverSavedLead.mockRejectedValueOnce(new Error("delivery unavailable"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await expect(createPublicCaller().submit(input)).resolves.toEqual({
      success: true,
      leadId: lead.id,
      duplicate: false,
    });
    expect(mockedDeliverSavedLead).toHaveBeenCalledWith(lead);
  });
});
