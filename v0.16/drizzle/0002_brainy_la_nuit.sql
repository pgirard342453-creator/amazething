CREATE TABLE `solo_progress` (
	`owner` text NOT NULL,
	`level` integer NOT NULL,
	`stars` integer NOT NULL,
	`record` integer,
	`attempt` text NOT NULL,
	`stamp` integer NOT NULL,
	PRIMARY KEY(`owner`, `level`)
);
