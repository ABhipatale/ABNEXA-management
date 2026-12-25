-- DANGER: for a NEW, EMPTY database only. This file deletes the existing tables first. Never import it on a live site.

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;
DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `cash_balances`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cash_balances` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `cash` decimal(14,2) NOT NULL DEFAULT 0.00,
  `bank` decimal(14,2) NOT NULL DEFAULT 0.00,
  `counted_on` date NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `clients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `notification_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_settings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `owner_mobile` varchar(20) DEFAULT NULL,
  `notify_time` varchar(5) NOT NULL DEFAULT '09:00',
  `reminders_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `daily_enabled` tinyint(1) NOT NULL DEFAULT 1,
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
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `payment_reminders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `client_id` bigint(20) unsigned NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `waived_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `due_date` date NOT NULL,
  `period_label` varchar(255) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `is_partial` tinyint(1) NOT NULL DEFAULT 0,
  `balance_of_id` bigint(20) unsigned DEFAULT NULL,
  `paid_at` date DEFAULT NULL,
  `payment_method` varchar(20) DEFAULT NULL,
  `payment_mode` varchar(30) DEFAULT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `receipt_no` varchar(30) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payments_receipt_no_unique` (`receipt_no`),
  KEY `payments_status_due_date_index` (`status`,`due_date`),
  KEY `payments_paid_at_index` (`paid_at`),
  KEY `payments_client_id_index` (`client_id`),
  KEY `payments_subscription_id_index` (`subscription_id`),
  KEY `payments_subscription_id_due_date_index` (`subscription_id`,`due_date`),
  KEY `payments_balance_of_id_foreign` (`balance_of_id`),
  CONSTRAINT `payments_balance_of_id_foreign` FOREIGN KEY (`balance_of_id`) REFERENCES `payments` (`id`) ON DELETE SET NULL,
  CONSTRAINT `payments_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `payments_subscription_id_foreign` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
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
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscriptions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `client_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `domain` varchar(190) DEFAULT NULL,
  `provider` varchar(120) DEFAULT NULL,
  `start_date` date NOT NULL,
  `end_date` date DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL,
  `cost_price` decimal(12,2) DEFAULT NULL,
  `payment_type` varchar(20) NOT NULL DEFAULT 'recurring',
  `billing_frequency` varchar(20) NOT NULL DEFAULT 'monthly',
  `custom_interval_days` int(10) unsigned DEFAULT NULL,
  `anchor_day` tinyint(3) unsigned DEFAULT NULL,
  `milestones` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`milestones`)),
  `next_due_date` date DEFAULT NULL,
  `resumed_on` date DEFAULT NULL,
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
DROP TABLE IF EXISTS `transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `transactions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `type` varchar(10) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `title` varchar(200) NOT NULL,
  `category` varchar(60) NOT NULL DEFAULT 'Other',
  `party` varchar(150) DEFAULT NULL,
  `client_id` bigint(20) unsigned DEFAULT NULL,
  `due_on` date DEFAULT NULL,
  `paid_on` date DEFAULT NULL,
  `recorded_at` timestamp NULL DEFAULT NULL,
  `payment_mode` varchar(30) DEFAULT NULL,
  `repeats` varchar(10) NOT NULL DEFAULT 'none',
  `anchor_day` tinyint(3) unsigned DEFAULT NULL,
  `rolled` tinyint(1) NOT NULL DEFAULT 0,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `transactions_client_id_foreign` (`client_id`),
  KEY `transactions_type_paid_on_index` (`type`,`paid_on`),
  KEY `transactions_paid_on_due_on_index` (`paid_on`,`due_on`),
  KEY `transactions_repeats_rolled_index` (`repeats`,`rolled`),
  CONSTRAINT `transactions_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `udhari_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `udhari_entries` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `person_id` bigint(20) unsigned NOT NULL,
  `type` varchar(10) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `entry_date` date NOT NULL,
  `payment_mode` varchar(30) NOT NULL DEFAULT 'cash',
  `notes` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `udhari_entries_person_id_entry_date_index` (`person_id`,`entry_date`),
  KEY `udhari_entries_entry_date_index` (`entry_date`),
  CONSTRAINT `udhari_entries_person_id_foreign` FOREIGN KEY (`person_id`) REFERENCES `udhari_people` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `udhari_people`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `udhari_people` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `mobile` varchar(20) DEFAULT NULL,
  `settle_on` date DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `udhari_people_name_index` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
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
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES
(1,'0001_01_01_000000_create_users_table',1),
(2,'0001_01_01_000001_create_cache_table',1),
(3,'0001_01_01_000002_create_jobs_table',1),
(4,'2026_11_12_190658_create_personal_access_tokens_table',1),
(5,'2026_11_13_000001_add_mobile_to_users_table',1),
(6,'2026_11_13_000002_create_clients_table',1),
(7,'2026_11_13_000003_create_services_table',1),
(8,'2026_11_13_000004_create_subscriptions_table',1),
(9,'2026_11_13_000005_create_payments_table',1),
(10,'2026_11_13_000006_create_payment_reminders_table',1),
(11,'2026_11_13_000007_create_service_activities_table',1),
(12,'2026_11_13_000008_create_notification_tables',1),
(13,'2026_12_24_000001_add_partial_payments_to_payments_table',1),
(14,'2026_12_24_000002_add_projects_hosting_daily_summary',1),
(15,'2026_12_25_000001_create_money_tables',1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` (`id`, `name`, `email`, `mobile`, `email_verified_at`, `password`, `remember_token`, `created_at`, `updated_at`) VALUES (1,'Abhijeet Patale','admin@abnexa.test','9876543210',NULL,'$2y$12$c11jMhX1NnLa3sFIEb1Hi.a0pzb2XomkA6rYFpbq9v32xg7wPEZka',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `clients` WRITE;
/*!40000 ALTER TABLE `clients` DISABLE KEYS */;
INSERT INTO `clients` (`id`, `name`, `business_name`, `mobile`, `whatsapp`, `email`, `address`, `category`, `registered_on`, `notes`, `is_active`, `created_at`, `updated_at`) VALUES (1,'Ramesh Shinde','Shree Kirana Store','9822000001','9822000001','shree.kirana.store@example.com','Pune, Maharashtra','Retail','2026-04-25','Demo client',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,'Anil Deshmukh','Hotel Atithi','9822000002','9822000002','hotel.atithi@example.com','Pune, Maharashtra','Hospitality','2026-04-25','Demo client',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,'Sachin More','Aqua Pure Jar Supply','9822000003','9822000003','aqua.pure.jar.supply@example.com','Pune, Maharashtra','Distribution','2026-04-25','Demo client',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,'Vilas Jadhav','Gokul Dairy','9822000004','9822000004','gokul.dairy@example.com','Pune, Maharashtra','Dairy','2026-04-25','Demo client',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,'Dr. Meera Kulkarni','Kulkarni Clinic','9822000005','9822000005','kulkarni.clinic@example.com','Pune, Maharashtra','Healthcare','2026-04-25','Demo client',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,'Prakash Joshi','Joshi Traders','9822000006','9822000006','joshi.traders@example.com','Pune, Maharashtra','Retail','2026-04-25','Demo client',0,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `clients` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` (`id`, `name`, `category`, `description`, `default_amount`, `default_frequency`, `is_active`, `created_at`, `updated_at`) VALUES (1,'Website Development','Web','Standard Website Development offering.',25000.00,'one_time',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,'Website Hosting','Web','Standard Website Hosting offering.',3000.00,'yearly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,'Domain Renewal','Web','Standard Domain Renewal offering.',900.00,'yearly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,'Hotel Billing Software','Software','Standard Hotel Billing Software offering.',1500.00,'monthly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,'Kirana Billing Application','Software','Standard Kirana Billing Application offering.',300.00,'monthly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,'Jar Management Application','Software','Standard Jar Management Application offering.',500.00,'monthly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,'Dairy Management Application','Software','Standard Dairy Management Application offering.',600.00,'monthly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,'Custom Software Development','Software','Standard Custom Software Development offering.',50000.00,'one_time',1,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,'Maintenance and Support','Support','Standard Maintenance and Support offering.',2000.00,'yearly',1,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `subscriptions` WRITE;
/*!40000 ALTER TABLE `subscriptions` DISABLE KEYS */;
INSERT INTO `subscriptions` (`id`, `client_id`, `service_id`, `title`, `description`, `domain`, `provider`, `start_date`, `end_date`, `amount`, `cost_price`, `payment_type`, `billing_frequency`, `custom_interval_days`, `anchor_day`, `milestones`, `next_due_date`, `resumed_on`, `status`, `payment_method_pref`, `notes`, `created_at`, `updated_at`) VALUES (1,1,5,'Kirana Billing Software',NULL,NULL,NULL,'2026-06-15',NULL,300.00,NULL,'recurring','monthly',NULL,15,NULL,'2027-01-15',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,2,9,'Website Maintenance',NULL,NULL,NULL,'2026-01-25',NULL,2000.00,NULL,'recurring','yearly',NULL,2,NULL,'2027-01-02',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,2,4,'Hotel Billing Software',NULL,NULL,NULL,'2026-08-05',NULL,1500.00,NULL,'recurring','monthly',NULL,5,NULL,'2027-01-05',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,3,6,'Jar Management App',NULL,NULL,NULL,'2026-12-15',NULL,500.00,NULL,'recurring','monthly',NULL,15,NULL,'2026-12-15',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,4,7,'Dairy Management App',NULL,NULL,NULL,'2026-10-25',NULL,600.00,NULL,'recurring','monthly',NULL,25,NULL,'2026-12-25',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,5,2,'Clinic Website Hosting',NULL,NULL,NULL,'2026-02-25','2027-01-14',3000.00,NULL,'recurring','yearly',NULL,28,NULL,'2026-12-28',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,5,3,'kulkarniclinic.in Domain',NULL,NULL,NULL,'2026-03-25',NULL,900.00,NULL,'recurring','yearly',NULL,3,NULL,'2027-02-03',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,3,8,'Delivery Route Module',NULL,NULL,NULL,'2026-12-05',NULL,12000.00,NULL,'one_time','one_time',NULL,30,NULL,'2026-12-30',NULL,'active','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,6,5,'Billing Software (Joshi)',NULL,NULL,NULL,'2026-07-25',NULL,300.00,NULL,'recurring','monthly',NULL,25,NULL,'2026-07-25',NULL,'paused','offline',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `subscriptions` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` (`id`, `subscription_id`, `client_id`, `amount`, `waived_amount`, `due_date`, `period_label`, `status`, `is_partial`, `balance_of_id`, `paid_at`, `payment_method`, `payment_mode`, `reference`, `receipt_no`, `notes`, `created_at`, `updated_at`) VALUES (1,1,1,300.00,0.00,'2026-06-15','June 2026','paid',0,NULL,'2026-06-15','online','bank_transfer',NULL,'ABX-2026-00001',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,1,1,300.00,0.00,'2026-07-15','July 2026','paid',0,NULL,'2026-07-15','online','bank_transfer',NULL,'ABX-2026-00002',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,1,1,300.00,0.00,'2026-08-15','August 2026','paid',0,NULL,'2026-08-18','online','bank_transfer',NULL,'ABX-2026-00003',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,1,1,300.00,0.00,'2026-09-15','September 2026','paid',0,NULL,'2026-09-15','offline','cash',NULL,'ABX-2026-00004',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,1,1,300.00,0.00,'2026-10-15','October 2026','paid',0,NULL,'2026-10-19','online','bank_transfer',NULL,'ABX-2026-00005',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,1,1,300.00,0.00,'2026-11-15','November 2026','paid',0,NULL,'2026-11-18','offline','cash',NULL,'ABX-2026-00006',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,1,1,300.00,0.00,'2026-12-15','December 2026','paid',0,NULL,'2026-12-15','online','upi',NULL,'ABX-2026-00007',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,2,2,2000.00,0.00,'2027-01-02','Year 2027','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,3,2,1500.00,0.00,'2026-08-05','August 2026','paid',0,NULL,'2026-08-08','offline','cash',NULL,'ABX-2026-00009',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(10,3,2,1500.00,0.00,'2026-09-05','September 2026','paid',0,NULL,'2026-09-08','online','upi',NULL,'ABX-2026-00010',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(11,3,2,1500.00,0.00,'2026-10-05','October 2026','paid',0,NULL,'2026-10-08','offline','cash',NULL,'ABX-2026-00011',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(12,3,2,1500.00,0.00,'2026-11-05','November 2026','paid',0,NULL,'2026-11-05','online','bank_transfer',NULL,'ABX-2026-00012',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(13,3,2,1500.00,0.00,'2026-12-05','December 2026','paid',0,NULL,'2026-12-09','online','upi',NULL,'ABX-2026-00013',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(14,4,3,500.00,0.00,'2026-12-15','December 2026','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(15,5,4,600.00,0.00,'2026-10-25','October 2026','paid',0,NULL,'2026-10-25','online','upi',NULL,'ABX-2026-00015',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(16,5,4,600.00,0.00,'2026-11-25','November 2026','paid',0,NULL,'2026-11-28','offline','cash',NULL,'ABX-2026-00016',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(17,5,4,600.00,0.00,'2026-12-25','December 2026','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(18,6,5,3000.00,0.00,'2026-12-28','Year 2026','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(19,7,5,900.00,0.00,'2027-02-03','Year 2027','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(20,8,3,12000.00,0.00,'2026-12-30','One-time payment','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(21,3,2,1500.00,0.00,'2027-01-05','January 2027','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(22,1,1,300.00,0.00,'2027-01-15','January 2027','pending',0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `payment_reminders` WRITE;
/*!40000 ALTER TABLE `payment_reminders` DISABLE KEYS */;
INSERT INTO `payment_reminders` (`id`, `payment_id`, `stage`, `remind_on`, `status`, `sent_at`, `send_count`, `created_at`, `updated_at`) VALUES (1,8,'before_8','2026-12-25','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,8,'before_3','2026-12-30','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,8,'due','2027-01-02','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,17,'due','2026-12-25','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,18,'before_3','2026-12-25','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,18,'due','2026-12-28','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,19,'before_8','2027-01-26','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,19,'before_3','2027-01-31','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,19,'due','2027-02-03','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(10,20,'before_3','2026-12-27','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(11,20,'due','2026-12-30','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(12,21,'before_3','2027-01-02','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(13,21,'due','2027-01-05','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(14,22,'before_3','2027-01-12','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(15,22,'due','2027-01-15','pending',NULL,0,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `payment_reminders` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `reminder_logs` WRITE;
/*!40000 ALTER TABLE `reminder_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `reminder_logs` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `service_activities` WRITE;
/*!40000 ALTER TABLE `service_activities` DISABLE KEYS */;
INSERT INTO `service_activities` (`id`, `client_id`, `subscription_id`, `title`, `description`, `activity_date`, `status`, `priority`, `amount`, `attachment_path`, `attachment_name`, `created_at`, `updated_at`) VALUES (1,2,2,'Website created','Initial website launched','2026-11-15','completed','high',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,2,2,'Added Google Maps integration',NULL,'2026-11-21','completed','medium',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,2,2,'Updated home page design','Refreshed hero and gallery','2026-11-25','completed','medium',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,2,2,'SSL certificate renewed',NULL,'2026-11-27','completed','high',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,2,2,'Client requested menu changes','New dinner menu section','2026-12-13','completed','medium',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,2,2,'Menu changes completed','Published live','2026-12-14','completed','medium',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,1,1,'Added GST invoice format','Client needs GST-ready bills','2026-12-23','in_progress','high',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,3,4,'Customer ledger export','Excel export of due balances','2026-12-24','pending','low',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,3,8,'Delivery route module - phase 1','Route planning screen','2026-12-19','in_progress','high',6000.00,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `service_activities` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `notification_settings` WRITE;
/*!40000 ALTER TABLE `notification_settings` DISABLE KEYS */;
INSERT INTO `notification_settings` (`id`, `user_id`, `owner_mobile`, `notify_time`, `reminders_enabled`, `daily_enabled`, `weekly_enabled`, `monthly_enabled`, `channel`, `short_offsets`, `yearly_offsets`, `overdue_repeat_days`, `templates`, `created_at`, `updated_at`) VALUES (1,1,'9876543210','09:00',1,1,1,1,'sms','[3,0]','[8,3,0]',2,'{\"monthly\":\"Hello {owner_name}, Reminder: {client_name}\'s {service} {frequency} payment of \\u20b9{amount} is due on {due_date}. Status: {status}.\",\"yearly\":\"Hello {owner_name}, {client_name} {service} annual renewal of \\u20b9{amount} is due on {due_date}. Please check the payment status.\",\"overdue\":\"Hello {owner_name}, OVERDUE: {client_name}\'s {service} payment of \\u20b9{amount} was due on {due_date} ({days_overdue} days ago). Status: {status}.\"}','2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `notification_settings` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `notification_logs` WRITE;
/*!40000 ALTER TABLE `notification_logs` DISABLE KEYS */;
INSERT INTO `notification_logs` (`id`, `type`, `title`, `message`, `channel`, `recipient`, `status`, `period_key`, `meta`, `is_read`, `sent_at`, `created_at`, `updated_at`) VALUES (1,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":9,\"client_id\":2}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":10,\"client_id\":2}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":11,\"client_id\":2}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":12,\"client_id\":2}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,'payment_received','Payment received','₹1,500.00 received from Hotel Atithi for Hotel Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":13,\"client_id\":2}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":1,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":2,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":3,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":4,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(10,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, bank transfer).','system',NULL,'sent',NULL,'{\"payment_id\":5,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(11,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":6,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(12,'payment_received','Payment received','₹300.00 received from Shree Kirana Store for Kirana Billing Software (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":7,\"client_id\":1}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(13,'payment_received','Payment received','₹600.00 received from Gokul Dairy for Dairy Management App (Online, upi).','system',NULL,'sent',NULL,'{\"payment_id\":15,\"client_id\":4}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56'),
(14,'payment_received','Payment received','₹600.00 received from Gokul Dairy for Dairy Management App (Offline, cash).','system',NULL,'sent',NULL,'{\"payment_id\":16,\"client_id\":4}',0,'2026-12-25 15:03:56','2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `notification_logs` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `transactions` WRITE;
/*!40000 ALTER TABLE `transactions` DISABLE KEYS */;
INSERT INTO `transactions` (`id`, `type`, `amount`, `title`, `category`, `party`, `client_id`, `due_on`, `paid_on`, `recorded_at`, `payment_mode`, `repeats`, `anchor_day`, `rolled`, `notes`, `created_at`, `updated_at`) VALUES (1,'out',800.00,'Office rent','Rent','Landlord',NULL,'2026-08-02','2026-08-02','2026-12-25 15:03:56','bank_transfer','monthly',2,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,'out',450.00,'Design freelancer','Freelancer','Priya',NULL,'2026-08-06','2026-08-06','2026-12-25 15:03:56','upi','monthly',6,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,'out',250.00,'Server hosting','Hosting & domains','Hostinger',NULL,'2026-08-10','2026-08-10','2026-12-25 15:03:56','upi','none',10,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,'out',299.00,'Broadband','Internet & phone','Jio',NULL,'2026-08-14','2026-08-14','2026-12-25 15:03:56','upi','none',14,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,'out',140.00,'Client visit travel','Travel',NULL,NULL,'2026-08-18','2026-08-18','2026-12-25 15:03:56','cash','none',18,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(6,'out',800.00,'Office rent','Rent','Landlord',NULL,'2026-09-02','2026-09-02','2026-12-25 15:03:56','bank_transfer','monthly',2,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(7,'out',450.00,'Design freelancer','Freelancer','Priya',NULL,'2026-09-06','2026-09-06','2026-12-25 15:03:56','upi','monthly',6,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(8,'out',250.00,'Server hosting','Hosting & domains','Hostinger',NULL,'2026-09-10','2026-09-10','2026-12-25 15:03:56','upi','none',10,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(9,'out',299.00,'Broadband','Internet & phone','Jio',NULL,'2026-09-14','2026-09-14','2026-12-25 15:03:56','upi','none',14,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(10,'out',140.00,'Client visit travel','Travel',NULL,NULL,'2026-09-18','2026-09-18','2026-12-25 15:03:56','cash','none',18,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(11,'out',800.00,'Office rent','Rent','Landlord',NULL,'2026-10-02','2026-10-02','2026-12-25 15:03:56','bank_transfer','monthly',2,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(12,'out',450.00,'Design freelancer','Freelancer','Priya',NULL,'2026-10-06','2026-10-06','2026-12-25 15:03:56','upi','monthly',6,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(13,'out',250.00,'Server hosting','Hosting & domains','Hostinger',NULL,'2026-10-10','2026-10-10','2026-12-25 15:03:56','upi','none',10,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(14,'out',299.00,'Broadband','Internet & phone','Jio',NULL,'2026-10-14','2026-10-14','2026-12-25 15:03:56','upi','none',14,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(15,'out',140.00,'Client visit travel','Travel',NULL,NULL,'2026-10-18','2026-10-18','2026-12-25 15:03:56','cash','none',18,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(16,'out',800.00,'Office rent','Rent','Landlord',NULL,'2026-11-02','2026-11-02','2026-12-25 15:03:56','bank_transfer','monthly',2,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(17,'out',450.00,'Design freelancer','Freelancer','Priya',NULL,'2026-11-06','2026-11-06','2026-12-25 15:03:56','upi','monthly',6,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(18,'out',250.00,'Server hosting','Hosting & domains','Hostinger',NULL,'2026-11-10','2026-11-10','2026-12-25 15:03:56','upi','none',10,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(19,'out',299.00,'Broadband','Internet & phone','Jio',NULL,'2026-11-14','2026-11-14','2026-12-25 15:03:56','upi','none',14,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(20,'out',140.00,'Client visit travel','Travel',NULL,NULL,'2026-11-18','2026-11-18','2026-12-25 15:03:56','cash','none',18,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(21,'out',800.00,'Office rent','Rent','Landlord',NULL,'2026-12-02','2026-12-02','2026-12-25 15:03:56','bank_transfer','monthly',2,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(22,'out',450.00,'Design freelancer','Freelancer','Priya',NULL,'2026-12-06','2026-12-06','2026-12-25 15:03:56','upi','monthly',6,1,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(23,'out',250.00,'Server hosting','Hosting & domains','Hostinger',NULL,'2026-12-10','2026-12-10','2026-12-25 15:03:56','upi','none',10,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(24,'out',299.00,'Broadband','Internet & phone','Jio',NULL,'2026-12-14','2026-12-14','2026-12-25 15:03:56','upi','none',14,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(25,'out',140.00,'Client visit travel','Travel',NULL,NULL,'2026-12-18','2026-12-18','2026-12-25 15:03:56','cash','none',18,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(26,'out',420.00,'Electricity bill','Office',NULL,NULL,'2026-12-23',NULL,NULL,NULL,'none',NULL,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(27,'in',1500.00,'Old laptop sold','Other income',NULL,NULL,NULL,'2026-12-19','2026-12-25 15:03:56','cash','none',NULL,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(28,'out',800.00,'Office rent','Rent','Landlord',NULL,'2027-01-02',NULL,NULL,NULL,'monthly',2,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(29,'out',450.00,'Design freelancer','Freelancer','Priya',NULL,'2027-01-06',NULL,NULL,NULL,'monthly',6,0,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `transactions` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `udhari_people` WRITE;
/*!40000 ALTER TABLE `udhari_people` DISABLE KEYS */;
INSERT INTO `udhari_people` (`id`, `name`, `mobile`, `settle_on`, `notes`, `created_at`, `updated_at`) VALUES (1,'Nilesh Pawar','9822000011','2026-12-24',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,'Sagar (cousin)','9822000012',NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,'Tea stall',NULL,NULL,NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `udhari_people` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `udhari_entries` WRITE;
/*!40000 ALTER TABLE `udhari_entries` DISABLE KEYS */;
INSERT INTO `udhari_entries` (`id`, `person_id`, `type`, `amount`, `entry_date`, `payment_mode`, `notes`, `created_at`, `updated_at`) VALUES (1,1,'gave',5000.00,'2026-11-30','cash',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(2,1,'got',2000.00,'2026-12-16','cash',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(3,2,'got',10000.00,'2026-11-15','cash',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(4,2,'gave',4000.00,'2026-12-13','cash',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56'),
(5,3,'gave',500.00,'2026-12-22','cash',NULL,'2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `udhari_entries` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `cash_balances` WRITE;
/*!40000 ALTER TABLE `cash_balances` DISABLE KEYS */;
INSERT INTO `cash_balances` (`id`, `cash`, `bank`, `counted_on`, `created_at`, `updated_at`) VALUES (1,6500.00,84200.00,'2026-12-25','2026-12-25 15:03:56','2026-12-25 15:03:56');
/*!40000 ALTER TABLE `cash_balances` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

