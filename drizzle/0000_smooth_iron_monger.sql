CREATE TABLE `cases` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`question` text NOT NULL,
	`brief` text NOT NULL,
	`prompts` text NOT NULL,
	`item_ids` text NOT NULL,
	`by_claude` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cases_date_unique` ON `cases` (`date`);--> statement-breakpoint
CREATE TABLE `daily_sets` (
	`date` text PRIMARY KEY NOT NULL,
	`phase` integer NOT NULL,
	`thread` text NOT NULL,
	`thread_note` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `drafts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`format` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`pristine` integer DEFAULT true NOT NULL,
	`status` text DEFAULT 'idea' NOT NULL,
	`rating` integer DEFAULT 0 NOT NULL,
	`substack_url` text DEFAULT '' NOT NULL,
	`published_date` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ideas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`text` text NOT NULL,
	`draft_id` integer,
	`date` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`draft_id`) REFERENCES `drafts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source_id` integer NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`author` text DEFAULT '' NOT NULL,
	`published_at` text DEFAULT '' NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`read_minutes` integer NOT NULL,
	`read_approx` integer NOT NULL,
	`kind` text NOT NULL,
	`tags` text NOT NULL,
	`ai_tagged` integer DEFAULT false NOT NULL,
	`fetched_at` text NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_url` ON `items` (`url`);--> statement-breakpoint
CREATE INDEX `items_kind` ON `items` (`kind`);--> statement-breakpoint
CREATE TABLE `phase_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`phase` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reading_log` (
	`item_id` integer PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'not_started' NOT NULL,
	`takeaway` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`highlights` text DEFAULT '' NOT NULL,
	`indian_lens` text DEFAULT '' NOT NULL,
	`question` text DEFAULT '' NOT NULL,
	`rating` integer DEFAULT 0 NOT NULL,
	`seconds` integer DEFAULT 0 NOT NULL,
	`done_date` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `set_slots` (
	`date` text NOT NULL,
	`item_id` integer NOT NULL,
	`position` integer NOT NULL,
	`swapped_out` integer DEFAULT false NOT NULL,
	`catch_up` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`date`, `item_id`),
	FOREIGN KEY (`date`) REFERENCES `daily_sets`(`date`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sources` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`site_url` text DEFAULT '' NOT NULL,
	`feed_url` text DEFAULT '' NOT NULL,
	`default_kind` text NOT NULL,
	`muted` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'untested' NOT NULL,
	`last_error` text DEFAULT '' NOT NULL,
	`last_fetched_at` text DEFAULT '' NOT NULL,
	`last_count` integer DEFAULT 0 NOT NULL,
	`fallback_minutes` integer DEFAULT 8 NOT NULL,
	`removed` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sources_name_unique` ON `sources` (`name`);--> statement-breakpoint
CREATE TABLE `videos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`draft_id` integer NOT NULL,
	`hook` text DEFAULT '' NOT NULL,
	`beats` text NOT NULL,
	`takeaway` text DEFAULT '' NOT NULL,
	`viewer_question` text DEFAULT '' NOT NULL,
	`sources_text` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'picked' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`draft_id`) REFERENCES `drafts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `videos_draft_id_unique` ON `videos` (`draft_id`);