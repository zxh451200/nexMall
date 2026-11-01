package pricing

import (
	"errors"
	"reflect"
	"testing"

	"nextMall--git/internal/pkg/money"
)

func TestCompute(t *testing.T) {
	usd := func(m int64) money.Amount { return money.Must(m, "USD") }
	eur := func(m int64) money.Amount { return money.Must(m, "EUR") }
	sar := func(m int64) money.Amount { return money.Must(m, "SAR") }

	cases := []struct {
		name      string
		lines     []TaxLine
		rules     []TaxRule
		currency  string
		wantTotal money.Amount
		wantItems []TaxItem
		wantErr   bool
		wantIs    error
	}{
		{
			// EU 含税 20%：1200 × 2000/(10000+2000) = 200
			name:      "eu vat inclusive 20%",
			lines:     []TaxLine{{Amount: eur(1200)}},
			rules:     []TaxRule{{Scheme: "vat", RateBp: 2000, Inclusive: true}},
			currency:  "EUR",
			wantTotal: eur(200),
			wantItems: []TaxItem{{Scheme: "vat", RateBp: 2000, Amount: eur(200)}},
		},
		{
			// US 不含税 8.875%：RateBp 为整数，8.875% = 887.5bp 取 half-even 的 888bp；
			// 1000 × 888/10000 = 88.8 → 89。
			name:      "us sales exclusive 8.875%",
			lines:     []TaxLine{{Amount: usd(1000)}},
			rules:     []TaxRule{{Scheme: "sales", RateBp: 888, Inclusive: false}},
			currency:  "USD",
			wantTotal: usd(89),
			wantItems: []TaxItem{{Scheme: "sales", RateBp: 888, Amount: usd(89)}},
		},
		{
			// GCC 含税 15%：1150 × 1500/(10000+1500) = 150
			name:      "gcc vat inclusive 15%",
			lines:     []TaxLine{{Amount: sar(1150)}},
			rules:     []TaxRule{{Scheme: "vat", RateBp: 1500, Inclusive: true}},
			currency:  "SAR",
			wantTotal: sar(150),
			wantItems: []TaxItem{{Scheme: "vat", RateBp: 1500, Amount: sar(150)}},
		},
		{
			// 类目精确匹配优先：food 用 5%（1000 × 500/10000 = 50），
			// 无精确规则的 book 退回通用 10%（2000 × 1000/10000 = 200）。
			name: "category exact overrides generic",
			lines: []TaxLine{
				{Amount: eur(1000), CategoryID: "food"},
				{Amount: eur(2000), CategoryID: "book"},
			},
			rules: []TaxRule{
				{Scheme: "vat", RateBp: 1000, Inclusive: false},
				{Scheme: "vat", RateBp: 500, Inclusive: false, CategoryID: "food"},
			},
			currency:  "EUR",
			wantTotal: eur(250),
			wantItems: []TaxItem{
				{Scheme: "vat", RateBp: 500, Amount: eur(50)},
				{Scheme: "vat", RateBp: 1000, Amount: eur(200)},
			},
		},
		{
			// 同一行叠加 vat + duty：1000 × 2000/10000 = 200，1000 × 500/10000 = 50
			name:  "vat plus duty on same line",
			lines: []TaxLine{{Amount: usd(1000)}},
			rules: []TaxRule{
				{Scheme: "vat", RateBp: 2000, Inclusive: false},
				{Scheme: "duty", RateBp: 500, Inclusive: false},
			},
			currency:  "USD",
			wantTotal: usd(250),
			wantItems: []TaxItem{
				{Scheme: "vat", RateBp: 2000, Amount: usd(200)},
				{Scheme: "duty", RateBp: 500, Amount: usd(50)},
			},
		},
		{
			// 含税反算 half-even：999 × 2000/12000 = 166.5 → 166（偶数）
			name:      "inclusive half even",
			lines:     []TaxLine{{Amount: eur(999)}},
			rules:     []TaxRule{{Scheme: "vat", RateBp: 2000, Inclusive: true}},
			currency:  "EUR",
			wantTotal: eur(166),
			wantItems: []TaxItem{{Scheme: "vat", RateBp: 2000, Amount: eur(166)}},
		},
		{
			// 不含税 half-even：1000 × 5/10000 = 0.5 → 0，3000 × 5/10000 = 1.5 → 2
			name: "exclusive half even",
			lines: []TaxLine{
				{Amount: usd(1000)},
				{Amount: usd(3000)},
			},
			rules:     []TaxRule{{Scheme: "vat", RateBp: 5, Inclusive: false}},
			currency:  "USD",
			wantTotal: usd(2),
			wantItems: []TaxItem{
				{Scheme: "vat", RateBp: 5, Amount: usd(0)},
				{Scheme: "vat", RateBp: 5, Amount: usd(2)},
			},
		},
		{
			name:     "line currency mismatch",
			lines:    []TaxLine{{Amount: eur(1000)}},
			rules:    []TaxRule{{Scheme: "vat", RateBp: 2000}},
			currency: "USD",
			wantErr:  true,
			wantIs:   money.ErrCurrencyMismatch,
		},
		{
			name: "mixed line currencies",
			lines: []TaxLine{
				{Amount: usd(1000)},
				{Amount: eur(1000)},
			},
			rules:    []TaxRule{{Scheme: "vat", RateBp: 2000}},
			currency: "USD",
			wantErr:  true,
			wantIs:   money.ErrCurrencyMismatch,
		},
		{
			name:     "invalid currency",
			lines:    []TaxLine{{Amount: usd(1000)}},
			rules:    []TaxRule{{Scheme: "vat", RateBp: 2000}},
			currency: "usd",
			wantErr:  true,
			wantIs:   money.ErrInvalidCurrency,
		},
		{
			// 0 金额：税额 0
			name:      "zero amount",
			lines:     []TaxLine{{Amount: usd(0)}},
			rules:     []TaxRule{{Scheme: "vat", RateBp: 2000}},
			currency:  "USD",
			wantTotal: usd(0),
			wantItems: []TaxItem{{Scheme: "vat", RateBp: 2000, Amount: usd(0)}},
		},
		{
			// 0 税率：税额 0
			name:      "zero rate",
			lines:     []TaxLine{{Amount: usd(1000)}},
			rules:     []TaxRule{{Scheme: "vat", RateBp: 0}},
			currency:  "USD",
			wantTotal: usd(0),
			wantItems: []TaxItem{{Scheme: "vat", RateBp: 0, Amount: usd(0)}},
		},
		{
			name:      "empty rules",
			lines:     []TaxLine{{Amount: usd(1000)}},
			rules:     nil,
			currency:  "USD",
			wantTotal: usd(0),
			wantItems: []TaxItem{},
		},
		{
			name:      "empty lines",
			lines:     nil,
			rules:     []TaxRule{{Scheme: "vat", RateBp: 2000}},
			currency:  "USD",
			wantTotal: usd(0),
			wantItems: []TaxItem{},
		},
		{
			// 含税且 10000+bp <= 0 时无法反算，返回错误而不是除零
			name:     "inclusive rate without positive base",
			lines:    []TaxLine{{Amount: usd(1000)}},
			rules:    []TaxRule{{Scheme: "vat", RateBp: -10000, Inclusive: true}},
			currency: "USD",
			wantErr:  true,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := Compute(tc.lines, tc.rules, tc.currency)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("Compute(...) = %+v, want error", got)
				}
				if tc.wantIs != nil && !errors.Is(err, tc.wantIs) {
					t.Fatalf("error = %v, want errors.Is(%v)", err, tc.wantIs)
				}
				return
			}
			if err != nil {
				t.Fatalf("Compute: unexpected error: %v", err)
			}
			if got.Total != tc.wantTotal {
				t.Fatalf("Total = %v (%d), want %v (%d)",
					got.Total, got.Total.Minor, tc.wantTotal, tc.wantTotal.Minor)
			}
			if !reflect.DeepEqual(got.Items, tc.wantItems) {
				t.Fatalf("Items = %+v, want %+v", got.Items, tc.wantItems)
			}
		})
	}
}
