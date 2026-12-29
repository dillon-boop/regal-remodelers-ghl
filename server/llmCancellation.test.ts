import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("./_core/env", () => ({ ENV: { forgeApiUrl: "https://example.invalid", forgeApiKey: "unit-test-not-a-real-key" } }));
import { invokeLLM } from "./_core/llm";

afterEach(() => { vi.unstubAllGlobals(); });

describe("AI request deadline infrastructure", () => {
  it("forwards the AbortSignal to the actual provider request", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [] }) });
    vi.stubGlobal("fetch", fetchMock);
    await invokeLLM({ model: "test-model", messages: [{ role: "user", content: "test" }], signal: controller.signal });
    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
  });

  it("does not initiate requests for a pre-cancelled signal", async () => {
    const controller = new AbortController(); controller.abort();
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    await expect(invokeLLM({ model: "test-model", messages: [{ role: "user", content: "test" }], signal: controller.signal })).rejects.toThrow("cancelled");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not retry a request cancelled during network activity", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockImplementation(() => { controller.abort(); throw new Error("cancelled network request"); });
    vi.stubGlobal("fetch", fetchMock);
    await expect(invokeLLM({ model: "test-model", messages: [{ role: "user", content: "test" }], signal: controller.signal })).rejects.toThrow("cancelled network request");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
