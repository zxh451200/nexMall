package settlement

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// RuleView 是佣金规则的后台接口表示。
type RuleView struct {
	ID         idgen.ID  `json:"id"`
	CategoryID int64     `json:"categoryId"`
	RateBp     int       `json:"rateBp"`
	FixedMinor int64     `json:"fixedMinor"`
	Currency   string    `json:"currency"`
	Status     string    `json:"status"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
}

// RuleForm 是新建 / 修改佣金规则的请求体。
// categoryId=0 为默认规则；currency 为空串表示该分类下所有币种的兜底规则。
type RuleForm struct {
	CategoryID int64  `json:"categoryId"`
	RateBp     int    `json:"rateBp"`
	FixedMinor int64  `json:"fixedMinor"`
	Currency   string `json:"currency"`
	Status     string `json:"status"`
}

// GenerateForm 是生成结算单的请求体：账期为闭开区间 [periodStart, periodEnd)，
// 两端都是租户本地无时区日期（YYYY-MM-DD）。
type GenerateForm struct {
	PeriodStart string `json:"periodStart" binding:"required"`
	PeriodEnd   string `json:"periodEnd" binding:"required"`
}

// StatusForm 是结算单状态推进的请求体，只接受 confirmed / paid。
type StatusForm struct {
	Status string `json:"status" binding:"required,oneof=confirmed paid"`
}

// SettlementView 是结算单的接口表示；列表接口不带 items，详情接口带。
type SettlementView struct {
	ID              idgen.ID             `json:"id"`
	ShopTID         idgen.ID             `json:"shopTid"`
	PeriodStart     string               `json:"periodStart"`
	PeriodEnd       string               `json:"periodEnd"`
	GrossMinor      int64                `json:"grossMinor"`
	CommissionMinor int64                `json:"commissionMinor"`
	RefundMinor     int64                `json:"refundMinor"`
	NetMinor        int64                `json:"netMinor"`
	OrderCount      int                  `json:"orderCount"`
	Currency        string               `json:"currency"`
	CurrencyExpert  int                  `json:"currencyExpert"`
	Status          string               `json:"status"`
	CreatedAt       time.Time            `json:"createdAt"`
	UpdatedAt       time.Time            `json:"updatedAt"`
	Items           []SettlementItemView `json:"items,omitempty"`
}

// SettlementItemView 是结算明细中一笔订单的接口表示。
type SettlementItemView struct {
	ID              idgen.ID `json:"id"`
	OrderID         idgen.ID `json:"orderId"`
	OrderNo         string   `json:"orderNo"`
	GrossMinor      int64    `json:"grossMinor"`
	CommissionMinor int64    `json:"commissionMinor"`
	RefundedMinor   int64    `json:"refundedMinor"`
	NetMinor        int64    `json:"netMinor"`
}

func ruleView(m *CommissionRule) RuleView {
	return RuleView{
		ID: m.ID, CategoryID: m.CategoryID, RateBp: m.RateBp, FixedMinor: m.FixedMinor,
		Currency: trimCurrency(m.Currency), Status: m.Status,
		CreatedAt: m.CreatedAt, UpdatedAt: m.UpdatedAt,
	}
}

func settlementView(m *Settlement) SettlementView {
	return SettlementView{
		ID: m.ID, ShopTID: m.ShopTID,
		PeriodStart: m.PeriodStart.Format(dateLayout), PeriodEnd: m.PeriodEnd.Format(dateLayout),
		GrossMinor: m.GrossMinor, CommissionMinor: m.CommissionMinor,
		RefundMinor: m.RefundMinor, NetMinor: m.NetMinor, OrderCount: m.OrderCount,
		Currency: trimCurrency(m.Currency), CurrencyExpert: m.CurrencyExpert, Status: m.Status,
		CreatedAt: m.CreatedAt, UpdatedAt: m.UpdatedAt,
	}
}

func itemView(m *SettlementItem) SettlementItemView {
	return SettlementItemView{
		ID: m.ID, OrderID: m.OrderID, OrderNo: m.OrderNo,
		GrossMinor: m.GrossMinor, CommissionMinor: m.CommissionMinor,
		RefundedMinor: m.RefundedMinor, NetMinor: m.NetMinor,
	}
}
