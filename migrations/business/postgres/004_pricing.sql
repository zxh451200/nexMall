-- 市场、汇率与价格历史（全部平台级）。
CREATE TABLE biz_market (
  id BIGINT NOT NULL,
  code VARCHAR(16) NOT NULL,
  name VARCHAR(64) NOT NULL,
  base_currency CHAR(3) NOT NULL,
  price_display VARCHAR(16) NOT NULL,
  markup_bp INT NOT NULL DEFAULT 0,
  rounding_step INT NOT NULL DEFAULT 0,
  timezone VARCHAR(64) NOT NULL,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_market_code ON biz_market (code);

CREATE TABLE biz_fx_rate (
  id BIGINT NOT NULL,
  market_code VARCHAR(16) NOT NULL,
  pair VARCHAR(16) NOT NULL,
  rate NUMERIC(18,8) NOT NULL,
  source VARCHAR(32) NOT NULL,
  effective_at TIMESTAMP(3) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_fx_market ON biz_fx_rate (market_code, effective_at);

CREATE TABLE biz_price_history (
  id BIGINT NOT NULL,
  sku_id BIGINT NOT NULL,
  market_code VARCHAR(16) NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  recorded_at TIMESTAMP(3) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_price_history ON biz_price_history (sku_id, market_code, recorded_at);
