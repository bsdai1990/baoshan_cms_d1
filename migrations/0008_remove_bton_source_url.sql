-- Remove source URL storage from imported BTON catalog tables.

PRAGMA foreign_keys = OFF;

DROP TRIGGER IF EXISTS trg_bton_product_categories_updated_at;
DROP TRIGGER IF EXISTS trg_bton_products_updated_at;

CREATE TABLE IF NOT EXISTS bton_product_categories_next (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO bton_product_categories_next (id, name, slug, description, sort_order, created_at, updated_at)
SELECT id, name, slug, description, sort_order, created_at, updated_at
FROM bton_product_categories;

CREATE TABLE IF NOT EXISTS bton_products_next (
  id TEXT PRIMARY KEY,
  category_id TEXT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT,
  description TEXT,
  specifications TEXT,
  image_url TEXT,
  order_model_html TEXT,
  specifications_html TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES bton_product_categories_next(id) ON DELETE SET NULL
);

INSERT INTO bton_products_next (
  id, category_id, name, slug, summary, description, specifications, image_url,
  order_model_html, specifications_html, is_featured, is_published, sort_order, created_at, updated_at
)
SELECT
  id, category_id, name, slug, summary, description, specifications, image_url,
  order_model_html, specifications_html, is_featured, is_published, sort_order, created_at, updated_at
FROM bton_products;

DROP TABLE bton_product_images;
DROP TABLE bton_products;
DROP TABLE bton_product_categories;

ALTER TABLE bton_product_categories_next RENAME TO bton_product_categories;
ALTER TABLE bton_products_next RENAME TO bton_products;

CREATE INDEX IF NOT EXISTS idx_bton_product_categories_sort_order ON bton_product_categories(sort_order);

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

PRAGMA foreign_keys = ON;
