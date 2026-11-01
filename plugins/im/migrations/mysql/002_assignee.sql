-- 坐席认领：记录当前负责人，便于多坐席分单与「我的会话」筛选。
ALTER TABLE plg_im_conversation
  ADD COLUMN assignee_id VARCHAR(64) NOT NULL DEFAULT '',
  ADD COLUMN assignee_name VARCHAR(64) NOT NULL DEFAULT '';
CREATE INDEX idx_plg_im_conv_assignee ON plg_im_conversation (assignee_id, status, last_msg_at);
