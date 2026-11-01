-- trade payment link: group stores the plugin payment no.
ALTER TABLE biz_trade_group ADD COLUMN payment_no VARCHAR(40) NOT NULL DEFAULT '';
CREATE INDEX idx_biz_trade_group_payment ON biz_trade_group (payment_no);
