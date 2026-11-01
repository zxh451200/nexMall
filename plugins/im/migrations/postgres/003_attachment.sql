-- 附件登记：上传先落一行，定时任务据此清理 24h 内未被任何消息引用的孤儿文件。
CREATE TABLE plg_im_attachment (
  id BIGINT PRIMARY KEY,
  file_key VARCHAR(128) NOT NULL,
  conv_no VARCHAR(40) NOT NULL,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);
CREATE UNIQUE INDEX uk_plg_im_attachment_key ON plg_im_attachment (file_key);
CREATE INDEX idx_plg_im_attachment_created ON plg_im_attachment (created_at);
