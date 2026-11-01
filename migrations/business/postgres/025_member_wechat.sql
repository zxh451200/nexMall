-- 微信小程序会员绑定：openid 全局唯一，unionid 用于同主体下多端合并（可空）。
CREATE TABLE biz_member_wechat (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  openid VARCHAR(64) NOT NULL,
  unionid VARCHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_wechat_member ON biz_member_wechat (member_id);
CREATE UNIQUE INDEX uk_biz_member_wechat_openid ON biz_member_wechat (openid);
CREATE INDEX idx_biz_member_wechat_union ON biz_member_wechat (unionid);
