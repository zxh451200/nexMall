-- 修正跨引擎类型：Go bool 字段在 PostgreSQL 必须是 BOOLEAN（pgx 拒绝 bool→int2）。
-- 旧列有 DEFAULT 0，直接改类型会失败：先删默认值，改类型，再设 FALSE。
ALTER TABLE biz_member_address ALTER COLUMN is_default DROP DEFAULT;
ALTER TABLE biz_member_address ALTER COLUMN is_default TYPE BOOLEAN USING is_default <> 0;
ALTER TABLE biz_member_address ALTER COLUMN is_default SET DEFAULT FALSE;

ALTER TABLE biz_country_profile ALTER COLUMN rtl DROP DEFAULT;
ALTER TABLE biz_country_profile ALTER COLUMN rtl TYPE BOOLEAN USING rtl <> 0;
ALTER TABLE biz_country_profile ALTER COLUMN rtl SET DEFAULT FALSE;

ALTER TABLE biz_country_profile ALTER COLUMN cod_allowed DROP DEFAULT;
ALTER TABLE biz_country_profile ALTER COLUMN cod_allowed TYPE BOOLEAN USING cod_allowed <> 0;
ALTER TABLE biz_country_profile ALTER COLUMN cod_allowed SET DEFAULT FALSE;

ALTER TABLE biz_refund ALTER COLUMN restocked DROP DEFAULT;
ALTER TABLE biz_refund ALTER COLUMN restocked TYPE BOOLEAN USING restocked <> 0;
ALTER TABLE biz_refund ALTER COLUMN restocked SET DEFAULT FALSE;

ALTER TABLE biz_hs_code ALTER COLUMN restricted DROP DEFAULT;
ALTER TABLE biz_hs_code ALTER COLUMN restricted TYPE BOOLEAN USING restricted <> 0;
ALTER TABLE biz_hs_code ALTER COLUMN restricted SET DEFAULT FALSE;
