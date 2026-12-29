import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import BathroomContactForm from "./BathroomContactForm";

const projectOptions = [
  "Complete Bathroom Remodel",
  "Walk-In Shower",
  "Tub-to-Shower Conversion",
  "Bathroom Update",
  "Other",
];

describe("BathroomContactForm", () => {
  it("renders the slider-side form with the fields required by the existing webhook mapper", () => {
    const onSubmit = vi.fn();
    const form = BathroomContactForm({ onSubmit, submitting: false, idPrefix: "bathroom-slider", compact: true });
    expect(form.props.onSubmit).toBe(onSubmit);
    const html = renderToStaticMarkup(form);
    expect(html).toContain("Get A Free Estimate");
    expect(html).toContain('aria-labelledby="bathroom-slider-heading"');
    expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<input(?=[^>]*name="phone")(?=[^>]*required)(?=[^>]*type="tel")[^>]*>/);
    expect(html).toMatch(/<select(?=[^>]*name="project")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<textarea[^>]*name="details"/);
    for (const option of projectOptions) {
      expect(html).toMatch(new RegExp(`<option[^>]*value="${option}"[^>]*>${option}</option>`));
    }
    expect(html).toContain("Get Started");
    expect(html).not.toContain("Sending...");
  });

  it("gives all three form instances distinct IDs and associated field labels", () => {
    const html = renderToStaticMarkup(<>
      <BathroomContactForm onSubmit={vi.fn()} submitting={false} idPrefix="bathroom-slider" compact />
      <BathroomContactForm onSubmit={vi.fn()} submitting={false} idPrefix="bathroom-map" compact tone="light" />
      <BathroomContactForm onSubmit={vi.fn()} submitting={false} idPrefix="bathroom-estimate" />
    </>);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (match) => match[1]);
    expect(ids.length).toBe(3 * 5);
    expect(new Set(ids).size).toBe(ids.length);
    for (const prefix of ["bathroom-slider", "bathroom-map", "bathroom-estimate"]) {
      for (const field of ["name", "phone", "project", "details"]) {
        expect(html).toContain(`for="${prefix}-${field}"`);
        expect(html).toContain(`id="${prefix}-${field}"`);
      }
    }
    expect(html.match(/Speak with a certified design consultant/g)).toHaveLength(3);
    expect(html).not.toContain("Free bathroom consultation");
    expect(html).not.toMatch(/<p[^>]*>Tell us about your bathroom<\/p>/);
    expect(html).toContain("Ready to explore the possibilities?");
  });

  it("uses readable light-form styling without changing the default dark form", () => {
    const lightHtml = renderToStaticMarkup(<BathroomContactForm onSubmit={vi.fn()} submitting={false} idPrefix="bathroom-slider" compact tone="light" />);
    expect(lightHtml).toContain("field-label text-[#4f473b]");
    expect(lightHtml).toContain("bg-white/80 text-[#1c1c19]");
    expect(lightHtml).toContain("placeholder:text-[#666158]");
    expect(lightHtml).toContain("btn-dark btn-large");
    expect(lightHtml).toContain("Get Started");
    expect(lightHtml).not.toContain("text-white/50");
    const darkHtml = renderToStaticMarkup(<BathroomContactForm onSubmit={vi.fn()} submitting={false} idPrefix="bathroom-estimate" />);
    expect(darkHtml).toContain('class="field"');
    expect(darkHtml).toContain("btn-gold btn-large");
    expect(darkHtml).toContain("text-white/65");
    expect(darkHtml).toContain('href="/privacy-policy"');
  });

  it("disables submission and shows its busy state while the shared request is pending", () => {
    const html = renderToStaticMarkup(<BathroomContactForm onSubmit={vi.fn()} submitting idPrefix="bathroom-slider" compact />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(html).toContain("Sending...");
    expect(html).not.toContain("Get Started");
  });
});
