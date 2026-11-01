-- 类目（平台级）+ 商品 / SKU / 库存（租户级）。
CREATE TABLE biz_category (
  id BIGINT NOT NULL,
  parent_id BIGINT NOT NULL DEFAULT 0,
  name VARCHAR(100) NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_category_parent ON biz_category (parent_id);

CREATE TABLE biz_product (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  shop_tid BIGINT NOT NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(16) NOT NULL,
  category_id BIGINT NOT NULL DEFAULT 0,
  cover VARCHAR(500) NOT NULL DEFAULT '',
  base_amount BIGINT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  description TEXT,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_product_tenant ON biz_product (tenant_id);
CREATE INDEX idx_biz_product_category ON biz_product (category_id);
CREATE INDEX idx_biz_product_status ON biz_product (status);

CREATE TABLE biz_product_sku (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  sku_code VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL DEFAULT '',
  base_amount BIGINT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  weight_g INT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_sku_code ON biz_product_sku (tenant_id, sku_code);
CREATE INDEX idx_biz_sku_product ON biz_product_sku (product_id);

CREATE TABLE biz_inventory (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  warehouse_id BIGINT NOT NULL DEFAULT 0,
  qty_on_hand BIGINT NOT NULL DEFAULT 0,
  qty_locked BIGINT NOT NULL DEFAULT 0,
  qty_reserved BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_inventory_sku ON biz_inventory (tenant_id, sku_id, warehouse_id);
