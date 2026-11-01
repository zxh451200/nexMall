package customs

import (
	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// HS 编码状态：active 可申报，disabled 停用（历史报关单仍引用原编码）。
const (
	HSStatusActive   = "active"
	HSStatusDisabled = "disabled"
)

// 报关单状态机：draft -> submitted，submitted 是终态。
const (
	DeclDraft     = "draft"
	DeclSubmitted = "submitted"
)

// 报关单类型：本期只做出口报关，表里留 type 以便后续扩展进口 / 转运。
const DeclTypeExport = "export"

// 贸易术语：DDP 卖方承担关税，DDU 买方承担。
const (
	IncotermDDP = "DDP"
	IncotermDDU = "DDU"
)

// HSCode 是平台级 HS 编码表（海关商品编码，4/6/8/10 位数字）。
// 不嵌 TenantModel：编码表全平台共享，商家不能私有。
type HSCode struct {
	database.PlatformModel
	Code          string `gorm:"column:code"`
	ParentCode    string `gorm:"column:parent_code"`
	DescEN        string `gorm:"column:desc_en"`
	DutyDefaultBp int    `gorm:"column:duty_default_bp"`
	Restricted    bool   `gorm:"column:restricted"`
	Status        string `gorm:"column:status"`
}

func (HSCode) TableName() string { return "biz_hs_code" }

// Declaration 是租户级报关单：一张订单最多一条，
// 由唯一索引 uk_biz_decl_order (tenant_id, order_id) 兜底。
type Declaration struct {
	database.TenantModel
	OrderID           idgen.ID `gorm:"column:order_id"`
	DeclarationNo     string   `gorm:"column:declaration_no"`
	Type              string   `gorm:"column:type"`
	Incoterm          string   `gorm:"column:incoterm"`
	SellerVATNo       string   `gorm:"column:seller_vat_no"`
	BuyerTaxID        string   `gorm:"column:buyer_tax_id"`
	ResponsiblePerson string   `gorm:"column:responsible_person"`
	TotalValueMinor   int64    `gorm:"column:total_value_minor"`
	Currency          string   `gorm:"column:currency"`
	CurrencyExpert    int      `gorm:"column:currency_expert"`
	Status            string   `gorm:"column:status"`
}

func (Declaration) TableName() string { return "biz_decl" }

// DeclarationItem 是报关单明细：数量与单价取自订单行快照，金额单位均为分。
type DeclarationItem struct {
	database.TenantModel
	DeclID         idgen.ID `gorm:"column:decl_id"`
	SKUID          idgen.ID `gorm:"column:sku_id"`
	HSCode         string   `gorm:"column:hs_code"`
	OriginCountry  string   `gorm:"column:origin_country"`
	DescEN         string   `gorm:"column:desc_en"`
	Qty            int64    `gorm:"column:qty"`
	UnitWeightG    int      `gorm:"column:unit_weight_g"`
	UnitValueMinor int64    `gorm:"column:unit_value_minor"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
}

func (DeclarationItem) TableName() string { return "biz_decl_item" }
