package settlement

import (
	"strings"
	"time"

	"nextMall--git/core/response"
	"nextMall--git/internal/pkg/money"
)

const (
	// dateLayout 是账期（DATE 列）的日期格式，租户本地无时区日期。
	dateLayout = "2006-01-02"
	// maxPeriodDays 是单个账期的最大跨度：92 天（约一个季度）。
	maxPeriodDays = 92
)

// Period 是一个账期。StartDate/EndDate 是入库的日期字符串（YYYY-MM-DD），
// Start/End 是把这两天按 UTC 零点解释后得到的查询半开区间 [Start, End)。
type Period struct {
	StartDate string
	EndDate   string
	Start     time.Time
	End       time.Time
}

// ParsePeriod 解析并校验账期：两端必须是 YYYY-MM-DD，periodEnd > periodStart，跨度不超过 92 天。
//
// 时区口径：账期是"租户本地日历日"，库里没有时区信息。这里用 time.Parse("2006-01-02", ...)
// 得到 UTC 零点的 time.Time，因此查询区间是 [start 00:00:00Z, end 00:00:00Z)，
// 与以 UTC 存储的 biz_trade_order.created_at 直接比较；end 当天 00:00 之后的订单属于下一个账期。
func ParsePeriod(startRaw, endRaw string) (Period, error) {
	start, err := time.Parse(dateLayout, strings.TrimSpace(startRaw))
	if err != nil {
		return Period{}, response.BadRequest("settlement.period_invalid")
	}
	end, err := time.Parse(dateLayout, strings.TrimSpace(endRaw))
	if err != nil {
		return Period{}, response.BadRequest("settlement.period_invalid")
	}
	if !end.After(start) {
		return Period{}, response.BadRequest("settlement.period_invalid")
	}
	if end.Sub(start) > maxPeriodDays*24*time.Hour {
		return Period{}, response.BadRequest("settlement.period_too_long")
	}
	return Period{
		StartDate: start.Format(dateLayout),
		EndDate:   end.Format(dateLayout),
		Start:     start,
		End:       end,
	}, nil
}

// ValidateRuleForm 校验并规整佣金规则表单：费率 0..10000 基点、固定费与分类非负、
// 币种为空或三位大写字母、状态缺省 active。
func ValidateRuleForm(f *RuleForm) error {
	f.Currency = trimCurrency(f.Currency)
	f.Currency = strings.ToUpper(f.Currency)
	f.Status = strings.ToLower(strings.TrimSpace(f.Status))
	if f.CategoryID < 0 {
		return response.BadRequest("settlement.category_invalid")
	}
	if f.RateBp < 0 || f.RateBp > 10000 {
		return response.BadRequest("settlement.rate_invalid")
	}
	if f.FixedMinor < 0 {
		return response.BadRequest("settlement.fixed_invalid")
	}
	if f.Currency != "" && !money.Valid(f.Currency) {
		return response.BadRequest("settlement.currency_invalid")
	}
	if f.Status == "" {
		f.Status = RuleActive
	}
	if f.Status != RuleActive && f.Status != RuleDisabled {
		return response.BadRequest("settlement.rule_status_invalid")
	}
	return nil
}

// NextStatus 校验结算单状态推进：只允许 draft -> confirmed -> paid，
// 跳级、回退、原地重复一律 409。
func NextStatus(current, next string) error {
	if (current == StatusDraft && next == StatusConfirmed) ||
		(current == StatusConfirmed && next == StatusPaid) {
		return nil
	}
	return response.Conflict("settlement.status_invalid")
}

// trimCurrency 去掉 CHAR(3) 在 PostgreSQL 上补出的尾随空格（空币种会变成 "   "）。
func trimCurrency(s string) string { return strings.TrimSpace(s) }
