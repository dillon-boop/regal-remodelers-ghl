import { createGhlLeadPayload, type GhlLeadPayload, type LeadSource } from "@shared/leadPayload";
import type { LeadSubmissionInput } from "@shared/leadSubmission";
export { createGhlLeadPayload } from "@shared/leadPayload";
export type { GhlLeadPayload, LeadSource } from "@shared/leadPayload";

export type LeadMutation = (input: LeadSubmissionInput) => Promise<{ success: boolean; leadId: number; duplicate: boolean }>;
const pendingSubmissions = new WeakMap<HTMLFormElement, { fingerprint: string; submissionId: string }>();

export function buildGhlLeadPayload(form: HTMLFormElement, source: LeadSource): GhlLeadPayload {
  const formData = new FormData(form);
  const value = (name: string) => String(formData.get(name) ?? "").trim();
  return createGhlLeadPayload({
    name: value("name"),
    phone: value("phone"),
    project: value("project"),
    details: value("details"),
    source,
    pageUrl: window.location.href,
    pagePath: window.location.pathname,
    submittedAt: new Date().toISOString(),
    submissionId: crypto.randomUUID(),
  });
}

/** Save first; the server independently delivers the webhook and Manus owner alert. */
export async function submitLeadToHighLevel(form: HTMLFormElement, source: LeadSource, mutate: LeadMutation) {
  const payload = buildGhlLeadPayload(form, source);
  if (!payload.name || !payload.phone || !payload.project.type) {
    throw new Error("Please complete all required fields.");
  }
  const fingerprint = JSON.stringify([payload.name, payload.phone, payload.project, payload.source, payload.page_path]);
  const pending = pendingSubmissions.get(form);
  if (pending?.fingerprint === fingerprint) payload.submission_id = pending.submissionId;
  pendingSubmissions.set(form, { fingerprint, submissionId: payload.submission_id });

  const result = await mutate({
    name: payload.name,
    phone: payload.phone,
    projectType: payload.project.type,
    details: payload.project.details,
    source: payload.source,
    pageUrl: payload.page_url,
    pagePath: payload.page_path as LeadSubmissionInput["pagePath"],
    submissionId: payload.submission_id,
  });
  if (!result.success) throw new Error("Your request could not be saved. Please try again.");
  if (pendingSubmissions.get(form)?.submissionId === payload.submission_id) pendingSubmissions.delete(form);
  return payload;
}
