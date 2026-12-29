import { describe, expect, it } from "vitest";
import { createGhlLeadPayload } from "./ghlWebhook";

describe("HighLevel lead payload mapping", () => {
  it("maps the contact name and project type to HighLevel-friendly aliases", () => {
    const payload = createGhlLeadPayload({
      name: "Jordan Lee Smith",
      phone: "(225) 555-0199",
      project: "Complete Kitchen Remodel",
      details: "Open the kitchen and add an island.",
      source: "Kitchen Page",
      pageUrl: "https://regalremodelersllc.com/kitchens",
      pagePath: "/kitchens",
      submittedAt: "2026-09-13T00:00:00.000Z",
      submissionId: "test-submission-id",
    });

    expect(payload).toMatchObject({
      name: "Jordan Lee Smith",
      full_name: "Jordan Lee Smith",
      fullName: "Jordan Lee Smith",
      first_name: "Jordan",
      firstName: "Jordan",
      last_name: "Lee Smith",
      lastName: "Lee Smith",
      phone: "(225) 555-0199",
      project: {
        type: "Complete Kitchen Remodel",
        details: "Open the kitchen and add an island.",
      },
      project_name: "Complete Kitchen Remodel",
      projectName: "Complete Kitchen Remodel",
      project_type: "Complete Kitchen Remodel",
      projectType: "Complete Kitchen Remodel",
      details: "Open the kitchen and add an island.",
      project_details: "Open the kitchen and add an island.",
      projectDetails: "Open the kitchen and add an island.",
      source: "Kitchen Page",
      lead_source: "Regal Remodelers Website - Kitchen Page",
      leadSource: "Regal Remodelers Website - Kitchen Page",
    });
  });

  it.each([
    ["Gallery Page", "/gallery"],
    ["Financing Page", "/financing"],
    ["Sunroom Page", "/sunrooms"],
    ["Room Addition Page", "/room-additions"],
    ["Flooring Page", "/flooring"],
  ] as const)("identifies %s inquiries without losing project fields", (source, pagePath) => {
    const payload = createGhlLeadPayload({
      name: "Jordan Lee",
      phone: "(225) 555-0199",
      project: "Room Addition",
      details: "Discuss this project and the next steps.",
      source,
      pageUrl: `https://regalremodelersllc.com${pagePath}`,
      pagePath,
      submittedAt: "2026-10-14T22:00:00.000Z",
      submissionId: "local-unit-test",
    });
    expect(payload.source).toBe(source);
    expect(payload.lead_source).toBe(`Regal Remodelers Website - ${source}`);
    expect(payload.page_path).toBe(pagePath);
    expect(payload.project.type).toBe("Room Addition");
    expect(payload.projectType).toBe("Room Addition");
    expect(payload.firstName).toBe("Jordan");
    expect(payload.lastName).toBe("Lee");
  });
});
