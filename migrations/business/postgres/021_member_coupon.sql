-- 会员卡包：领取记录（平台级）。qty 是领取份数，核销次数以 biz_coupon_use 为准。
CREATE TABLE biz_member_coupon (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  coupon_id BIGINT NOT NULL,
  code VARCHAR(32) NOT NULL,
  qty SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_coupon ON biz_member_coupon (member_id, coupon_id);
