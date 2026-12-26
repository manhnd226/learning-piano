CREATE TABLE `music_goal` (
	`user_id` text PRIMARY KEY NOT NULL,
	`piece` text NOT NULL,
	`version` integer NOT NULL,
	`lesson` text NOT NULL,
	`start_bar` integer NOT NULL,
	`end_bar` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
