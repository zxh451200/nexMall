-- 消费者账号与地址簿（平台级，独立于后台 sys_user）；国家画像供前台渲染地址表单。
CREATE TABLE biz_member (
  id BIGINT NOT NULL,
  email VARCHAR(100) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  nickname VARCHAR(64) NOT NULL DEFAULT '',
  phone_e164 VARCHAR(20) NOT NULL DEFAULT '',
  locale VARCHAR(10) NOT NULL DEFAULT 'zh-CN',
  market_code VARCHAR(16) NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_member_email ON biz_member (email);

CREATE TABLE biz_member_address (
  id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  country CHAR(2) NOT NULL,
  region1 VARCHAR(100) NOT NULL DEFAULT '',
  region2 VARCHAR(100) NOT NULL DEFAULT '',
  locality VARCHAR(100) NOT NULL DEFAULT '',
  postal_code VARCHAR(20) NOT NULL DEFAULT '',
  street1 VARCHAR(200) NOT NULL DEFAULT '',
  street2 VARCHAR(200) NOT NULL DEFAULT '',
  free_text VARCHAR(500) NOT NULL DEFAULT '',
  phone_e164 VARCHAR(20) NOT NULL DEFAULT '',
  native_name VARCHAR(100) NOT NULL DEFAULT '',
  lat DECIMAL(10,7) NULL,
  lng DECIMAL(10,7) NULL,
  is_default SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_addr_member ON biz_member_address (member_id);

CREATE TABLE biz_country_profile (
  id BIGINT NOT NULL,
  country CHAR(2) NOT NULL,
  mode VARCHAR(16) NOT NULL,
  postal_pattern VARCHAR(100) NOT NULL DEFAULT '',
  phone_pattern VARCHAR(100) NOT NULL DEFAULT '',
  required_json TEXT,
  tax_scheme VARCHAR(16) NOT NULL DEFAULT '',
  default_locale VARCHAR(10) NOT NULL DEFAULT 'en-US',
  rtl SMALLINT NOT NULL DEFAULT 0,
  cod_allowed SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_country ON biz_country_profile (country);
