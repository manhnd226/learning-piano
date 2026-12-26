CREATE TABLE `arrangements` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`fingerprint` text NOT NULL,
	`filename` text NOT NULL,
	`original` blob NOT NULL,
	`version` integer NOT NULL,
	`parser` integer NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `owner_file` ON `arrangements` (`owner_id`,`fingerprint`);--> statement-breakpoint
CREATE TABLE `library_settings` (
	`owner_id` text NOT NULL,
	`piece` text NOT NULL,
	`favorite` integer DEFAULT false NOT NULL,
	`settings` text,
	`updated_at` integer,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `owner_piece` ON `library_settings` (`owner_id`,`piece`);