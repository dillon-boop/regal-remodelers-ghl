import { bigint, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const leadSubmissions = mysqlTable("lead_submissions", {
  id: int("id").autoincrement().primaryKey(),
  submissionId: varchar("submissionId", { length: 36 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  phone: varchar("phone", { length: 40 }).notNull(),
  projectType: varchar("projectType", { length: 200 }).notNull(),
  details: text("details").notNull(),
  source: varchar("source", { length: 40 }).notNull(),
  pageUrl: text("pageUrl").notNull(),
  pagePath: varchar("pagePath", { length: 100 }).notNull(),
  submittedAt: bigint("submittedAt", { mode: "number" }).notNull(),
  status: mysqlEnum("status", ["new", "contacted", "closed"]).default("new").notNull(),
  webhookStatus: mysqlEnum("webhookStatus", ["pending", "sent", "failed"]).default("pending").notNull(),
  ownerNotificationStatus: mysqlEnum("ownerNotificationStatus", ["pending", "sent", "failed"]).default("pending").notNull(),
  ghlSyncStatus: mysqlEnum("ghlSyncStatus", ["not_sent", "sent", "failed"]).default("not_sent").notNull(),
  ghlContactId: varchar("ghlContactId", { length: 100 }),
  ghlNoteId: varchar("ghlNoteId", { length: 100 }),
  ghlSyncError: varchar("ghlSyncError", { length: 200 }),
  introHook: varchar("introHook", { length: 160 }),
  introHookSource: mysqlEnum("introHookSource", ["ai", "fallback"]),
  screeningStatus: mysqlEnum("screeningStatus", ["pending", "allowed", "blocked"]).default("pending").notNull(),
  screeningReason: mysqlEnum("screeningReason", ["spam", "job_seeker"]),
  screeningEvidence: varchar("screeningEvidence", { length: 240 }),
});

export type LeadSubmission = typeof leadSubmissions.$inferSelect;
