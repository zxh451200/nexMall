package member

import "testing"

// tierFixtures 与 seedTiers 的三档一致，顺序刻意打乱：选档 / 下一档都不应依赖入参顺序。
func tierFixtures() []Tier {
	return []Tier{
		{Code: "GOLD", Name: "Gold", MinSpendMinor: 500000, DiscountBp: 500, Sort: 30, Status: StatusActive},
		{Code: "BRONZE", Name: "Bronze", MinSpendMinor: 0, DiscountBp: 0, Sort: 10, Status: StatusActive},
		{Code: "SILVER", Name: "Silver", MinSpendMinor: 100000, DiscountBp: 200, Sort: 20, Status: StatusActive},
	}
}

// TestPickTier 覆盖档位选择：满足 min_spend<=spend 的最高档，边界值归入新档。
func TestPickTier(t *testing.T) {
	cases := []struct {
		name  string
		tiers []Tier
		spend int64
		want  string // 期望档位 code；空串表示没有命中任何档位
	}{
		{"零消费落在最低档", tierFixtures(), 0, "BRONZE"},
		{"不足银牌门槛", tierFixtures(), 99999, "BRONZE"},
		{"正好银牌门槛", tierFixtures(), 100000, "SILVER"},
		{"差一分到金牌", tierFixtures(), 499999, "SILVER"},
		{"正好金牌门槛", tierFixtures(), 500000, "GOLD"},
		{"远超金牌门槛", tierFixtures(), 999999999, "GOLD"},
		{"没有档位表", nil, 1000, ""},
		{"低于最低档门槛", []Tier{{Code: "VIP", MinSpendMinor: 100, Sort: 10}}, 99, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := pickTier(tc.tiers, tc.spend)
			if tc.want == "" {
				if got != nil {
					t.Fatalf("pickTier = %q, want 无档位", got.Code)
				}
				return
			}
			if got == nil {
				t.Fatalf("pickTier = nil, want %q", tc.want)
			}
			if got.Code != tc.want {
				t.Fatalf("pickTier = %q, want %q", got.Code, tc.want)
			}
		})
	}
}

// TestPickTierSameMinSpend 覆盖同门槛多档：取 sort 更大的一档，与切片顺序无关。
func TestPickTierSameMinSpend(t *testing.T) {
	tiers := []Tier{
		{Code: "VIP-A", MinSpendMinor: 100, Sort: 10},
		{Code: "VIP-B", MinSpendMinor: 100, Sort: 20},
	}
	for _, order := range [][]Tier{tiers, {tiers[1], tiers[0]}} {
		got := pickTier(order, 100)
		if got == nil || got.Code != "VIP-B" {
			t.Fatalf("pickTier = %+v, want VIP-B", got)
		}
	}
}

// TestNextTier 覆盖下一档：门槛严格高于 spend 的最近一档；最高档之后没有下一档。
func TestNextTier(t *testing.T) {
	cases := []struct {
		name  string
		spend int64
		want  string
		at    int64
	}{
		{"零消费升银牌", 0, "SILVER", 100000},
		{"差一分升银牌", 99999, "SILVER", 100000},
		{"银牌升金牌", 100000, "GOLD", 500000},
		{"金牌后没有下一档", 500000, "", 0},
		{"超过金牌", 800000, "", 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := nextTier(tierFixtures(), tc.spend)
			if tc.want == "" {
				if got != nil {
					t.Fatalf("nextTier = %q, want 无下一档", got.Code)
				}
				return
			}
			if got == nil || got.Code != tc.want || got.MinSpendMinor != tc.at {
				t.Fatalf("nextTier = %+v, want %q@%d", got, tc.want, tc.at)
			}
		})
	}
}

// TestBuildTierView 覆盖接口视图：当前档、累计实付与下一档门槛的组合。
func TestBuildTierView(t *testing.T) {
	cases := []struct {
		name           string
		spend          int64
		code, tierName string
		bp             int
		nextCode       string
		nextAt         int64
	}{
		{"新会员", 0, "BRONZE", "Bronze", 0, "SILVER", 100000},
		{"银牌", 250000, "SILVER", "Silver", 200, "GOLD", 500000},
		{"满银牌门槛", 100000, "SILVER", "Silver", 200, "GOLD", 500000},
		{"金牌无下一档", 500000, "GOLD", "Gold", 500, "", 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			v := buildTierView(tierFixtures(), tc.spend)
			if v.Code != tc.code || v.Name != tc.tierName || v.DiscountBp != tc.bp {
				t.Fatalf("view = %+v, want %s/%s/%dbp", v, tc.code, tc.tierName, tc.bp)
			}
			if v.SpendMinor != tc.spend {
				t.Fatalf("spendMinor = %d, want %d", v.SpendMinor, tc.spend)
			}
			if v.NextCode != tc.nextCode || v.NextAtMinor != tc.nextAt {
				t.Fatalf("next = %s@%d, want %s@%d", v.NextCode, v.NextAtMinor, tc.nextCode, tc.nextAt)
			}
		})
	}
}

// TestBuildTierViewNoTiers 覆盖档位表为空：不 panic，code 为空、折扣为 0、没有下一档。
func TestBuildTierViewNoTiers(t *testing.T) {
	v := buildTierView(nil, 1234)
	if v.Code != "" || v.DiscountBp != 0 || v.NextCode != "" || v.NextAtMinor != 0 || v.SpendMinor != 1234 {
		t.Fatalf("view = %+v, want 空档位", v)
	}
}

// TestAddSpendInTxAgainstDatabase 需要真实 MySQL/PostgreSQL：验证 spend_minor 累加、
// 0 / 负数不写库。默认跳过（不连库）。
func TestAddSpendInTxAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库（biz_member.spend_minor），不连库时不执行")
}
