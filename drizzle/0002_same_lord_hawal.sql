ALTER TABLE `lead_submissions` ADD `introHook` varchar(160);--> statement-breakpoint
ALTER TABLE `lead_submissions` ADD `introHookSource` enum('ai','fallback');