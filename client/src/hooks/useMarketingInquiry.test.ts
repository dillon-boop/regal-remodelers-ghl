import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pending: false,
  setPending: vi.fn(),
  effects: [] as Array<() => void | (() => void)>,
  dependencies: [] as unknown[][],
  submit: vi.fn(),
  mobileJump: vi.fn(),
  error: vi.fn(),
}));
vi.mock("react", async importOriginal => ({
  ...await importOriginal<typeof import("react")>(),
  useState: () => [mocks.pending, mocks.setPending],
  useEffect: (effect: () => void | (() => void), dependencies: unknown[]) => {
    mocks.effects.push(effect);
    mocks.dependencies.push(dependencies);
  },
}));
vi.mock("./useLeadSubmission", () => ({ useLeadSubmission: () => mocks.submit }));
vi.mock("./useMobileContactJump", () => ({ useMobileContactJump: mocks.mobileJump }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));

import { useMarketingInquiry } from "./useMarketingInquiry";
import type { FormEvent } from "react";

let assign: ReturnType<typeof vi.fn>;
let scroll: ReturnType<typeof vi.fn>;
const meta = { content: "Original description" };
const doc = { title: "Original title", querySelector: () => meta };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pending = false;
  mocks.effects = [];
  mocks.dependencies = [];
  mocks.submit.mockResolvedValue({});
  assign = vi.fn(); scroll = vi.fn();
  meta.content = "Original description"; doc.title = "Original title";
  vi.stubGlobal("window", { location: { hash: "", assign }, scrollTo: scroll });
  vi.stubGlobal("document", doc);
});
afterEach(() => vi.unstubAllGlobals());

function event() {
  const form = { reset: vi.fn() };
  return { form, input: { preventDefault: vi.fn(), currentTarget: form } as unknown as FormEvent<HTMLFormElement> };
}

describe("New page inquiry flow", () => {
  it.each(["Gallery Page", "Financing Page", "Sunroom Page", "Room Addition Page", "Flooring Page"] as const)("delivers %s and redirects only after success", async source => {
    const hook = useMarketingInquiry(source, "New title", "New description");
    const { form, input } = event();
    await hook.submitInquiry(input);
    expect(mocks.submit).toHaveBeenCalledWith(form, source);
    expect(form.reset).toHaveBeenCalledOnce();
    expect(assign).toHaveBeenCalledWith("/success");
    expect(mocks.setPending.mock.calls.map(call => call[0])).toEqual([true, false]);
    expect(mocks.error).not.toHaveBeenCalled();
    expect(mocks.mobileJump).toHaveBeenCalledWith("contact-form");
  });

  it("shows delivery errors and retains the form without a success redirect", async () => {
    mocks.submit.mockRejectedValueOnce(new Error("Network request failed"));
    const { form, input } = event();
    await useMarketingInquiry("Gallery Page", "Title", "Description").submitInquiry(input);
    expect(mocks.error).toHaveBeenCalledWith("We could not send your request.", { description: "Network request failed" });
    expect(form.reset).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
    expect(mocks.setPending).toHaveBeenLastCalledWith(false);
  });

  it("ignores another submit while the current request is pending", async () => {
    mocks.pending = true;
    await useMarketingInquiry("Financing Page", "Title", "Description").submitInquiry(event().input);
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it("never overrides central metadata or restores stale metadata, and respects a direct contact-form hash", () => {
    window.location.hash = "#contact-form";
    useMarketingInquiry("Financing Page", "Financing | Regal", "Qualified-homeowner financing");
    const cleanup = mocks.effects[0]();
    expect(doc.title).toBe("Original title");
    expect(meta.content).toBe("Original description");
    expect(scroll).not.toHaveBeenCalled();
    doc.title = "Next central route title";
    meta.content = "Next central route description";
    if (typeof cleanup === "function") cleanup();
    expect(doc.title).toBe("Next central route title");
    expect(meta.content).toBe("Next central route description");
  });

  it("preserves the normal scroll-to-top effect and its metadata-argument dependencies", () => {
    useMarketingInquiry("Gallery Page", "Gallery title", "Gallery description");
    mocks.effects[0]();
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    expect(mocks.dependencies).toEqual([["Gallery title", "Gallery description"]]);
    expect(doc.title).toBe("Original title");
    expect(meta.content).toBe("Original description");
  });
});
