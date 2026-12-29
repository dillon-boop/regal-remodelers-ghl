import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const html = readFileSync(fileURLToPath(new URL("../../index.html", import.meta.url)), "utf8");
const script = html.match(/<script id="regal-resize-observer-frame">([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error("Early resize-observer adapter is missing");

type Target = { id: string };
type Entry = { target: Target; contentRect: { width: number; height: number } };
const entry = (target: Target, width: number): Entry => ({ target, contentRect: { width, height: 200 } });

function setup() {
  const frames = new Map<number, () => void>();
  let nextFrame = 0;
  let inNativeDelivery = false;

  class NativeObserver {
    observed = new Map<Target, unknown>();
    constructor(private callback: (entries: Entry[], observer: NativeObserver) => void) {}
    observe(target: Target, options?: unknown) {
      if (!target || typeof target !== "object") throw new TypeError("Invalid observation target");
      this.observed.set(target, options);
    }
    unobserve(target: Target) { this.observed.delete(target); }
    disconnect() { this.observed.clear(); }
    notify(entries: Entry[]) {
      inNativeDelivery = true;
      try { this.callback(entries, this); }
      finally { inNativeDelivery = false; }
    }
  }

  const host = {
    ResizeObserver: NativeObserver,
    requestAnimationFrame: vi.fn((callback: () => void) => {
      const id = nextFrame++;
      frames.set(id, callback);
      return id;
    }),
    cancelAnimationFrame: vi.fn((id: number) => frames.delete(id)),
  };
  const context = { window: host };
  runInNewContext(script!, context);
  function flushFrame() {
    const ready = Array.from(frames.entries());
    for (const [id, callback] of ready) {
      if (!frames.has(id)) continue;
      frames.delete(id);
      callback();
    }
  }
  return { host, frames, NativeObserver, flushFrame, context, inNativeDelivery: () => inNativeDelivery };
}

describe("Early resize-observer frame adapter", () => {
  it("runs once before Elfsight and React and does not mute runtime errors", () => {
    expect(html.match(/id="regal-resize-observer-frame"/g)).toHaveLength(1);
    expect(html.indexOf('id="regal-resize-observer-frame"')).toBeLessThan(html.indexOf('src="https://elfsightcdn.com/platform.js"'));
    expect(html.indexOf('id="regal-resize-observer-frame"')).toBeLessThan(html.indexOf('src="/src/main.tsx"'));
    expect(script).not.toMatch(/onerror|stopImmediatePropagation|preventDefault|addEventListener/);
    const setupResult = setup();
    const installed = setupResult.host.ResizeObserver;
    runInNewContext(script!, setupResult.context);
    expect(setupResult.host.ResizeObserver).toBe(installed);
  });

  it("defers resize work outside native delivery, preserving callback identity and measurements", () => {
    const env = setup();
    const target = { id: "reviews" };
    const measurement = entry(target, 1030);
    const callback = vi.fn(function(this: unknown, entries: Entry[], observer: unknown) {
      expect(this).toBe(observer);
      expect(env.inNativeDelivery()).toBe(false);
      expect(entries[0]).toBe(measurement);
    });
    const observer = new env.host.ResizeObserver(callback);
    expect(observer).toBeInstanceOf(env.NativeObserver);
    observer.observe(target, { box: "border-box" });
    expect(observer.observed.get(target)).toEqual({ box: "border-box" });
    observer.notify([measurement]);
    expect(callback).not.toHaveBeenCalled();
    env.flushFrame();
    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith([measurement], observer);
  });

  it("batches rapid viewport changes and keeps the latest measurement for every target", () => {
    const env = setup();
    const a = { id: "review-width" }, b = { id: "card-height" };
    const callback = vi.fn();
    const observer = new env.host.ResizeObserver(callback);
    observer.observe(a); observer.observe(b);
    observer.notify([entry(a, 1237)]);
    observer.notify([entry(b, 500)]);
    const latestA = entry(a, 1030), latestB = entry(b, 450);
    observer.notify([latestA, latestB]);
    expect(env.host.requestAnimationFrame).toHaveBeenCalledOnce();
    expect(env.frames.size).toBe(1);
    env.flushFrame();
    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith([latestA, latestB], observer);
  });

  it("handles frame ID zero and cancels pending delivery on disconnect", () => {
    const env = setup();
    const target = { id: "unmounted-widget" };
    const callback = vi.fn();
    const observer = new env.host.ResizeObserver(callback);
    observer.observe(target);
    observer.notify([entry(target, 500)]);
    observer.disconnect();
    expect(env.host.cancelAnimationFrame).toHaveBeenCalledWith(0);
    expect(observer.observed.size).toBe(0);
    env.flushFrame();
    observer.notify([entry(target, 600)]);
    expect(callback).not.toHaveBeenCalled();
    expect(env.frames.size).toBe(0);
  });

  it("drops unobserved targets without losing other pending entries", () => {
    const env = setup();
    const a = { id: "removed" }, b = { id: "remaining" };
    const callback = vi.fn();
    const observer = new env.host.ResizeObserver(callback);
    observer.observe(a); observer.observe(b);
    const remaining = entry(b, 400);
    observer.notify([entry(a, 500), remaining]);
    observer.unobserve(a);
    env.flushFrame();
    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith([remaining], observer);
    observer.notify([entry(b, 450)]);
    observer.unobserve(b);
    expect(env.frames.size).toBe(0);
  });

  it("can observe again after disconnect without delivering stale measurements", () => {
    const env = setup();
    const target = { id: "reused" };
    const callback = vi.fn();
    const observer = new env.host.ResizeObserver(callback);
    observer.observe(target); observer.notify([entry(target, 500)]);
    observer.disconnect();
    const latest = entry(target, 600);
    observer.observe(target); observer.notify([latest]);
    env.flushFrame();
    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith([latest], observer);
  });

  it("moves callback-triggered resizes to later frames instead of recursing", () => {
    const env = setup();
    const target = { id: "responsive-widget" };
    const seen: number[] = [];
    const observer = new env.host.ResizeObserver(entries => {
      expect(env.inNativeDelivery()).toBe(false);
      const width = entries[0].contentRect.width;
      seen.push(width);
      if (width < 503) observer.notify([entry(target, width + 1)]);
    });
    observer.observe(target); observer.notify([entry(target, 500)]);
    env.flushFrame(); expect(seen).toEqual([500]);
    env.flushFrame(); env.flushFrame(); env.flushFrame();
    expect(seen).toEqual([500, 501, 502, 503]);
    expect(env.frames.size).toBe(0);
  });

  it("isolates pending entries between observer instances", () => {
    const env = setup();
    const a = { id: "one" }, b = { id: "two" };
    const first = vi.fn(), second = vi.fn();
    const one = new env.host.ResizeObserver(first), two = new env.host.ResizeObserver(second);
    one.observe(a); two.observe(b);
    one.notify([entry(a, 300)]); two.notify([entry(b, 600)]);
    one.disconnect(); env.flushFrame();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it("preserves callback exceptions and validates constructor and observation arguments", () => {
    const env = setup();
    const target = { id: "exception" };
    const observer = new env.host.ResizeObserver(() => { throw new Error("widget callback failed"); });
    observer.observe(target); observer.notify([entry(target, 500)]);
    expect(() => env.flushFrame()).toThrow("widget callback failed");
    expect(() => new env.host.ResizeObserver(null as any)).toThrow("callback must be a function");
    expect(() => observer.observe(null as any)).toThrow("Invalid observation target");
  });

  it("leaves unsupported environments alone", () => {
    const host = { ResizeObserver: undefined, requestAnimationFrame: undefined };
    expect(() => runInNewContext(script!, { window: host })).not.toThrow();
    expect(host.ResizeObserver).toBeUndefined();
    const native = setup().NativeObserver;
    const incomplete = { ResizeObserver: native, requestAnimationFrame: undefined };
    runInNewContext(script!, { window: incomplete });
    expect(incomplete.ResizeObserver).toBe(native);
  });
});
