package trade

import "testing"

// TestTierDiscountOf 覆盖等级折扣：half-even 舍入（与券 / 税费同一口径）与 [0, 总额] 夹取。
func TestTierDiscountOf(t *testing.T) {
	cases := []struct {
		name  string
		total int64
		bp    int
		want  int64
	}{
		{"无折扣档位（游客总额不变）", 3998, 0, 0},
		{"2% 舍入进位", 1999, 200, 40},   // 39.98 -> 40
		{"2% 正好半分且整数为偶", 25, 200, 0}, // 0.5 -> 0（half-even）
		{"2% 正好半分且整数为奇", 75, 200, 2}, // 1.5 -> 2（half-even）
		{"5% 大额", 100000, 500, 5000},
		{"负基点按无折扣处理", 1000, -200, 0},
		{"折扣超过总额时夹到总额", 100, 20000, 100},
		{"零金额", 0, 500, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := tierDiscountOf(tc.total, tc.bp); got != tc.want {
				t.Fatalf("tierDiscountOf(%d,%d) = %d, want %d", tc.total, tc.bp, got, tc.want)
			}
		})
	}
}

// TestCheckoutTotal 覆盖父单总额公式：报价总额 - 等级折扣 - 券折扣，下限 0；
// 会员为 0 或档位折扣为 0 时必须与不接等级前一致。
func TestCheckoutTotal(t *testing.T) {
	cases := []struct {
		name   string
		total  int64
		tier   int64
		coupon int64
		want   int64
	}{
		{"匿名无券", 3998, 0, 0, 3998},
		{"匿名有券", 3998, 0, 1000, 2998},
		{"会员 0 折扣与匿名一致", 3998, 0, 1000, 2998},
		{"只有等级折扣", 3998, 200, 0, 3798},
		{"等级折扣加券", 3998, 200, 1000, 2798},
		{"两张折扣刚好抵完", 1000, 200, 800, 0},
		{"折扣超过总额时下限为 0", 1000, 400, 900, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := checkoutTotal(tc.total, tc.tier, tc.coupon); got != tc.want {
				t.Fatalf("checkoutTotal(%d,%d,%d) = %d, want %d", tc.total, tc.tier, tc.coupon, got, tc.want)
			}
		})
	}
}

// TestAllocateShopDiscounts 覆盖按店铺小计分摊：两份折扣各自守恒（子单之和 = 父单），
// 且各子单「小计+税-券-等级折扣」之和等于父单应付总额。
func TestAllocateShopDiscounts(t *testing.T) {
	cases := []struct {
		name      string
		subtotals []int64 // 同时当作每家店的「小计+税」
		tier      int64
		coupon    int64
	}{
		{"单店全额", []int64{3998}, 200, 1000},
		{"两店按比例", []int64{1000, 2998}, 200, 1000},
		{"三店余数补第一单", []int64{1, 1, 1}, 1, 1},
		{"零折扣", []int64{1000, 2000}, 0, 0},
		{"大额不溢出", []int64{1000000000000, 1000000000000}, 100000000000, 50000000000},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var total int64
			for _, s := range tc.subtotals {
				total += s
			}
			if tc.tier+tc.coupon > total {
				t.Fatalf("用例不合法：折扣之和 %d 超过总额 %d", tc.tier+tc.coupon, total)
			}
			tier, coupon := allocateShopDiscounts(tc.tier, tc.coupon, tc.subtotals)
			if len(tier) != len(tc.subtotals) || len(coupon) != len(tc.subtotals) {
				t.Fatalf("分摊长度 = %d/%d, want %d", len(tier), len(coupon), len(tc.subtotals))
			}
			var tierSum, couponSum, netSum int64
			for i := range tc.subtotals {
				if tier[i] < 0 || coupon[i] < 0 {
					t.Fatalf("出现负分摊 tier=%v coupon=%v", tier, coupon)
				}
				tierSum += tier[i]
				couponSum += coupon[i]
				netSum += tc.subtotals[i] - tier[i] - coupon[i]
			}
			if tierSum != tc.tier {
				t.Fatalf("等级折扣分摊之和 = %d, want %d (%v)", tierSum, tc.tier, tier)
			}
			if couponSum != tc.coupon {
				t.Fatalf("券折扣分摊之和 = %d, want %d (%v)", couponSum, tc.coupon, coupon)
			}
			if want := checkoutTotal(total, tc.tier, tc.coupon); netSum != want {
				t.Fatalf("子单净额之和 = %d, want %d（父子总额不一致）", netSum, want)
			}
		})
	}
}

// TestCheckoutTierDiscountAgainstDatabase 需要真实 MySQL/PostgreSQL：验证会员结算写入
// biz_trade_group / biz_trade_order 的 tier_discount_minor、子单之和等于父单，
// 以及支付后 biz_member.spend_minor 累加（重放不重复累计）。默认跳过（不连库）。
func TestCheckoutTierDiscountAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库（等级档位 / tier_discount_minor / spend_minor 累加），不连库时不执行")
}
