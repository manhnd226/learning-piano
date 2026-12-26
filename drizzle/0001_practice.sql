CREATE TABLE `attempts` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`client_attempt_id` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attempt_owner_client` ON `attempts` (`user_id`,`client_attempt_id`);--> statement-breakpoint
CREATE INDEX `attempt_history` ON `attempts` (`user_id`,`created_at`);