-- 修正跨引擎类型：Go bool 字段在 PostgreSQL 必须是 BOOLEAN（pgx 拒绝 bool→int2）。
-- MySQL/MariaDB 的 TINYINT 本身可映射 bool，这里只做一次显式归一。
ALTER TABLE biz_member_address MODIFY is_default TINYINT NOT NULL DEFAULT 0;
ALTER TABLE biz_country_profile MODIFY rtl TINYINT NOT NULL DEFAULT 0;
ALTER TABLE biz_country_profile MODIFY cod_allowed TINYINT NOT NULL DEFAULT 0;
ALTER TABLE biz_refund MODIFY restocked TINYINT NOT NULL DEFAULT 0;
ALTER TABLE biz_hs_code MODIFY restricted TINYINT NOT NULL DEFAULT 0;
