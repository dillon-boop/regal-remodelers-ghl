import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Home from "@/pages/Home";
import Kitchens from "@/pages/Kitchens";
import Bathrooms from "@/pages/Bathrooms";
import Gallery from "@/pages/Gallery";
import Financing from "@/pages/Financing";
import Success from "@/pages/Success";
import PrivacyPolicy from "@/pages/PrivacyPolicy";

vi.mock("@/hooks/useLeadSubmission", () => ({ useLeadSubmission: () => vi.fn() }));

const head = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const script = head.match(/<script id="regal-click-to-call-conversion">([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error("Click-to-call script is missing from the shared HTML head.");

function click(href: string | null = "tel:+12258103388", overrides: Record<string, unknown> = {}, textNode = false) {
  const link = { getAttribute: vi.fn((attribute: string) => attribute === "href" ? href : null) };
  const element = { nodeType: 1, closest: vi.fn(() => href === null ? null : link) };
  const event = {
    target: textNode ? { nodeType: 3, parentElement: element } : element,
    button: 0, detail: 1, defaultPrevented: false,
    ctrlKey: false, metaKey: false, shiftKey: false, altKey: false,
    preventDefault: vi.fn(),
    ...overrides,
  };
  return { event, element, link };
}

function setup({ missingGtag = false, throwingGtag = false } = {}) {
  const listeners: Array<{ type: string; callback: (event: ReturnType<typeof click>["event"]) => void }> = [];
  const gtag = vi.fn((..._args: unknown[]) => {
    if (throwingGtag) throw new Error("Tracking unavailable");
  });
  const window = { location: "https://regalremodelersllc.com/" };
  const document = { addEventListener: vi.fn((type: string, callback: (event: ReturnType<typeof click>["event"]) => void) => listeners.push({ type, callback })) };
  const context = createContext({ window, document, ...(missingGtag ? {} : { gtag }) });
  runInContext(script!, context);
  const report = context.gtag_report_conversion as (url?: string) => boolean;
  const dispatch = (event: ReturnType<typeof click>["event"]) => listeners.forEach(listener => listener.callback(event));
  return { gtag, window, document, listeners, report, dispatch };
}

describe("Site-wide click-to-call conversion", () => {
  it("installs exactly once after the existing global Google tag and never fires on page load", () => {
    expect(head.match(/id="regal-click-to-call-conversion"/g)).toHaveLength(1);
    expect(head.match(/googletagmanager\.com\/gtag\/js/g)).toHaveLength(1);
    expect(head.match(/AW-11420410382\/fKGICLDIpp0dEI7E1sUq/g)).toHaveLength(1);
    expect(head.indexOf("function gtag(){")).toBeLessThan(head.indexOf("function gtag_report_conversion(url)"));
    expect(head.indexOf("regal-click-to-call-conversion")).toBeLessThan(head.indexOf("</head>"));
    const test = setup();
    expect(test.listeners).toHaveLength(1);
    expect(test.listeners[0].type).toBe("click");
    expect(test.gtag).not.toHaveBeenCalled();
  });

  it("sends the exact supplied conversion ID, value, currency, and callback once per phone click", () => {
    const test = setup();
    const { event } = click();
    test.dispatch(event);
    expect(test.gtag).toHaveBeenCalledTimes(1);
    expect(test.gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: "AW-11420410382/fKGICLDIpp0dEI7E1sUq",
      value: 1.0, currency: "USD", event_callback: expect.any(Function),
    });
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(test.window.location).toBe("https://regalremodelersllc.com/");
    const payload = test.gtag.mock.calls[0][2] as { event_callback: () => void };
    payload.event_callback();
    expect(test.window.location).toBe("https://regalremodelersllc.com/");
    expect(test.gtag).toHaveBeenCalledTimes(1);
  });

  it("retains the supplied helper's optional redirect and false return value", () => {
    const test = setup();
    expect(test.report("tel:+12258103388")).toBe(false);
    expect(test.window.location).toBe("https://regalremodelersllc.com/");
    const payload = test.gtag.mock.calls[0][2] as { event_callback: () => void };
    payload.event_callback();
    expect(test.window.location).toBe("tel:+12258103388");
  });

  it("handles nested icons, text-node targets, keyboard activation, and newly rendered links", () => {
    const test = setup();
    const icon = click();
    test.dispatch(icon.event);
    expect(icon.element.closest).toHaveBeenCalledWith("a[href]");
    const text = click("tel:+12258103388", {}, true);
    test.dispatch(text.event);
    test.dispatch(click("TEL:+12258103388", { detail: 0 }).event);
    test.dispatch(click("tel:+12258103388").event);
    expect(test.gtag).toHaveBeenCalledTimes(4);
    expect(test.document.addEventListener).toHaveBeenCalledTimes(1);
  });

  it.each(["/#contact-form", "/gallery", "#top", "https://google.com/", "mailto:office@example.com", null])("does not count unrelated destination %s as a call", href => {
    const test = setup();
    test.dispatch(click(href).event);
    expect(test.gtag).not.toHaveBeenCalled();
  });

  it.each([
    { defaultPrevented: true }, { button: 1 }, { button: 2 },
    { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true },
    { target: null },
  ])("does not interfere with already-handled or alternate navigation: %j", overrides => {
    const test = setup();
    const { event } = click("tel:+12258103388", overrides);
    expect(() => test.dispatch(event)).not.toThrow();
    expect(test.gtag).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it.each([{ missingGtag: true }, { throwingGtag: true }])("keeps telephone navigation native if Google tracking is unavailable: %j", options => {
    const test = setup(options);
    const { event } = click();
    expect(() => test.dispatch(event)).not.toThrow();
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(test.window.location).toBe("https://regalremodelersllc.com/");
  });

  it.each([
    ["homepage", Home], ["kitchens", Kitchens], ["bathrooms", Bathrooms],
    ["gallery", Gallery], ["financing", Financing], ["success", Success], ["privacy", PrivacyPolicy],
  ] as const)("covers all rendered telephone links on the %s page with no per-link duplicate handler", (_, Page) => {
    const html = renderToStaticMarkup(<Page />);
    const links = Array.from(html.matchAll(/<a\b[^>]*href="(tel:[^\"]+)"[^>]*>/g), match => match[1]);
    expect(links.length).toBeGreaterThan(0);
    const test = setup();
    for (const href of links) {
      const { event } = click(href);
      test.dispatch(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
    expect(test.gtag).toHaveBeenCalledTimes(links.length);
    expect(html).not.toContain("gtag_report_conversion");
  });

  it("keeps the existing form-success conversion distinct and accurately discloses call-click measurement", () => {
    const success = readFileSync(new URL("../pages/Success.tsx", import.meta.url), "utf8");
    expect(success).toContain("AW-11420410382/F7MQCPvx6vUcEI7E1sUq");
    expect(success).not.toContain("AW-11420410382/fKGICLDIpp0dEI7E1sUq");
    const privacy = renderToStaticMarkup(<PrivacyPolicy />);
    expect(privacy).toContain("Telephone-link clicks are also reported as click-to-call conversions");
    expect(privacy).toContain("a click does not confirm that a call connected or was completed");
  });
});
