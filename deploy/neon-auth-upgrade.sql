-- Oilpeaks auth upgrade: add login columns to an EXISTING database.
-- Run this once in the Neon SQL Editor if you already ran neon-setup.sql
-- before accounts/login existed. Safe to run more than once.

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_hash" text;

DO $$ BEGIN
  ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE("email");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
END $$;
