-- 邮箱验证状态：注册后发验证邮件，验证通过置真；不阻塞下单，只用于账号安全提示。
ALTER TABLE biz_member ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE;
