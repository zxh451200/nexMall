package trade

import (
	"testing"
	"time"
)

const statsDay = "2006-01-02"

// TestBuildStats 覆盖订单统计：状态分布补零、已付款金额口径、今日实付、最近 7 天补零与按日聚合，
// 以及窗口外（早于 7 天）的按日行不进入趋势。
func TestBuildStats(t *testing.T) {
	now := time.Date(2026, 10, 22, 15, 4, 5, 0, time.UTC)
	rows := []orderStatRow{
		// 全历史聚合（Day 为空）：按币种 / 状态分组。
		{Currency: "USD", CurrencyExpert: 2, Status: OrderPending, Count: 1},
		{Currency: "USD", CurrencyExpert: 2, Status: OrderPaid, Count: 2, AmountMinor: 6000},
		{Currency: "USD", CurrencyExpert: 2, Status: OrderShipped, Count: 1, AmountMinor: 1200},
		{Currency: "USD", CurrencyExpert: 2, Status: OrderCancel, Count: 1},
		// 最近 7 天的逐笔已付款订单：同一天多笔要合并。
		{Status: OrderPaid, Day: "2026-10-22", Count: 1, AmountMinor: 1000},
		{Status: OrderShipped, Day: "2026-10-22", Count: 1, AmountMinor: 500},
		{Status: OrderPaid, Day: "2026-10-16", Count: 1, AmountMinor: 300},
		// 窗口外（2026-10-15 及更早）忽略；未付款状态也不进趋势。
		{Status: OrderPaid, Day: "2026-10-15", Count: 1, AmountMinor: 777},
		{Status: OrderPending, Day: "2026-10-22", Count: 1, AmountMinor: 999},
	}
	got := buildStats(rows, now)

	if got.Currency != "USD" || got.CurrencyExpert != 2 || got.MixedCurrency {
		t.Fatalf("currency = %s/%d mixed=%v, want USD/2 mixed=false", got.Currency, got.CurrencyExpert, got.MixedCurrency)
	}
	wantStatus := map[string]int64{
		OrderPending: 1, OrderPaid: 2, OrderShipped: 1,
		OrderDone: 0, OrderRefunded: 0, OrderCancel: 1,
	}
	for status, want := range wantStatus {
		if got.OrdersByStatus[status] != want {
			t.Fatalf("ordersByStatus[%s] = %d, want %d (all=%v)", status, got.OrdersByStatus[status], want, got.OrdersByStatus)
		}
	}
	if got.PaidAmountMinor != 7200 {
		t.Fatalf("paidAmountMinor = %d, want 7200（paid 6000 + shipped 1200，cancelled 不计）", got.PaidAmountMinor)
	}
	if got.TodayPaidMinor != 1500 {
		t.Fatalf("todayPaidMinor = %d, want 1500（同一天两笔合并，未付款不计）", got.TodayPaidMinor)
	}

	if len(got.Last7d) != statsDays {
		t.Fatalf("last7d 长度 = %d, want %d", len(got.Last7d), statsDays)
	}
	// 2026-10-16 .. 2026-10-22 升序，缺的日期补 0。
	wantAmount := []int64{300, 0, 0, 0, 0, 0, 1500}
	wantCount := []int64{1, 0, 0, 0, 0, 0, 2}
	for i, p := range got.Last7d {
		wantDate := time.Date(2026, 10, 16+i, 0, 0, 0, 0, time.UTC).Format(statsDay)
		if p.Date != wantDate {
			t.Fatalf("last7d[%d].date = %s, want %s", i, p.Date, wantDate)
		}
		if p.AmountMinor != wantAmount[i] || p.Count != wantCount[i] {
			t.Fatalf("last7d[%d] = %d/%d, want %d/%d", i, p.AmountMinor, p.Count, wantAmount[i], wantCount[i])
		}
	}
}

// TestBuildStatsMixedCurrency 覆盖跨币种：取出现次数最多的币种，mixedCurrency 置 true。
func TestBuildStatsMixedCurrency(t *testing.T) {
	rows := []orderStatRow{
		{Currency: "USD", CurrencyExpert: 2, Status: OrderPaid, Count: 1, AmountMinor: 1000},
		{Currency: "EUR", CurrencyExpert: 2, Status: OrderPaid, Count: 3, AmountMinor: 3000},
	}
	got := buildStats(rows, time.Date(2026, 10, 22, 0, 0, 0, 0, time.UTC))
	if got.Currency != "EUR" || got.CurrencyExpert != 2 || !got.MixedCurrency {
		t.Fatalf("currency = %s/%d mixed=%v, want EUR/2 mixed=true", got.Currency, got.CurrencyExpert, got.MixedCurrency)
	}
	if got.OrdersByStatus[OrderPaid] != 4 || got.PaidAmountMinor != 4000 {
		t.Fatalf("paid = %d/%d, want 4/4000", got.OrdersByStatus[OrderPaid], got.PaidAmountMinor)
	}
}

// TestBuildStatsEmpty 覆盖没有任何订单：已知状态全为 0、7 天全补 0，币种回落到默认市场币种。
func TestBuildStatsEmpty(t *testing.T) {
	got := buildStats(nil, time.Date(2026, 10, 22, 23, 59, 59, 0, time.UTC))
	if got.Currency != defaultStatsCurrency || got.CurrencyExpert != 2 || got.MixedCurrency {
		t.Fatalf("currency = %s/%d mixed=%v, want %s/2", got.Currency, got.CurrencyExpert, got.MixedCurrency, defaultStatsCurrency)
	}
	for _, status := range knownStatuses {
		if _, ok := got.OrdersByStatus[status]; !ok {
			t.Fatalf("ordersByStatus 缺少状态 %q: %v", status, got.OrdersByStatus)
		}
		if got.OrdersByStatus[status] != 0 {
			t.Fatalf("ordersByStatus[%s] = %d, want 0", status, got.OrdersByStatus[status])
		}
	}
	if got.PaidAmountMinor != 0 || got.TodayPaidMinor != 0 {
		t.Fatalf("paid/today = %d/%d, want 0/0", got.PaidAmountMinor, got.TodayPaidMinor)
	}
	if len(got.Last7d) != statsDays {
		t.Fatalf("last7d 长度 = %d, want %d", len(got.Last7d), statsDays)
	}
	for i, p := range got.Last7d {
		if p.AmountMinor != 0 || p.Count != 0 {
			t.Fatalf("last7d[%d] = %d/%d, want 0/0", i, p.AmountMinor, p.Count)
		}
	}
}

// TestBuildStatsUTCBoundary 覆盖 UTC 日期边界：now 是 23:59:59 时今天仍是当天 0 点起算，
// 23:59 的订单计入今天而不是明天。
func TestBuildStatsUTCBoundary(t *testing.T) {
	now := time.Date(2026, 10, 22, 23, 59, 59, 0, time.UTC)
	rows := []orderStatRow{{Status: OrderPaid, Day: "2026-10-22", Count: 1, AmountMinor: 4200}}
	got := buildStats(rows, now)
	if got.TodayPaidMinor != 4200 {
		t.Fatalf("todayPaidMinor = %d, want 4200", got.TodayPaidMinor)
	}
	if len(got.Last7d) != statsDays || got.Last7d[statsDays-1].Date != "2026-10-22" {
		t.Fatalf("last7d 末尾 = %+v, want 2026-10-22", got.Last7d)
	}
}

// TestOrderStatsAgainstDatabase 需要真实 MySQL/PostgreSQL：验证租户隔离与两段聚合 SQL
// （GROUP BY currency/status + 最近 7 天逐笔）。默认跳过（不连库）。
func TestOrderStatsAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库与租户上下文（订单聚合 / 租户隔离），不连库时不执行")
}
