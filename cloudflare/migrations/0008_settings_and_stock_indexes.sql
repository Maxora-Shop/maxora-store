-- Maxora Shop BD: Additional performance indexes and baseline store settings
-- Safe, idempotent migration for Cloudflare D1.

CREATE INDEX IF NOT EXISTS idx_stock_movements_order
  ON stock_movements(order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
  ON orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_deleted_products_deleted_at
  ON deleted_products(deleted_at DESC);

INSERT OR IGNORE INTO store_settings (setting_key, value_json, updated_at)
VALUES
  ('store_name', '"Maxora Shop BD"', CURRENT_TIMESTAMP),
  ('currency', '"৳"', CURRENT_TIMESTAMP),
  ('cod_enabled', 'true', CURRENT_TIMESTAMP),
  ('uddoktapay_enabled', 'false', CURRENT_TIMESTAMP),
  ('live_sales_popup_enabled', 'false', CURRENT_TIMESTAMP);
