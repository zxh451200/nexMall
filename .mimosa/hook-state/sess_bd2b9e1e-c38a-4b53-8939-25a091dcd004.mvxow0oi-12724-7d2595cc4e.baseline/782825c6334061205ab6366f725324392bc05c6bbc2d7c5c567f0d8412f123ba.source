package promo

import (
	"testing"
	"time"
)

var evalNow = time.Date(2025, 6, 1, 12, 0, 0, 0, time.UTC)

// baseCoupon 是一张当前可用、无门槛、不限次数的固定额券。
func baseCoupon() *Coupon {
	starts := evalNow.Add(-time.Hour)
	ends := evalNow.Add(time.Hour)
	return &Coupon{
		Code: "TEST", Name: "test", Type: TypeFixed, Value: 1000,
		StartsAt: starts, EndsAt: &ends, TotalQty: 0, UsedQty: 0,
		PerMember: 1, Status: StatusActive,
	}
}

func TestEvaluate(t *testing.T) {
	cases := []struct {
		name       string
		mutate     func(*Coupon)
		subtotal   int64
		at         time.Time
		wantAmount int64
		wantReason string
	}{
		{
			name: "固定额正常抵扣", subtotal: 3998, at: evalNow,
			wantAmount: 1000,
		},
		{
			name: "固定额不超过小计", mutate: func(c *Coupon) { c.Value = 5000 },
			subtotal: 3998, at: evalNow, wantAmount: 3998,
		},
		{
			name: "百分比 5% 正常抵扣并 half-even 进位", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 500 },
			subtotal: 3998, at: evalNow, wantAmount: 200, // 199.9 -> 200
		},
		{
			name: "half-even 2.5 舍向偶数", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 250 },
			subtotal: 100, at: evalNow, wantAmount: 2,
		},
		{
			name: "half-even 7.5 进到偶数", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 250 },
			subtotal: 300, at: evalNow, wantAmount: 8,
		},
		{
			name: "half-even 0.5 舍向偶数", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 50 },
			subtotal: 100, at: evalNow, wantAmount: 0,
		},
		{
			name: "half-even 1.5 进到偶数", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 150 },
			subtotal: 100, at: evalNow, wantAmount: 2,
		},
		{
			name: "百分比 100% 等于小计", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 10000 },
			subtotal: 3998, at: evalNow, wantAmount: 3998,
		},
		{
			name: "百分比折扣不超过小计", mutate: func(c *Coupon) { c.Type, c.Value = TypePercent, 10000 },
			subtotal: 1, at: evalNow, wantAmount: 1,
		},
		{
			name: "未到开始时间", mutate: func(c *Coupon) { c.StartsAt = evalNow.Add(time.Minute) },
			subtotal: 3998, at: evalNow, wantReason: ReasonNotStarted,
		},
		{
			name: "已到结束时间", mutate: func(c *Coupon) { c.EndsAt = &evalNow },
			subtotal: 3998, at: evalNow, wantReason: ReasonExpired,
		},
		{
			name: "停用", mutate: func(c *Coupon) { c.Status = StatusDisabled },
			subtotal: 3998, at: evalNow, wantReason: ReasonDisabled,
		},
		{
			name: "未达门槛", mutate: func(c *Coupon) { c.MinSubtotalMinor = 4000 },
			subtotal: 3998, at: evalNow, wantReason: ReasonBelowMin,
		},
		{
			name: "次数用尽", mutate: func(c *Coupon) { c.TotalQty, c.UsedQty = 10, 10 },
			subtotal: 3998, at: evalNow, wantReason: ReasonSoldOut,
		},
		{
			name: "不限次数", mutate: func(c *Coupon) { c.TotalQty, c.UsedQty = 0, 999 },
			subtotal: 3998, at: evalNow, wantAmount: 1000,
		},
		{
			name: "未知券类型", mutate: func(c *Coupon) { c.Type = "bogus" },
			subtotal: 3998, at: evalNow, wantReason: ReasonInvalidType,
		},
		{
			name: "负数小计", subtotal: -1, at: evalNow,
			wantReason: ReasonBelowMin,
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			c := baseCoupon()
			if tc.mutate != nil {
				tc.mutate(c)
			}
			got, reason := Evaluate(c, tc.subtotal, tc.at)
			if got != tc.wantAmount || reason != tc.wantReason {
				t.Fatalf("Evaluate() = (%d, %q), want (%d, %q)", got, reason, tc.wantAmount, tc.wantReason)
			}
		})
	}
}

func TestEvaluateNilCoupon(t *testing.T) {
	got, reason := Evaluate(nil, 3998, evalNow)
	if got != 0 || reason != ReasonNotFound {
		t.Fatalf("Evaluate(nil) = (%d, %q), want (0, %q)", got, reason, ReasonNotFound)
	}
}

// TestEvaluateNeverExceedsSubtotal 固定额 / 百分比都不能把折扣打到小计之外。
func TestEvaluateNeverExceedsSubtotal(t *testing.T) {
	for _, subtotal := range []int64{0, 1, 99, 3998, 1 << 40} {
		for _, typ := range []string{TypeFixed, TypePercent} {
			c := baseCoupon()
			c.Type = typ
			c.Value = maxFixedValue
			if typ == TypePercent {
				c.Value = percentScale
			}
			got, reason := Evaluate(c, subtotal, evalNow)
			if reason != "" {
				t.Fatalf("type=%s subtotal=%d reason=%q", typ, subtotal, reason)
			}
			if got < 0 || got > subtotal {
				t.Fatalf("type=%s subtotal=%d discount=%d out of range", typ, subtotal, got)
			}
		}
	}
}

func TestNormalizeCode(t *testing.T) {
	cases := map[string]string{
		" welcome 10 ": "WELCOME10",
		"a b\tc":       "ABC",
		"SAVE5":        "SAVE5",
		"":             "",
		"  ":           "",
	}
	for in, want := range cases {
		if got := NormalizeCode(in); got != want {
			t.Fatalf("NormalizeCode(%q) = %q, want %q", in, got, want)
		}
	}
}
