-- 税费辖区 / 类目税率 + 交易侧税费与汇率快照（下单锁汇）。
CREATE TABLE biz_tax_jurisdiction (
  id BIGINT NOT NULL,
  country CHAR(2) NOT NULL,
  region VARCHAR(20) NOT NULL DEFAULT '',
  scheme VARCHAR(16) NOT NULL,
  rate_bp INT NOT NULL,
  threshold_minor BIGINT NOT NULL DEFAULT 0,
  reg_no VARCHAR(40) NOT NULL DEFAULT '',
  effective_from TIMESTAMP(3) NOT NULL,
  effective_to TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_tax_jur ON biz_tax_jurisdiction (country, region, scheme);

CREATE TABLE biz_tax_rule (
  id BIGINT NOT NULL,
  jurisdiction_id BIGINT NOT NULL,
  category_id BIGINT NOT NULL DEFAULT 0,
  reduced_bp INT NOT NULL,
  taxable SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_tax_rule_jur ON biz_tax_rule (jurisdiction_id);

ALTER TABLE biz_trade_group ADD COLUMN tax_minor BIGINT NOT NULL DEFAULT 0;
ALTER TABLE biz_trade_order ADD COLUMN tax_minor BIGINT NOT NULL DEFAULT 0;
ALTER TABLE biz_trade_order_item ADD COLUMN tax_minor BIGINT NOT NULL DEFAULT 0;
ALTER TABLE biz_trade_order_item ADD COLUMN fx_rate NUMERIC(18,8) NOT NULL DEFAULT 1;
