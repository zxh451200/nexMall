package pricing

import (
	"testing"

	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

func quoteMarket(code, currency, display string, markup, step int64) *Market {
	return &Market{
		Code: code, BaseCurrency: currency, PriceDisplay: display,
		MarkupBp: markup, RoundingStep: step, Status: "active",
	}
}

func quoteBaseOf(id int64, qty, minor int64, currency string) quoteBase {
	return quoteBase{skuID: idgen.ID(id), qty: qty, base: money.Must(minor, currency)}
}

// checkQuoteInvariants 校验报价的三条金额不变式，所有用例共用：
// 行金额之和 = Subtotal，行税额之和 = TaxMinor，Subtotal + Tax = Total。
func checkQuoteInvariants(t *testing.T, q *Quote) {
	t.Helper()
	var lines, taxes int64
	for i, line := range q.Lines {
		if line.Qty < 1 || line.Qty > quoteMaxQty {
			t.Fatalf("line %d qty = %d", i, line.Qty)
		}
		if line.UnitMinor*line.Qty != line.LineMinor {
			t.Fatalf("line %d unit*qty = %d, lineMinor = %d", i, line.UnitMinor*line.Qty, line.LineMinor)
		}
		lines += line.LineMinor
		taxes += line.TaxMinor
	}
	if lines != q.SubtotalMinor {
		t.Fatalf("sum(lineMinor) = %d, subtotal = %d", lines, q.SubtotalMinor)
	}
	if taxes != q.TaxMinor {
		t.Fatalf("sum(line tax) = %d, tax = %d", taxes, q.TaxMinor)
	}
	wantTotal := q.SubtotalMinor + q.TaxMinor
	if q.PriceDisplay == DisplayTaxInclusive {
		wantTotal = q.SubtotalMinor // 含税市场里税已包含在小计中
	}
	if wantTotal != q.TotalMinor {
		t.Fatalf("subtotal %d + tax %d (%s) != total %d", q.SubtotalMinor, q.TaxMinor, q.PriceDisplay, q.TotalMinor)
	}
	if len(q.Lines) == 0 {
		t.Fatal("quote has no lines")
	}
	if q.CurrencyExpert != money.Exponent(q.Currency) {
		t.Fatalf("currencyExponent = %d, want %d", q.CurrencyExpert, money.Exponent(q.Currency))
	}
}

func TestAssembleQuote(t *testing.T) {
	us := quoteMarket("US", "USD", DisplayTaxExclusive, 0, 0)
	eu := quoteMarket("EU", "EUR", DisplayTaxInclusive, 0, 0)
	sa := quoteMarket("SA", "SAR", DisplayTaxInclusive, 200, 5)

	cases := []struct {
		name         string
		market       *Market
		bases        []quoteBase
		rules        []TaxRule
		fxRate       string
		wantSubtotal int64
		wantTax      int64
		wantTotal    int64
		wantUnits    []int64
		wantScheme   string
	}{
		{
			// US sales 0%：1999×2 + 500×1 = 4498，税 0，总额与不含税金额一致。
			name:         "us zero sales tax keeps gross equal to subtotal",
			market:       us,
			bases:        []quoteBase{quoteBaseOf(1, 2, 1999, "USD"), quoteBaseOf(2, 1, 500, "USD")},
			rules:        []TaxRule{{Scheme: "sales", RateBp: 0, Inclusive: false}},
			fxRate:       "1",
			wantSubtotal: 4498,
			wantTax:      0,
			wantTotal:    4498,
			wantUnits:    []int64{1999, 500},
			wantScheme:   "sales",
		},
		{
			// DE 含税 19%：10000 中价内税 = 10000 × 1900/11900 = 1597。
			name:         "de vat 19 inclusive",
			market:       eu,
			bases:        []quoteBase{quoteBaseOf(3, 1, 10000, "EUR")},
			rules:        []TaxRule{{Scheme: "vat", RateBp: 1900, Inclusive: true}},
			fxRate:       "1",
			wantSubtotal: 10000,
			wantTax:      1597,
			wantTotal:    10000,
			wantUnits:    []int64{10000},
			wantScheme:   "vat",
		},
		{
			// SA 含税 15% + 200bp 加价 + 5 分舍入：12345 × 1.02 = 12591.9 → 12592 → 12590；
			// 价内税 12590 × 1500/11500 = 1642。
			name:         "sa markup and rounding then inclusive vat",
			market:       sa,
			bases:        []quoteBase{quoteBaseOf(4, 1, 12345, "SAR")},
			rules:        []TaxRule{{Scheme: "vat", RateBp: 1500, Inclusive: true}},
			fxRate:       "1",
			wantSubtotal: 12590,
			wantTax:      1642,
			wantTotal:    12590,
			wantUnits:    []int64{12590},
			wantScheme:   "vat",
		},
		{
			// 汇率作为派生价乘数：1999 × 1.5 = 2998.5，half-even 到 2998。
			name:         "fx rate multiplies unit price",
			market:       us,
			bases:        []quoteBase{quoteBaseOf(5, 1, 1999, "USD")},
			rules:        nil,
			fxRate:       "1.5",
			wantSubtotal: 2998,
			wantTax:      0,
			wantTotal:    2998,
			wantUnits:    []int64{2998},
			wantScheme:   "",
		},
		{
			// 同一行叠加 vat 20% + duty 5%：1000 → 200 + 50 = 250，税种拼成 vat+duty。
			name:         "vat plus duty on one line",
			market:       us,
			bases:        []quoteBase{quoteBaseOf(6, 1, 1000, "USD")},
			rules:        []TaxRule{{Scheme: "vat", RateBp: 2000}, {Scheme: "duty", RateBp: 500}},
			fxRate:       "1",
			wantSubtotal: 1000,
			wantTax:      250,
			wantTotal:    1250,
			wantUnits:    []int64{1000},
			wantScheme:   "vat+duty",
		},
		{
			// 多行逐行舍入：3702 × 1900/11900 = 591，4567 × 1900/11900 = 729。
			name:   "multi line inclusive tax rounds per line",
			market: eu,
			bases:  []quoteBase{quoteBaseOf(7, 3, 1234, "EUR"), quoteBaseOf(8, 1, 4567, "EUR")},
			rules:  []TaxRule{{Scheme: "vat", RateBp: 1900, Inclusive: true}},
			fxRate: "1",
			// 3×1234 = 3702；3702+4567 = 8269；税 591+729 = 1320。
			wantSubtotal: 8269,
			wantTax:      1320,
			wantTotal:    8269,
			wantUnits:    []int64{1234, 4567},
			wantScheme:   "vat",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			q, err := assembleQuote(tc.market, tc.bases, tc.rules, tc.fxRate)
			if err != nil {
				t.Fatalf("assembleQuote: %v", err)
			}
			checkQuoteInvariants(t, q)
			if q.Currency != tc.market.BaseCurrency {
				t.Fatalf("currency = %s, want %s", q.Currency, tc.market.BaseCurrency)
			}
			if q.PriceDisplay != tc.market.PriceDisplay {
				t.Fatalf("priceDisplay = %s", q.PriceDisplay)
			}
			if q.FxRate != tc.fxRate {
				t.Fatalf("fxRate = %s, want %s", q.FxRate, tc.fxRate)
			}
			if q.SubtotalMinor != tc.wantSubtotal || q.TaxMinor != tc.wantTax || q.TotalMinor != tc.wantTotal {
				t.Fatalf("subtotal/tax/total = %d/%d/%d, want %d/%d/%d",
					q.SubtotalMinor, q.TaxMinor, q.TotalMinor, tc.wantSubtotal, tc.wantTax, tc.wantTotal)
			}
			if len(q.Lines) != len(tc.wantUnits) {
				t.Fatalf("lines = %d, want %d", len(q.Lines), len(tc.wantUnits))
			}
			for i := range q.Lines {
				if q.Lines[i].UnitMinor != tc.wantUnits[i] {
					t.Fatalf("line %d unit = %d, want %d", i, q.Lines[i].UnitMinor, tc.wantUnits[i])
				}
				if q.Lines[i].TaxScheme != tc.wantScheme {
					t.Fatalf("line %d scheme = %q, want %q", i, q.Lines[i].TaxScheme, tc.wantScheme)
				}
			}
		})
	}
}

func TestAssembleQuoteErrors(t *testing.T) {
	us := quoteMarket("US", "USD", DisplayTaxExclusive, 0, 0)
	many := make([]quoteBase, 0, quoteMaxItems+1)
	for i := 0; i <= quoteMaxItems; i++ {
		many = append(many, quoteBaseOf(int64(i+1), 1, 100, "USD"))
	}

	cases := []struct {
		name   string
		market *Market
		bases  []quoteBase
		fxRate string
	}{
		{"no items", us, nil, "1"},
		{"too many items", us, many, "1"},
		{"qty zero", us, []quoteBase{quoteBaseOf(1, 0, 100, "USD")}, "1"},
		{"qty over 99", us, []quoteBase{quoteBaseOf(1, 100, 100, "USD")}, "1"},
		{"currency mismatch", us, []quoteBase{quoteBaseOf(1, 1, 100, "EUR")}, "1"},
		{"fx rate not a number", us, []quoteBase{quoteBaseOf(1, 1, 100, "USD")}, "abc"},
		{"fx rate zero", us, []quoteBase{quoteBaseOf(1, 1, 100, "USD")}, "0"},
		{"nil market", nil, []quoteBase{quoteBaseOf(1, 1, 100, "USD")}, "1"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if q, err := assembleQuote(tc.market, tc.bases, nil, tc.fxRate); err == nil {
				t.Fatalf("want error, got quote %+v", q)
			}
		})
	}
}

// TestQuoteAgainstRealDatabase 需要真实 MySQL/PostgreSQL：验证 008 迁移、biz_fx_rate 取值
// 与跨租户 Sellable 报价，sqlmock 无法覆盖。主会话统一 migrate 后再执行。
func TestQuoteAgainstRealDatabase(t *testing.T) {
	t.Skip("需要真实数据库（迁移 008 / biz_fx_rate / 跨租户 Sellable），不连库时不执行")
}
