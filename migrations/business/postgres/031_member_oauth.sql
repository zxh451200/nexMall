-- 会员第三方快捷登录绑定（商城前台 OAuth：Google / 微信开放平台等）。
-- provider + external_id 全局唯一；一个会员对同一 provider 只有一条绑定。
CREATE TABLE biz_member_oauth (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  provider VARCHAR(20) NOT NULL,
  external_id VARCHAR(128) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_oauth_identity ON biz_member_oauth (provider, external_id);
CREATE INDEX idx_biz_member_oauth_member ON biz_member_oauth (member_id);
