package trade

import (
	"context"
	"time"

	"nextMall--git/internal/pkg/money"
)

const (
	// dayLayout 是统计接口里「一天」的文本形式（UTC 日期）。
	dayLayout = "2006-01-02"
	// statsDays 是最近趋势窗口的天数（含今天）。
	statsDays = 7
	// defaultStatsCurrency 是没有历史订单时兜底展示的币种（与默认市场 US 一致）。
	defaultStatsCurrency = "USD"
)

// paidStatuses 是计入「已付款金额」的订单状态：已付款后即使再发货 / 完成 / 全额退款，金额仍算实付。
// 结算、支付事务与统计接口都用这一份口径。
var paidStatuses = []string{OrderPaid, OrderShipped, OrderDone, OrderRefunded}

// knownStatuses 是统计接口里 ordersByStatus 固定输出的状态键：没有订单的状态返回 0，
// 避免前端把「缺失」和「0 笔」混为一谈。
var knownStatuses = []string{OrderPending, OrderPaid, OrderShipped, OrderDone, OrderRefunded, OrderCancel}

func isPaidStatus(status string) bool {
	for _, s := range paidStatuses {
		if s == status {
			return true
		}
	}
	return false
}

// orderStatRow 是订单统计的一行中间结果：
// Day 为空表示「不限日期」的全历史聚合（按币种 / 状态分组），
// Day 非空表示最近 7 天内的一笔已付款订单（Count=1，AmountMinor=该单 total_minor）。
type orderStatRow struct {
	Currency       string
	CurrencyExpert int
	Status         string
	Day            string
	Count          int64
	AmountMinor    int64
}

// utcDay 取 t 所在 UTC 日期的零点。
func utcDay(t time.Time) time.Time {
	u := t.UTC()
	return time.Date(u.Year(), u.Month(), u.Day(), 0, 0, 0, 0, time.UTC)
}

// buildStats 把聚合行折成订单统计（纯函数，不碰数据库）：
//   - 全历史行（Day 为空）汇总 ordersByStatus 与 paidAmountMinor，并统计币种分布；
//   - 按日行（Day 非空）只用于最近 7 天趋势与今日实付，窗口外的行忽略；
//   - last7d 固定 7 天、按日期升序、缺的日期补 0；
//   - 币种取出现次数最多的那个（并列时取字典序小的），跨币种时 mixedCurrency=true。
func buildStats(rows []orderStatRow, now time.Time) OrderStatsView {
	out := OrderStatsView{
		OrdersByStatus: make(map[string]int64, len(knownStatuses)),
		Last7d:         make([]DailyStatView, 0, statsDays),
	}
	for _, s := range knownStatuses {
		out.OrdersByStatus[s] = 0
	}

	type currencyAgg struct {
		count  int64
		expert int
	}
	currencies := make(map[string]*currencyAgg, 2)
	paidByDay := make(map[string]*DailyStatView, statsDays)

	for _, r := range rows {
		if r.Day == "" {
			out.OrdersByStatus[r.Status] += r.Count
			if isPaidStatus(r.Status) {
				out.PaidAmountMinor += r.AmountMinor
			}
			if r.Currency == "" {
				continue
			}
			c := currencies[r.Currency]
			if c == nil {
				c = &currencyAgg{}
				currencies[r.Currency] = c
			}
			c.count += r.Count
			if c.expert == 0 {
				c.expert = r.CurrencyExpert
			}
			continue
		}
		if !isPaidStatus(r.Status) {
			continue
		}
		d := paidByDay[r.Day]
		if d == nil {
			d = &DailyStatView{Date: r.Day}
			paidByDay[r.Day] = d
		}
		d.Count += r.Count
		d.AmountMinor += r.AmountMinor
	}

	out.Currency = defaultStatsCurrency
	best := ""
	for code, c := range currencies {
		if best == "" || c.count > currencies[best].count ||
			(c.count == currencies[best].count && code < best) {
			best = code
		}
	}
	if best != "" {
		out.Currency = best
		out.CurrencyExpert = currencies[best].expert
	}
	if out.CurrencyExpert == 0 {
		out.CurrencyExpert = money.Exponent(out.Currency)
	}
	out.MixedCurrency = len(currencies) > 1

	start := utcDay(now).AddDate(0, 0, -(statsDays - 1))
	today := utcDay(now).Format(dayLayout)
	for i := 0; i < statsDays; i++ {
		day := start.AddDate(0, 0, i).Format(dayLayout)
		v := DailyStatView{Date: day}
		if d := paidByDay[day]; d != nil {
			v.AmountMinor, v.Count = d.AmountMinor, d.Count
		}
		out.Last7d = append(out.Last7d, v)
		if day == today {
			out.TodayPaidMinor = v.AmountMinor
		}
	}
	return out
}

// OrderStats 汇总本租户的订单统计（租户隔离由 GORM 回调自动追加，只统计当前租户）。
func (s *Service) OrderStats(ctx context.Context, now time.Time) (*OrderStatsView, error) {
	rows, err := s.statRows(ctx, now)
	if err != nil {
		return nil, err
	}
	v := buildStats(rows, now)
	return &v, nil
}

// statRows 取两段聚合：全历史按币种 / 状态分组，最近 7 天取已付款订单的逐笔记录（用于按 UTC 日聚合）。
// 不取全部历史订单行，避免大店把内存和慢查询拖垮。
func (s *Service) statRows(ctx context.Context, now time.Time) ([]orderStatRow, error) {
	db := s.db.WithContext(ctx)

	var all []orderStatRow
	if err := db.Model(&Order{}).
		Select("currency, currency_expert, status, COUNT(*) AS count, COALESCE(SUM(total_minor), 0) AS amount_minor").
		Group("currency, currency_expert, status").
		Scan(&all).Error; err != nil {
		return nil, err
	}

	start := utcDay(now).AddDate(0, 0, -(statsDays - 1))
	var recent []Order
	if err := db.Select("created_at, total_minor, status").
		Where("status IN ? AND created_at >= ?", paidStatuses, start).
		Find(&recent).Error; err != nil {
		return nil, err
	}
	rows := all
	for i := range recent {
		rows = append(rows, orderStatRow{
			Status:      recent[i].Status,
			Day:         recent[i].CreatedAt.UTC().Format(dayLayout),
			Count:       1,
			AmountMinor: recent[i].TotalMinor,
		})
	}
	return rows, nil
}
