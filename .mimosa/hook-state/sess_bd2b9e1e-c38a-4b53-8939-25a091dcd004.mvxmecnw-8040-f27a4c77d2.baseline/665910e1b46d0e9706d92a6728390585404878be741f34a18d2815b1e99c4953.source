package shop

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

const (
	StatusActive    = "active"
	StatusSuspended = "suspended"
	StatusClosed    = "closed"
)

// Shop 对应 biz_shop。这是平台级表：平台运营要跨租户列出所有店铺，
// 所以店铺所属租户写在 owner_tid，刻意不用 tenant_id 列名，
// 否则会被租户隔离回调自动追加条件（见 core/database/model.go 的 tenantScope）。
type Shop struct {
	database.PlatformModel
	Name         string   `gorm:"column:name"`
	Handle       string   `gorm:"column:handle"`
	Status       string   `gorm:"column:status"`
	OwnerTID     idgen.ID `gorm:"column:owner_tid"`
	MarketCode   string   `gorm:"column:market_code"`
	ContactEmail string   `gorm:"column:contact_email"`
}

func (Shop) TableName() string { return "biz_shop" }

// KYC 状态机：draft -> pending -> approved|rejected；rejected 可修改后重新提交。
const (
	KYCDraft    = "draft"
	KYCPending  = "pending"
	KYCApproved = "approved"
	KYCRejected = "rejected"
)

// MerchantKYC 是每个租户唯一的资质档案（主体 / 联系人 / 证明材料 / 打款账户）。
type MerchantKYC struct {
	database.TenantModel
	LegalName         string     `gorm:"column:legal_name"`
	RegistrationNo    string     `gorm:"column:registration_no"`
	Country           string     `gorm:"column:country"`
	BusinessType      string     `gorm:"column:business_type"`
	ContactName       string     `gorm:"column:contact_name"`
	ContactPhone      string     `gorm:"column:contact_phone"`
	ContactEmail      string     `gorm:"column:contact_email"`
	DocType           string     `gorm:"column:doc_type"`
	DocNo             string     `gorm:"column:doc_no"`
	Documents         string     `gorm:"column:documents"`
	PayoutBankName    string     `gorm:"column:payout_bank_name"`
	PayoutAccountName string     `gorm:"column:payout_account_name"`
	PayoutAccountNo   string     `gorm:"column:payout_account_no"`
	Status            string     `gorm:"column:status"`
	ReviewNote        string     `gorm:"column:review_note"`
	SubmittedAt       *time.Time `gorm:"column:submitted_at"`
	ReviewedAt        *time.Time `gorm:"column:reviewed_at"`
}

func (MerchantKYC) TableName() string { return "biz_merchant_kyc" }
