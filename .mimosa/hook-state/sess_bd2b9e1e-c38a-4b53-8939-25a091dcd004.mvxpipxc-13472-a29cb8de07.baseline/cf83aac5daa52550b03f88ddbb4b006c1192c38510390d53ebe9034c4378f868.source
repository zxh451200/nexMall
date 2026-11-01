package money

import (
	"errors"
	"math"
	"testing"
)

func TestExponent(t *testing.T) {
	cases := []struct {
		cur  string
		want int
	}{
		{"KWD", 3}, {"BHD", 3}, {"OMR", 3}, {"JOD", 3},
		{"JPY", 0}, {"KRW", 0}, {"VND", 0}, {"ISK", 0},
		{"USD", 2}, {"EUR", 2}, {"SAR", 2}, {"AED", 2}, {"GBP", 2},
		{"ABC", 2}, // 未知币种按 2 位，不 panic
	}
	for _, c := range cases {
		if got := Exponent(c.cur); got != c.want {
			t.Errorf("Exponent(%s)=%d want %d", c.cur, got, c.want)
		}
	}
}

func TestNewAndValid(t *testing.T) {
	if _, err := New(1, "usd"); !errors.Is(err, ErrInvalidCurrency) {
		t.Fatalf("lowercase should be rejected, got %v", err)
	}
	for _, bad := range []string{"US", "US1", "", "USDD"} {
		if _, err := New(1, bad); err == nil {
			t.Fatalf("%q should be rejected", bad)
		}
	}
	if Valid("USD") != true {
		t.Fatal("USD should be valid")
	}
}

func TestAddSubRejectsCurrencyMismatch(t *testing.T) {
	a, b := Must(100, "USD"), Must(100, "EUR")
	if _, err := Add(a, b); !errors.Is(err, ErrCurrencyMismatch) {
		t.Fatalf("Add: want mismatch, got %v", err)
	}
	if _, err := Sub(b, a); !errors.Is(err, ErrCurrencyMismatch) {
		t.Fatalf("Sub: want mismatch, got %v", err)
	}
	if got, err := Add(Must(1999, "USD"), Must(1, "USD")); err != nil || got.Minor != 2000 {
		t.Fatalf("Add same currency: %v %v", got, err)
	}
}

// 银行家舍入：恰好一半时取偶数。
func TestMulBpHalfEven(t *testing.T) {
	cases := []struct {
		minor int64
		bp    int64
		want  int64
	}{
		{1999, 250, 50},     // 49.975 → 50
		{200, 25, 0},        // 0.5 → 0（偶数）
		{600, 25, 2},        // 1.5 → 2（奇数进位到偶数）
		{1000, 10000, 1000}, // 100%
		{1000, -250, -25},   // -2.5 → -2（half-even 向偶数）
	}
	for _, c := range cases {
		if got := Must(c.minor, "USD").MulBp(c.bp).Minor; got != c.want {
			t.Errorf("MulBp(%d,%d)=%d want %d", c.minor, c.bp, got, c.want)
		}
	}
}

func TestMulRate(t *testing.T) {
	a := Must(1000, "USD") // $10.00
	got, err := a.MulRate("0.9153")
	if err != nil || got.Minor != 915 {
		t.Fatalf("MulRate: %+v %v", got, err)
	}
	if _, err := a.MulRate("abc"); err == nil {
		t.Fatal("invalid rate should error")
	}
	if _, err := a.MulRate(""); err == nil {
		t.Fatal("empty rate should error")
	}
}

func TestParseAndString(t *testing.T) {
	cases := []struct {
		in   string
		cur  string
		want int64
		out  string
	}{
		{"12.345", "KWD", 12345, "12.345 KWD"},
		{"1999", "JPY", 1999, "1999 JPY"},
		{"12.3", "USD", 1230, "12.30 USD"},
		{"-0.05", "USD", -5, "-0.05 USD"},
		{"0", "SAR", 0, "0.00 SAR"},
	}
	for _, c := range cases {
		a, err := Parse(c.in, c.cur)
		if err != nil {
			t.Fatalf("Parse(%q,%s): %v", c.in, c.cur, err)
		}
		if a.Minor != c.want {
			t.Errorf("Parse(%q,%s)=%d want %d", c.in, c.cur, a.Minor, c.want)
		}
		if got := a.String(); got != c.out {
			t.Errorf("String(%d,%s)=%q want %q", c.want, c.cur, got, c.out)
		}
	}
	if _, err := Parse("1.234", "USD"); err == nil {
		t.Fatal("3 decimals for USD must be rejected, not silently rounded")
	}
}

func TestSplitKeepsTotal(t *testing.T) {
	cases := []struct {
		total   int64
		cur     string
		weights []int64
		want    []int64
	}{
		{100, "USD", []int64{1, 1, 1}, []int64{34, 33, 33}},
		{1234, "USD", []int64{3, 7}, []int64{371, 863}},
		{100, "KWD", []int64{1, 1, 1}, []int64{34, 33, 33}},
		{-100, "USD", []int64{1, 1, 1}, []int64{-34, -33, -33}},
		{0, "USD", []int64{5, 5}, []int64{0, 0}},
	}
	for _, c := range cases {
		got, err := Split(Must(c.total, c.cur), c.weights)
		if err != nil {
			t.Fatalf("Split(%d,%v): %v", c.total, c.weights, err)
		}
		var sum int64
		for i, a := range got {
			if a.Minor != c.want[i] {
				t.Errorf("Split(%d,%v)[%d]=%d want %d", c.total, c.weights, i, a.Minor, c.want[i])
			}
			sum += a.Minor
		}
		if sum != c.total {
			t.Errorf("Split(%d,%v) sum=%d, amount was lost", c.total, c.weights, sum)
		}
	}
}

// 大额订单不能因 amount*weight 溢出而算错。
func TestSplitNoOverflow(t *testing.T) {
	total := Must(math.MaxInt64, "USD")
	got, err := Split(total, []int64{1, 1})
	if err != nil {
		t.Fatalf("Split: %v", err)
	}
	if got[0].Minor+got[1].Minor != math.MaxInt64 {
		t.Fatalf("overflow: %d + %d != %d", got[0].Minor, got[1].Minor, int64(math.MaxInt64))
	}
}

func TestSplitRejectsBadWeights(t *testing.T) {
	if _, err := Split(Must(100, "USD"), nil); err == nil {
		t.Fatal("empty weights with non-zero total must error")
	}
	if _, err := Split(Must(100, "USD"), []int64{0, 0}); err == nil {
		t.Fatal("zero-sum weights must error")
	}
	if _, err := Split(Must(100, "USD"), []int64{-1, 2}); !errors.Is(err, ErrNegativeAmount) {
		t.Fatalf("negative weight: %v", err)
	}
}
