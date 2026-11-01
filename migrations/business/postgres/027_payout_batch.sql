-- 打款批次：把已确认的结算单打包成一次人工/银行打款，回执号留痕。
-- 同一租户同一 settlement 只能在一个批次里（唯一键）；取消批次会删除明细，批次头保留审计快照。
CREATE TABLE biz_payout_batch (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  batch_no VARCHAR(40) NOT NULL,
  status VARCHAR(16) NOT NULL,
  total_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  settlement_count INT NOT NULL,
  method VARCHAR(32) NOT NULL DEFAULT '',
  note VARCHAR(255) NOT NULL DEFAULT '',
  receipt_no VARCHAR(100) NOT NULL DEFAULT '',
  paid_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_payout_batch_no ON biz_payout_batch (tenant_id, batch_no);
CREATE INDEX idx_biz_payout_batch_status ON biz_payout_batch (tenant_id, status, id);

CREATE TABLE biz_payout_item (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  batch_id BIGINT NOT NULL,
  settlement_id BIGINT NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_payout_item_settlement ON biz_payout_item (tenant_id, settlement_id);
CREATE INDEX idx_biz_payout_item_batch ON biz_payout_item (batch_id, id);
