-- 优惠券（平台级）+ 核销记录 + 交易侧折扣快照。
CREATE TABLE biz_coupon (
  id BIGINT NOT NULL,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(100) NOT NULL DEFAULT '',
  type VARCHAR(16) NOT NULL,
  value BIGINT NOT NULL,
  min_subtotal_minor BIGINT NOT NULL DEFAULT 0,
  starts_at TIMESTAMP(3) NOT NULL,
  ends_at TIMESTAMP(3) NULL,
  total_qty BIGINT NOT NULL DEFAULT 0,
  used_qty BIGINT NOT NULL DEFAULT 0,
  per_member SMALLINT NOT NULL DEFAULT 1,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_coupon_code ON biz_coupon (code);

CREATE TABLE biz_coupon_use (
  id BIGINT NOT NULL,
  coupon_id BIGINT NOT NULL,
  code VARCHAR(32) NOT NULL,
  group_id BIGINT NOT NULL,
  member_id BIGINT NOT NULL DEFAULT 0,
  amount_minor BIGINT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_coupon_use_coupon ON biz_coupon_use (coupon_id);
CREATE INDEX idx_biz_coupon_use_group ON biz_coupon_use (group_id);

ALTER TABLE biz_trade_group ADD COLUMN discount_minor BIGINT NOT NULL DEFAULT 0;
ALTER TABLE biz_trade_order ADD COLUMN discount_minor BIGINT NOT NULL DEFAULT 0;
