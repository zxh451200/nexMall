-- 订单收货地址快照：结算时为每个子订单写一条（同一次结算的各店铺共享同一份地址），一单一地址由唯一索引兜底。
CREATE TABLE biz_order_address (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  order_id BIGINT NOT NULL,
  recipient_name VARCHAR(100) NOT NULL DEFAULT '',
  phone_e164 VARCHAR(20) NOT NULL DEFAULT '',
  country CHAR(2) NOT NULL DEFAULT '',
  region1 VARCHAR(100) NOT NULL DEFAULT '',
  region2 VARCHAR(100) NOT NULL DEFAULT '',
  locality VARCHAR(100) NOT NULL DEFAULT '',
  postal_code VARCHAR(20) NOT NULL DEFAULT '',
  street1 VARCHAR(200) NOT NULL DEFAULT '',
  street2 VARCHAR(200) NOT NULL DEFAULT '',
  free_text VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_order_address ON biz_order_address (tenant_id, order_id);
