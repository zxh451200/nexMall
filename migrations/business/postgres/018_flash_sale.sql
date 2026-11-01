-- 秒杀：租户级 SKU 限时价 + 库存配额；订单行记录来源用于回滚配额。
CREATE TABLE biz_flash_sale (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL DEFAULT '',
  price_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  start_at TIMESTAMP(3) NOT NULL,
  end_at TIMESTAMP(3) NOT NULL,
  quota BIGINT NOT NULL DEFAULT 0,
  sold_qty BIGINT NOT NULL DEFAULT 0,
  per_order_limit INT NOT NULL DEFAULT 1,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_flash_sku ON biz_flash_sale (tenant_id, sku_id, status, start_at);
ALTER TABLE biz_trade_order_item ADD COLUMN flash_sale_id BIGINT NOT NULL DEFAULT 0;
