-- Migration 0009: Add profile metadata columns for Employee Admin accounts
-- Additive and non-destructive; preserves all existing Main Admin and Employee rows.

ALTER TABLE admin_users ADD COLUMN full_name TEXT;
ALTER TABLE admin_users ADD COLUMN phone TEXT;
ALTER TABLE admin_users ADD COLUMN designation TEXT;
