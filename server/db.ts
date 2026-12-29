import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, leadSubmissions, type LeadSubmission } from "../drizzle/schema";
import type { LeadSubmissionInput } from "../shared/leadSubmission";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function saveLeadSubmission(input: LeadSubmissionInput) {
  const db = await getDb();
  if (!db) throw new Error("Submission storage is temporarily unavailable.");
  const result = await db.insert(leadSubmissions).ignore().values({
    ...input,
    submittedAt: Date.now(),
  });
  const [lead] = await db.select().from(leadSubmissions)
    .where(eq(leadSubmissions.submissionId, input.submissionId)).limit(1);
  if (!lead) throw new Error("Your request could not be saved. Please try again.");
  return { lead, created: result[0].affectedRows === 1 };
}

export async function updateLeadDelivery(
  id: number,
  field: "webhookStatus" | "ownerNotificationStatus",
  status: "sent" | "failed",
) {
  const db = await getDb();
  if (!db) throw new Error("Submission storage is temporarily unavailable.");
  await db.update(leadSubmissions).set({ [field]: status }).where(eq(leadSubmissions.id, id));
}

export async function updateLeadGhlSync(
  id: number,
  result: { status: "sent" | "failed"; contactId?: string; noteId?: string; error?: string },
) {
  const db = await getDb();
  if (!db) throw new Error("Submission storage is temporarily unavailable.");
  await db.update(leadSubmissions).set({
    ghlSyncStatus: result.status,
    ...(result.contactId ? { ghlContactId: result.contactId } : {}),
    ...(result.noteId ? { ghlNoteId: result.noteId } : {}),
    ghlSyncError: result.error ?? null,
  }).where(eq(leadSubmissions.id, id));
}

export async function updateLeadIntroHook(
  id: number,
  result: { introHook: string; source: "ai" | "fallback" },
) {
  const db = await getDb();
  if (!db) throw new Error("Submission storage is temporarily unavailable.");
  await db.update(leadSubmissions).set({
    introHook: result.introHook,
    introHookSource: result.source,
  }).where(eq(leadSubmissions.id, id));
}

export async function updateLeadScreening(
  id: number,
  result: { status: "allowed" | "blocked"; reason: "spam" | "job_seeker" | null; evidence: string | null },
) {
  const db = await getDb();
  if (!db) throw new Error("Submission storage is temporarily unavailable.");
  await db.update(leadSubmissions).set({
    screeningStatus: result.status,
    screeningReason: result.reason,
    screeningEvidence: result.evidence,
  }).where(eq(leadSubmissions.id, id));
}

export type SavedLeadSubmission = LeadSubmission;
