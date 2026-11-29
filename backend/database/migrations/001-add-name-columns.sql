-- Run this ONCE in phpMyAdmin (SQL tab) if your qracker database was created before surnames were added.
-- New databases made with "npm run db:init" already have these columns.
ALTER TABLE users
  MODIFY full_name VARCHAR(160) NOT NULL,
  ADD COLUMN last_name  VARCHAR(60) NULL AFTER full_name,
  ADD COLUMN first_name VARCHAR(80) NULL AFTER last_name;
