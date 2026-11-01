-- 履约：运费模板 + 发货单（一单一发货单，靠唯一索引兜底；status = created|in_transit|delivered）。
CREATE TABLE biz_ship_template (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  name VARCHAR(100) NOT NULL,
  country CHAR(2) NOT NULL DEFAULT '',
  base_minor BIGINT NOT NULL DEFAULT 0,
  per_kg_minor BIGINT NOT NULL DEFAULT 0,
  free_over_minor BIGINT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_ship_template_tenant ON biz_ship_template (tenant_id);

CREATE TABLE biz_shipment (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  order_id BIGINT NOT NULL,
  carrier VARCHAR(64) NOT NULL,
  tracking_no VARCHAR(64) NOT NULL,
  status VARCHAR(16) NOT NULL,
  shipped_at TIMESTAMP(3) NULL,
  delivered_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_shipment_order ON biz_shipment (tenant_id, order_id);
CREATE INDEX idx_biz_shipment_tracking ON biz_shipment (tracking_no);
