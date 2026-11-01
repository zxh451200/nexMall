package catalog

import (
	"context"
	"strings"

	"nextMall--git/internal/pkg/money"
)

// 市场换算：公开商品列表的卡片价与详情页报价同口径——
// 基准价 × 汇率换到市场币种，再按市场加价率与取整步长派生。
// biz_market / biz_fx_rate 属于 pricing 的表，这里只读；pricing 依赖 catalog，不能反向导入。

// marketPrice 是一次换算要用的市场要素；market 不存在或未配置汇率时为 nil（按基准价原样返回）。
type marketPricing struct {
	currency     string
	expert       int
	rate         string
	hasRate      bool
	markupBp     int64
	roundingStep int64
}

func (s *Service) marketPricing(ctx context.Context, marketCode string) (*marketPricing, error) {
	code := strings.ToUpper(strings.TrimSpace(marketCode))
	if code == "" {
		return nil, nil
	}
	var row struct {
		BaseCurrency string `gorm:"column:base_currency"`
		MarkupBp     int64  `gorm:"column:markup_bp"`
		RoundingStep int64  `gorm:"column:rounding_step"`
	}
	err := s.db.WithContext(ctx).
		Raw("SELECT base_currency, markup_bp, rounding_step FROM biz_market WHERE code = ? AND status = 'active'", code).
		Scan(&row).Error
	if err != nil {
		return nil, err
	}
	if !money.Valid(row.BaseCurrency) {
		return nil, nil // 市场不存在 / 停用：按基准价返回，与未传 market 一致
	}
	mp := &marketPricing{
		currency: row.BaseCurrency, expert: money.Exponent(row.BaseCurrency),
		markupBp: row.MarkupBp, roundingStep: row.RoundingStep,
	}
	var rate string
	err = s.db.WithContext(ctx).
		Raw("SELECT rate FROM biz_fx_rate WHERE market_code = ? ORDER BY effective_at DESC, id DESC LIMIT 1", code).
		Scan(&rate).Error
	if err != nil {
		return nil, err
	}
	if strings.TrimSpace(rate) != "" {
		mp.rate, mp.hasRate = strings.TrimSpace(rate), true
	}
	return mp, nil
}

// applyMarketPricing 就地把列表价格换算成市场币种；缺汇率的市场对异币种商品保持基准价（与报价接口的兜底一致）。
func (s *Service) applyMarketPricing(ctx context.Context, rows []PublicProduct, marketCode string) []PublicProduct {
	mp, err := s.marketPricing(ctx, marketCode)
	if err != nil || mp == nil {
		return rows
	}
	for i := range rows {
		base := money.Amount{Minor: rows[i].BaseAmount, Currency: rows[i].Currency}
		switch {
		case base.Currency == mp.currency:
			// 同币种：只统一展示币种口径
		case mp.hasRate:
			converted, cerr := money.Convert(base, mp.currency, mp.rate)
			if cerr != nil {
				continue
			}
			derived, derr := money.Derive(converted, "1", mp.markupBp, mp.roundingStep, nil)
			if derr != nil {
				continue
			}
			rows[i].BaseAmount = derived.Minor
			rows[i].Currency = derived.Currency
			rows[i].CurrencyExpert = money.Exponent(derived.Currency)
		default:
			// 跨币种但市场没配汇率：保持基准价
		}
	}
	return rows
}
