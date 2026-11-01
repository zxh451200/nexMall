package promo

import (
	"regexp"
	"testing"
)

// 需要真库验证的两条断言（本机没有数据库，TestPointsAgainstDatabase 只 skip，不覆盖）：
// 1. 唯一键 uk_biz_points_ref (member_id, reason, ref_type, ref_id) 生效：同一笔 trade_group
//    重复调用 EarnInTx 时第二次必须返回 0，账户 balance / earned_total 只加一次（冲突视为已发放）。
// 2. biz_points_account 的条件更新在并发下不超扣：余额 100 时两笔各扣 80 的 RedeemInTx
//    只能有一个成功，另一个返回 409 points.insufficient，且 balance 永远不会为负。

func TestEarnPoints(t *testing.T) {
	cases := []struct {
		name      string
		paidMinor int64
		want      int64
	}{
		{"1999 分按 1% 向下取整得 19", 1999, 19},
		{"0 分不得积分", 0, 0},
		{"99 分不足 1 积分", 99, 0},
		{"恰好 100 分得 1 积分", 100, 1},
		{"负数不得积分", -1999, 0},
		{"大额金额不溢出", 1 << 50, 11258999068426},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := EarnPoints(tc.paidMinor); got != tc.want {
				t.Fatalf("EarnPoints(%d) = %d, want %d", tc.paidMinor, got, tc.want)
			}
		})
	}
}

func TestPointsToMinor(t *testing.T) {
	cases := map[int64]int64{
		100:  100, // 1 积分 = 1 minor，100 积分 = 100 minor
		1:    1,
		0:    0,
		-5:   0,
		9999: 9999,
	}
	for points, want := range cases {
		if got := pointsToMinor(points); got != want {
			t.Fatalf("pointsToMinor(%d) = %d, want %d", points, got, want)
		}
	}
}

func TestPointsCouponCodeFormat(t *testing.T) {
	re := regexp.MustCompile(`^PT-[0-9A-F]{8}$`)
	seen := make(map[string]bool, 64)
	for i := 0; i < 64; i++ {
		code, err := pointsCouponCode()
		if err != nil {
			t.Fatalf("pointsCouponCode() error: %v", err)
		}
		if !re.MatchString(code) {
			t.Fatalf("pointsCouponCode() = %q, want /^PT-[0-9A-F]{8}$/", code)
		}
		if seen[code] {
			t.Fatalf("pointsCouponCode() 重复生成 %q", code)
		}
		seen[code] = true
		// 个人券同样走 NormalizeCode 校验，生成后必须已是规整形式。
		if got := NormalizeCode(code); got != code {
			t.Fatalf("NormalizeCode(%q) = %q, want unchanged", code, got)
		}
	}
}

// TestPointsAgainstDatabase 占位：唯一键幂等与条件更新并发行为只能在真库上验证。
func TestPointsAgainstDatabase(t *testing.T) {
	t.Skip("需要真实 MySQL/PostgreSQL：验证 uk_biz_points_ref 幂等与 RedeemInTx 条件更新不超扣")
}
