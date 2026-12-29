ALTER TABLE `lead_submissions` ADD `ghlSyncStatus` enum('not_sent','sent','failed') DEFAULT 'not_sent' NOT NULL;--> statement-breakpoint
ALTER TABLE `lead_submissions` ADD `ghlContactId` varchar(100);--> statement-breakpoint
ALTER TABLE `lead_submissions` ADD `ghlNoteId` varchar(100);--> statement-breakpoint
ALTER TABLE `lead_submissions` ADD `ghlSyncError` varchar(200);