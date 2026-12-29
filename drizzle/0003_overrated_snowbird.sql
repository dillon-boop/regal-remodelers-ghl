ALTER TABLE `lead_submissions` ADD `screeningStatus` enum('pending','allowed','blocked') DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `lead_submissions` ADD `screeningReason` enum('spam','job_seeker');--> statement-breakpoint
ALTER TABLE `lead_submissions` ADD `screeningEvidence` varchar(240);