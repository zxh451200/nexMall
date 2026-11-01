package pricing

import (
	"errors"
	"testing"

	"nextMall--git/internal/pkg/money"
)

func TestDerive(t *testing.T) {
	usd := func(m int64) money.Amount { return money.Must(m, "USD") }
	kwd := func(m int64) money.Amount { return money.Must(m, "KWD") }
	jpy := func(m int64) money.Amount { return money.Must(m, "JPY") }
	eur := func(m int64) money.Amount { return money.Must(m, "EUR") }
	ov := func(mode string, a money.Amount) *Override { return &Override{Mode: mode, Amount: a} }

	cases := []struct {
		name     string
		base     money.Amount
		rate     string
		markup   int64
		step     int64
		override *Override
		want     money.Amount
		wantErr  bool
		wantIs   error
	}{
		{
			// 1999 × 1.0000 × 1.0000 = 1999
			name: "usd identity", base: usd(1999), rate: "1.0", want: usd(1999),
		},
		{
			// 1999 × 1.0000 × 1.0250 = 2048.975 → 2049
			name: "usd markup 250bp", base: usd(1999), rate: "1.0", markup: 250, want: usd(2049),
		},
		{
			// 1000 × 1.0005 = 1000.5，half-even 取 1000（偶数）
			name: "usd half even down", base: usd(1000), rate: "1.0", markup: 5, want: usd(1000),
		},
		{
			// 3000 × 1.0005 = 3001.5，half-even 取 3002（3001 为奇数）
			name: "usd half even up", base: usd(3000), rate: "1.0", markup: 5, want: usd(3002),
		},
		{
			// 12345 × 0.3057 = 3773.8665 → 3774（向上）
			name: "kwd rate rounds up", base: kwd(12345), rate: "0.3057", want: kwd(3774),
		},
		{
			// 12345 × 0.30565 = 3773.24925 → 3773（向下）
			name: "kwd rate rounds down", base: kwd(12345), rate: "0.30565", want: kwd(3773),
		},
		{
			// 10000 × 0.30565 = 3056.5，half-even 取 3056（偶数）
			name: "kwd half even down", base: kwd(10000), rate: "0.30565", want: kwd(3056),
		},
		{
			// 10000 × 0.30575 = 3057.5，half-even 取 3058（3057 为奇数）
			name: "kwd half even up", base: kwd(10000), rate: "0.30575", want: kwd(3058),
		},
		{
			// 1999 × 1.0 = 1999，JPY 零位小数不额外乘 100
			name: "jpy identity", base: jpy(1999), rate: "1.0", want: jpy(1999),
		},
		{
			// 1999 × 150.25 = 300349.75 → 300350
			name: "jpy rate", base: jpy(1999), rate: "150.25", want: jpy(300350),
		},
		{
			// 100 × 1.005 = 100.5，half-even 取 100
			name: "jpy half even", base: jpy(100), rate: "1.005", want: jpy(100),
		},
		{
			// 1999/99 = 20.19 → 20，20 × 99 = 1980
			name: "step 99 rounds down", base: usd(1999), rate: "1.0", step: 99, want: usd(1980),
		},
		{
			// 2080/99 = 21.01 → 21，21 × 99 = 2079
			name: "step 99 rounds up", base: usd(2080), rate: "1.0", step: 99, want: usd(2079),
		},
		{
			// 1999/5 = 399.8 → 400，400 × 5 = 2000
			name: "step 5 rounds up", base: usd(1999), rate: "1.0", step: 5, want: usd(2000),
		},
		{
			// 1997/5 = 399.4 → 399，399 × 5 = 1995
			name: "step 5 rounds down", base: usd(1997), rate: "1.0", step: 5, want: usd(1995),
		},
		{
			// 1985/10 = 198.5，half-even 取 198，198 × 10 = 1980
			name: "step 10 half even down", base: usd(1985), rate: "1.0", step: 10, want: usd(1980),
		},
		{
			// 1995/10 = 199.5，half-even 取 200，200 × 10 = 2000
			name: "step 10 half even up", base: usd(1995), rate: "1.0", step: 10, want: usd(2000),
		},
		{
			// 1999 × 1.025 = 2048.975 → 2049；2049/99 = 20.7 → 21 × 99 = 2079
			name: "markup then step", base: usd(1999), rate: "1.0", markup: 250, step: 99, want: usd(2079),
		},
		{
			// absolute 直接返回 1500，不再按 step=99 舍入
			name: "override absolute", base: usd(1999), rate: "1.0", step: 99,
			override: ov(OverrideAbsolute, usd(1500)), want: usd(1500),
		},
		{
			// floor 2500 > 派生价 1999
			name: "override floor raises", base: usd(1999), rate: "1.0",
			override: ov(OverrideFloor, usd(2500)), want: usd(2500),
		},
		{
			// floor 1500 < 派生价 1999，保留派生价
			name: "override floor keeps derived", base: usd(1999), rate: "1.0",
			override: ov(OverrideFloor, usd(1500)), want: usd(1999),
		},
		{
			// cap 1500 < 派生价 1999
			name: "override cap lowers", base: usd(1999), rate: "1.0",
			override: ov(OverrideCap, usd(1500)), want: usd(1500),
		},
		{
			// cap 2500 > 派生价 1999，保留派生价
			name: "override cap keeps derived", base: usd(1999), rate: "1.0",
			override: ov(OverrideCap, usd(2500)), want: usd(1999),
		},
		{
			name: "override currency mismatch absolute", base: usd(1999), rate: "1.0",
			override: ov(OverrideAbsolute, eur(1500)), wantErr: true, wantIs: money.ErrCurrencyMismatch,
		},
		{
			name: "override currency mismatch floor", base: usd(1999), rate: "1.0",
			override: ov(OverrideFloor, eur(1500)), wantErr: true, wantIs: money.ErrCurrencyMismatch,
		},
		{
			name: "override unknown mode", base: usd(1999), rate: "1.0",
			override: ov("bogus", usd(1500)), wantErr: true, wantIs: ErrInvalidOverride,
		},
		{
			name: "invalid rate letters", base: usd(1999), rate: "abc", wantErr: true, wantIs: ErrInvalidRate,
		},
		{
			name: "invalid rate empty", base: usd(1999), rate: "", wantErr: true, wantIs: ErrInvalidRate,
		},
		{
			name: "invalid rate two dots", base: usd(1999), rate: "1.2.3", wantErr: true, wantIs: ErrInvalidRate,
		},
		{
			name: "invalid rate zero", base: usd(1999), rate: "0", wantErr: true, wantIs: ErrInvalidRate,
		},
		{
			name: "invalid rate negative", base: usd(1999), rate: "-1", wantErr: true, wantIs: ErrInvalidRate,
		},
		{
			name: "invalid rate too many decimals", base: usd(1999), rate: "0.123456789", wantErr: true, wantIs: ErrInvalidRate,
		},
		{
			name: "negative step", base: usd(1999), rate: "1.0", step: -1, wantErr: true, wantIs: ErrNegativeStep,
		},
		{
			name: "invalid base currency", base: money.Amount{Minor: 100, Currency: "usd"}, rate: "1.0",
			wantErr: true, wantIs: money.ErrInvalidCurrency,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := Derive(tc.base, tc.rate, tc.markup, tc.step, tc.override)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("Derive(%v, %q, %d, %d, %+v) = %v, want error", tc.base, tc.rate, tc.markup, tc.step, tc.override, got)
				}
				if tc.wantIs != nil && !errors.Is(err, tc.wantIs) {
					t.Fatalf("error = %v, want errors.Is(%v)", err, tc.wantIs)
				}
				return
			}
			if err != nil {
				t.Fatalf("Derive: unexpected error: %v", err)
			}
			if got != tc.want {
				t.Fatalf("Derive = %v (%d), want %v (%d)", got, got.Minor, tc.want, tc.want.Minor)
			}
		})
	}
}

func TestRoundStep(t *testing.T) {
	usd := func(m int64) money.Amount { return money.Must(m, "USD") }
	cases := []struct {
		name string
		in   money.Amount
		step int64
		want money.Amount
	}{
		{name: "step 0 keeps amount", in: usd(1999), step: 0, want: usd(1999)},
		{name: "step 1 keeps amount", in: usd(1999), step: 1, want: usd(1999)},
		{name: "step 5 up", in: usd(1999), step: 5, want: usd(2000)},
		{name: "step 5 down", in: usd(1997), step: 5, want: usd(1995)},
		{name: "step 10 half even down", in: usd(1985), step: 10, want: usd(1980)},
		{name: "step 10 half even up", in: usd(1995), step: 10, want: usd(2000)},
		{name: "step 99 down", in: usd(1999), step: 99, want: usd(1980)},
		{name: "negative half even", in: usd(-1995), step: 10, want: usd(-2000)},
		{name: "keeps currency", in: money.Must(3773, "KWD"), step: 5, want: money.Must(3775, "KWD")},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := RoundStep(tc.in, tc.step); got != tc.want {
				t.Fatalf("RoundStep(%v, %d) = %v (%d), want %v (%d)",
					tc.in, tc.step, got, got.Minor, tc.want, tc.want.Minor)
			}
		})
	}
}
