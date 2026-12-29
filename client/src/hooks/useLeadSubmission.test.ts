import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LeadSource } from "@shared/leadPayload";

const mocks = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock("react", async importOriginal => ({
  ...await importOriginal<typeof import("react")>(),
  useCallback: (callback: unknown) => callback,
}));
vi.mock("@/lib/trpc", () => ({ trpc: { leads: { submit: { useMutation: () => ({ mutateAsync: mocks.mutate }) } } } }));
import { useLeadSubmission } from "./useLeadSubmission";

type TestForm = HTMLFormElement & { fields: Record<string, string> };
function form(): TestForm {
  return { fields: { name: "Jordan Lee Smith", phone: "(225) 555-0199", project: "Room Addition", details: "Discuss adding a room." } } as unknown as TestForm;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.mutate.mockResolvedValue({ success: true, leadId: 123, duplicate: false });
  vi.stubGlobal("window", { location: { href: "https://example.com/", pathname: "/" } });
  vi.stubGlobal("crypto", { randomUUID });
  vi.stubGlobal("fetch", vi.fn());
  vi.stubGlobal("FormData", class {
    constructor(private readonly form: TestForm) {}
    get(name: string) { return this.form.fields[name] ?? null; }
  });
});
afterEach(() => vi.unstubAllGlobals());

const pages: Array<[LeadSource, string]> = [["Homepage", "/"], ["Kitchen Page", "/kitchens"], ["Bathroom Page", "/bathrooms"], ["Gallery Page", "/gallery"], ["Financing Page", "/financing"], ["Sunroom Page", "/sunrooms"], ["Room Addition Page", "/room-additions"], ["Flooring Page", "/flooring"]];

describe("Stored website form submissions", () => {
  it.each(pages)("saves %s with the exact dropdown selection and no direct webhook request", async (source, path) => {
    window.location.href = `https://example.com${path}`;
    window.location.pathname = path;
    const input = form();
    const payload = await useLeadSubmission()(input, source);
    expect(mocks.mutate).toHaveBeenCalledWith({
      name: "Jordan Lee Smith", phone: "(225) 555-0199", projectType: "Room Addition",
      details: "Discuss adding a room.", source, pageUrl: `https://example.com${path}`, pagePath: path,
      submissionId: expect.any(String),
    });
    expect(payload.project.type).toBe(input.fields.project);
    expect(payload.submission_id).toBe(mocks.mutate.mock.calls[0][0].submissionId);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects an empty project selection before attempting storage", async () => {
    const input = form(); input.fields.project = "";
    await expect(useLeadSubmission()(input, "Homepage")).rejects.toThrow("required fields");
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("retains the same submission ID when an unchanged form is retried after a network failure", async () => {
    mocks.mutate.mockRejectedValueOnce(new Error("Connection interrupted"));
    const input = form();
    const submit = useLeadSubmission();
    await expect(submit(input, "Homepage")).rejects.toThrow("Connection interrupted");
    await submit(input, "Homepage");
    expect(mocks.mutate.mock.calls[0][0].submissionId).toBe(mocks.mutate.mock.calls[1][0].submissionId);
  });

  it("uses a new submission ID if project details change after a failed attempt", async () => {
    mocks.mutate.mockRejectedValueOnce(new Error("Connection interrupted"));
    const input = form();
    const submit = useLeadSubmission();
    await expect(submit(input, "Homepage")).rejects.toThrow();
    input.fields.project = "Kitchen Remodel";
    await submit(input, "Homepage");
    expect(mocks.mutate.mock.calls[1][0].projectType).toBe("Kitchen Remodel");
    expect(mocks.mutate.mock.calls[0][0].submissionId).not.toBe(mocks.mutate.mock.calls[1][0].submissionId);
  });

  it("does not report success unless the server confirms a saved record", async () => {
    mocks.mutate.mockResolvedValueOnce({ success: false, leadId: 0, duplicate: false });
    await expect(useLeadSubmission()(form(), "Homepage")).rejects.toThrow("could not be saved");
  });
});
