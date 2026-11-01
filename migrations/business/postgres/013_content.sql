-- 内容运营（平台级）：Banner、文章（多语言）、法务页版本。
-- 只建表；出厂数据由 content 模块的 SeedOnStartup 幂等补齐。
CREATE TABLE biz_banner (
  id BIGINT NOT NULL,
  market_code VARCHAR(16) NOT NULL DEFAULT '',
  title VARCHAR(120) NOT NULL,
  image VARCHAR(500) NOT NULL DEFAULT '',
  link VARCHAR(500) NOT NULL DEFAULT '',
  sort SMALLINT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  start_at TIMESTAMP(3) NULL,
  end_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE INDEX idx_biz_banner_market ON biz_banner (market_code, status, sort);

CREATE TABLE biz_article (
  id BIGINT NOT NULL,
  slug VARCHAR(120) NOT NULL,
  status VARCHAR(16) NOT NULL,
  published_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_article_slug ON biz_article (slug);
CREATE INDEX idx_biz_article_status ON biz_article (status, published_at);

CREATE TABLE biz_article_lang (
  id BIGINT NOT NULL,
  article_id BIGINT NOT NULL,
  lang VARCHAR(10) NOT NULL,
  title VARCHAR(200) NOT NULL DEFAULT '',
  summary VARCHAR(500) NOT NULL DEFAULT '',
  body_html TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_article_lang ON biz_article_lang (article_id, lang);

CREATE TABLE biz_legal_doc (
  id BIGINT NOT NULL,
  market_code VARCHAR(16) NOT NULL DEFAULT '',
  type VARCHAR(32) NOT NULL,
  lang VARCHAR(10) NOT NULL,
  version VARCHAR(20) NOT NULL,
  html TEXT NOT NULL,
  effective_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_legal ON biz_legal_doc (market_code, type, lang, version);
CREATE INDEX idx_biz_legal_lookup ON biz_legal_doc (type, lang, market_code, effective_at);
