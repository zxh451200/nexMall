-- 退款记录增加「是否回补库存」标记，便于审计。
ALTER TABLE biz_refund ADD COLUMN restocked SMALLINT NOT NULL DEFAULT 0;
