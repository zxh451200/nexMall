-- 购物车（平台级：一个车可装多家店铺）+ 父单/子单 + 幂等记录。
CREATE TABLE biz_cart (
  id BIGINT NOT NULL,
  anon_token VARCHAR(64) NOT NULL,
  member_id BIGINT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_cart_token ON biz_cart (anon_token);
CREATE INDEX idx_biz_cart_member ON biz_cart (member_id);

CREATE TABLE biz_cart_item (
  id BIGINT NOT NULL,
  cart_id BIGINT NOT NULL,
  shop_tid BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  title VARCHAR(255) NOT NULL,
  qty BIGINT NOT NULL,
  unit_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_cart_item ON biz_cart_item (cart_id, sku_id);

CREATE TABLE biz_trade_group (
  id BIGINT NOT NULL,
  group_no VARCHAR(32) NOT NULL,
  idem_key VARCHAR(64) NOT NULL DEFAULT '',
  anon_token VARCHAR(64) NOT NULL DEFAULT '',
  buyer_email VARCHAR(100) NOT NULL DEFAULT '',
  total_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  status VARCHAR(16) NOT NULL,
  pay_status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_group_no ON biz_trade_group (group_no);

CREATE TABLE biz_trade_order (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  shop_tid BIGINT NOT NULL,
  order_no VARCHAR(32) NOT NULL,
  status VARCHAR(16) NOT NULL,
  total_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_order_no ON biz_trade_order (tenant_id, order_no);
CREATE INDEX idx_biz_order_group ON biz_trade_order (group_id);

CREATE TABLE biz_trade_order_item (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  trade_order_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  title VARCHAR(255) NOT NULL,
  qty BIGINT NOT NULL,
  unit_minor BIGINT NOT NULL,
  total_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_order_item_order ON biz_trade_order_item (trade_order_id);

CREATE TABLE biz_idem (
  id BIGINT NOT NULL,
  scope VARCHAR(32) NOT NULL,
  idem_key VARCHAR(64) NOT NULL,
  req_hash VARCHAR(128) NOT NULL DEFAULT '',
  resp_json TEXT,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_idem ON biz_idem (scope, idem_key);
