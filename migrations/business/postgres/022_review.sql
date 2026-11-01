-- 商品评价（平台级）：只允许已购买会员创建，一个订单里的同一商品只能评一次。
CREATE TABLE biz_review (
  id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  shop_tid BIGINT NOT NULL,
  sku_id BIGINT NOT NULL DEFAULT 0,
  member_id BIGINT NOT NULL DEFAULT 0,
  order_id BIGINT NOT NULL,
  rating SMALLINT NOT NULL,
  content VARCHAR(1000) NOT NULL DEFAULT '',
  author_name VARCHAR(100) NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL DEFAULT 'published',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_review_order_product ON biz_review (order_id, product_id);
CREATE INDEX idx_biz_review_product ON biz_review (product_id, status, id);
