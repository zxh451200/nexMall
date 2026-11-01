package promo

import (
	"testing"
	"time"
)

// availCoupon 是一张默认当前可用、无门槛、不限次数的固定额券（10 元）。
func availCoupon(code string, mutate func(*Coupon)) Coupon {
	c := Coupon{
		Code: code, Name: code, Type: TypeFixed, Value: 1000,
		StartsAt: evalNow.Add(-time.Hour), EndsAt: timePtr(evalNow.Add(time.Hour)),
		Status: StatusActive,
	}
	if mutate != nil {
		mutate(&c)
	}
	return c
}

func timePtr(t time.Time) *time.Time { return &t }

func TestAvailableViews(t *testing.T) {
	cases := []struct {
		name     string
		rows     []Coupon
		subtotal int64
		want     []string
	}{
		{
			name:     "门槛不满足的券不出现",
			rows:     []Coupon{availCoupon("FIX10", nil), availCoupon("BIG20", func(c *Coupon) { c.Value, c.MinSubtotalMinor = 2000, 9000 })},
			subtotal: 6000,
			want:     []string{"FIX10"},
		},
		{
			name: "停用未开始过期售罄都不出现",
			rows: []Coupon{
				availCoupon("OK", nil),
				availCoupon("OFF", func(c *Coupon) { c.Status = StatusDisabled }),
				availCoupon("FUTURE", func(c *Coupon) { c.StartsAt = evalNow.Add(time.Hour) }),
				availCoupon("PAST", func(c *Coupon) { c.EndsAt = timePtr(evalNow.Add(-time.Minute)) }),
				availCoupon("SOLD", func(c *Coupon) { c.TotalQty, c.UsedQty = 5, 5 }),
			},
			subtotal: 6000,
			want:     []string{"OK"},
		},
		{
			name:     "减免额大的排前面",
			rows:     []Coupon{availCoupon("FIX10", nil), availCoupon("FIX20", func(c *Coupon) { c.Value = 2000 })},
			subtotal: 6000,
			want:     []string{"FIX20", "FIX10"},
		},
		{
			name:     "减免额相同取门槛高的",
			rows:     []Coupon{availCoupon("LOW", nil), availCoupon("HIGH", func(c *Coupon) { c.MinSubtotalMinor = 5000 })},
			subtotal: 6000,
			want:     []string{"HIGH", "LOW"},
		},
		{
			name:     "百分比券按小计折算后参与排序",
			rows:     []Coupon{availCoupon("PCT10", func(c *Coupon) { c.Type, c.Value = TypePercent, 1000 }), availCoupon("FIX10", nil)},
			subtotal: 6000,
			want:     []string{"FIX10", "PCT10"}, // 6000 的 10% = 600 < 1000
		},
		{
			name:     "小计为 0 时不返回任何券（没有可抵扣的金额）",
			rows:     []Coupon{availCoupon("FREE", func(c *Coupon) { c.Value = 50 }), availCoupon("MIN", func(c *Coupon) { c.MinSubtotalMinor = 1 })},
			subtotal: 0,
			want:     []string{},
		},
		{
			name:     "抵扣不超过小计",
			rows:     []Coupon{availCoupon("BIG", func(c *Coupon) { c.Value = 5000 })},
			subtotal: 1200,
			want:     []string{"BIG"},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := availableViews(tc.rows, tc.subtotal, evalNow)
			codes := make([]string, len(got))
			for i, v := range got {
				codes[i] = v.Code
			}
			if len(codes) != len(tc.want) {
				t.Fatalf("codes = %v, want %v", codes, tc.want)
			}
			for i := range codes {
				if codes[i] != tc.want[i] {
					t.Fatalf("codes = %v, want %v", codes, tc.want)
				}
			}
		})
	}
}

// TestAvailableViewsDiscountCapped 断言对外给出的减免额就是实际可抵扣额（不是券面额）。
func TestAvailableViewsDiscountCapped(t *testing.T) {
	got := availableViews([]Coupon{availCoupon("BIG", func(c *Coupon) { c.Value = 5000 })}, 1200, evalNow)
	if len(got) != 1 {
		t.Fatalf("len = %d, want 1", len(got))
	}
	if got[0].DiscountMinor != 1200 {
		t.Fatalf("discount = %d, want 1200", got[0].DiscountMinor)
	}
	if got[0].Value != 5000 {
		t.Fatalf("value = %d, want 5000（券面额原样返回）", got[0].Value)
	}
}
