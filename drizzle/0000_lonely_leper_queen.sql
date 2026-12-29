CREATE TABLE `lead_submissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`submissionId` varchar(36) NOT NULL,
	`name` varchar(200) NOT NULL,
	`phone` varchar(40) NOT NULL,
	`projectType` varchar(200) NOT NULL,
	`details` text NOT NULL,
	`source` varchar(40) NOT NULL,
	`pageUrl` text NOT NULL,
	`pagePath` varchar(100) NOT NULL,
	`submittedAt` bigint NOT NULL,
	`status` enum('new','contacted','closed') NOT NULL DEFAULT 'new',
	`webhookStatus` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
	`ownerNotificationStatus` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
	CONSTRAINT `lead_submissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `lead_submissions_submissionId_unique` UNIQUE(`submissionId`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
