-- Imported BTON product catalog.
-- These tables are intentionally separate from the existing product tables so
-- the old catalog can be kept untouched while the public catalog points here.

CREATE TABLE IF NOT EXISTS bton_product_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  source_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bton_product_categories_sort_order ON bton_product_categories(sort_order);

CREATE TABLE IF NOT EXISTS bton_products (
  id TEXT PRIMARY KEY,
  category_id TEXT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT,
  description TEXT,
  specifications TEXT,
  image_url TEXT,
  source_url TEXT NOT NULL UNIQUE,
  order_model_html TEXT,
  specifications_html TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES bton_product_categories(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_bton_products_slug ON bton_products(slug);
CREATE INDEX IF NOT EXISTS idx_bton_products_category_id ON bton_products(category_id);
CREATE INDEX IF NOT EXISTS idx_bton_products_sort_order ON bton_products(sort_order);
CREATE INDEX IF NOT EXISTS idx_bton_products_publish_featured ON bton_products(is_published, is_featured);

CREATE TABLE IF NOT EXISTS bton_product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES bton_products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bton_product_images_product_id ON bton_product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_bton_product_images_sort_order ON bton_product_images(product_id, sort_order);

CREATE TRIGGER IF NOT EXISTS trg_bton_product_categories_updated_at
AFTER UPDATE ON bton_product_categories
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE bton_product_categories SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_bton_products_updated_at
AFTER UPDATE ON bton_products
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE bton_products SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;
