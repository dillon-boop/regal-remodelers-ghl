import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import HomeContactForm from "./HomeContactForm";
import { createGhlLeadPayload } from "@/lib/ghlWebhook";

const projectOptions = ["Kitchen Remodel", "Bathroom Remodel", "Room Addition", "Renovate Multiple Rooms"];

describe("HomeContactForm", () => {
  it("uses the required webhook fields and all four homepage project choices", () => {
    const onSubmit = vi.fn();
    const form = HomeContactForm({ onSubmit, submitting: false, idPrefix: "home-slider", compact: true, tone: "light" });
    expect(form.props.onSubmit).toBe(onSubmit);
    const html = renderToStaticMarkup(form);
    expect(html).toContain("Get A Free Estimate");
    expect(html).toContain("Get Started");
    expect(html).toContain("Speak with a certified design consultant");
    expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<input(?=[^>]*name="phone")(?=[^>]*required)(?=[^>]*type="tel")[^>]*>/);
    expect(html).toMatch(/<select(?=[^>]*name="project")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<textarea[^>]*name="details"/);
    expect(html).toMatch(/<option(?=[^>]*value="")(?=[^>]*disabled)[^>]*>Select your project<\/option>/);
    for (const option of projectOptions) {
      expect(html).toMatch(new RegExp(`<option[^>]*value="${option}"[^>]*>${option}</option>`));
      const payload = createGhlLeadPayload({
        name: "Sample Homeowner", phone: "", project: option, details: "Planning a remodel",
        source: "Homepage", pageUrl: "https://regal.example/", pagePath: "/",
        submittedAt: "2026-10-14T21:00:00Z", submissionId: "unit-test-only",
      });
      expect(payload.project.type).toBe(option);
      expect(payload.projectType).toBe(option);
    }
  });

  it("gives all three homepage forms unique labels and IDs", () => {
    const html = renderToStaticMarkup(<>
      <HomeContactForm onSubmit={vi.fn()} submitting={false} idPrefix="home-slider" compact tone="light" />
      <HomeContactForm onSubmit={vi.fn()} submitting={false} idPrefix="home-map" compact tone="light" />
      <HomeContactForm onSubmit={vi.fn()} submitting={false} idPrefix="home-estimate" />
    </>);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (match) => match[1]);
    expect(ids).toHaveLength(15);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html.match(/Speak with a certified design consultant/g)).toHaveLength(3);
    for (const prefix of ["home-slider", "home-map", "home-estimate"]) {
      expect(html).toContain(`aria-labelledby="${prefix}-heading"`);
      for (const field of ["name", "phone", "project", "details"]) {
        expect(html).toContain(`for="${prefix}-${field}"`);
        expect(html).toContain(`id="${prefix}-${field}"`);
      }
    }
  });

  it("matches the two light panels while retaining the dark lower form", () => {
    const light = renderToStaticMarkup(<HomeContactForm onSubmit={vi.fn()} submitting={false} idPrefix="home-map" compact tone="light" />);
    expect(light).toContain("field-label text-[#4f473b]");
    expect(light).toContain("bg-white/80 text-[#1c1c19]");
    expect(light).toContain("placeholder:text-[#666158]");
    expect(light).toContain("btn-dark btn-large");
    expect(light).not.toContain("text-white/50");
    const dark = renderToStaticMarkup(<HomeContactForm onSubmit={vi.fn()} submitting={false} idPrefix="home-estimate" />);
    expect(dark).toContain("Get a free project planning consultation");
    expect(dark).toContain('class="field"');
    expect(dark).toContain("btn-gold btn-large");
    expect(dark).toContain("text-white/65");
    expect(dark).toContain('href="/privacy-policy"');
  });

  it("disables submission and shows the shared pending state", () => {
    const html = renderToStaticMarkup(<HomeContactForm onSubmit={vi.fn()} submitting idPrefix="home-map" compact tone="light" />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*disabled)[^>]*>/);
    expect(html).toContain("Sending...");
    expect(html).not.toContain("Get Started");
  });
});
