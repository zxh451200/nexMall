-- 关务：HS 编码（平台级）+ 报关单与明细（租户级；一单一报关单，靠唯一索引兜底；status = draft|submitted）。
CREATE TABLE biz_hs_code (
  id BIGINT NOT NULL,
  code VARCHAR(10) NOT NULL,
  parent_code VARCHAR(10) NOT NULL DEFAULT '',
  desc_en VARCHAR(255) NOT NULL DEFAULT '',
  duty_default_bp INT NOT NULL DEFAULT 0,
  restricted SMALLINT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_hs_code ON biz_hs_code (code);

CREATE TABLE biz_decl (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  order_id BIGINT NOT NULL,
  declaration_no VARCHAR(40) NOT NULL,
  type VARCHAR(16) NOT NULL,
  incoterm VARCHAR(8) NOT NULL,
  seller_vat_no VARCHAR(40) NOT NULL DEFAULT '',
  buyer_tax_id VARCHAR(40) NOT NULL DEFAULT '',
  responsible_person VARCHAR(120) NOT NULL DEFAULT '',
  total_value_minor BIGINT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_decl_order ON biz_decl (tenant_id, order_id);
CREATE UNIQUE INDEX uk_biz_decl_no ON biz_decl (tenant_id, declaration_no);

CREATE TABLE biz_decl_item (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  decl_id BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  hs_code VARCHAR(10) NOT NULL,
  origin_country CHAR(2) NOT NULL,
  desc_en VARCHAR(255) NOT NULL DEFAULT '',
  qty BIGINT NOT NULL,
  unit_weight_g INT NOT NULL DEFAULT 0,
  unit_value_minor BIGINT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_decl_item_decl ON biz_decl_item (decl_id);
