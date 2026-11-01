package promo

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// 券类型：fixed 为固定减免（minor units），percent 为百分比（基点，10000 = 100%）。
const (
	TypeFixed   = "fixed"
	TypePercent = "percent"
)

// 券状态：active 可用，disabled 停用。
const (
	StatusActive   = "active"
	StatusDisabled = "disabled"
)

// Coupon 是优惠券定义（平台级）：同一张券可被多笔结算复用，次数由 total_qty / used_qty 控制。
type Coupon struct {
	database.PlatformModel
	Code             string     `gorm:"column:code"`
	Name             string     `gorm:"column:name"`
	Type             string     `gorm:"column:type"`
	Value            int64      `gorm:"column:value"`
	MinSubtotalMinor int64      `gorm:"column:min_subtotal_minor"`
	StartsAt         time.Time  `gorm:"column:starts_at"`
	EndsAt           *time.Time `gorm:"column:ends_at"`
	TotalQty         int64      `gorm:"column:total_qty"`
	UsedQty          int64      `gorm:"column:used_qty"`
	PerMember        int        `gorm:"column:per_member"`
	Status           string     `gorm:"column:status"`
}

func (Coupon) TableName() string { return "biz_coupon" }

// CouponUse 是一次券核销记录（平台级）：group_id 指向结算父单，code 与 amount 为核销时快照。
type CouponUse struct {
	database.PlatformModel
	CouponID    idgen.ID `gorm:"column:coupon_id"`
	Code        string   `gorm:"column:code"`
	GroupID     idgen.ID `gorm:"column:group_id"`
	MemberID    idgen.ID `gorm:"column:member_id"`
	AmountMinor int64    `gorm:"column:amount_minor"`
}

func (CouponUse) TableName() string { return "biz_coupon_use" }

// MemberCoupon 是会员卡包里的领取记录（平台级）：qty 为领取份数，
// 核销次数不在这里累加，始终以 biz_coupon_use 中该会员的核销记录为准。
type MemberCoupon struct {
	database.PlatformModel
	MemberID idgen.ID `gorm:"column:member_id"`
	CouponID idgen.ID `gorm:"column:coupon_id"`
	Code     string   `gorm:"column:code"`
	Qty      int      `gorm:"column:qty"`
}

func (MemberCoupon) TableName() string { return "biz_member_coupon" }
