-- 渠道配置包含 PEM 私钥/证书，512 字符不够；扩到 TEXT（加密后仍只存密文）。
ALTER TABLE plg_payment_channel MODIFY COLUMN config_json TEXT NOT NULL;
