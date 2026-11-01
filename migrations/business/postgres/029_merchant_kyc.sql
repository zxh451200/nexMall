-- 商户 KYC：一个租户一份资质档案（主体、联系人、证明材料、打款账户）。
-- draft 可编辑；pending 等待平台审核；approved 锁定；rejected 可修改后重新提交。
CREATE TABLE biz_merchant_kyc (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  legal_name VARCHAR(200) NOT NULL DEFAULT '',
  registration_no VARCHAR(64) NOT NULL DEFAULT '',
  country CHAR(2) NOT NULL DEFAULT '',
  business_type VARCHAR(64) NOT NULL DEFAULT '',
  contact_name VARCHAR(64) NOT NULL DEFAULT '',
  contact_phone VARCHAR(32) NOT NULL DEFAULT '',
  contact_email VARCHAR(100) NOT NULL DEFAULT '',
  doc_type VARCHAR(32) NOT NULL DEFAULT '',
  doc_no VARCHAR(64) NOT NULL DEFAULT '',
  documents TEXT NOT NULL,
  payout_bank_name VARCHAR(100) NOT NULL DEFAULT '',
  payout_account_name VARCHAR(100) NOT NULL DEFAULT '',
  payout_account_no VARCHAR(64) NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL,
  review_note VARCHAR(255) NOT NULL DEFAULT '',
  submitted_at TIMESTAMP(3) NULL,
  reviewed_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_merchant_kyc_tenant ON biz_merchant_kyc (tenant_id);
CREATE INDEX idx_biz_merchant_kyc_status ON biz_merchant_kyc (status, submitted_at);
