package settlement

import (
	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

// DefaultRateBp 是找不到任何佣金规则时的兜底费率：500 基点（5%），固定费 0。
const DefaultRateBp = 500

// SettleOrder 是生成结算单所需的订单快照，只保留计算要用的字段。
type SettleOrder struct {
	ID            idgen.ID
	OrderNo       string
	ShopTID       idgen.ID
	GrossMinor    int64
	RefundedMinor int64
	Currency      string
}

// SettlementLine 是一笔订单的结算结果：佣金按订单币种的规则算，净额允许为负。
type SettlementLine struct {
	SettleOrder
	CommissionMinor int64
	NetMinor        int64
}

// SettlementCalc 是纯函数 BuildSettlement 的输出：结算单汇总 + 每单明细。
type SettlementCalc struct {
	ShopTID         idgen.ID
	Currency        string
	GrossMinor      int64
	CommissionMinor int64
	RefundMinor     int64
	NetMinor        int64
	OrderCount      int
	Lines           []SettlementLine
}

// Conserved 校验汇总与明细的四项总额完全一致（gross / commission / refunded / net），
// 且明细条数等于 order_count。生成前自检与单测都靠它守住"父子守恒"。
func (c SettlementCalc) Conserved() bool {
	if len(c.Lines) != c.OrderCount {
		return false
	}
	var gross, commission, refunded, net int64
	for _, l := range c.Lines {
		gross += l.GrossMinor
		commission += l.CommissionMinor
		refunded += l.RefundedMinor
		net += l.NetMinor
	}
	return gross == c.GrossMinor &&
		commission == c.CommissionMinor &&
		refunded == c.RefundMinor &&
		net == c.NetMinor
}

// RuleSet 是佣金规则集合。For 只认 category_id=0 的默认规则：
// 先找同币种，再找空币种兜底，都没有就用内置默认（500 基点、固定费 0）。
type RuleSet []CommissionRule

// For 返回某币种适用的佣金规则。非默认分类与 disabled 的规则不参与自动结算。
func (rs RuleSet) For(currency string) CommissionRule {
	currency = trimCurrency(currency)
	var fallback *CommissionRule
	for i := range rs {
		r := rs[i]
		if r.CategoryID != DefaultCategoryID {
			continue
		}
		if r.Status != "" && r.Status != RuleActive {
			continue
		}
		switch trimCurrency(r.Currency) {
		case currency:
			return r
		case "":
			if fallback == nil {
				cp := r
				fallback = &cp
			}
		}
	}
	if fallback != nil {
		return *fallback
	}
	return CommissionRule{CategoryID: DefaultCategoryID, RateBp: DefaultRateBp, Status: RuleActive}
}

// BuildSettlement 是生成结算单的纯函数：逐单按币种取规则算佣金
// commission = MulBp(gross, rate_bp) + fixed_minor（half-even 舍入），
// net = gross - commission - refunded（允许负数，不夹零），最后汇总。
//
// 四项总额直接由明细累加得到，因此 sum(items.*) 与 settlement.* 恒等（见 Conserved）。
// shop_tid 取所有订单的唯一店铺，跨店铺或没有订单时为 0；currency 取首单币种。
func BuildSettlement(orders []SettleOrder, rule RuleSet) SettlementCalc {
	calc := SettlementCalc{Lines: make([]SettlementLine, 0, len(orders))}
	shops := make(map[idgen.ID]struct{}, 1)
	for _, o := range orders {
		r := rule.For(o.Currency)
		commission := money.Amount{Minor: o.GrossMinor, Currency: o.Currency}.
			MulBp(int64(r.RateBp)).Minor + r.FixedMinor
		line := SettlementLine{
			SettleOrder:     o,
			CommissionMinor: commission,
			NetMinor:        o.GrossMinor - commission - o.RefundedMinor,
		}
		calc.Lines = append(calc.Lines, line)
		calc.GrossMinor += line.GrossMinor
		calc.CommissionMinor += line.CommissionMinor
		calc.RefundMinor += line.RefundedMinor
		calc.NetMinor += line.NetMinor
		if o.ShopTID != 0 {
			shops[o.ShopTID] = struct{}{}
		}
	}
	calc.OrderCount = len(calc.Lines)
	if len(orders) > 0 {
		calc.Currency = trimCurrency(orders[0].Currency)
	}
	if len(shops) == 1 {
		for id := range shops {
			calc.ShopTID = id
		}
	}
	return calc
}
