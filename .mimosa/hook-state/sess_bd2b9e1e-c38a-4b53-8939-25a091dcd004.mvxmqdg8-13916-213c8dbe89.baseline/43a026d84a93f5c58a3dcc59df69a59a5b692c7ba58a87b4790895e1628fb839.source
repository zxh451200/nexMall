// 派生价计算已下沉到 internal/pkg/money（catalog 列表页的市场价也要用同一套公式，
// 而 pricing 依赖 catalog，不能反向导入）。本文件只保留类型别名与薄包装，
// 让包内既有调用点和测试不需要改动。
package pricing

import (
	"math/big"

	"nextMall--git/internal/pkg/money"
)

// Override 是运营对单个商品 / 类目的手工改价。
// Mode 取 absolute（直接用该金额）、floor（不低于该金额）、cap（不高于该金额）。
type Override = money.Override

const (
	OverrideAbsolute = money.OverrideAbsolute
	OverrideFloor    = money.OverrideFloor
	OverrideCap      = money.OverrideCap
)

var (
	// ErrInvalidRate 表示汇率不是正的十进制数。
	ErrInvalidRate = money.ErrInvalidRate
	// ErrNegativeStep 表示舍入步长为负数。
	ErrNegativeStep = money.ErrNegativeStep
	// ErrInvalidOverride 表示覆写模式未知。
	ErrInvalidOverride = money.ErrInvalidOverride
)

// Derive 计算展示价：基准价 × 汇率 × (1+markupBp/10000)，
// 再按 roundingStep（minor units 步长，0 = 不舍入）做 half-even 舍入。
// override 命中时：absolute 直接返回覆写金额；floor / cap 在派生价与覆写价之间取大 / 小。
func Derive(base money.Amount, fxRate string, markupBp int64, roundingStep int64, ov *Override) (money.Amount, error) {
	return money.Derive(base, fxRate, markupBp, roundingStep, ov)
}

// RoundStep 把金额舍入到 step 的整数倍（half-even）；step <= 1 原样返回。
func RoundStep(a money.Amount, step int64) money.Amount {
	return money.RoundStep(a, step)
}

// parseRate / roundHalfEvenDiv 是包内既有调用点的薄包装，实现已下沉到 internal/pkg/money。
func parseRate(rate string) (num, den int64, err error) { return money.ParseRate(rate) }

func roundHalfEvenDiv(n, d *big.Int) *big.Int { return money.RoundHalfEvenBig(n, d) }
