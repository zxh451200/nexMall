-- 前台行为事件：仅记录匿名/会员行为，不存 IP；写入受前端 Cookie 同意闸门控制。
CREATE TABLE biz_event (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  name VARCHAR(32) NOT NULL,
  path VARCHAR(255) NOT NULL DEFAULT '',
  anon_id VARCHAR(64) NOT NULL DEFAULT '',
  member_id BIGINT NOT NULL DEFAULT 0,
  product_id BIGINT NOT NULL DEFAULT 0,
  sku_id BIGINT NOT NULL DEFAULT 0,
  group_id BIGINT NOT NULL DEFAULT 0,
  props TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_event_name ON biz_event (tenant_id, name, created_at);
CREATE INDEX idx_biz_event_product ON biz_event (tenant_id, product_id, created_at);
CREATE INDEX idx_biz_event_member ON biz_event (tenant_id, member_id, created_at);
