CREATE TABLE `cards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` enum('pokemon','soccer','basketball','football','other') NOT NULL,
	`sport` varchar(64),
	`player` varchar(255),
	`team` varchar(255),
	`year` varchar(10),
	`setName` varchar(255),
	`cardNumber` varchar(64),
	`parallel` varchar(128),
	`serialNumber` varchar(64),
	`isRookie` boolean DEFAULT false,
	`isAutograph` boolean DEFAULT false,
	`isPatch` boolean DEFAULT false,
	`isGraded` boolean DEFAULT false,
	`gradeCompany` varchar(64),
	`gradeValue` varchar(16),
	`condition` enum('raw','poor','fair','good','very_good','excellent','near_mint','mint','gem_mint') DEFAULT 'near_mint',
	`purchasePrice` decimal(10,2),
	`currentValue` decimal(10,2),
	`purchaseDate` timestamp,
	`imageUrl` text,
	`imageKey` varchar(512),
	`notes` text,
	`status` enum('collection','wishlist','for_sale','sold','traded') NOT NULL DEFAULT 'collection',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`cardId` int,
	`type` enum('buy','sell','trade') NOT NULL,
	`price` decimal(10,2),
	`counterparty` varchar(255),
	`platform` varchar(128),
	`notes` text,
	`transactionDate` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `transactions_id` PRIMARY KEY(`id`)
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
--> statement-breakpoint
ALTER TABLE `cards` ADD CONSTRAINT `cards_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_cardId_cards_id_fk` FOREIGN KEY (`cardId`) REFERENCES `cards`(`id`) ON DELETE set null ON UPDATE no action;