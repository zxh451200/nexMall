package customs

import "math/big"

// BuildInvoice 组装商业发票数据（PDF 由 renderInvoicePDF 在同一个结构上渲染）。
//
// 金额守恒：报关单的 total_value_minor 取订单 TotalMinor，而订单可能有折扣 / 税费调整，
// 直接按 qty * unitValueMinor 求和不一定等于 TotalMinor。这里以每条明细的 qty*unit 为权重，
// 把 TotalMinor 按比例分摊成 lineValueMinor（整数除法向下取整，余数并入最后一条有权重的明细），
// 因此始终满足 sum(lineValueMinor) == totalMinor，且无折扣时分摊结果恰好等于 qty*unit。
func BuildInvoice(decl *Declaration, items []DeclarationItem, orderNo string) InvoiceView {
	weights := make([]int64, len(items))
	for i := range items {
		weights[i] = items[i].Qty * items[i].UnitValueMinor
	}
	lines := allocateLineValues(decl.TotalValueMinor, weights)

	inv := InvoiceView{
		InvoiceNo:         decl.DeclarationNo,
		OrderNo:           orderNo,
		Incoterm:          decl.Incoterm,
		SellerVATNo:       decl.SellerVATNo,
		BuyerTaxID:        decl.BuyerTaxID,
		ResponsiblePerson: decl.ResponsiblePerson,
		Currency:          decl.Currency,
		CurrencyExpert:    decl.CurrencyExpert,
		TotalMinor:        decl.TotalValueMinor,
		Items:             make([]InvoiceItemView, len(items)),
	}
	for i := range items {
		inv.Items[i] = InvoiceItemView{
			HSCode:         items[i].HSCode,
			DescEN:         items[i].DescEN,
			OriginCountry:  items[i].OriginCountry,
			Qty:            items[i].Qty,
			UnitWeightG:    items[i].UnitWeightG,
			UnitValueMinor: items[i].UnitValueMinor,
			LineValueMinor: lines[i],
		}
	}
	return inv
}

// allocateLineValues 把 total 按 weights 比例拆成整数份额，保证结果之和恰好等于 total：
// 先按权重向下取整，剩余的小于明细条数的零头全部并入最后一条有权重的明细。
// 权重全为 0（或负数）时无法按比例分摊，退化为把总额放在最后一条。
func allocateLineValues(total int64, weights []int64) []int64 {
	out := make([]int64, len(weights))
	if len(weights) == 0 || total <= 0 {
		return out
	}
	var weightSum int64
	lastPositive := -1
	for i, w := range weights {
		if w > 0 {
			weightSum += w
			lastPositive = i
		}
	}
	if weightSum <= 0 {
		out[len(out)-1] = total
		return out
	}

	// total*weight 可能超出 int64，用 big.Int 做精确的整数乘除。
	totalBig := big.NewInt(total)
	sumBig := big.NewInt(weightSum)
	var allocated int64
	for i, w := range weights {
		if w <= 0 {
			continue
		}
		share := new(big.Int).Mul(totalBig, big.NewInt(w))
		share.Quo(share, sumBig)
		out[i] = share.Int64()
		allocated += out[i]
	}
	out[lastPositive] += total - allocated
	return out
}
