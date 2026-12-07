CREATE TABLE IF NOT EXISTS site_page_views (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  page_type TEXT NOT NULL,
  product_id TEXT,
  product_slug TEXT,
  referrer TEXT,
  referrer_host TEXT,
  source_type TEXT NOT NULL DEFAULT 'direct',
  search_engine TEXT,
  country TEXT,
  visitor_hash TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_site_page_views_created_at ON site_page_views(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_page_views_page_type ON site_page_views(page_type);
CREATE INDEX IF NOT EXISTS idx_site_page_views_source_type ON site_page_views(source_type);
CREATE INDEX IF NOT EXISTS idx_site_page_views_country ON site_page_views(country);
CREATE INDEX IF NOT EXISTS idx_site_page_views_product_id ON site_page_views(product_id);
