import { describe, expect, it } from "vitest";

const webhookUrl = process.env.VITE_GHL_WEBHOOK_URL;
const liveIntegrationTest = process.env.RUN_GHL_INTEGRATION === "1" ? it : it.skip;

describe("Regal Remodelers HighLevel webhook", () => {
  liveIntegrationTest("accepts a labeled website test submission", async () => {
    expect(webhookUrl, "VITE_GHL_WEBHOOK_URL must be configured").toBeTruthy();

    const submittedAt = new Date().toISOString();
    const response = await fetch(webhookUrl!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://regalremodelersllc.com",
      },
      body: JSON.stringify({
        name: "WEBHOOK FIELD TEST",
        full_name: "WEBHOOK FIELD TEST",
        fullName: "WEBHOOK FIELD TEST",
        first_name: "WEBHOOK",
        firstName: "WEBHOOK",
        last_name: "FIELD TEST",
        lastName: "FIELD TEST",
        phone: "+12255550199",
        project: {
          type: "Webhook Configuration Test",
          details: "Nested project.type mapping verification. Delete or ignore this test lead.",
        },
        project_name: "Webhook Configuration Test",
        projectName: "Webhook Configuration Test",
        project_type: "Webhook Configuration Test",
        projectType: "Webhook Configuration Test",
        details: "Automated name and project-type mapping test. Delete or ignore this test lead.",
        project_details: "Automated name and project-type mapping test. Delete or ignore this test lead.",
        projectDetails: "Automated name and project-type mapping test. Delete or ignore this test lead.",
        source: "Website Integration Test",
        lead_source: "Regal Remodelers Website - Integration Test",
        leadSource: "Regal Remodelers Website - Integration Test",
        page_url: "https://regalremodelersllc.com/webhook-test",
        page_path: "/webhook-test",
        submitted_at: submittedAt,
        submission_id: `test-${Date.now()}`,
      }),
    });

    expect(response.ok, `HighLevel returned ${response.status}`).toBe(true);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  }, 15_000);
});
