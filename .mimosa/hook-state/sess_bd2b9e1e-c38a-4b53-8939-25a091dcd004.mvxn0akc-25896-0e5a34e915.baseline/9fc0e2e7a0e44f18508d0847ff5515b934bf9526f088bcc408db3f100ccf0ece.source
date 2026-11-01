package settlement

import (
	"errors"
	"net/http"
	"testing"
	"time"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
)

// 本文件只测纯函数（账期解析、佣金 half-even 舍入、净额与汇总守恒、规则匹配、状态机），
// 不连数据库。需要真实库的用例（唯一索引幂等、并发生成回读、跨租户 404）见文件末尾的
// TestServiceAgainstDatabase，默认跳过。

func wantBizError(t *testing.T, err error, status int, key string) {
	t.Helper()
	if err == nil {
		t.Fatalf("期望错误 %d %s，实际为 nil", status, key)
	}
	var e *response.Error
	if !errors.As(err, &e) {
		t.Fatalf("期望 *response.Error，实际为 %T: %v", err, err)
	}
	if e.Status != status || e.Key != key {
		t.Fatalf("期望错误 %d %s，实际 %d %s", status, key, e.Status, e.Key)
	}
}

func TestParsePeriod(t *testing.T) {
	cases := []struct {
		name      string
		start     string
		end       string
		wantStart string
		wantEnd   string
		wantDays  int
		wantState int // 0 表示成功
		wantKey   string
	}{
		{name: "正常账期", start: "2026-01-01", end: "2026-02-01",
			wantStart: "2026-01-01", wantEnd: "2026-02-01", wantDays: 31},
		{name: "首尾同日", start: "2026-01-01", end: "2026-01-01",
			wantState: http.StatusBadRequest, wantKey: "settlement.period_invalid"},
		{name: "倒序", start: "2026-02-01", end: "2026-01-01",
			wantState: http.StatusBadRequest, wantKey: "settlement.period_invalid"},
		{name: "恰好 92 天", start: "2026-01-01", end: "2026-04-03",
			wantStart: "2026-01-01", wantEnd: "2026-04-03", wantDays: 92},
		{name: "93 天超限", start: "2026-01-01", end: "2026-04-04",
			wantState: http.StatusBadRequest, wantKey: "settlement.period_too_long"},
		{name: "斜杠格式", start: "2026/01/01", end: "2026/02/01",
			wantState: http.StatusBadRequest, wantKey: "settlement.period_invalid"},
		{name: "带时间", start: "2026-01-01T00:00:00Z", end: "2026-02-01",
			wantState: http.StatusBadRequest, wantKey: "settlement.period_invalid"},
		{name: "空值", start: "", end: "2026-02-01",
			wantState: http.StatusBadRequest, wantKey: "settlement.period_invalid"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			p, err := ParsePeriod(tc.start, tc.end)
			if tc.wantState != 0 {
				wantBizError(t, err, tc.wantState, tc.wantKey)
				return
			}
			if err != nil {
				t.Fatalf("ParsePeriod 意外报错: %v", err)
			}
			if p.StartDate != tc.wantStart || p.EndDate != tc.wantEnd {
				t.Fatalf("日期 = %s..%s, want %s..%s", p.StartDate, p.EndDate, tc.wantStart, tc.wantEnd)
			}
			// 两端都必须是 UTC 零点：区间按 [start 00:00Z, end 00:00Z) 查询。
			if p.Start.Location() != time.UTC || p.End.Location() != time.UTC {
				t.Fatalf("时区必须是 UTC，实际 %v / %v", p.Start.Location(), p.End.Location())
			}
			if p.Start.Hour() != 0 || p.Start.Minute() != 0 || p.Start.Second() != 0 {
				t.Fatalf("start 不是零点: %v", p.Start)
			}
			if got := int(p.End.Sub(p.Start).Hours() / 24); got != tc.wantDays {
				t.Fatalf("跨度 = %d 天, want %d", got, tc.wantDays)
			}
		})
	}
}

func usdRules(rules ...CommissionRule) RuleSet {
	for i := range rules {
		if rules[i].CategoryID == 0 && rules[i].Status == "" {
			rules[i].Status = RuleActive
		}
		if rules[i].Currency == "" && rules[i].CategoryID == 0 {
			rules[i].Currency = "USD"
		}
	}
	return RuleSet(rules)
}

// TestBuildSettlementCommissionHalfEven 验证 commission = MulBp(gross, rate_bp) 走银行家舍入：
// x.5 分向偶数取整，不出现 0.5 一律进位。
func TestBuildSettlementCommissionHalfEven(t *testing.T) {
	rules := usdRules(CommissionRule{RateBp: 5000})
	orders := []SettleOrder{
		{ID: 1, OrderNo: "A1", ShopTID: 7, GrossMinor: 1, Currency: "USD"},
		{ID: 2, OrderNo: "A2", ShopTID: 7, GrossMinor: 3, Currency: "USD"},
		{ID: 3, OrderNo: "A3", ShopTID: 7, GrossMinor: 5, Currency: "USD"},
		{ID: 4, OrderNo: "A4", ShopTID: 7, GrossMinor: 7, Currency: "USD"},
		{ID: 5, OrderNo: "A5", ShopTID: 7, GrossMinor: 9, Currency: "USD"},
		{ID: 6, OrderNo: "A6", ShopTID: 7, GrossMinor: 11, Currency: "USD"},
	}
	want := []int64{0, 2, 2, 4, 4, 6} // 0.5->0, 1.5->2, 2.5->2, 3.5->4, 4.5->4, 5.5->6
	calc := BuildSettlement(orders, rules)
	if len(calc.Lines) != len(want) {
		t.Fatalf("明细条数 = %d, want %d", len(calc.Lines), len(want))
	}
	var sumCommission int64
	for i, line := range calc.Lines {
		if line.CommissionMinor != want[i] {
			t.Errorf("第 %d 单佣金 = %d, want %d（half-even）", i+1, line.CommissionMinor, want[i])
		}
		sumCommission += line.CommissionMinor
	}
	if calc.CommissionMinor != sumCommission {
		t.Fatalf("汇总佣金 = %d, want %d", calc.CommissionMinor, sumCommission)
	}
	if !calc.Conserved() {
		t.Fatal("父子四项总额不一致")
	}
}

// TestBuildSettlementNetAndTotals 验证 net = gross - commission - refunded，
// 以及 sum(items.*) 与结算单汇总四项完全相等。
func TestBuildSettlementNetAndTotals(t *testing.T) {
	rules := usdRules(CommissionRule{RateBp: 500, FixedMinor: 30})
	orders := []SettleOrder{
		{ID: 1, OrderNo: "A1", ShopTID: 7, GrossMinor: 1234, RefundedMinor: 100, Currency: "USD"},
		{ID: 2, OrderNo: "A2", ShopTID: 7, GrossMinor: 3333, RefundedMinor: 0, Currency: "USD"},
	}
	// 1234 * 5% = 61.7 -> 62, +30 = 92; 3333 * 5% = 166.65 -> 167, +30 = 197.
	wantCommission := []int64{92, 197}
	wantNet := []int64{1234 - 92 - 100, 3333 - 197 - 0}
	calc := BuildSettlement(orders, rules)

	var gross, commission, refunded, net int64
	for i, line := range calc.Lines {
		if line.CommissionMinor != wantCommission[i] {
			t.Errorf("第 %d 单佣金 = %d, want %d", i+1, line.CommissionMinor, wantCommission[i])
		}
		if line.NetMinor != wantNet[i] {
			t.Errorf("第 %d 单净额 = %d, want %d", i+1, line.NetMinor, wantNet[i])
		}
		if line.NetMinor != line.GrossMinor-line.CommissionMinor-line.RefundedMinor {
			t.Errorf("第 %d 单净额不满足 gross-commission-refunded", i+1)
		}
		gross += line.GrossMinor
		commission += line.CommissionMinor
		refunded += line.RefundedMinor
		net += line.NetMinor
	}
	if calc.GrossMinor != gross || calc.CommissionMinor != commission ||
		calc.RefundMinor != refunded || calc.NetMinor != net {
		t.Fatalf("汇总与明细不平: header(%d,%d,%d,%d) items(%d,%d,%d,%d)",
			calc.GrossMinor, calc.CommissionMinor, calc.RefundMinor, calc.NetMinor,
			gross, commission, refunded, net)
	}
	if calc.GrossMinor != 4567 || calc.CommissionMinor != 289 || calc.RefundMinor != 100 || calc.NetMinor != 4178 {
		t.Fatalf("四项总额 = (%d,%d,%d,%d), want (4567,289,100,4178)",
			calc.GrossMinor, calc.CommissionMinor, calc.RefundMinor, calc.NetMinor)
	}
	if calc.OrderCount != 2 || len(calc.Lines) != 2 {
		t.Fatalf("order_count = %d, lines = %d, want 2/2", calc.OrderCount, len(calc.Lines))
	}
	if calc.ShopTID != 7 || calc.Currency != "USD" {
		t.Fatalf("shop/currency = %d/%s, want 7/USD", calc.ShopTID, calc.Currency)
	}
	if !calc.Conserved() {
		t.Fatal("Conserved 应为 true")
	}
}

// TestBuildSettlementNegativeNet 验证净额允许为负：退款超过货款与佣金时不夹到 0。
func TestBuildSettlementNegativeNet(t *testing.T) {
	rules := usdRules(CommissionRule{RateBp: 500, FixedMinor: 30})
	calc := BuildSettlement([]SettleOrder{
		{ID: 1, OrderNo: "R1", ShopTID: 7, GrossMinor: 1000, RefundedMinor: 2000, Currency: "USD"},
	}, rules)
	want := int64(1000 - 80 - 2000) // 佣金 1000*5%+30 = 80
	if got := calc.Lines[0].NetMinor; got != want {
		t.Fatalf("净额 = %d, want %d（不夹零）", got, want)
	}
	if calc.NetMinor != want {
		t.Fatalf("汇总净额 = %d, want %d", calc.NetMinor, want)
	}
}

func TestBuildSettlementEmptyAndShops(t *testing.T) {
	empty := BuildSettlement(nil, RuleSet{})
	if empty.OrderCount != 0 || empty.GrossMinor != 0 || empty.CommissionMinor != 0 ||
		empty.RefundMinor != 0 || empty.NetMinor != 0 || empty.ShopTID != 0 || empty.Currency != "" {
		t.Fatalf("空账期应为全零，实际 %+v", empty)
	}
	if !empty.Conserved() {
		t.Fatal("空账期也应守恒")
	}

	sameShop := BuildSettlement([]SettleOrder{
		{ID: 1, ShopTID: 7, GrossMinor: 100, Currency: "USD"},
		{ID: 2, ShopTID: 7, GrossMinor: 200, Currency: "USD"},
	}, RuleSet{})
	if sameShop.ShopTID != 7 {
		t.Fatalf("同店铺 shop_tid = %d, want 7", sameShop.ShopTID)
	}
	mixed := BuildSettlement([]SettleOrder{
		{ID: 1, ShopTID: 7, GrossMinor: 100, Currency: "USD"},
		{ID: 2, ShopTID: 8, GrossMinor: 200, Currency: "USD"},
	}, RuleSet{})
	if mixed.ShopTID != 0 {
		t.Fatalf("跨店铺 shop_tid = %d, want 0", mixed.ShopTID)
	}
}

func TestRuleSetFor(t *testing.T) {
	rules := RuleSet{
		{CategoryID: 0, Currency: "USD", RateBp: 700, Status: RuleActive},
		{CategoryID: 0, Currency: "   ", RateBp: 300, Status: RuleActive},   // PG CHAR(3) 空币种补空格
		{CategoryID: 9, Currency: "USD", RateBp: 9000, Status: RuleActive},  // 非默认分类不参与
		{CategoryID: 0, Currency: "EUR", RateBp: 500, Status: RuleDisabled}, // 停用规则不参与
	}
	if got := rules.For("USD"); got.RateBp != 700 {
		t.Fatalf("USD 规则费率 = %d, want 700", got.RateBp)
	}
	if got := rules.For("EUR"); got.RateBp != 300 {
		t.Fatalf("EUR 应回落到空币种兜底 300，实际 %d", got.RateBp)
	}
	if got := rules.For("JPY"); got.RateBp != 300 || got.FixedMinor != 0 {
		t.Fatalf("JPY 兜底 = %+v, want 300/0", got)
	}
	def := RuleSet{}.For("USD")
	if def.RateBp != DefaultRateBp || def.FixedMinor != 0 {
		t.Fatalf("无规则兜底 = %+v, want %d/0", def, DefaultRateBp)
	}
}

func TestNextStatus(t *testing.T) {
	cases := []struct {
		current string
		next    string
		ok      bool
	}{
		{StatusDraft, StatusConfirmed, true},
		{StatusConfirmed, StatusPaid, true},
		{StatusDraft, StatusPaid, false},     // 跳级
		{StatusPaid, StatusConfirmed, false}, // 回退
		{StatusConfirmed, StatusConfirmed, false},
		{StatusDraft, StatusDraft, false},
		{StatusPaid, StatusPaid, false},
		{StatusDraft, "cancelled", false},
	}
	for _, tc := range cases {
		err := NextStatus(tc.current, tc.next)
		if tc.ok {
			if err != nil {
				t.Errorf("%s -> %s 应允许，实际 %v", tc.current, tc.next, err)
			}
			continue
		}
		wantBizError(t, err, http.StatusConflict, "settlement.status_invalid")
	}
}

func TestValidateRuleForm(t *testing.T) {
	ok := RuleForm{CategoryID: 0, RateBp: 500, FixedMinor: 0, Currency: "usd"}
	if err := ValidateRuleForm(&ok); err != nil {
		t.Fatalf("合法表单报错: %v", err)
	}
	if ok.Currency != "USD" || ok.Status != RuleActive {
		t.Fatalf("规整后 = %+v, want USD/active", ok)
	}

	cases := []struct {
		name   string
		form   RuleForm
		status int
		key    string
	}{
		{"费率为负", RuleForm{RateBp: -1}, http.StatusBadRequest, "settlement.rate_invalid"},
		{"费率超 100%", RuleForm{RateBp: 10001}, http.StatusBadRequest, "settlement.rate_invalid"},
		{"固定费为负", RuleForm{RateBp: 500, FixedMinor: -1}, http.StatusBadRequest, "settlement.fixed_invalid"},
		{"分类为负", RuleForm{CategoryID: -1, RateBp: 500}, http.StatusBadRequest, "settlement.category_invalid"},
		{"币种非法", RuleForm{RateBp: 500, Currency: "US"}, http.StatusBadRequest, "settlement.currency_invalid"},
		{"状态非法", RuleForm{RateBp: 500, Status: "paused"}, http.StatusBadRequest, "settlement.rule_status_invalid"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := tc.form
			wantBizError(t, ValidateRuleForm(&f), tc.status, tc.key)
		})
	}
}

func TestSettleableStatuses(t *testing.T) {
	want := map[string]bool{
		trade.OrderPaid: true, trade.OrderShipped: true,
		trade.OrderDone: true, trade.OrderRefunded: true,
	}
	if len(settleableStatuses) != len(want) {
		t.Fatalf("参与结算的状态数 = %d, want %d", len(settleableStatuses), len(want))
	}
	for _, s := range settleableStatuses {
		if !want[s] {
			t.Fatalf("多余状态 %q", s)
		}
	}
	for _, s := range []string{trade.OrderPending, trade.OrderCancel} {
		for _, got := range settleableStatuses {
			if got == s {
				t.Fatalf("状态 %q 不应参与结算", s)
			}
		}
	}
}

// TestServiceAgainstDatabase 预留连库用例：账期唯一索引幂等、并发生成回读、跨租户 404。
// 本地没有可用数据库连接时跳过；需要时按 config/config.yaml 起库后删除 t.Skip 再跑。
func TestServiceAgainstDatabase(t *testing.T) {
	t.Skip("需要真实 MySQL/MariaDB/PostgreSQL 与租户上下文：验证 uk_biz_settlement_period 幂等、并发回读、跨租户 404；默认跳过")
}
