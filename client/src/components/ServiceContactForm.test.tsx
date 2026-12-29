import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ServiceContactForm from "./ServiceContactForm";

const sunroomOptions = ["Sunroom Addition", "Sunroom Conversion", "Four-Season Sunroom", "Other"] as const;
const flooringOptions = ["Hardwood Flooring", "Luxury Vinyl Plank", "Tile & Stone Flooring", "Flooring Replacement", "Other"] as const;
const escapeHtml = (text: string) => text
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#x27;");

const defaultProps = {
  onSubmit: vi.fn(),
  submitting: false,
  idPrefix: "sunroom-estimate",
  projectLabel: "Sunroom project",
  projectOptions: sunroomOptions,
  detailsPlaceholder: "Tell us about your sunroom, priorities, and goals.",
};

const serviceCases = [
  {
    idPrefix: "sunroom-slider",
    projectLabel: "Sunroom project",
    projectOptions: sunroomOptions,
    detailsPlaceholder: "Tell us about your sunroom, priorities, and goals.",
  },
  {
    idPrefix: "flooring-slider",
    projectLabel: "Flooring project",
    projectOptions: flooringOptions,
    detailsPlaceholder: "Tell us about your flooring, priorities, and goals.",
  },
] as const;

describe("ServiceContactForm", () => {
  it.each(serviceCases)("preserves exact webhook fields and $projectLabel option values", (service) => {
    const onSubmit = vi.fn();
    const form = ServiceContactForm({ ...defaultProps, ...service, onSubmit, compact: true, tone: "light" });
    expect(form.props.onSubmit).toBe(onSubmit);
    const html = renderToStaticMarkup(form);

    const fieldNames = Array.from(html.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"/g), match => match[1]);
    expect(fieldNames).toEqual(["name", "phone", "project", "details"]);
    expect(html).toContain(`${service.projectLabel} *`);
    expect(html).toContain(`placeholder="${escapeHtml(service.detailsPlaceholder)}"`);
    expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<input(?=[^>]*name="phone")(?=[^>]*required)(?=[^>]*type="tel")[^>]*>/);
    expect(html).toMatch(/<select(?=[^>]*name="project")(?=[^>]*required)[^>]*>/);
    expect(html).toMatch(/<option(?=[^>]*value="")(?=[^>]*disabled)(?=[^>]*selected)[^>]*>Select your project<\/option>/);

    const options = Array.from(html.matchAll(/<option\b[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/g), match => ({ value: match[1], label: match[2] }));
    expect(options).toEqual([
      { value: "", label: "Select your project" },
      ...service.projectOptions.map(option => ({ value: escapeHtml(option), label: escapeHtml(option) })),
    ]);
    expect(html).toContain("Get A Free Estimate");
    expect(html).toContain('aria-busy="false"');
    expect(html).toContain("Get Started");
    expect(html).not.toContain("Sending...");
    expect(html).toMatch(/<button(?=[^>]*type="submit")(?![^>]*\bdisabled=)[^>]*>/);
  });

  it("keeps native input semantics and schema-aligned limits with optional details", () => {
    const html = renderToStaticMarkup(<ServiceContactForm {...defaultProps} />);
    expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*maxLength="200")(?=[^>]*autoComplete="name")[^>]*>/i);
    expect(html).toMatch(/<input(?=[^>]*name="phone")(?=[^>]*maxLength="40")(?=[^>]*type="tel")(?=[^>]*autoComplete="tel")[^>]*>/i);
    expect(html).toMatch(/<textarea(?=[^>]*name="details")(?=[^>]*maxLength="5000")(?![^>]*\brequired)[^>]*>/i);
    expect(html).toContain("min-h-28 resize-y");
  });

  it("gives three instances distinct IDs, associated labels, and accessible headings", () => {
    const prefixes = ["sunroom-slider", "sunroom-map", "sunroom-estimate"];
    const html = renderToStaticMarkup(<>
      <ServiceContactForm {...defaultProps} idPrefix={prefixes[0]} compact tone="light" />
      <ServiceContactForm {...defaultProps} idPrefix={prefixes[1]} compact tone="light" />
      <ServiceContactForm {...defaultProps} idPrefix={prefixes[2]} />
    </>);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    expect(ids).toHaveLength(15);
    expect(new Set(ids).size).toBe(ids.length);
    for (const prefix of prefixes) {
      expect(html).toContain(`aria-labelledby="${prefix}-heading"`);
      expect(html).toContain(`id="${prefix}-heading"`);
      for (const field of ["name", "phone", "project", "details"]) {
        expect(html).toContain(`for="${prefix}-${field}"`);
        expect(html).toContain(`id="${prefix}-${field}"`);
      }
    }
    expect(html.match(/Speak with a design consultant/g)).toHaveLength(3);
    expect(html).not.toContain("certified");
    expect(html).toContain("Ready to explore the possibilities?");
  });

  it("matches light panels and defaults to the full-size dark form", () => {
    const light = renderToStaticMarkup(<ServiceContactForm {...defaultProps} compact tone="light" />);
    expect(light).toContain("field-label text-[#4f473b]");
    expect(light).toContain("border-[#cabca8] bg-white/80 text-[#1c1c19]");
    expect(light).toContain("placeholder:text-[#666158]");
    expect(light).toContain("focus:border-[#9a743e] focus:bg-white");
    expect(light).toContain("text-[#866232]");
    expect(light).toContain("btn-dark btn-large");
    expect(light).not.toContain("sm:grid-cols-2");
    expect(light).not.toContain("Ready to explore the possibilities?");

    const dark = renderToStaticMarkup(<ServiceContactForm {...defaultProps} />);
    expect(dark).toContain('class="field"');
    expect(dark).toContain('class="field-label"');
    expect(dark).toContain("text-[#d8b874]");
    expect(dark).toContain("btn-gold btn-large");
    expect(dark).toContain("sm:grid-cols-2");
    expect(dark).toContain("Ready to explore the possibilities?");
    expect(dark).not.toContain("Get A Free Estimate");
  });

  it.each(["light", "dark"] as const)("shows the shared privacy notice with %s contrast", (tone) => {
    const html = renderToStaticMarkup(<ServiceContactForm {...defaultProps} tone={tone} />);
    expect(html).toContain("By submitting, you agree that Regal Remodelers may contact you about your project.");
    expect(html).toContain('href="/privacy-policy"');
    expect(html).toContain("Privacy Policy");
    expect(html).toContain("to learn how we handle your information.");
    expect(html).toContain(tone === "light" ? "text-[#666158]" : "text-white/65");
    expect(html).not.toContain(tone === "light" ? "text-white/65" : "text-[#666158]");
  });

  it("disables submission and shows a spinner while a request is pending", () => {
    const html = renderToStaticMarkup(<ServiceContactForm {...defaultProps} submitting compact tone="light" />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*disabled)[^>]*>/);
    expect(html).toContain("disabled:cursor-wait disabled:opacity-70");
    expect(html).toContain("animate-spin");
    expect(html).toContain("Sending...");
    expect(html).not.toContain("Get Started");
    expect(html).toContain('href="/privacy-policy"');
  });
});
