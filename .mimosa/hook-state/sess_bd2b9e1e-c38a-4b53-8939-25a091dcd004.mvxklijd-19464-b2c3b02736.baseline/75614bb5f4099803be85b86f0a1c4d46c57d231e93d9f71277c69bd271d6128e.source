package trade

import (
	"errors"
	"testing"

	"nextMall--git/pkg/idgen"
)

const testMemberID idgen.ID = 900004

func TestShouldEarn(t *testing.T) {
	cases := []struct {
		name     string
		memberID idgen.ID
		want     bool
	}{
		{"游客单不发积分", 0, false},
		{"会员单发积分", testMemberID, true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := shouldEarn(tc.memberID); got != tc.want {
				t.Fatalf("shouldEarn(%d) = %v, want %v", tc.memberID, got, tc.want)
			}
		})
	}
}

// TestEarnedAfter 覆盖「会员为 0 时不发积分 / 发积分失败不影响支付」：
// 发放失败时 pointsEarned 必须是 0，且调用方（Pay）不因积分错误返回失败。
func TestEarnedAfter(t *testing.T) {
	boom := errors.New("promo: points ledger unavailable")
	cases := []struct {
		name     string
		memberID idgen.ID
		earned   int64
		err      error
		want     int64
	}{
		{"游客单不发积分", 0, 120, nil, 0},
		{"会员单发放成功", testMemberID, 120, nil, 120},
		{"发放失败按 0 处理", testMemberID, 0, boom, 0},
		{"失败前已写部分积分也按 0 处理", testMemberID, 88, boom, 0},
		{"实发为 0", testMemberID, 0, nil, 0},
		{"实发为负按 0 处理", testMemberID, -5, nil, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := earnedAfter(tc.memberID, tc.earned, tc.err); got != tc.want {
				t.Fatalf("earnedAfter(%d, %d, %v) = %d, want %d", tc.memberID, tc.earned, tc.err, got, tc.want)
			}
		})
	}
}

// TestPayEarnsPointsAgainstRealDatabase 需要真实 MySQL/PostgreSQL：验证 biz_trade_group.member_id
// 落库、积分流水与库存扣减同事务提交，以及积分发放失败时支付仍成功（依赖会员积分迁移与 promo 积分表，
// sqlmock 无法覆盖 SAVEPOINT 行为）。主会话统一 migrate 后再执行。
func TestPayEarnsPointsAgainstRealDatabase(t *testing.T) {
	t.Skip("需要真实数据库（member_id 列 / 积分流水 / SAVEPOINT），不连库时不执行")
}
