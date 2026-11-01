-- 订单退款：每次退款一行；biz_trade_order.refunded_minor 保存累计已退金额。
CREATE TABLE biz_refund (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  order_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  reason VARCHAR(255) NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL,
  idem_key VARCHAR(64) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_refund_idem ON biz_refund (tenant_id, order_id, idem_key);
CREATE INDEX idx_biz_refund_order ON biz_refund (order_id);

ALTER TABLE biz_trade_order ADD COLUMN refunded_minor BIGINT NOT NULL DEFAULT 0;
