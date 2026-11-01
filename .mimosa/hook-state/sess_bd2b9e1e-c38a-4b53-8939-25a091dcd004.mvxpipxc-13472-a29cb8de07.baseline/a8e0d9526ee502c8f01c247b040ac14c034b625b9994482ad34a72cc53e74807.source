package settlement

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// 结算单状态机：draft -> confirmed -> paid，不可跳级、不可回退。
const (
	StatusDraft     = "draft"
	StatusConfirmed = "confirmed"
	StatusPaid      = "paid"
)

// 佣金规则状态：只有 active 参与结算。
const (
	RuleActive   = "active"
	RuleDisabled = "disabled"
)

// DefaultCategoryID 是默认规则的商品分类：0 表示对所有分类生效。
const DefaultCategoryID int64 = 0

// CommissionRule 是平台级佣金规则。category_id=0 为默认规则；currency 为空表示该分类下
// 所有币种的兜底规则，非空时只匹配同一币种。
type CommissionRule struct {
	database.PlatformModel
	CategoryID int64  `gorm:"column:category_id"`
	RateBp     int    `gorm:"column:rate_bp"`
	FixedMinor int64  `gorm:"column:fixed_minor"`
	Currency   string `gorm:"column:currency"`
	Status     string `gorm:"column:status"`
}

func (CommissionRule) TableName() string { return "biz_commission_rule" }

// Settlement 是一个账期的结算单（租户级）。uk_biz_settlement_period 保证同租户同账期唯一，
// 重复生成直接复用已有单据。period_start / period_end 是 DATE，按租户本地无时区日期解释。
type Settlement struct {
	database.TenantModel
	ShopTID         idgen.ID  `gorm:"column:shop_tid"`
	PeriodStart     time.Time `gorm:"column:period_start"`
	PeriodEnd       time.Time `gorm:"column:period_end"`
	GrossMinor      int64     `gorm:"column:gross_minor"`
	CommissionMinor int64     `gorm:"column:commission_minor"`
	RefundMinor     int64     `gorm:"column:refund_minor"`
	NetMinor        int64     `gorm:"column:net_minor"`
	OrderCount      int       `gorm:"column:order_count"`
	Currency        string    `gorm:"column:currency"`
	CurrencyExpert  int       `gorm:"column:currency_expert"`
	Status          string    `gorm:"column:status"`
}

func (Settlement) TableName() string { return "biz_settlement" }

// SettlementItem 是结算单里的一笔订单快照（租户级），金额生成后不再随订单变化。
type SettlementItem struct {
	database.TenantModel
	SettlementID    idgen.ID `gorm:"column:settlement_id"`
	OrderID         idgen.ID `gorm:"column:order_id"`
	OrderNo         string   `gorm:"column:order_no"`
	GrossMinor      int64    `gorm:"column:gross_minor"`
	CommissionMinor int64    `gorm:"column:commission_minor"`
	RefundedMinor   int64    `gorm:"column:refunded_minor"`
	NetMinor        int64    `gorm:"column:net_minor"`
}

func (SettlementItem) TableName() string { return "biz_settlement_item" }
