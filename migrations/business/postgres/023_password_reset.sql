-- 密码重置令牌 + 令牌版本：重置成功后旧的 access / refresh 立即失效。
ALTER TABLE biz_member ADD COLUMN token_version INT NOT NULL DEFAULT 0;

CREATE TABLE biz_member_token (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  purpose VARCHAR(16) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at TIMESTAMP(3) NOT NULL,
  used_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_token_hash ON biz_member_token (token_hash);
CREATE INDEX idx_biz_member_token_member ON biz_member_token (member_id, purpose);
