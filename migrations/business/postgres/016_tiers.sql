-- 会员等级（平台级，按累计实付升级）：档位表 + 会员累计实付 + 父单/子单的等级折扣快照。
CREATE TABLE biz_member_tier (
  id BIGINT NOT NULL,
  code VARCHAR(16) NOT NULL,
  name VARCHAR(64) NOT NULL DEFAULT '',
  min_spend_minor BIGINT NOT NULL DEFAULT 0,
  discount_bp INT NOT NULL DEFAULT 0,
  sort INT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_tier_code ON biz_member_tier (code);

ALTER TABLE biz_member ADD COLUMN spend_minor BIGINT NOT NULL DEFAULT 0;
ALTER TABLE biz_trade_group ADD COLUMN tier_discount_minor BIGINT NOT NULL DEFAULT 0;
ALTER TABLE biz_trade_order ADD COLUMN tier_discount_minor BIGINT NOT NULL DEFAULT 0;
