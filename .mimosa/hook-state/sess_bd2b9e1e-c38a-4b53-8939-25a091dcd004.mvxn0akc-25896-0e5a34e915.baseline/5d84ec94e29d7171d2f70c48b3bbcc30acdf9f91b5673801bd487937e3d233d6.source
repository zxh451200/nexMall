package promo

import (
	"strings"
	"time"
	"unicode"

	"nextMall--git/internal/pkg/money"
)

// 不可用的机器可读原因；reason 为空表示券可用。
const (
	ReasonNotFound            = "not_found"
	ReasonNotStarted          = "not_started"
	ReasonExpired             = "expired"
	ReasonDisabled            = "disabled"
	ReasonBelowMin            = "below_min"
	ReasonSoldOut             = "sold_out"
	ReasonPerMember           = "per_member"
	ReasonLoginRequired       = "login_required"
	ReasonInvalidType         = "invalid_type"
	percentScale        int64 = 10000
)

// NormalizeCode 把券码统一为大写并去掉所有空白：" welcome 10 " 与 WELCOME10 等价。
func NormalizeCode(code string) string {
	return strings.ToUpper(strings.Map(func(r rune) rune {
		if unicode.IsSpace(r) {
			return -1
		}
		return r
	}, strings.TrimSpace(code)))
}

// Evaluate 是优惠券的纯函数校验：不读库、不读时钟、不消耗次数。
// discount 为可抵扣金额（不超过小计），reason 为空表示可用；不可用时 discount 为 0。
func Evaluate(coupon *Coupon, subtotalMinor int64, now time.Time) (discount int64, reason string) {
	if coupon == nil {
		return 0, ReasonNotFound
	}
	if coupon.Status != StatusActive {
		return 0, ReasonDisabled
	}
	if now.Before(coupon.StartsAt) {
		return 0, ReasonNotStarted
	}
	// ends_at 为开区间：到点即失效。
	if coupon.EndsAt != nil && !now.Before(*coupon.EndsAt) {
		return 0, ReasonExpired
	}
	if coupon.TotalQty > 0 && coupon.UsedQty >= coupon.TotalQty {
		return 0, ReasonSoldOut
	}
	if subtotalMinor < 0 || subtotalMinor < coupon.MinSubtotalMinor {
		return 0, ReasonBelowMin
	}
	switch coupon.Type {
	case TypeFixed:
		discount = coupon.Value
	case TypePercent:
		// MulBp 以 big.Int 做 half-even（银行家舍入），与报价 / 税费的舍入口径一致。
		discount = money.Amount{Minor: subtotalMinor}.MulBp(coupon.Value).Minor
	default:
		return 0, ReasonInvalidType
	}
	if discount < 0 {
		discount = 0
	}
	if discount > subtotalMinor {
		discount = subtotalMinor // 折扣不得超过小计
	}
	return discount, ""
}
