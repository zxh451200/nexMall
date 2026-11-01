-- 退货/退款申请（RMA）：会员发起，商家审核；审核通过时复用 biz_refund 与支付渠道退款。
-- open_order_id 仅在申请处于 requested 时等于 order_id，关闭后置 NULL；
-- 唯一索引 (tenant_id, open_order_id) 保证同一订单最多一个待审核申请（NULL 可重复）。
CREATE TABLE biz_return_request (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  order_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  reason VARCHAR(255) NOT NULL DEFAULT '',
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  currency_expert SMALLINT NOT NULL DEFAULT 2,
  status VARCHAR(16) NOT NULL,
  decision_note VARCHAR(255) NOT NULL DEFAULT '',
  refund_id BIGINT NOT NULL DEFAULT 0,
  open_order_id BIGINT NULL,
  decided_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_return_open ON biz_return_request (tenant_id, open_order_id);
CREATE INDEX idx_biz_return_order ON biz_return_request (tenant_id, order_id);
CREATE INDEX idx_biz_return_member ON biz_return_request (member_id, id);
CREATE INDEX idx_biz_return_status ON biz_return_request (tenant_id, status, id);
