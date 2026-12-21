CREATE TABLE `duels` (
	`code` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`state` text NOT NULL,
	`expiry` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `duels_expiry` ON `duels` (`expiry`);