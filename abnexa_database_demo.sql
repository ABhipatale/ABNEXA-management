
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `clients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `clients` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `business_name` varchar(255) DEFAULT NULL,
  `mobile` varchar(20) NOT NULL,
  `whatsapp` varchar(20) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `category` varchar(60) DEFAULT NULL,
  `registered_on` date NOT NULL,
  `notes` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `clients_name_index` (`name`),
  KEY `clients_is_active_index` (`is_active`),
  KEY `clients_category_index` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) unsigned NOT NULL,
  `reserved_at` int(10) unsigned DEFAULT NULL,
  `available_at` int(10) unsigned NOT NULL,
  `created_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `notification_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notification_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `type` varchar(30) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `channel` varchar(20) NOT NULL DEFAULT 'system',
  `recipient` varchar(30) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'sent',
  `period_key` varchar(40) DEFAULT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `sent_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `notification_logs_type_sent_at_index` (`type`,`sent_at`),
  KEY `notification_logs_type_period_key_index` (`type`,`period_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `notification_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notification_settings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `owner_mobile` varchar(20) DEFAULT NULL,
  `notify_time` varchar(5) NOT NULL DEFAULT '09:00',
  `reminders_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `weekly_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `monthly_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `channel` varchar(20) NOT NULL DEFAULT 'sms',
  `short_offsets` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`short_offsets`)),
  `yearly_offsets` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`yearly_offsets`)),
  `overdue_repeat_days` smallint(5) unsigned NOT NULL DEFAULT 2,
  `templates` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`templates`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `notification_settings_user_id_unique` (`user_id`),
  CONSTRAINT `notification_settings_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `payment_reminders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payment_reminders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `payment_id` bigint(20) unsigned NOT NULL,
  `stage` varchar(20) NOT NULL,
  `remind_on` date NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `sent_at` timestamp NULL DEFAULT NULL,
  `send_count` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `payment_reminders_status_remind_on_index` (`status`,`remind_on`),
  KEY `payment_reminders_payment_id_stage_index` (`payment_id`,`stage`),
  CONSTRAINT `payment_reminders_payment_id_foreign` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `client_id` bigint(20) unsigned NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `due_date` date NOT NULL,
  `period_label` varchar(255) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `paid_at` date DEFAULT NULL,
  `payment_method` varchar(20) DEFAULT NULL,
  `payment_mode` varchar(30) DEFAULT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `receipt_no` varchar(30) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payments_subscription_id_due_date_unique` (`subscription_id`,`due_date`),
  UNIQUE KEY `payments_receipt_no_unique` (`receipt_no`),
  KEY `payments_status_due_date_index` (`status`,`due_date`),
  KEY `payments_paid_at_index` (`paid_at`),
  KEY `payments_client_id_index` (`client_id`),
  CONSTRAINT `payments_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `payments_subscription_id_foreign` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) unsigned NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  KEY `personal_access_tokens_expires_at_index` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `reminder_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reminder_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `payment_reminder_id` bigint(20) unsigned DEFAULT NULL,
  `payment_id` bigint(20) unsigned DEFAULT NULL,
  `channel` varchar(20) NOT NULL,
  `recipient` varchar(30) NOT NULL,
  `message` text NOT NULL,
  `status` varchar(20) NOT NULL,
  `response` text DEFAULT NULL,
  `sent_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `reminder_logs_payment_reminder_id_foreign` (`payment_reminder_id`),
  KEY `reminder_logs_payment_id_index` (`payment_id`),
  CONSTRAINT `reminder_logs_payment_id_foreign` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reminder_logs_payment_reminder_id_foreign` FOREIGN KEY (`payment_reminder_id`) REFERENCES `payment_reminders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `service_activities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `service_activities` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `client_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `activity_date` date NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `priority` varchar(20) NOT NULL DEFAULT 'medium',
  `amount` decimal(12,2) DEFAULT NULL,
  `attachment_path` varchar(255) DEFAULT NULL,
  `attachment_name` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `service_activities_subscription_id_foreign` (`subscription_id`),
  KEY `service_activities_client_id_activity_date_index` (`client_id`,`activity_date`),
  KEY `service_activities_status_index` (`status`),
  CONSTRAINT `service_activities_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `service_activities_subscription_id_foreign` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `services` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `category` varchar(60) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `default_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `default_frequency` varchar(20) NOT NULL DEFAULT 'monthly',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `services_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `subscriptions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `client_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `start_date` date NOT NULL,
  `end_date` date DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL,
  `payment_type` varchar(20) NOT NULL DEFAULT 'recurring',
  `billing_frequency` varchar(20) NOT NULL DEFAULT 'monthly',
  `custom_interval_days` int(10) unsigned DEFAULT NULL,
  `anchor_day` tinyint(3) unsigned DEFAULT NULL,
  `next_due_date` date DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `payment_method_pref` varchar(20) NOT NULL DEFAULT 'offline',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `subscriptions_client_id_foreign` (`client_id`),
  KEY `subscriptions_service_id_foreign` (`service_id`),
  KEY `subscriptions_status_next_due_date_index` (`status`,`next_due_date`),
  KEY `subscriptions_end_date_index` (`end_date`),
  CONSTRAINT `subscriptions_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `subscriptions_service_id_foreign` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `mobile` varchar(20) DEFAULT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000000_create_users_table',1),(2,'0001_01_01_000001_create_cache_table',1),(3,'0001_01_01_000002_create_jobs_table',1),(4,'2026_11_12_190658_create_personal_access_tokens_table',1),(5,'2026_11_13_000001_add_mobile_to_users_table',1),(6,'2026_11_13_000002_create_clients_table',1),(7,'2026_11_13_000003_create_services_table',1),(8,'2026_11_13_000004_create_subscriptions_table',1),(9,'2026_11_13_000005_create_payments_table',1),(10,'2026_11_13_000006_create_payment_reminders_table',1),(11,'2026_11_13_000007_create_service_activities_table',1),(12,'2026_11_13_000008_create_notification_tables',1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` (`id`, `name`, `email`, `mobile`, `email_verified_at`, `password`, `remember_token`, `created_at`, `updated_at`) VALUES (1,'Abhijeet Patale','admin@abnexa.test','9876543210',NULL,'$2y$12$8pwvkxMUE/pvBlmrZYS0OO3YzX3wysHP/UiaAz8s71NRUS2bjLtaa',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `clients` WRITE;
/*!40000 ALTER TABLE `clients` DISABLE KEYS */;
INSERT INTO `clients` (`id`, `name`, `business_name`, `mobile`, `whatsapp`, `email`, `address`, `category`, `registered_on`, `notes`, `is_active`, `created_at`, `updated_at`) VALUES (1,'Ramesh Shinde','Shree Kirana Store','9822000001','9822000001','shree.kirana.store@example.com','Pune, Maharashtra','Retail','2026-03-13','Demo client',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,'Anil Deshmukh','Hotel Atithi','9822000002','9822000002','hotel.atithi@example.com','Pune, Maharashtra','Hospitality','2026-03-13','Demo client',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,'Sachin More','Aqua Pure Jar Supply','9822000003','9822000003','aqua.pure.jar.supply@example.com','Pune, Maharashtra','Distribution','2026-03-13','Demo client',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,'Vilas Jadhav','Gokul Dairy','9822000004','9822000004','gokul.dairy@example.com','Pune, Maharashtra','Dairy','2026-03-13','Demo client',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,'Dr. Meera Kulkarni','Kulkarni Clinic','9822000005','9822000005','kulkarni.clinic@example.com','Pune, Maharashtra','Healthcare','2026-03-13','Demo client',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,'Prakash Joshi','Joshi Traders','9822000006','9822000006','joshi.traders@example.com','Pune, Maharashtra','Retail','2026-03-13','Demo client',0,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `clients` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` (`id`, `name`, `category`, `description`, `default_amount`, `default_frequency`, `is_active`, `created_at`, `updated_at`) VALUES (1,'Website Development','Web','Standard Website Development offering.',25000.00,'one_time',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,'Website Hosting','Web','Standard Website Hosting offering.',3000.00,'yearly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,'Domain Renewal','Web','Standard Domain Renewal offering.',900.00,'yearly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,'Hotel Billing Software','Software','Standard Hotel Billing Software offering.',1500.00,'monthly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,'Kirana Billing Application','Software','Standard Kirana Billing Application offering.',300.00,'monthly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,'Jar Management Application','Software','Standard Jar Management Application offering.',500.00,'monthly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(7,'Dairy Management Application','Software','Standard Dairy Management Application offering.',600.00,'monthly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(8,'Custom Software Development','Software','Standard Custom Software Development offering.',50000.00,'one_time',1,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(9,'Maintenance and Support','Support','Standard Maintenance and Support offering.',2000.00,'yearly',1,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `subscriptions` WRITE;
/*!40000 ALTER TABLE `subscriptions` DISABLE KEYS */;
INSERT INTO `subscriptions` (`id`, `client_id`, `service_id`, `title`, `description`, `start_date`, `end_date`, `amount`, `payment_type`, `billing_frequency`, `custom_interval_days`, `anchor_day`, `next_due_date`, `status`, `payment_method_pref`, `notes`, `created_at`, `updated_at`) VALUES (1,1,5,'Kirana Billing Software',NULL,'2026-05-15',NULL,300.00,'recurring','monthly',NULL,15,'2026-11-15','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,2,9,'Website Maintenance',NULL,'2025-12-13',NULL,2000.00,'recurring','yearly',NULL,21,'2026-11-21','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,2,4,'Hotel Billing Software',NULL,'2026-07-05',NULL,1500.00,'recurring','monthly',NULL,5,'2026-12-05','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,3,6,'Jar Management App',NULL,'2026-11-03',NULL,500.00,'recurring','monthly',NULL,3,'2026-11-03','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,4,7,'Dairy Management App',NULL,'2026-09-13',NULL,600.00,'recurring','monthly',NULL,13,'2026-11-13','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,5,2,'Clinic Website Hosting',NULL,'2026-01-13','2026-12-03',3000.00,'recurring','yearly',NULL,16,'2026-11-16','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(7,5,3,'kulkarniclinic.in Domain',NULL,'2026-02-13',NULL,900.00,'recurring','yearly',NULL,23,'2026-12-23','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(8,3,8,'Delivery Route Module',NULL,'2026-10-24',NULL,12000.00,'one_time','one_time',NULL,18,'2026-11-18','active','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(9,6,5,'Billing Software (Joshi)',NULL,'2026-06-13',NULL,300.00,'recurring','monthly',NULL,13,'2026-06-13','paused','offline',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `subscriptions` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` (`id`, `subscription_id`, `client_id`, `amount`, `due_date`, `period_label`, `status`, `paid_at`, `payment_method`, `payment_mode`, `reference`, `receipt_no`, `notes`, `created_at`, `updated_at`) VALUES (1,1,1,300.00,'2026-05-15','May 2026','paid','2026-05-19','offline','cash',NULL,'ABX-2026-00001',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,2,2,2000.00,'2026-11-21','Year 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,3,2,1500.00,'2026-07-05','July 2026','paid','2026-07-07','online','upi',NULL,'ABX-2026-00003',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,4,3,500.00,'2026-11-03','November 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,5,4,600.00,'2026-09-13','September 2026','paid','2026-09-14','offline','cash',NULL,'ABX-2026-00005',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,6,5,3000.00,'2026-11-16','Year 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(7,7,5,900.00,'2026-12-23','Year 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(8,8,3,12000.00,'2026-11-18','One-time payment','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(9,1,1,300.00,'2026-06-15','June 2026','paid','2026-06-16','offline','cash',NULL,'ABX-2026-00009',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(10,1,1,300.00,'2026-07-15','July 2026','paid','2026-07-15','online','upi',NULL,'ABX-2026-00010',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(11,1,1,300.00,'2026-08-15','August 2026','paid','2026-08-16','online','upi',NULL,'ABX-2026-00011',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(12,1,1,300.00,'2026-09-15','September 2026','paid','2026-09-16','online','bank_transfer',NULL,'ABX-2026-00012',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(13,1,1,300.00,'2026-10-15','October 2026','paid','2026-10-16','online','bank_transfer',NULL,'ABX-2026-00013',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(14,1,1,300.00,'2026-11-15','November 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(15,3,2,1500.00,'2026-08-05','August 2026','paid','2026-08-05','offline','cash',NULL,'ABX-2026-00015',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(16,3,2,1500.00,'2026-09-05','September 2026','paid','2026-09-07','online','bank_transfer',NULL,'ABX-2026-00016',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(17,3,2,1500.00,'2026-10-05','October 2026','paid','2026-10-07','online','upi',NULL,'ABX-2026-00017',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(18,3,2,1500.00,'2026-11-05','November 2026','paid','2026-11-09','online','upi',NULL,'ABX-2026-00018',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(19,3,2,1500.00,'2026-12-05','December 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(20,5,4,600.00,'2026-10-13','October 2026','paid','2026-10-16','online','upi',NULL,'ABX-2026-00020',NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(21,5,4,600.00,'2026-11-13','November 2026','pending',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `payment_reminders` WRITE;
/*!40000 ALTER TABLE `payment_reminders` DISABLE KEYS */;
INSERT INTO `payment_reminders` (`id`, `payment_id`, `stage`, `remind_on`, `status`, `sent_at`, `send_count`, `created_at`, `updated_at`) VALUES (1,2,'before_8','2026-11-13','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,2,'before_3','2026-11-18','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,2,'due','2026-11-21','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,6,'before_3','2026-11-13','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,6,'due','2026-11-16','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,7,'before_8','2026-12-15','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(7,7,'before_3','2026-12-20','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(8,7,'due','2026-12-23','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(9,8,'before_3','2026-11-15','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(10,8,'due','2026-11-18','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(11,14,'due','2026-11-15','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(12,19,'before_3','2026-12-02','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(13,19,'due','2026-12-05','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(14,21,'due','2026-11-13','pending',NULL,0,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `payment_reminders` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `reminder_logs` WRITE;
/*!40000 ALTER TABLE `reminder_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `reminder_logs` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `service_activities` WRITE;
/*!40000 ALTER TABLE `service_activities` DISABLE KEYS */;
INSERT INTO `service_activities` (`id`, `client_id`, `subscription_id`, `title`, `description`, `activity_date`, `status`, `priority`, `amount`, `attachment_path`, `attachment_name`, `created_at`, `updated_at`) VALUES (1,2,2,'Website created','Initial website launched','2026-10-04','completed','high',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,2,2,'Added Google Maps integration',NULL,'2026-10-10','completed','medium',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,2,2,'Updated home page design','Refreshed hero and gallery','2026-10-14','completed','medium',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,2,2,'SSL certificate renewed',NULL,'2026-10-16','completed','high',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,2,2,'Client requested menu changes','New dinner menu section','2026-11-01','completed','medium',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,2,2,'Menu changes completed','Published live','2026-11-02','completed','medium',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(7,1,1,'Added GST invoice format','Client needs GST-ready bills','2026-11-11','in_progress','high',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(8,3,4,'Customer ledger export','Excel export of due balances','2026-11-12','pending','low',NULL,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48'),(9,3,8,'Delivery route module - phase 1','Route planning screen','2026-11-07','in_progress','high',6000.00,NULL,NULL,'2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `service_activities` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `notification_settings` WRITE;
/*!40000 ALTER TABLE `notification_settings` DISABLE KEYS */;
INSERT INTO `notification_settings` (`id`, `user_id`, `owner_mobile`, `notify_time`, `reminders_enabled`, `weekly_enabled`, `monthly_enabled`, `channel`, `short_offsets`, `yearly_offsets`, `overdue_repeat_days`, `templates`, `created_at`, `updated_at`) VALUES (1,1,'9876543210','09:00',1,1,1,'sms','[3,0]','[8,3,0]',2,'{\"monthly\":\"Hello {owner_name}, Reminder: {client_name}\'s {service} {frequency} payment of \\u20b9{amount} is due on {due_date}. Status: {status}.\",\"yearly\":\"Hello {owner_name}, {client_name} {service} annual renewal of \\u20b9{amount} is due on {due_date}. Please check the payment status.\",\"overdue\":\"Hello {owner_name}, OVERDUE: {client_name}\'s {service} payment of \\u20b9{amount} was due on {due_date} ({days_overdue} days ago). Status: {status}.\"}','2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `notification_settings` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `notification_logs` WRITE;
/*!40000 ALTER TABLE `notification_logs` DISABLE KEYS */;
INSERT INTO `notification_logs` (`id`, `type`, `title`, `message`, `channel`, `recipient`, `status`, `period_key`, `meta`, `is_read`, `sent_at`, `created_at`, `updated_at`) VALUES (1,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":1,\"client_id\":1}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(2,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":9,\"client_id\":1}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(3,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":10,\"client_id\":1}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(4,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":11,\"client_id\":1}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(5,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":12,\"client_id\":1}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(6,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":13,\"client_id\":1}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(7,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":3,\"client_id\":2}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(8,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":15,\"client_id\":2}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(9,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":16,\"client_id\":2}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(10,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":17,\"client_id\":2}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(11,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":18,\"client_id\":2}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(12,'payment_received','Payment received','₹600.00 received from Gokul Dairy for Dairy Management App (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":5,\"client_id\":4}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48'),(13,'payment_received','Payment received','₹600.00 received from Gokul Dairy for Dairy Management App (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":20,\"client_id\":4}',0,'2026-11-12 20:04:48','2026-11-12 20:04:48','2026-11-12 20:04:48');
/*!40000 ALTER TABLE `notification_logs` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

