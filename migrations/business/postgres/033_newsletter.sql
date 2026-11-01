-- 页脚邮件订阅：邮箱唯一；market/locale 记录订阅来源语境，便于分群发送。
CREATE TABLE biz_newsletter_subscriber (
  id BIGINT NOT NULL,
  email VARCHAR(100) NOT NULL,
  market VARCHAR(8) NOT NULL DEFAULT '',
  locale VARCHAR(10) NOT NULL DEFAULT '',
  source VARCHAR(20) NOT NULL DEFAULT 'footer',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_newsletter_email ON biz_newsletter_subscriber (email);
