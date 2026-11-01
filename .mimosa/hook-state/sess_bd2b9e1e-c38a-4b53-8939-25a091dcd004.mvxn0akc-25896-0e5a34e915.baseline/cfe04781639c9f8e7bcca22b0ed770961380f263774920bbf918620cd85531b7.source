package pricing

import (
	"fmt"
	"math/big"

	"nextMall--git/internal/pkg/money"
)

// TaxRule 是一条税率规则：Scheme 为 vat / gst / sales / duty，
// RateBp 为基点（20% = 2000bp），Inclusive 表示金额已含税，
// CategoryID 为空表示通用规则、非空表示只作用于该类目。
type TaxRule struct {
	Scheme     string
	RateBp     int64
	Inclusive  bool
	CategoryID string
}

// TaxLine 是一行含税 / 不含税金额；金额币种必须与 Compute 的 currency 一致。
type TaxLine struct {
	Amount     money.Amount
	CategoryID string
}

// TaxItem 是一条规则命中的税额。
type TaxItem struct {
	Scheme string
	RateBp int64
	Amount money.Amount
}

// TaxResult 是税费计算结果；Total 为所有 TaxItem 之和。
type TaxResult struct {
	Total money.Amount
	Items []TaxItem
}

// Compute 按规则逐行计税。类目精确匹配优先，空 CategoryID 的通用规则仅作兜底；
// 同一行可以命中多条规则（如 vat + duty），每条产出一个 TaxItem。
// Inclusive 时反算 tax = amount × bp / (10000+bp)，否则 tax = amount × bp / 10000，
// 全部走整数 half-even，不出现浮点。
func Compute(lines []TaxLine, rules []TaxRule, currency string) (TaxResult, error) {
	if !money.Valid(currency) {
		return TaxResult{}, fmt.Errorf("%w: %q", money.ErrInvalidCurrency, currency)
	}
	res := TaxResult{
		Total: money.Amount{Minor: 0, Currency: currency},
		Items: []TaxItem{},
	}
	for _, line := range lines {
		if line.Amount.Currency != currency {
			return TaxResult{}, fmt.Errorf("%w: line %s, want %s",
				money.ErrCurrencyMismatch, line.Amount.Currency, currency)
		}
		for _, rule := range rulesFor(rules, line.CategoryID) {
			item, err := taxItem(line.Amount, rule)
			if err != nil {
				return TaxResult{}, err
			}
			res.Items = append(res.Items, item)
			total, err := money.Add(res.Total, item.Amount)
			if err != nil {
				return TaxResult{}, err
			}
			res.Total = total
		}
	}
	return res, nil
}

// rulesFor 选出一行适用的规则：只要存在同类目的精确规则就只用这些，
// 一条精确规则都没有时才退回空类目的通用规则。
func rulesFor(rules []TaxRule, category string) []TaxRule {
	exact := make([]TaxRule, 0, len(rules))
	var generic []TaxRule
	for _, r := range rules {
		switch {
		case r.CategoryID == category:
			exact = append(exact, r)
		case r.CategoryID == "":
			generic = append(generic, r)
		}
	}
	if len(exact) > 0 {
		return exact
	}
	return generic
}

func taxItem(amount money.Amount, rule TaxRule) (TaxItem, error) {
	num := new(big.Int).Mul(big.NewInt(amount.Minor), big.NewInt(rule.RateBp))
	den := big.NewInt(10000)
	if rule.Inclusive {
		den.Add(den, big.NewInt(rule.RateBp))
		if den.Sign() <= 0 {
			return TaxItem{}, fmt.Errorf("pricing: inclusive rate %d bp leaves non-positive denominator", rule.RateBp)
		}
	}
	tax := money.Amount{
		Minor:    roundHalfEvenDiv(num, den).Int64(),
		Currency: amount.Currency,
	}
	return TaxItem{Scheme: rule.Scheme, RateBp: rule.RateBp, Amount: tax}, nil
}
