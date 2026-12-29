import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import KitchenContactForm from "./KitchenContactForm";

const projectOptions = ["Complete Kitchen Remodel", "Cabinetry & Countertops", "Layout Reconfiguration", "Kitchen Update", "Other"];
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;");

describe("KitchenContactForm", () => {
  it("preserves the required webhook fields and all kitchen project choices", () => {
    const onSubmit = vi.fn();
    const form = KitchenContactForm({ onSubmit, submitting: false, idPrefix: "kitchen-slider", compact: true, tone: "light" });
    expect(form.props.onSubmit).toBe(onSubmit);
    const html = renderToStaticMarkup(form);
    expect(html).toContain("Get A Free Estimate");
    expect(html).toContain('aria-labelledby="kitchen-slider-heading"');
    expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<input(?=[^>]*name="phone")(?=[^>]*required)(?=[^>]*type="tel")[^>]*>/);
    expect(html).toMatch(/<select(?=[^>]*name="project")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<textarea[^>]*name="details"/);
    for (const option of projectOptions) {
      const escaped = escapeHtml(option);
      expect(html).toMatch(new RegExp(`<option[^>]*value="${escaped}"[^>]*>${escaped}</option>`));
    }
    expect(html).toContain("Get Started");
    expect(html).not.toContain("Sending...");
  });

  it("gives all three kitchen forms distinct IDs and associated labels", () => {
    const html = renderToStaticMarkup(<>
      <KitchenContactForm onSubmit={vi.fn()} submitting={false} idPrefix="kitchen-slider" compact tone="light" />
      <KitchenContactForm onSubmit={vi.fn()} submitting={false} idPrefix="kitchen-map" compact tone="light" />
      <KitchenContactForm onSubmit={vi.fn()} submitting={false} idPrefix="kitchen-estimate" />
    </>);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    expect(ids).toHaveLength(15);
    expect(new Set(ids).size).toBe(ids.length);
    for (const prefix of ["kitchen-slider", "kitchen-map", "kitchen-estimate"]) {
      for (const field of ["name", "phone", "project", "details"]) {
        expect(html).toContain(`for="${prefix}-${field}"`);
        expect(html).toContain(`id="${prefix}-${field}"`);
      }
    }
    expect(html.match(/Speak with a certified design consultant/g)).toHaveLength(3);
    expect(html).toContain("Ready to explore the possibilities?");
  });

  it("matches light panels and retains the lower dark form", () => {
    const light = renderToStaticMarkup(<KitchenContactForm onSubmit={vi.fn()} submitting={false} idPrefix="kitchen-slider" compact tone="light" />);
    expect(light).toContain("field-label text-[#4f473b]");
    expect(light).toContain("bg-white/80 text-[#1c1c19]");
    expect(light).toContain("placeholder:text-[#666158]");
    expect(light).toContain("btn-dark btn-large");
    expect(light).not.toContain("text-white/50");
    const dark = renderToStaticMarkup(<KitchenContactForm onSubmit={vi.fn()} submitting={false} idPrefix="kitchen-estimate" />);
    expect(dark).toContain('class="field"');
    expect(dark).toContain("btn-gold btn-large");
    expect(dark).toContain("text-white/65");
    expect(dark).toContain('href="/privacy-policy"');
  });

  it("disables submission while the shared request is pending", () => {
    const html = renderToStaticMarkup(<KitchenContactForm onSubmit={vi.fn()} submitting idPrefix="kitchen-map" compact tone="light" />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*disabled)[^>]*>/);
    expect(html).toContain("Sending...");
    expect(html).not.toContain("Get Started");
  });
});
