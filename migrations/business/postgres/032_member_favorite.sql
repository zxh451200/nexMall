-- 会员收藏（心愿单）：member + product 唯一；商品卡片按需从商品表实时读取，不存快照。
CREATE TABLE biz_member_favorite (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_favorite ON biz_member_favorite (member_id, product_id);
CREATE INDEX idx_biz_member_favorite_product ON biz_member_favorite (product_id);
