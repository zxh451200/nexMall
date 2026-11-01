-- 附件登记：上传先落一行，定时任务据此清理 24h 内未被任何消息引用的孤儿文件。
CREATE TABLE plg_im_attachment (
  id BIGINT NOT NULL,
  file_key VARCHAR(128) NOT NULL,
  conv_no VARCHAR(40) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_plg_im_attachment_key (file_key),
  INDEX idx_plg_im_attachment_created (created_at)
);
