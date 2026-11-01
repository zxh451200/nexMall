package trade

import "testing"

func TestSplitDiscount(t *testing.T) {
	cases := []struct {
		name     string
		discount int64
		weights  []int64
		want     []int64
	}{
		{"三等分余数补第一单", 100, []int64{1, 1, 1}, []int64{34, 33, 33}},
		{"按小计比例分摊", 100, []int64{1, 2}, []int64{34, 66}},
		{"单一店铺全额分摊", 999, []int64{1234}, []int64{999}},
		{"折扣为一", 1, []int64{1, 1, 1}, []int64{1, 0, 0}},
		{"零折扣", 0, []int64{1, 2}, []int64{0, 0}},
		{"无店铺", 100, nil, []int64{}},
		{"权重全零", 100, []int64{0, 0}, []int64{0, 0}},
		{"大额不溢出", 1000000000000, []int64{1000000000000, 1000000000000}, []int64{500000000000, 500000000000}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := splitDiscount(tc.discount, tc.weights)
			if len(got) != len(tc.want) {
				t.Fatalf("len = %d, want %d", len(got), len(tc.want))
			}
			for i := range got {
				if got[i] != tc.want[i] {
					t.Fatalf("alloc[%d] = %d, want %d (all=%v)", i, got[i], tc.want[i], got)
				}
			}
		})
	}
}

// TestSplitDiscountSumsToTotal 保证子单折扣之和恰好等于父单折扣：父子总额一致。
func TestSplitDiscountSumsToTotal(t *testing.T) {
	weights := []int64{1, 2, 3, 7, 11}
	for _, discount := range []int64{0, 1, 2, 5, 99, 1000, 123456789} {
		got := splitDiscount(discount, weights)
		var sum int64
		for _, v := range got {
			if v < 0 {
				t.Fatalf("discount=%d: negative allocation %v", discount, got)
			}
			sum += v
		}
		if sum != discount {
			t.Fatalf("discount=%d: sum=%d, allocations=%v", discount, sum, got)
		}
	}
}
