CREATE TABLE `learning_events` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`lesson` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`payload` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_once` ON `learning_events` (`user_id`,`client_id`);--> statement-breakpoint
CREATE INDEX `learning_history` ON `learning_events` (`user_id`,`lesson`,`revision`,`created_at`);