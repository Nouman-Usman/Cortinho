CREATE TABLE `sealed_price_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sealedProductId` int NOT NULL,
	`userId` int NOT NULL,
	`value` decimal(10,2) NOT NULL,
	`notes` text,
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sealed_price_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sealed_products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` enum('pokemon','soccer','basketball','football','other') NOT NULL,
	`setName` varchar(255),
	`year` varchar(10),
	`productType` varchar(128),
	`language` varchar(64),
	`quantity` int NOT NULL DEFAULT 1,
	`purchasePrice` decimal(10,2),
	`currentValue` decimal(10,2),
	`purchaseDate` timestamp,
	`imageUrl` text,
	`imageKey` varchar(512),
	`notes` text,
	`status` enum('collection','for_sale','sold') NOT NULL DEFAULT 'collection',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sealed_products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `cards` MODIFY COLUMN `status` enum('collection','wishlist','for_sale','sold','traded','draft') NOT NULL DEFAULT 'collection';--> statement-breakpoint
ALTER TABLE `cards` ADD `imageBackUrl` text;--> statement-breakpoint
ALTER TABLE `cards` ADD `imageBackKey` varchar(512);--> statement-breakpoint
ALTER TABLE `users` ADD `currency` enum('USD','EUR','GBP','DKK') DEFAULT 'USD' NOT NULL;--> statement-breakpoint
ALTER TABLE `sealed_price_history` ADD CONSTRAINT `sealed_price_history_sealedProductId_sealed_products_id_fk` FOREIGN KEY (`sealedProductId`) REFERENCES `sealed_products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sealed_price_history` ADD CONSTRAINT `sealed_price_history_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sealed_products` ADD CONSTRAINT `sealed_products_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;