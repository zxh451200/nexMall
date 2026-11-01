-- 佣金与结算单：佣金规则（平台级，category_id=0 为默认规则）+ 结算单/明细（租户级，按账期幂等）。
-- 账期用 DATE（无时区日期），不用 TIMESTAMP 存账期。
CREATE TABLE biz_commission_rule (
  id BIGINT NOT NULL,
  category_id BIGINT NOT NULL DEFAULT 0,
  rate_bp INT NOT NULL,
  fixed_minor BIGINT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE biz_settlement (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  shop_tid BIGINT NOT NULL DEFAULT 0,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  gross_minor BIGINT NOT NULL DEFAULT 0,
  commission_minor BIGINT NOT NULL DEFAULT 0,
  refund_minor BIGINT NOT NULL DEFAULT 0,
  net_minor BIGINT NOT NULL DEFAULT 0,
  order_count INT NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL DEFAULT '',
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_settlement_period ON biz_settlement (tenant_id, period_start, period_end);

CREATE TABLE biz_settlement_item (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  settlement_id BIGINT NOT NULL,
  order_id BIGINT NOT NULL,
  order_no VARCHAR(32) NOT NULL DEFAULT '',
  gross_minor BIGINT NOT NULL DEFAULT 0,
  commission_minor BIGINT NOT NULL DEFAULT 0,
  refunded_minor BIGINT NOT NULL DEFAULT 0,
  net_minor BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_settlement_item ON biz_settlement_item (settlement_id);
