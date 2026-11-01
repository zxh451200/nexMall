-- 店铺档案：平台级表（跨租户查询），店铺所属租户写在 owner_tid，
-- 刻意不用 tenant_id 列名，避免被租户隔离回调自动加条件。
CREATE TABLE biz_shop (
  id BIGINT NOT NULL,
  name VARCHAR(100) NOT NULL,
  handle VARCHAR(63) NOT NULL,
  status VARCHAR(16) NOT NULL,
  owner_tid BIGINT NOT NULL,
  market_code VARCHAR(16) NOT NULL,
  contact_email VARCHAR(100) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_shop_handle ON biz_shop (handle);
CREATE UNIQUE INDEX uk_biz_shop_owner ON biz_shop (owner_tid);
