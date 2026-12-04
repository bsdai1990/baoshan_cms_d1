CREATE TABLE IF NOT EXISTS product_view_stats (
  product_id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_product_view_stats_view_count ON product_view_stats(view_count DESC);
CREATE INDEX IF NOT EXISTS idx_product_view_stats_slug ON product_view_stats(slug);

CREATE TRIGGER IF NOT EXISTS trg_product_view_stats_updated_at
AFTER UPDATE ON product_view_stats
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE product_view_stats SET updated_at = CURRENT_TIMESTAMP WHERE product_id = OLD.product_id;
END;
