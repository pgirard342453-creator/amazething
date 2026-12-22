CREATE TABLE `hot_seat_saves` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`rev` integer NOT NULL,
	`updated` integer NOT NULL,
	`state` text NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
--> statement-breakpoint
ALTER TABLE `duels` ADD `host` text;--> statement-breakpoint
ALTER TABLE `duels` ADD `guest` text;--> statement-breakpoint
CREATE INDEX `duels_host` ON `duels` (`host`);--> statement-breakpoint
CREATE INDEX `duels_guest` ON `duels` (`guest`);