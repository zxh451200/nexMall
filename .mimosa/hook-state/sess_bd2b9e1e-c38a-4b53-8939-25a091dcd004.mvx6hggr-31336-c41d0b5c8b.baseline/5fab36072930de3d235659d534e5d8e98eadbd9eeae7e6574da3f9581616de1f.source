package promo

import (
	"testing"
	"time"
)

// TestWalletState 覆盖卡包状态推导：有效期两端都用「到点即不可用」的开区间口径。
func TestWalletState(t *testing.T) {
	now := time.Date(2026, 10, 24, 12, 0, 0, 0, time.UTC)
	starts := now.Add(-time.Hour)
	ends := now.Add(time.Hour)
	pastEnd := now.Add(-time.Second)
	futureStart := now.Add(time.Second)

	base := func() *Coupon {
		return &Coupon{
			Status: StatusActive, StartsAt: starts, EndsAt: &ends,
			Type: TypeFixed, Value: 1000, PerMember: 1,
		}
	}

	cases := []struct {
		name      string
		nilCoupon bool
		mutate    func(*Coupon)
		claimed   int
		used      int64
		wantState string
		wantAvail int
	}{
		{name: "可用的单份券", mutate: func(*Coupon) {}, claimed: 1, used: 0, wantState: WalletAvailable, wantAvail: 1},
		{name: "领两份用一次还剩一份", mutate: func(*Coupon) {}, claimed: 2, used: 1, wantState: WalletAvailable, wantAvail: 1},
		{name: "全部用完", mutate: func(*Coupon) {}, claimed: 1, used: 1, wantState: WalletUsed, wantAvail: 0},
		{name: "用超了也按用完算", mutate: func(*Coupon) {}, claimed: 1, used: 3, wantState: WalletUsed, wantAvail: 0},
		{name: "已到结束时间", mutate: func(c *Coupon) { c.EndsAt = &pastEnd }, claimed: 1, used: 0, wantState: WalletExpired, wantAvail: 0},
		{name: "未到开始时间", mutate: func(c *Coupon) { c.StartsAt = futureStart }, claimed: 1, used: 0, wantState: WalletNotStarted, wantAvail: 0},
		{name: "券被停用", mutate: func(c *Coupon) { c.Status = StatusDisabled }, claimed: 1, used: 0, wantState: WalletDisabled, wantAvail: 0},
		{name: "没有结束时间", mutate: func(c *Coupon) { c.EndsAt = nil }, claimed: 1, used: 0, wantState: WalletAvailable, wantAvail: 1},
		{name: "券定义已删除", nilCoupon: true, claimed: 1, used: 0, wantState: WalletExpired, wantAvail: 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var c *Coupon
			if !tc.nilCoupon {
				c = base()
				tc.mutate(c)
			}
			state, available := walletState(c, tc.claimed, tc.used, now)
			if state != tc.wantState || available != tc.wantAvail {
				t.Fatalf("walletState() = (%s,%d), want (%s,%d)", state, available, tc.wantState, tc.wantAvail)
			}
		})
	}
}
