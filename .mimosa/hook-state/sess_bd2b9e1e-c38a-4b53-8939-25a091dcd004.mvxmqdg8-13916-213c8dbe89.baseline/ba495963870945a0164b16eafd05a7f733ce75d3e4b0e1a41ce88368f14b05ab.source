// Package money 是金额原语：ISO 4217 minor units + 币种，禁止浮点。
// 三位小数（KWD/BHD/OMR 等）与零位小数（JPY/KRW 等）都按 ISO 4217 的 exponent 处理，
// 调用方不要自己写 *100 / /100。
package money

import (
	"errors"
	"fmt"
	"math/big"
	"strconv"
	"strings"
)

var (
	ErrCurrencyMismatch = errors.New("money: currency mismatch")
	ErrInvalidCurrency  = errors.New("money: invalid currency code")
	ErrNegativeAmount   = errors.New("money: negative amount not allowed")
)

// threeDecimals / zeroDecimals 只列 ISO 4217 的例外，其余都是 2 位。
var threeDecimals = map[string]bool{
	"BHD": true, "IQD": true, "JOD": true, "KWD": true,
	"LYD": true, "OMR": true, "TND": true,
}

var zeroDecimals = map[string]bool{
	"BIF": true, "CLP": true, "DJF": true, "GNF": true, "ISK": true,
	"JPY": true, "KMF": true, "KRW": true, "PYG": true, "RWF": true,
	"UGX": true, "VND": true, "VUV": true, "XAF": true, "XOF": true, "XPF": true,
}

// Exponent 返回币种的小数位数。
func Exponent(currency string) int {
	switch {
	case threeDecimals[currency]:
		return 3
	case zeroDecimals[currency]:
		return 0
	default:
		return 2
	}
}

// Amount 是某个币种的金额，Minor 是 minor units（如 USD 12.34 = 1234）。
type Amount struct {
	Minor    int64
	Currency string
}

// Valid 判断币种编码是否是三个大写字母。
func Valid(currency string) bool {
	if len(currency) != 3 {
		return false
	}
	for i := 0; i < 3; i++ {
		if currency[i] < 'A' || currency[i] > 'Z' {
			return false
		}
	}
	return true
}

// New 构造金额并校验币种。
func New(minor int64, currency string) (Amount, error) {
	if !Valid(currency) {
		return Amount{}, fmt.Errorf("%w: %q", ErrInvalidCurrency, currency)
	}
	return Amount{Minor: minor, Currency: currency}, nil
}

// Must 是 New 的 panic 版本，只用于常量。
func Must(minor int64, currency string) Amount {
	a, err := New(minor, currency)
	if err != nil {
		panic(err)
	}
	return a
}

func (a Amount) IsZero() bool { return a.Minor == 0 }

// Add 同币种相加。
func Add(a, b Amount) (Amount, error) {
	if a.Currency != b.Currency {
		return Amount{}, fmt.Errorf("%w: %s + %s", ErrCurrencyMismatch, a.Currency, b.Currency)
	}
	return Amount{Minor: a.Minor + b.Minor, Currency: a.Currency}, nil
}

// Sub 同币种相减。
func Sub(a, b Amount) (Amount, error) {
	if a.Currency != b.Currency {
		return Amount{}, fmt.Errorf("%w: %s - %s", ErrCurrencyMismatch, a.Currency, b.Currency)
	}
	return Amount{Minor: a.Minor - b.Minor, Currency: a.Currency}, nil
}

// Neg 取负。
func (a Amount) Neg() Amount { return Amount{Minor: -a.Minor, Currency: a.Currency} }

// MulBp 按基点（万分之一）缩放，银行家舍入（half-even）。
// 用于上浮/折扣/税率：MulBp(1234, 250) = 1234 * 2.5%。
func (a Amount) MulBp(bp int64) Amount {
	return Amount{Minor: mulDivRound(a.Minor, bp, 10000), Currency: a.Currency}
}

// MulRate 按十进制汇率缩放，rate 形如 "7.2451"，银行家舍入。
func (a Amount) MulRate(rate string) (Amount, error) {
	num, den, err := parseDecimal(rate, 8)
	if err != nil {
		return Amount{}, err
	}
	return Amount{Minor: mulDivRound(a.Minor, num, den), Currency: a.Currency}, nil
}

// Split 按权重拆分且不丢分：余数从前往后逐分补齐。
// 用于优惠分摊到订单行，保证各项之和等于总额。
func Split(total Amount, weights []int64) ([]Amount, error) {
	out := make([]Amount, len(weights))
	if len(weights) == 0 {
		if total.Minor != 0 {
			return nil, errors.New("money: cannot split non-zero amount by empty weights")
		}
		return out, nil
	}
	var sum int64
	for _, w := range weights {
		if w < 0 {
			return nil, ErrNegativeAmount
		}
		sum += w
	}
	if sum == 0 {
		return nil, errors.New("money: weights sum to zero")
	}
	// 用 big.Int 计算 base，避免 amount*weight 在大额订单上溢出。
	base := make([]int64, len(weights))
	var allocated int64
	for i, w := range weights {
		base[i] = mulDivFloor(total.Minor, w, sum)
		allocated += base[i]
	}
	remainder := total.Minor - allocated
	step := int64(1)
	if remainder < 0 {
		step = -1
	}
	for i := 0; remainder != 0; i = (i + 1) % len(weights) {
		base[i] += step
		remainder -= step
	}
	for i := range base {
		out[i] = Amount{Minor: base[i], Currency: total.Currency}
	}
	return out, nil
}

// Parse 把十进制字符串按币种精度解析成 minor units，如 Parse("12.345", "KWD") = 12345。
// 超出精度的位数直接拒绝，不做静默舍入。
func Parse(s, currency string) (Amount, error) {
	if !Valid(currency) {
		return Amount{}, fmt.Errorf("%w: %q", ErrInvalidCurrency, currency)
	}
	exp := Exponent(currency)
	neg := strings.HasPrefix(s, "-")
	s = strings.TrimPrefix(s, "-")
	intPart, fracPart, _ := strings.Cut(s, ".")
	if intPart == "" {
		intPart = "0"
	}
	if len(fracPart) > exp {
		return Amount{}, fmt.Errorf("money: %q has more than %d decimals for %s", s, exp, currency)
	}
	fracPart += strings.Repeat("0", exp-len(fracPart))
	v, err := strconv.ParseInt(intPart+fracPart, 10, 64)
	if err != nil {
		return Amount{}, fmt.Errorf("money: parse %q: %w", s, err)
	}
	if neg {
		v = -v
	}
	return Amount{Minor: v, Currency: currency}, nil
}

// String 输出带币种精度的十进制表示，如 "12.345 KWD"、"1999 JPY"。
func (a Amount) String() string {
	exp := Exponent(a.Currency)
	if exp == 0 {
		return fmt.Sprintf("%d %s", a.Minor, a.Currency)
	}
	sign := ""
	v := a.Minor
	if v < 0 {
		sign, v = "-", -v
	}
	pow := int64(1)
	for i := 0; i < exp; i++ {
		pow *= 10
	}
	return fmt.Sprintf("%s%d.%0*d %s", sign, v/pow, exp, v%pow, a.Currency)
}

// mulDivRound 计算 a*b/c 并做 half-even 舍入（负数按绝对值舍入后取符号）。
func mulDivRound(a, b, c int64) int64 {
	if c == 0 {
		return 0
	}
	q, r := mulDivAbs(a, b, c)
	neg := (a < 0) != (b < 0) != (c < 0)
	if r != 0 {
		twice := r * 2
		ac := absInt64(c)
		switch {
		case twice > ac:
			q++
		case twice == ac && q%2 != 0:
			q++
		}
	}
	if neg {
		return -q
	}
	return q
}

func mulDivFloor(a, b, c int64) int64 {
	q, _ := mulDivAbs(a, b, c)
	if (a < 0) != (b < 0) != (c < 0) && q != 0 {
		return -q
	}
	return q
}

// mulDivAbs 用 big.Int 做无溢出乘除，返回商与余数（均为绝对值）。
func mulDivAbs(a, b, c int64) (int64, int64) {
	if c == 0 {
		return 0, 0
	}
	absC := big.NewInt(absInt64(c))
	prod := new(big.Int).Mul(big.NewInt(a), big.NewInt(b))
	prod.Abs(prod)
	q, r := new(big.Int).QuoRem(prod, absC, new(big.Int))
	return q.Int64(), r.Int64()
}

func absInt64(v int64) int64 {
	if v < 0 {
		return -v
	}
	return v
}

// parseDecimal 把 "12.34" 变成 (1234, 100)，最多保留 maxScale 位。
func parseDecimal(s string, maxScale int) (num, den int64, err error) {
	s = strings.TrimSpace(s)
	if s == "" {
		return 0, 0, errors.New("money: empty rate")
	}
	intPart, fracPart, _ := strings.Cut(s, ".")
	if len(fracPart) > maxScale {
		fracPart = fracPart[:maxScale]
	}
	digits := intPart + fracPart
	if digits == "" {
		return 0, 0, fmt.Errorf("money: invalid rate %q", s)
	}
	n, err := strconv.ParseInt(digits, 10, 64)
	if err != nil {
		return 0, 0, fmt.Errorf("money: invalid rate %q: %w", s, err)
	}
	den = 1
	for i := 0; i < len(fracPart); i++ {
		den *= 10
	}
	return n, den, nil
}
