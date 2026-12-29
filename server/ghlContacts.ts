import type { SavedLeadSubmission } from "./db";

const API_BASE = "https://services.leadconnectorhq.com";
const API_VERSION = "v3";

type ContactFields = { projectTypeId: string; projectDetailsId: string; introHookId: string };
type SyncResult = { contactId: string; noteId: string };
let fieldCache: { locationId: string; expiresAt: number; fields: ContactFields } | undefined;

export class GhlContactSyncError extends Error {
  constructor(message: string, public readonly contactId?: string) {
    super(message);
    this.name = "GhlContactSyncError";
  }
}

export function getGhlApiConfig() {
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN?.trim();
  const locationId = process.env.GHL_LOCATION_ID?.trim();
  if (!token || token.startsWith("Bearer ")) throw new Error("The server-side GHL API token is not configured correctly.");
  if (!locationId || !/^[a-zA-Z0-9_-]+$/.test(locationId)) throw new Error("The server-side GHL Location ID is not configured correctly.");
  return { token, locationId };
}

export function normalizeGhlPhone(value: string) {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (trimmed.startsWith("+") && digits.length >= 7 && digits.length <= 15) return `+${digits}`;
  throw new Error("The submitted phone number cannot be normalized for GHL.");
}

async function requestGhl(path: string, body?: unknown): Promise<any> {
  const { token } = getGhlApiConfig();
  const response = await fetch(`${API_BASE}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Version: API_VERSION,
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(8000),
  });
  // Do not include provider response bodies or credentials in errors or logs.
  if (!response.ok) throw new Error(`GHL API request failed (HTTP ${response.status}).`);
  return response.json();
}

async function getContactFields(): Promise<ContactFields> {
  const { locationId } = getGhlApiConfig();
  if (fieldCache?.locationId === locationId && fieldCache.expiresAt > Date.now()) return fieldCache.fields;
  const response = await requestGhl(`/locations/${encodeURIComponent(locationId)}/customFields?model=contact`);
  const definitions: { id: string; fieldKey: string; dataType: string }[] = response.customFields ?? [];
  // These are the existing Regal account fields, discovered and verified at setup.
  const typeKey = process.env.GHL_PROJECT_TYPE_FIELD_KEY?.trim() || "contact.projecttype";
  const detailsKey = process.env.GHL_PROJECT_DETAILS_FIELD_KEY?.trim() || "contact.project_description";
  const hookKey = process.env.GHL_INTRO_HOOK_FIELD_KEY?.trim() || "contact.intro_hook";
  const typeField = definitions.find(field => field.fieldKey === typeKey);
  const detailsField = definitions.find(field => field.fieldKey === detailsKey);
  const hookField = definitions.find(field => field.fieldKey === hookKey);
  if (!typeField?.id || !detailsField?.id || !hookField?.id) throw new Error("The GHL project and Intro Hook custom-field mapping is unavailable.");
  const textTypes = new Set(["TEXT", "LARGE_TEXT"]);
  if (!textTypes.has(typeField.dataType) || !textTypes.has(detailsField.dataType) || !textTypes.has(hookField.dataType)) {
    throw new Error("GHL project and Intro Hook custom fields must support text values.");
  }
  const fields = { projectTypeId: typeField.id, projectDetailsId: detailsField.id, introHookId: hookField.id };
  fieldCache = { locationId, expiresAt: Date.now() + 5 * 60 * 1000, fields };
  return fields;
}

export function createGhlContactPayload(lead: SavedLeadSubmission, fields: ContactFields) {
  const { locationId } = getGhlApiConfig();
  if (!lead.introHook?.trim()) throw new Error("The saved submission does not have an Intro Hook ready for GHL.");
  const [firstName = "", ...rest] = lead.name.trim().split(/\s+/);
  return {
    locationId,
    name: lead.name.trim(),
    firstName,
    lastName: rest.join(" "),
    phone: normalizeGhlPhone(lead.phone),
    source: `Regal Remodelers Website - ${lead.source}`,
    // Preserve existing tags, consent/DND settings, assignments and unrelated fields.
    createNewIfDuplicateAllowed: false,
    customFields: [
      { id: fields.projectTypeId, fieldValue: lead.projectType },
      { id: fields.projectDetailsId, fieldValue: lead.details },
      { id: fields.introHookId, fieldValue: lead.introHook },
    ],
  };
}

export function createGhlSubmissionNote(lead: SavedLeadSubmission) {
  return [
    "Regal Remodelers website form submission",
    `Submission ID: ${lead.submissionId}`,
    `Website lead ID: ${lead.id}`,
    `Submitted (UTC): ${new Date(lead.submittedAt).toISOString()}`,
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Project type: ${lead.projectType}`,
    ...(lead.introHook ? [`Intro Hook: ${lead.introHook}`] : []),
    `Source: ${lead.source}`,
    `Page: ${lead.pagePath}`,
    `Page URL: ${lead.pageUrl}`,
    "",
    "Project details supplied by the visitor:",
    lead.details || "No additional details supplied.",
  ].join("\n");
}

export async function syncStoredLeadToGhl(lead: SavedLeadSubmission): Promise<SyncResult> {
  // Validate the phone before initiating any contact write.
  normalizeGhlPhone(lead.phone);
  const fields = await getContactFields();
  const data = await requestGhl("/contacts/upsert", createGhlContactPayload(lead, fields));
  const contactId = data.contact?.id;
  if (typeof contactId !== "string" || !contactId) throw new Error("GHL did not confirm a contact ID.");
  if (data.contact.locationId && data.contact.locationId !== getGhlApiConfig().locationId) {
    throw new GhlContactSyncError("GHL returned a contact from an unexpected account.", contactId);
  }
  try {
    const noteResponse = await requestGhl(`/contacts/${encodeURIComponent(contactId)}/notes`, {
      body: createGhlSubmissionNote(lead),
    });
    const noteId = noteResponse.note?.id;
    if (typeof noteId !== "string" || !noteId) throw new Error("GHL did not confirm the submission note ID.");
    return { contactId, noteId };
  } catch {
    throw new GhlContactSyncError("GHL contact was saved but its submission note could not be confirmed.", contactId);
  }
}
