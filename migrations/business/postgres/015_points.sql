-- 积分账户与流水（平台级）：一个会员一行账户，流水带 balance_after 快照；交易父单补 member_id 以便下单发积分。
CREATE TABLE biz_points_account (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  balance BIGINT NOT NULL DEFAULT 0,
  earned_total BIGINT NOT NULL DEFAULT 0,
  used_total BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_points_member ON biz_points_account (member_id);

CREATE TABLE biz_points_ledger (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  delta BIGINT NOT NULL,
  reason VARCHAR(32) NOT NULL,
  ref_type VARCHAR(16) NOT NULL,
  ref_id BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_points_ref ON biz_points_ledger (member_id, reason, ref_type, ref_id);
CREATE INDEX idx_biz_points_ledger_member ON biz_points_ledger (member_id, id);

ALTER TABLE biz_trade_group ADD COLUMN member_id BIGINT NOT NULL DEFAULT 0;
