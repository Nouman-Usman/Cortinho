CREATE TABLE `psa_cert_cache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`certNumber` varchar(32) NOT NULL,
	`resultJson` text NOT NULL,
	`fetchedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `psa_cert_cache_id` PRIMARY KEY(`id`),
	CONSTRAINT `psa_cert_cache_certNumber_unique` UNIQUE(`certNumber`)
);
