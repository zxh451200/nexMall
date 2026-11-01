package promo

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// CouponView 是优惠券的后台接口表示。
type CouponView struct {
	ID               idgen.ID   `json:"id"`
	Code             string     `json:"code"`
	Name             string     `json:"name"`
	Type             string     `json:"type"`
	Value            int64      `json:"value"`
	MinSubtotalMinor int64      `json:"minSubtotalMinor"`
	StartsAt         time.Time  `json:"startsAt"`
	EndsAt           *time.Time `json:"endsAt"`
	TotalQty         int64      `json:"totalQty"`
	UsedQty          int64      `json:"usedQty"`
	PerMember        int        `json:"perMember"`
	Status           string     `json:"status"`
	CreatedAt        time.Time  `json:"createdAt"`
	UpdatedAt        time.Time  `json:"updatedAt"`
}

// CouponForm 是新建 / 修改优惠券的请求体。
// value：fixed 为 minor units，percent 为基点（500 = 5%）。
// startsAt 缺省时新建取当前时间、修改保持原值；endsAt 缺省或空串表示不设结束时间。
type CouponForm struct {
	Code             string  `json:"code" binding:"required,max=32"`
	Name             string  `json:"name" binding:"max=100"`
	Type             string  `json:"type" binding:"required,oneof=fixed percent"`
	Value            int64   `json:"value"`
	MinSubtotalMinor int64   `json:"minSubtotalMinor" binding:"gte=0"`
	StartsAt         *string `json:"startsAt"`
	EndsAt           *string `json:"endsAt"`
	TotalQty         int64   `json:"totalQty" binding:"gte=0"`
	PerMember        int     `json:"perMember" binding:"gte=0"`
	Status           string  `json:"status" binding:"omitempty,oneof=active disabled"`
}

// CheckForm 是公开券码校验请求：只读，不落库、不消耗次数。
type CheckForm struct {
	Code          string `json:"code" binding:"required,max=32"`
	SubtotalMinor int64  `json:"subtotalMinor" binding:"gte=0"`
}

// EvalResult 是券码校验结果，字段名与公开接口契约一致。
// Coupon 仅内部使用（下单时取 id / code），不对外输出。
type EvalResult struct {
	Coupon        *Coupon `json:"-"`
	Valid         bool    `json:"valid"`
	DiscountMinor int64   `json:"discountMinor"`
	Reason        string  `json:"reason"`
}

// PublicCouponView 是前台展示「券后价」用的最小券信息：只给券码、名称、门槛与
// 在给定小计下的减免额；库存、每人限领等运营字段不上屏。
type PublicCouponView struct {
	Code             string `json:"code"`
	Name             string `json:"name"`
	Type             string `json:"type"`
	Value            int64  `json:"value"`
	MinSubtotalMinor int64  `json:"minSubtotalMinor"`
	DiscountMinor    int64  `json:"discountMinor"`
}

func couponView(c *Coupon) CouponView {
	return CouponView{
		ID: c.ID, Code: c.Code, Name: c.Name, Type: c.Type, Value: c.Value,
		MinSubtotalMinor: c.MinSubtotalMinor, StartsAt: c.StartsAt, EndsAt: c.EndsAt,
		TotalQty: c.TotalQty, UsedQty: c.UsedQty, PerMember: c.PerMember, Status: c.Status,
		CreatedAt: c.CreatedAt, UpdatedAt: c.UpdatedAt,
	}
}
