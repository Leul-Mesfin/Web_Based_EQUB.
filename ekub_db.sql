-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 03, 2026 at 08:23 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `ekub_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `audit_log`
--

CREATE TABLE `audit_log` (
  `log_id` bigint(20) NOT NULL,
  `actor_user_id` int(11) DEFAULT NULL,
  `actor_type` enum('USER','SCHEDULER','SYSTEM','CHAPA') NOT NULL DEFAULT 'USER',
  `action` varchar(80) NOT NULL,
  `target_entity` varchar(50) DEFAULT NULL,
  `target_id` int(11) DEFAULT NULL,
  `outcome` enum('SUCCESS','FAILED','INFO') NOT NULL DEFAULT 'SUCCESS',
  `details_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details_json`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `occurred_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_log`
--

INSERT INTO `audit_log` (`log_id`, `actor_user_id`, `actor_type`, `action`, `target_entity`, `target_id`, `outcome`, `details_json`, `ip_address`, `occurred_at`) VALUES
(1, 1, 'SYSTEM', 'AUTH_LOGIN', 'users', 1, 'SUCCESS', NULL, '::1', '2026-12-01 12:47:26'),
(2, NULL, 'SCHEDULER', 'SCHEDULER_PAYOUTS', 'scheduler_runs', 1, 'SUCCESS', '{\"trigger\":\"cron\",\"resumed\":0}', NULL, '2026-12-01 13:37:00'),
(3, NULL, 'SCHEDULER', 'SCHEDULER_PAYMENTS', 'scheduler_runs', 2, 'SUCCESS', '{\"trigger\":\"cron\",\"abandoned\":0,\"confirmed\":0}', NULL, '2026-12-01 13:45:00'),
(4, 1, 'SYSTEM', 'AUTH_LOGIN', 'users', 1, 'SUCCESS', NULL, '::1', '2026-12-01 13:51:37'),
(5, NULL, 'SCHEDULER', 'SCHEDULER_PAYOUTS', 'scheduler_runs', 3, 'SUCCESS', '{\"trigger\":\"cron\",\"resumed\":0}', NULL, '2026-12-01 13:52:00'),
(6, NULL, 'SCHEDULER', 'SCHEDULER_PAYMENTS', 'scheduler_runs', 4, 'SUCCESS', '{\"trigger\":\"cron\",\"abandoned\":0,\"confirmed\":0}', NULL, '2026-12-01 14:00:00'),
(7, NULL, 'SCHEDULER', 'SCHEDULER_ROUNDS', 'scheduler_runs', 5, 'SUCCESS', '{\"trigger\":\"cron\",\"started\":0,\"opened\":0,\"ready\":0}', NULL, '2026-12-01 14:05:00'),
(8, NULL, 'SCHEDULER', 'SCHEDULER_PAYOUTS', 'scheduler_runs', 6, 'SUCCESS', '{\"trigger\":\"cron\",\"resumed\":0}', NULL, '2026-12-01 14:07:00'),
(9, NULL, 'SCHEDULER', 'SCHEDULER_PAYMENTS', 'scheduler_runs', 7, 'SUCCESS', '{\"trigger\":\"cron\",\"abandoned\":0,\"confirmed\":0}', NULL, '2026-12-01 14:15:00'),
(10, 1, 'USER', 'GROUP_CREATED', 'equb_groups', 1, 'SUCCESS', '{\"name\":\"KKK\",\"cycleInterval\":\"WEEKLY\",\"contributionAmount\":1000000,\"maxMembers\":10,\"startDate\":\"2026-12-01\"}', '::1', '2026-12-01 14:17:37'),
(11, 1, 'USER', 'SCHEDULER_MANUAL_TRIGGER', 'scheduler_runs', NULL, 'INFO', '{\"job\":\"lottery\"}', '::1', '2026-12-01 14:21:48'),
(12, NULL, 'SCHEDULER', 'SCHEDULER_LOTTERY', 'scheduler_runs', 8, 'SUCCESS', '{\"trigger\":\"manual:admin\",\"opened\":0,\"ready\":0,\"drawn\":0,\"contested\":0}', NULL, '2026-12-01 14:21:48'),
(13, NULL, 'SCHEDULER', 'SCHEDULER_PAYOUTS', 'scheduler_runs', 9, 'SUCCESS', '{\"trigger\":\"cron\",\"resumed\":0}', NULL, '2026-12-01 14:22:00'),
(14, 1, 'USER', 'USER_CREATED', 'users', 2, 'SUCCESS', '{\"username\":\"recoff1\",\"role\":\"RECORD_OFFICER\"}', '::1', '2026-12-01 14:28:38'),
(15, 1, 'USER', 'AUTH_LOGOUT', 'users', 1, 'INFO', NULL, '::1', '2026-12-01 14:28:57'),
(16, 2, 'SYSTEM', 'AUTH_LOGIN', 'users', 2, 'SUCCESS', NULL, '::1', '2026-12-01 14:29:04'),
(17, 2, 'USER', 'REPORT_GENERATED', 'reports', NULL, 'INFO', '{\"type\":\"group-summary\",\"format\":\"json\",\"params\":{\"groupId\":1}}', '::1', '2026-12-01 14:29:29'),
(18, NULL, 'SCHEDULER', 'SCHEDULER_PAYMENTS', 'scheduler_runs', 10, 'SUCCESS', '{\"trigger\":\"cron\",\"abandoned\":0,\"confirmed\":0}', NULL, '2026-12-01 14:30:00'),
(19, 2, 'USER', 'CHAPA_ACCOUNT_VERIFICATION', 'members', NULL, 'SUCCESS', '{\"bank\":\"Commercial Bank of Ethiopia\",\"verified\":true}', '::1', '2026-12-01 14:31:27'),
(20, 2, 'USER', 'CONTRACT_SIGNED', 'contracts', 1, 'SUCCESS', '{\"memberId\":1,\"template\":\"MA-1.0\",\"textHash\":\"33cfd6cabe108301217636c5f917ecb59df12b770259e4e74f515651e38a7f18\",\"signatureSha256\":\"02d6eb1742f2f2177965447dd4f902cc8c27581b74a2593f77137e7c2b9dc239\"}', '::1', '2026-12-01 14:33:20'),
(21, 2, 'USER', 'GROUP_MEMBER_ASSIGNED', 'group_members', 1, 'SUCCESS', '{\"groupId\":1,\"memberId\":1}', '::1', '2026-12-01 14:33:20'),
(22, 2, 'USER', 'MEMBER_STATE_ACTIVE', 'members', 1, 'SUCCESS', '{\"from\":\"PENDING\",\"reason\":\"contract signed and group assigned\"}', '::1', '2026-12-01 14:33:20'),
(23, 2, 'USER', 'MEMBER_REGISTERED', 'members', 1, 'SUCCESS', '{\"memberCode\":\"M-00001\",\"groups\":[1],\"contractId\":1,\"bank\":\"Commercial Bank of Ethiopia\"}', '::1', '2026-12-01 14:33:20'),
(24, 2, 'USER', 'REPORT_GENERATED', 'reports', NULL, 'INFO', '{\"type\":\"group-summary\",\"format\":\"json\",\"params\":{\"groupId\":1}}', '::1', '2026-12-01 14:35:35'),
(25, NULL, 'SCHEDULER', 'SCHEDULER_PAYOUTS', 'scheduler_runs', 11, 'SUCCESS', '{\"trigger\":\"cron\",\"resumed\":0}', NULL, '2026-12-01 14:37:00'),
(26, NULL, 'SCHEDULER', 'SCHEDULER_PAYMENTS', 'scheduler_runs', 12, 'SUCCESS', '{\"trigger\":\"cron\",\"abandoned\":0,\"confirmed\":0}', NULL, '2026-12-01 14:45:00');

--
-- Triggers `audit_log`
--
DELIMITER $$
CREATE TRIGGER `trg_audit_no_delete` BEFORE DELETE ON `audit_log` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_log is insert-only'
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_audit_no_update` BEFORE UPDATE ON `audit_log` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_log is insert-only'
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `blacklist`
--

CREATE TABLE `blacklist` (
  `blacklist_id` int(11) NOT NULL,
  `member_id` int(11) NOT NULL,
  `reason` enum('CONSECUTIVE_OVERDUE','POST_PAYOUT_DEFAULT','MANUAL_ADMIN') NOT NULL,
  `listing_comment` text DEFAULT NULL,
  `listed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `listed_by` int(11) DEFAULT NULL,
  `cleared_at` datetime DEFAULT NULL,
  `cleared_by` int(11) DEFAULT NULL,
  `audit_comment` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `chapa_log`
--

CREATE TABLE `chapa_log` (
  `log_id` bigint(20) NOT NULL,
  `direction` enum('OUTBOUND','INBOUND') NOT NULL,
  `operation` varchar(50) NOT NULL,
  `reference` varchar(100) DEFAULT NULL,
  `http_status` int(11) DEFAULT NULL,
  `outcome` varchar(30) NOT NULL,
  `error_code` varchar(100) DEFAULT NULL,
  `amount` bigint(20) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chapa_log`
--

INSERT INTO `chapa_log` (`log_id`, `direction`, `operation`, `reference`, `http_status`, `outcome`, `error_code`, `amount`, `created_at`) VALUES
(1, 'OUTBOUND', 'ACCOUNT_VERIFY', NULL, NULL, 'verified', NULL, NULL, '2026-12-01 14:31:27'),
(2, 'OUTBOUND', 'ACCOUNT_VERIFY', NULL, NULL, 'verified', NULL, NULL, '2026-12-01 14:33:20');

-- --------------------------------------------------------

--
-- Table structure for table `contracts`
--

CREATE TABLE `contracts` (
  `contract_id` int(11) NOT NULL,
  `member_id` int(11) NOT NULL,
  `template_version` varchar(20) NOT NULL,
  `contract_text_hash` char(64) NOT NULL,
  `signature_image_ref` varchar(255) DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `signed_at` datetime DEFAULT NULL,
  `status` enum('PENDING','SIGNED','VOIDED') NOT NULL DEFAULT 'PENDING',
  `guarantor_member_id` int(11) DEFAULT NULL,
  `guarantor_text_hash` char(64) DEFAULT NULL,
  `guarantor_sig_ref` varchar(255) DEFAULT NULL,
  `guarantor_signed_at` datetime DEFAULT NULL,
  `guarantor_ip_address` varchar(45) DEFAULT NULL,
  `guarantor_user_agent` text DEFAULT NULL,
  `joint_liability_active` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `contracts`
--

INSERT INTO `contracts` (`contract_id`, `member_id`, `template_version`, `contract_text_hash`, `signature_image_ref`, `ip_address`, `user_agent`, `signed_at`, `status`, `guarantor_member_id`, `guarantor_text_hash`, `guarantor_sig_ref`, `guarantor_signed_at`, `guarantor_ip_address`, `guarantor_user_agent`, `joint_liability_active`, `created_at`) VALUES
(1, 1, 'MA-1.0', '33cfd6cabe108301217636c5f917ecb59df12b770259e4e74f515651e38a7f18', 'member-1796135600485-02d6eb1742f2f217.png', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-01 14:33:20', 'SIGNED', NULL, NULL, NULL, NULL, NULL, NULL, 0, '2026-12-01 14:33:20');

--
-- Triggers `contracts`
--
DELIMITER $$
CREATE TRIGGER `trg_contract_no_delete` BEFORE DELETE ON `contracts` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'contracts can only be voided, never deleted'
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_contract_signed_fields` BEFORE UPDATE ON `contracts` FOR EACH ROW BEGIN IF OLD.signed_at IS NOT NULL AND NOT (NEW.member_id <=> OLD.member_id AND NEW.template_version <=> OLD.template_version AND NEW.contract_text_hash <=> OLD.contract_text_hash AND NEW.signature_image_ref <=> OLD.signature_image_ref AND NEW.ip_address <=> OLD.ip_address AND NEW.user_agent <=> OLD.user_agent AND NEW.signed_at <=> OLD.signed_at) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'signed contract fields are immutable'; END IF; IF OLD.guarantor_signed_at IS NOT NULL AND NOT (NEW.guarantor_member_id <=> OLD.guarantor_member_id AND NEW.guarantor_text_hash <=> OLD.guarantor_text_hash AND NEW.guarantor_sig_ref <=> OLD.guarantor_sig_ref AND NEW.guarantor_signed_at <=> OLD.guarantor_signed_at AND NEW.guarantor_ip_address <=> OLD.guarantor_ip_address AND NEW.guarantor_user_agent <=> OLD.guarantor_user_agent) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'guarantor co-signature fields are immutable'; END IF; END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `contributions`
--

CREATE TABLE `contributions` (
  `contribution_id` int(11) NOT NULL,
  `round_id` int(11) NOT NULL,
  `member_id` int(11) NOT NULL,
  `amount` bigint(20) NOT NULL,
  `penalty_amount` bigint(20) NOT NULL DEFAULT 0,
  `payment_method` enum('CHAPA','MANUAL') DEFAULT NULL,
  `chapa_tx_ref` varchar(100) DEFAULT NULL,
  `chapa_checkout_url` text DEFAULT NULL,
  `status` enum('PENDING_PAYMENT','ON_TIME','LATE','OVERDUE','VOIDED','ABANDONED') NOT NULL,
  `due_date` date NOT NULL,
  `paid_at` datetime DEFAULT NULL,
  `recorded_by` int(11) DEFAULT NULL,
  `voided_at` datetime DEFAULT NULL,
  `void_reason` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ;

--
-- Triggers `contributions`
--
DELIMITER $$
CREATE TRIGGER `trg_contrib_no_delete` BEFORE DELETE ON `contributions` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'contributions can only be voided, never deleted'
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `equb_groups`
--

CREATE TABLE `equb_groups` (
  `group_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `cycle_interval` enum('WEEKLY','MONTHLY') NOT NULL,
  `contribution_amount` bigint(20) NOT NULL,
  `max_members` int(11) NOT NULL,
  `start_date` date NOT NULL,
  `status` enum('OPEN','FROZEN','CLOSED') NOT NULL DEFAULT 'OPEN',
  `created_by` int(11) DEFAULT NULL,
  `frozen_at` datetime DEFAULT NULL,
  `closed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ;

--
-- Dumping data for table `equb_groups`
--

INSERT INTO `equb_groups` (`group_id`, `name`, `cycle_interval`, `contribution_amount`, `max_members`, `start_date`, `status`, `created_by`, `frozen_at`, `closed_at`, `created_at`) VALUES
(1, 'KKK', 'WEEKLY', 1000000, 10, '2026-12-01', 'OPEN', 1, NULL, NULL, '2026-12-01 14:17:37');

-- --------------------------------------------------------

--
-- Table structure for table `group_members`
--

CREATE TABLE `group_members` (
  `gm_id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `member_id` int(11) NOT NULL,
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `has_won` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('ACTIVE','EXITED') NOT NULL DEFAULT 'ACTIVE',
  `exited_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `group_members`
--

INSERT INTO `group_members` (`gm_id`, `group_id`, `member_id`, `joined_at`, `has_won`, `status`, `exited_at`) VALUES
(1, 1, 1, '2026-12-01 14:33:20', 0, 'ACTIVE', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `lottery_results`
--

CREATE TABLE `lottery_results` (
  `lottery_id` int(11) NOT NULL,
  `round_id` int(11) NOT NULL,
  `winner_member_id` int(11) NOT NULL,
  `seed` char(64) NOT NULL,
  `result_hash` char(64) NOT NULL,
  `eligible_members_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`eligible_members_json`)),
  `drawn_at` datetime NOT NULL,
  `is_early_winner` tinyint(1) NOT NULL DEFAULT 0,
  `triggered_by` enum('SCHEDULER','ADMIN') NOT NULL,
  `witness_user_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Triggers `lottery_results`
--
DELIMITER $$
CREATE TRIGGER `trg_lottery_no_delete` BEFORE DELETE ON `lottery_results` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'lottery_results is immutable'
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_lottery_no_update` BEFORE UPDATE ON `lottery_results` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'lottery_results is immutable'
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `members`
--

CREATE TABLE `members` (
  `member_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `person_type` enum('MEMBER','GUARANTOR') NOT NULL DEFAULT 'MEMBER',
  `full_name` varchar(150) NOT NULL,
  `national_id` varchar(30) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address` text DEFAULT NULL,
  `date_of_birth` date NOT NULL,
  `state` enum('PENDING','ACTIVE','AT_RISK','FLAGGED','BLACKLISTED','AWARDED','EXITED') NOT NULL DEFAULT 'PENDING',
  `chapa_account_details` varchar(100) DEFAULT NULL,
  `chapa_account_verified` tinyint(1) NOT NULL DEFAULT 0,
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `members`
--

INSERT INTO `members` (`member_id`, `user_id`, `person_type`, `full_name`, `national_id`, `phone`, `address`, `date_of_birth`, `state`, `chapa_account_details`, `chapa_account_verified`, `joined_at`) VALUES
(1, 3, 'MEMBER', 'chala chube chebete', '2134567809876548', '0911406088', '09', '2001-06-11', 'ACTIVE', 'cbe|1000657898760|chala chube chebete', 1, '2026-12-01 14:33:20');

-- --------------------------------------------------------

--
-- Table structure for table `notifications_outbox`
--

CREATE TABLE `notifications_outbox` (
  `outbox_id` int(11) NOT NULL,
  `channel` enum('SMS','EMAIL') NOT NULL,
  `recipient` varchar(120) NOT NULL,
  `subject` varchar(150) DEFAULT NULL,
  `message` text NOT NULL,
  `status` enum('PENDING','SENT','FAILED') NOT NULL DEFAULT 'PENDING',
  `attempts` int(11) NOT NULL DEFAULT 0,
  `last_error` text DEFAULT NULL,
  `next_attempt_at` datetime NOT NULL DEFAULT current_timestamp(),
  `sent_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `reset_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payouts`
--

CREATE TABLE `payouts` (
  `payout_id` int(11) NOT NULL,
  `round_id` int(11) NOT NULL,
  `member_id` int(11) NOT NULL,
  `amount` bigint(20) NOT NULL,
  `status` enum('PENDING_APPROVAL','APPROVED','DISBURSED','DISBURSEMENT_FAILED','CANCELLED') NOT NULL DEFAULT 'PENDING_APPROVAL',
  `disbursement_method` enum('CHAPA','CASH') DEFAULT NULL,
  `chapa_transfer_ref` varchar(100) DEFAULT NULL,
  `idempotency_key` varchar(100) DEFAULT NULL,
  `attempts` int(11) NOT NULL DEFAULT 0,
  `approved_by` int(11) DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `disbursed_by` int(11) DEFAULT NULL,
  `disbursed_at` datetime DEFAULT NULL,
  `disbursement_note` text DEFAULT NULL,
  `failure_reason` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Triggers `payouts`
--
DELIMITER $$
CREATE TRIGGER `trg_payout_no_delete` BEFORE DELETE ON `payouts` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'payouts can never be deleted'
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `pending_payments`
--

CREATE TABLE `pending_payments` (
  `pp_id` int(11) NOT NULL,
  `contribution_id` int(11) NOT NULL,
  `chapa_tx_ref` varchar(100) NOT NULL,
  `amount` bigint(20) NOT NULL,
  `status` enum('PENDING','CONFIRMED','ABANDONED') NOT NULL DEFAULT 'PENDING',
  `checkout_url` text DEFAULT NULL,
  `initiated_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `idempotency_key` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `portal_notifications`
--

CREATE TABLE `portal_notifications` (
  `notification_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `category` varchar(40) NOT NULL,
  `title` varchar(150) NOT NULL,
  `body` text NOT NULL,
  `read_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `receipts`
--

CREATE TABLE `receipts` (
  `receipt_id` int(11) NOT NULL,
  `receipt_number` varchar(30) NOT NULL,
  `type` enum('CONTRIBUTION','PAYOUT') NOT NULL,
  `contribution_id` int(11) DEFAULT NULL,
  `payout_id` int(11) DEFAULT NULL,
  `amount` bigint(20) NOT NULL,
  `penalty_amount` bigint(20) NOT NULL DEFAULT 0,
  `chapa_ref` varchar(100) DEFAULT NULL,
  `issued_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `pdf_path` varchar(255) DEFAULT NULL,
  `voided_at` datetime DEFAULT NULL,
  `void_reason` text DEFAULT NULL,
  `replaced_by_receipt_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Triggers `receipts`
--
DELIMITER $$
CREATE TRIGGER `trg_receipt_no_delete` BEFORE DELETE ON `receipts` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'receipts can only be voided, never deleted'
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rounds`
--

CREATE TABLE `rounds` (
  `round_id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `round_number` int(11) NOT NULL,
  `due_date` date NOT NULL,
  `pool_total` bigint(20) NOT NULL DEFAULT 0,
  `status` enum('SCHEDULED','OPEN','COLLECTING','READY_FOR_DRAW','DRAWN','AWAITING_PAYOUT','PAID_OUT','CLOSED','CONTESTED') NOT NULL DEFAULT 'SCHEDULED',
  `winner_member_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `scheduler_runs`
--

CREATE TABLE `scheduler_runs` (
  `run_id` int(11) NOT NULL,
  `job_name` varchar(50) NOT NULL,
  `started_at` datetime NOT NULL,
  `finished_at` datetime DEFAULT NULL,
  `status` enum('RUNNING','SUCCESS','FAILED') NOT NULL DEFAULT 'RUNNING',
  `summary` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `scheduler_runs`
--

INSERT INTO `scheduler_runs` (`run_id`, `job_name`, `started_at`, `finished_at`, `status`, `summary`) VALUES
(1, 'payouts', '2026-12-01 13:37:00', '2026-12-01 13:37:00', 'SUCCESS', '{\"resumed\":0}'),
(2, 'payments', '2026-12-01 13:45:00', '2026-12-01 13:45:00', 'SUCCESS', '{\"abandoned\":0,\"confirmed\":0}'),
(3, 'payouts', '2026-12-01 13:52:00', '2026-12-01 13:52:00', 'SUCCESS', '{\"resumed\":0}'),
(4, 'payments', '2026-12-01 14:00:00', '2026-12-01 14:00:00', 'SUCCESS', '{\"abandoned\":0,\"confirmed\":0}'),
(5, 'rounds', '2026-12-01 14:05:00', '2026-12-01 14:05:00', 'SUCCESS', '{\"started\":0,\"opened\":0,\"ready\":0}'),
(6, 'payouts', '2026-12-01 14:07:00', '2026-12-01 14:07:00', 'SUCCESS', '{\"resumed\":0}'),
(7, 'payments', '2026-12-01 14:15:00', '2026-12-01 14:15:00', 'SUCCESS', '{\"abandoned\":0,\"confirmed\":0}'),
(8, 'lottery', '2026-12-01 14:21:48', '2026-12-01 14:21:48', 'SUCCESS', '{\"opened\":0,\"ready\":0,\"drawn\":0,\"contested\":0}'),
(9, 'payouts', '2026-12-01 14:22:00', '2026-12-01 14:22:00', 'SUCCESS', '{\"resumed\":0}'),
(10, 'payments', '2026-12-01 14:30:00', '2026-12-01 14:30:00', 'SUCCESS', '{\"abandoned\":0,\"confirmed\":0}'),
(11, 'payouts', '2026-12-01 14:37:00', '2026-12-01 14:37:00', 'SUCCESS', '{\"resumed\":0}'),
(12, 'payments', '2026-12-01 14:45:00', '2026-12-01 14:45:00', 'SUCCESS', '{\"abandoned\":0,\"confirmed\":0}');

-- --------------------------------------------------------

--
-- Table structure for table `schema_migrations`
--

CREATE TABLE `schema_migrations` (
  `version` varchar(100) NOT NULL,
  `applied_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `schema_migrations`
--

INSERT INTO `schema_migrations` (`version`, `applied_at`) VALUES
('001_initial_schema.sql', '2026-12-01 12:46:25'),
('002_integrity_triggers.sql', '2026-12-01 12:46:25'),
('003_contract_immutability.sql', '2026-12-01 12:46:25');

-- --------------------------------------------------------

--
-- Table structure for table `system_config`
--

CREATE TABLE `system_config` (
  `config_key` varchar(60) NOT NULL,
  `config_value` varchar(255) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `system_config`
--

INSERT INTO `system_config` (`config_key`, `config_value`, `description`, `updated_by`, `updated_at`) VALUES
('consecutive_overdue_flag', '3', 'Consecutive OVERDUE contributions that flag a member for blacklist review (BR-B-01).', NULL, '2026-12-01 12:46:25'),
('early_winner_percent', '30', 'Rounds within this percentage of the cycle produce EARLY WINNERS (BR-G-01).', NULL, '2026-12-01 12:46:25'),
('grace_period_days', '7', 'Late-payment grace period in days after the cycle due date (BR-C-02).', NULL, '2026-12-01 12:46:25'),
('lottery_draw_time', '10:00', 'Daily time (EAT, HH:MM) at which the Scheduler runs due lottery draws.', NULL, '2026-12-01 12:46:25'),
('penalty_rate_bp', '500', 'Late penalty per cycle in basis points of the contribution amount; 500 = 5% (BR-C-03).', NULL, '2026-12-01 12:46:25'),
('pending_payment_ttl_hours', '24', 'Hours after which an uncompleted Chapa checkout is ABANDONED.', NULL, '2026-12-01 12:46:25');

-- --------------------------------------------------------

--
-- Table structure for table `token_denylist`
--

CREATE TABLE `token_denylist` (
  `jti` char(36) NOT NULL,
  `expires_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `token_denylist`
--

INSERT INTO `token_denylist` (`jti`, `expires_at`) VALUES
('09cdecf3-f1dc-40ab-b607-d8f37b8d7b6c', '2026-12-01 14:21:37'),
('a7a83960-6b92-42e9-b68b-591c19a4d2cf', '2026-12-01 14:46:58');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `username` varchar(80) NOT NULL,
  `email` varchar(120) NOT NULL,
  `password_hash` char(60) NOT NULL,
  `role` enum('ADMIN','RECORD_OFFICER','AUDITOR','MEMBER') NOT NULL,
  `status` enum('ACTIVE','LOCKED','SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  `failed_attempts` int(11) NOT NULL DEFAULT 0,
  `locked_until` datetime DEFAULT NULL,
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `username`, `email`, `password_hash`, `role`, `status`, `failed_attempts`, `locked_until`, `last_login_at`, `created_at`) VALUES
(1, 'admin', 'admin@addisekub.local', '$2b$12$LvV89.CeJQjjC.Et8HLEuOW5iDDG5fKrEp1n4ywNMWjnTx.k7qR72', 'ADMIN', 'ACTIVE', 0, NULL, '2026-12-01 13:51:37', '2026-12-01 12:46:26'),
(2, 'recoff1', 'rec@addisequb.local', '$2b$12$h2Ip/pzHCvpF5YyHs/yaOOySTS4pvhKTibOsoiNVcqAM3XJRg2PKG', 'RECORD_OFFICER', 'ACTIVE', 0, NULL, '2026-12-01 14:29:04', '2026-12-01 14:28:38'),
(3, 'M-00001', 'chala@gmail.com', '$2b$12$PAUFHL7CnXD1MxBbE0oplewL.tk7WwPVBYueLusraKHId8Y/U40Su', 'MEMBER', 'ACTIVE', 0, NULL, NULL, '2026-12-01 14:33:20');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `idx_audit_time` (`occurred_at`),
  ADD KEY `idx_audit_actor` (`actor_user_id`),
  ADD KEY `idx_audit_entity` (`target_entity`,`target_id`),
  ADD KEY `idx_audit_action` (`action`);

--
-- Indexes for table `blacklist`
--
ALTER TABLE `blacklist`
  ADD PRIMARY KEY (`blacklist_id`),
  ADD KEY `idx_blacklist_active` (`member_id`,`cleared_at`),
  ADD KEY `fk_bl_lister` (`listed_by`),
  ADD KEY `fk_bl_clearer` (`cleared_by`);

--
-- Indexes for table `chapa_log`
--
ALTER TABLE `chapa_log`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `idx_chapa_ref` (`reference`),
  ADD KEY `idx_chapa_time` (`created_at`);

--
-- Indexes for table `contracts`
--
ALTER TABLE `contracts`
  ADD PRIMARY KEY (`contract_id`),
  ADD KEY `idx_contracts_member` (`member_id`,`status`),
  ADD KEY `idx_contracts_guarantor` (`guarantor_member_id`);

--
-- Indexes for table `contributions`
--
ALTER TABLE `contributions`
  ADD PRIMARY KEY (`contribution_id`),
  ADD UNIQUE KEY `chapa_tx_ref` (`chapa_tx_ref`),
  ADD KEY `idx_contrib_round_member` (`round_id`,`member_id`),
  ADD KEY `idx_contrib_member` (`member_id`),
  ADD KEY `idx_contrib_status` (`status`),
  ADD KEY `fk_contrib_user` (`recorded_by`);

--
-- Indexes for table `equb_groups`
--
ALTER TABLE `equb_groups`
  ADD PRIMARY KEY (`group_id`),
  ADD KEY `fk_groups_creator` (`created_by`);

--
-- Indexes for table `group_members`
--
ALTER TABLE `group_members`
  ADD PRIMARY KEY (`gm_id`),
  ADD UNIQUE KEY `uq_group_member` (`group_id`,`member_id`),
  ADD KEY `fk_gm_member` (`member_id`);

--
-- Indexes for table `lottery_results`
--
ALTER TABLE `lottery_results`
  ADD PRIMARY KEY (`lottery_id`),
  ADD UNIQUE KEY `round_id` (`round_id`),
  ADD KEY `fk_lottery_winner` (`winner_member_id`),
  ADD KEY `fk_lottery_witness` (`witness_user_id`);

--
-- Indexes for table `members`
--
ALTER TABLE `members`
  ADD PRIMARY KEY (`member_id`),
  ADD UNIQUE KEY `national_id` (`national_id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD KEY `idx_members_chapa` (`chapa_account_details`),
  ADD KEY `idx_members_state` (`state`);

--
-- Indexes for table `notifications_outbox`
--
ALTER TABLE `notifications_outbox`
  ADD PRIMARY KEY (`outbox_id`),
  ADD KEY `idx_outbox_status` (`status`,`next_attempt_at`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`reset_id`),
  ADD UNIQUE KEY `token_hash` (`token_hash`),
  ADD KEY `fk_reset_user` (`user_id`);

--
-- Indexes for table `payouts`
--
ALTER TABLE `payouts`
  ADD PRIMARY KEY (`payout_id`),
  ADD UNIQUE KEY `round_id` (`round_id`),
  ADD UNIQUE KEY `chapa_transfer_ref` (`chapa_transfer_ref`),
  ADD UNIQUE KEY `idempotency_key` (`idempotency_key`),
  ADD KEY `idx_payout_status` (`status`),
  ADD KEY `fk_payout_member` (`member_id`),
  ADD KEY `fk_payout_approver` (`approved_by`),
  ADD KEY `fk_payout_disburser` (`disbursed_by`);

--
-- Indexes for table `pending_payments`
--
ALTER TABLE `pending_payments`
  ADD PRIMARY KEY (`pp_id`),
  ADD UNIQUE KEY `chapa_tx_ref` (`chapa_tx_ref`),
  ADD UNIQUE KEY `idempotency_key` (`idempotency_key`),
  ADD KEY `idx_pp_status` (`status`,`expires_at`),
  ADD KEY `fk_pp_contrib` (`contribution_id`);

--
-- Indexes for table `portal_notifications`
--
ALTER TABLE `portal_notifications`
  ADD PRIMARY KEY (`notification_id`),
  ADD KEY `idx_notif_user` (`user_id`,`read_at`);

--
-- Indexes for table `receipts`
--
ALTER TABLE `receipts`
  ADD PRIMARY KEY (`receipt_id`),
  ADD UNIQUE KEY `receipt_number` (`receipt_number`),
  ADD KEY `idx_receipt_chapa` (`chapa_ref`),
  ADD KEY `fk_receipt_contrib` (`contribution_id`),
  ADD KEY `fk_receipt_payout` (`payout_id`),
  ADD KEY `fk_receipt_replacement` (`replaced_by_receipt_id`);

--
-- Indexes for table `rounds`
--
ALTER TABLE `rounds`
  ADD PRIMARY KEY (`round_id`),
  ADD UNIQUE KEY `uq_round` (`group_id`,`round_number`),
  ADD KEY `idx_rounds_status` (`status`),
  ADD KEY `fk_rounds_winner` (`winner_member_id`);

--
-- Indexes for table `scheduler_runs`
--
ALTER TABLE `scheduler_runs`
  ADD PRIMARY KEY (`run_id`),
  ADD KEY `idx_runs_job` (`job_name`,`started_at`);

--
-- Indexes for table `schema_migrations`
--
ALTER TABLE `schema_migrations`
  ADD PRIMARY KEY (`version`);

--
-- Indexes for table `system_config`
--
ALTER TABLE `system_config`
  ADD PRIMARY KEY (`config_key`),
  ADD KEY `fk_config_user` (`updated_by`);

--
-- Indexes for table `token_denylist`
--
ALTER TABLE `token_denylist`
  ADD PRIMARY KEY (`jti`),
  ADD KEY `idx_denylist_exp` (`expires_at`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_log`
--
ALTER TABLE `audit_log`
  MODIFY `log_id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=27;

--
-- AUTO_INCREMENT for table `blacklist`
--
ALTER TABLE `blacklist`
  MODIFY `blacklist_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chapa_log`
--
ALTER TABLE `chapa_log`
  MODIFY `log_id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `contracts`
--
ALTER TABLE `contracts`
  MODIFY `contract_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `contributions`
--
ALTER TABLE `contributions`
  MODIFY `contribution_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `equb_groups`
--
ALTER TABLE `equb_groups`
  MODIFY `group_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `group_members`
--
ALTER TABLE `group_members`
  MODIFY `gm_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `lottery_results`
--
ALTER TABLE `lottery_results`
  MODIFY `lottery_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `members`
--
ALTER TABLE `members`
  MODIFY `member_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `notifications_outbox`
--
ALTER TABLE `notifications_outbox`
  MODIFY `outbox_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `password_resets`
--
ALTER TABLE `password_resets`
  MODIFY `reset_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `payouts`
--
ALTER TABLE `payouts`
  MODIFY `payout_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `pending_payments`
--
ALTER TABLE `pending_payments`
  MODIFY `pp_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `portal_notifications`
--
ALTER TABLE `portal_notifications`
  MODIFY `notification_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `receipts`
--
ALTER TABLE `receipts`
  MODIFY `receipt_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `rounds`
--
ALTER TABLE `rounds`
  MODIFY `round_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `scheduler_runs`
--
ALTER TABLE `scheduler_runs`
  MODIFY `run_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD CONSTRAINT `fk_audit_user` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `blacklist`
--
ALTER TABLE `blacklist`
  ADD CONSTRAINT `fk_bl_clearer` FOREIGN KEY (`cleared_by`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_bl_lister` FOREIGN KEY (`listed_by`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_bl_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`member_id`);

--
-- Constraints for table `contracts`
--
ALTER TABLE `contracts`
  ADD CONSTRAINT `fk_contracts_guarantor` FOREIGN KEY (`guarantor_member_id`) REFERENCES `members` (`member_id`),
  ADD CONSTRAINT `fk_contracts_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`member_id`);

--
-- Constraints for table `contributions`
--
ALTER TABLE `contributions`
  ADD CONSTRAINT `fk_contrib_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`member_id`),
  ADD CONSTRAINT `fk_contrib_round` FOREIGN KEY (`round_id`) REFERENCES `rounds` (`round_id`),
  ADD CONSTRAINT `fk_contrib_user` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `equb_groups`
--
ALTER TABLE `equb_groups`
  ADD CONSTRAINT `fk_groups_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `group_members`
--
ALTER TABLE `group_members`
  ADD CONSTRAINT `fk_gm_group` FOREIGN KEY (`group_id`) REFERENCES `equb_groups` (`group_id`),
  ADD CONSTRAINT `fk_gm_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`member_id`);

--
-- Constraints for table `lottery_results`
--
ALTER TABLE `lottery_results`
  ADD CONSTRAINT `fk_lottery_round` FOREIGN KEY (`round_id`) REFERENCES `rounds` (`round_id`),
  ADD CONSTRAINT `fk_lottery_winner` FOREIGN KEY (`winner_member_id`) REFERENCES `members` (`member_id`),
  ADD CONSTRAINT `fk_lottery_witness` FOREIGN KEY (`witness_user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `members`
--
ALTER TABLE `members`
  ADD CONSTRAINT `fk_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `fk_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `payouts`
--
ALTER TABLE `payouts`
  ADD CONSTRAINT `fk_payout_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_payout_disburser` FOREIGN KEY (`disbursed_by`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_payout_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`member_id`),
  ADD CONSTRAINT `fk_payout_round` FOREIGN KEY (`round_id`) REFERENCES `rounds` (`round_id`);

--
-- Constraints for table `pending_payments`
--
ALTER TABLE `pending_payments`
  ADD CONSTRAINT `fk_pp_contrib` FOREIGN KEY (`contribution_id`) REFERENCES `contributions` (`contribution_id`);

--
-- Constraints for table `portal_notifications`
--
ALTER TABLE `portal_notifications`
  ADD CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `receipts`
--
ALTER TABLE `receipts`
  ADD CONSTRAINT `fk_receipt_contrib` FOREIGN KEY (`contribution_id`) REFERENCES `contributions` (`contribution_id`),
  ADD CONSTRAINT `fk_receipt_payout` FOREIGN KEY (`payout_id`) REFERENCES `payouts` (`payout_id`),
  ADD CONSTRAINT `fk_receipt_replacement` FOREIGN KEY (`replaced_by_receipt_id`) REFERENCES `receipts` (`receipt_id`);

--
-- Constraints for table `rounds`
--
ALTER TABLE `rounds`
  ADD CONSTRAINT `fk_rounds_group` FOREIGN KEY (`group_id`) REFERENCES `equb_groups` (`group_id`),
  ADD CONSTRAINT `fk_rounds_winner` FOREIGN KEY (`winner_member_id`) REFERENCES `members` (`member_id`);

--
-- Constraints for table `system_config`
--
ALTER TABLE `system_config`
  ADD CONSTRAINT `fk_config_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
