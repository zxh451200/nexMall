-- 拼团：规则（租户级）、活动（租户级，关联一次下单的父单）、参与记录（邮箱唯一）。
CREATE TABLE biz_groupbuy (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL DEFAULT '',
  price_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  min_members INT NOT NULL DEFAULT 2,
  per_order_limit INT NOT NULL DEFAULT 1,
  start_at TIMESTAMP(3) NOT NULL,
  end_at TIMESTAMP(3) NOT NULL,
  quota BIGINT NOT NULL DEFAULT 0,
  sold_qty BIGINT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_groupbuy_sku ON biz_groupbuy (tenant_id, sku_id, status, start_at);

CREATE TABLE biz_groupbuy_activity (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  groupbuy_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  leader_email VARCHAR(100) NOT NULL,
  target INT NOT NULL,
  joined INT NOT NULL DEFAULT 1,
  status VARCHAR(16) NOT NULL,
  expire_at TIMESTAMP(3) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_gb_activity_group ON biz_groupbuy_activity (group_id);
CREATE INDEX idx_biz_gb_activity ON biz_groupbuy_activity (groupbuy_id, status);

CREATE TABLE biz_groupbuy_join (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  activity_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  email VARCHAR(100) NOT NULL,
  qty BIGINT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_gb_join_email ON biz_groupbuy_join (activity_id, email);
