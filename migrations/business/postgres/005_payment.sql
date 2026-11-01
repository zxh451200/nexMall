-- 支付流水（平台级：钱先到平台，再与商家结算）。
CREATE TABLE biz_pay_txn (
  id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  provider VARCHAR(32) NOT NULL,
  provider_txn_id VARCHAR(64) NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_pay_txn ON biz_pay_txn (provider, provider_txn_id);
CREATE INDEX idx_biz_pay_txn_group ON biz_pay_txn (group_id);
