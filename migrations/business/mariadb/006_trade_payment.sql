-- 交易接入支付插件：父单记录支付单号（payment.* 事件与对账靠它关联）。
ALTER TABLE biz_trade_group ADD COLUMN payment_no VARCHAR(40) NOT NULL DEFAULT '';
CREATE INDEX idx_biz_trade_group_payment ON biz_trade_group (payment_no);
