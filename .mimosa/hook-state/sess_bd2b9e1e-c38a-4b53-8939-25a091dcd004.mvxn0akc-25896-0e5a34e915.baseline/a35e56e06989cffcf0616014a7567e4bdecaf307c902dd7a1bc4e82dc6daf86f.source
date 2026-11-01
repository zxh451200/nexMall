// 派生价计算：基准价 × 汇率 × (1+加价率)，再按步长舍入。
// 从 pricing 下沉到这里，供 pricing（报价）与 catalog（列表市场价）共用，避免互相依赖。

package money

import (
	"errors"
	"fmt"
	"math/big"
	"strconv"
	"strings"
)

// Override 是运营对单个商品 / 类目的手工改价。
// Mode 取 absolute（直接用该金额）、floor（不低于该金额）、cap（不高于该金额）。
type Override struct {
	Mode   string
	Amount Amount
}

const (
	OverrideAbsolute = "absolute"
	OverrideFloor    = "floor"
	OverrideCap      = "cap"
)

var (
	// ErrInvalidRate 表示汇率不是正的十进制数。
	ErrInvalidRate = errors.New("money: invalid fx rate")
	// ErrNegativeStep 表示舍入步长为负数。
	ErrNegativeStep = errors.New("money: negative rounding step")
	// ErrInvalidOverride 表示覆写模式未知。
	ErrInvalidOverride = errors.New("money: invalid override mode")
)

// maxRateScale 与 MulRate 对齐：汇率最多 8 位小数。
const maxRateScale = 8

// Derive 计算展示价：基准价 × 汇率 × (1+markupBp/10000)，
// 再按 roundingStep（minor units 步长，0 = 不舍入）做 half-even 舍入。
// override 命中时：absolute 直接返回覆写金额；floor / cap 在派生价与覆写价之间取大 / 小。
// 乘法用 big.Int 一次完成，只在最后舍入一次，避免「先乘汇率再乘 markup」的二次舍入。
func Derive(base Amount, fxRate string, markupBp int64, roundingStep int64, ov *Override) (Amount, error) {
	if roundingStep < 0 {
		return Amount{}, fmt.Errorf("%w: %d", ErrNegativeStep, roundingStep)
	}
	if !Valid(base.Currency) {
		return Amount{}, fmt.Errorf("%w: %q", ErrInvalidCurrency, base.Currency)
	}
	rateNum, rateDen, err := parseRate(fxRate)
	if err != nil {
		return Amount{}, err
	}

	// derived = base × rateNum/rateDen × (10000+markupBp)/10000
	num := new(big.Int).Mul(big.NewInt(base.Minor), big.NewInt(rateNum))
	factor := new(big.Int).Add(big.NewInt(markupBp), big.NewInt(10000))
	num.Mul(num, factor)
	den := new(big.Int).Mul(big.NewInt(rateDen), big.NewInt(10000))

	derived := Amount{
		Minor:    roundHalfEvenDiv(num, den).Int64(),
		Currency: base.Currency,
	}
	derived = RoundStep(derived, roundingStep)

	if ov == nil {
		return derived, nil
	}
	if ov.Amount.Currency != base.Currency {
		return Amount{}, fmt.Errorf("%w: override %s, base %s",
			ErrCurrencyMismatch, ov.Amount.Currency, base.Currency)
	}
	switch ov.Mode {
	case OverrideAbsolute:
		return ov.Amount, nil
	case OverrideFloor:
		if ov.Amount.Minor > derived.Minor {
			return ov.Amount, nil
		}
		return derived, nil
	case OverrideCap:
		if ov.Amount.Minor < derived.Minor {
			return ov.Amount, nil
		}
		return derived, nil
	default:
		return Amount{}, fmt.Errorf("%w: %q", ErrInvalidOverride, ov.Mode)
	}
}

// Convert 把金额换算到目标币种：先按汇率缩放，再按 ISO 4217 精度差调整小数位。
func Convert(a Amount, currency, rate string) (Amount, error) {
	scaled, err := a.MulRate(rate)
	if err != nil {
		return Amount{}, err
	}
	from, to := Exponent(a.Currency), Exponent(currency)
	minor := scaled.Minor
	switch {
	case to > from:
		minor *= pow10int64(to - from)
	case to < from:
		minor = roundHalfEvenDiv(big.NewInt(minor), big.NewInt(pow10int64(from-to))).Int64()
	}
	return Amount{Minor: minor, Currency: currency}, nil
}

// RoundStep 把金额舍入到 step 的整数倍（half-even）；step <= 1 原样返回。
// 负数按绝对值舍入后取符号，例如 -1995 以 10 为步长得到 -2000。
func RoundStep(a Amount, step int64) Amount {
	if step <= 1 {
		return a
	}
	q := roundHalfEvenDiv(big.NewInt(a.Minor), big.NewInt(step))
	q.Mul(q, big.NewInt(step))
	return Amount{Minor: q.Int64(), Currency: a.Currency}
}

// parseRate 把正的十进制汇率解析成 num/den，最多 8 位小数；
// 空串、非数字、多小数点、0 / 负数都返回 ErrInvalidRate。
func parseRate(rate string) (num, den int64, err error) {
	s := strings.TrimSpace(rate)
	intPart, fracPart, _ := strings.Cut(s, ".")
	if intPart == "" && fracPart == "" {
		return 0, 0, fmt.Errorf("%w: %q", ErrInvalidRate, rate)
	}
	for _, part := range []string{intPart, fracPart} {
		for i := 0; i < len(part); i++ {
			if part[i] < '0' || part[i] > '9' {
				return 0, 0, fmt.Errorf("%w: %q", ErrInvalidRate, rate)
			}
		}
	}
	if len(fracPart) > maxRateScale {
		return 0, 0, fmt.Errorf("%w: %q has more than %d decimals", ErrInvalidRate, rate, maxRateScale)
	}
	n, perr := strconv.ParseInt(intPart+fracPart, 10, 64)
	if perr != nil {
		return 0, 0, fmt.Errorf("%w: %q", ErrInvalidRate, rate)
	}
	if n <= 0 {
		return 0, 0, fmt.Errorf("%w: %q must be positive", ErrInvalidRate, rate)
	}
	d := int64(1)
	for i := 0; i < len(fracPart); i++ {
		d *= 10
	}
	return n, d, nil
}

// ParseRate 把正的十进制汇率解析成 num/den，最多 8 位小数；
// 空串、非数字、0 / 负数都返回 ErrInvalidRate。供调用方校验汇率格式。
func ParseRate(rate string) (num, den int64, err error) {
	return parseRate(rate)
}

// RoundHalfEvenDiv 返回 round-half-even(n/d) 的 int64 结果，d 必须为正；
// n 为负时按绝对值舍入后再取符号，与 MulBp 的约定一致。
func RoundHalfEvenDiv(n, d int64) int64 {
	return roundHalfEvenDiv(big.NewInt(n), big.NewInt(d)).Int64()
}

// RoundHalfEvenBig 是 big.Int 版本的 round-half-even(n/d)，d 必须为正。
func RoundHalfEvenBig(n, d *big.Int) *big.Int { return roundHalfEvenDiv(n, d) }

// roundHalfEvenDiv 返回 round-half-even(n/d)，d 必须为正；
// n 为负时按绝对值舍入后再取符号，与 MulBp 的约定一致。
func roundHalfEvenDiv(n, d *big.Int) *big.Int {
	if d.Sign() == 0 {
		return new(big.Int)
	}
	neg := n.Sign() < 0
	absN := new(big.Int).Abs(n)
	q, r := new(big.Int).QuoRem(absN, d, new(big.Int))
	twice := new(big.Int).Lsh(r, 1)
	switch twice.Cmp(d) {
	case 1: // 余数超过一半，进位
		q.Add(q, big.NewInt(1))
	case 0: // 恰好一半，向偶数
		if q.Bit(0) == 1 {
			q.Add(q, big.NewInt(1))
		}
	}
	if neg {
		q.Neg(q)
	}
	return q
}

func pow10int64(n int) int64 {
	p := int64(1)
	for i := 0; i < n; i++ {
		p *= 10
	}
	return p
}
