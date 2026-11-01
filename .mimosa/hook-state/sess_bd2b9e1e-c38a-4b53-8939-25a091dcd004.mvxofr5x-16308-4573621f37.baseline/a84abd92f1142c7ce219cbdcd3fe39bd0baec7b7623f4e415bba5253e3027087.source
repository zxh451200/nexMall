package settlement

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strconv"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
	payclient "nextMall--git/plugins/payment"
)

// 对账差异类型。差异只用于人工核对，不参与对账闸门（Balanced 只管四项守恒），
// 因此差异再多也不会把返回码从 200 变成 409。
const (
	// DiscOrderNotFound 结算行指向的订单不存在（被删除或不属于当前租户）。
	DiscOrderNotFound = "order_not_found"
	// DiscMissingPayment 订单已进入结算态，但按父单查不到任何支付流水。
	DiscMissingPayment = "missing_payment"
	// DiscAmountMismatch 支付流水金额与订单 gross 不一致（少付是常见情况）。
	DiscAmountMismatch = "amount_mismatch"
	// DiscRefundMismatch 结算行快照的已退金额与订单当前已退金额不一致。
	DiscRefundMismatch = "refund_mismatch"
)

// Discrepancy 是一条对账差异：结算行快照与订单 / 支付流水的实际值对不上。
// 金额均为 minor units。expected 是"应该收到 / 应该是"的数，actual 是"实际查到"的数。
type Discrepancy struct {
	Type          string   `json:"type"`
	OrderNo       string   `json:"orderNo"`
	OrderID       idgen.ID `json:"orderId"`
	ExpectedMinor int64    `json:"expectedMinor"`
	ActualMinor   int64    `json:"actualMinor"`
	Detail        string   `json:"detail"`
}

// SetDiscrepancies 写入差异列表并同步计数。计数只由列表长度决定，
// 避免列表与 DiscrepancyCount 两处各算一遍而漂移；nil 也规范化为空数组，
// 保证 JSON 里恒为 [] 而不是 null。
func (r *Reconciliation) SetDiscrepancies(ds []Discrepancy) {
	if ds == nil {
		ds = make([]Discrepancy, 0)
	}
	r.Discrepancies = ds
	r.DiscrepancyCount = len(ds)
}

// classify 是差异归类的纯函数：输入结算行、订单视图、支付单与两次查询的错误，
// 返回该行命中的全部差异（正常行为空切片）。
//
// 归类顺序与优先级：
//  1. orderErr 是 404 -> order_not_found，不再往下判断（没有订单就没有后续比对）；
//  2. orderErr 是其它错误 -> 不归类，交调用方上抛，归类函数不吞基础设施错误；
//  3. 无支付单（404）且订单处于结算态 -> missing_payment；
//  4. 有支付单且金额 != 订单 gross -> amount_mismatch；
//  5. 订单已退 != 结算行已退 -> refund_mismatch（与上面两类可以同时命中）。
//
// 期望值取订单 gross（订单存在时它是权威值），订单不存在时才退回结算行快照的 gross。
func classify(row ReconLine, order *trade.OrderView, flow *payclient.OrderView, orderErr, flowErr error) []Discrepancy {
	out := make([]Discrepancy, 0, 2)

	if isNotFound(orderErr) {
		return append(out, Discrepancy{
			Type:          DiscOrderNotFound,
			OrderNo:       row.OrderNo,
			OrderID:       row.OrderID,
			ExpectedMinor: row.GrossMinor,
			ActualMinor:   0,
			Detail:        fmt.Sprintf("订单不存在或不属于当前租户，结算行 gross=%d 无订单可核对", row.GrossMinor),
		})
	}
	if orderErr != nil || order == nil {
		return out
	}

	if isNotFound(flowErr) {
		// 只有已进入结算态的订单"必须有流水"；pending / cancelled 没有流水是正常的。
		if isSettleable(order.Status) {
			out = append(out, Discrepancy{
				Type:          DiscMissingPayment,
				OrderNo:       row.OrderNo,
				OrderID:       row.OrderID,
				ExpectedMinor: order.TotalMinor,
				ActualMinor:   0,
				Detail:        fmt.Sprintf("订单状态 %s 但无支付流水，订单 gross=%d", order.Status, order.TotalMinor),
			})
		}
	} else if flowErr == nil && flow != nil && flow.AmountMinor != order.TotalMinor {
		out = append(out, Discrepancy{
			Type:          DiscAmountMismatch,
			OrderNo:       row.OrderNo,
			OrderID:       row.OrderID,
			ExpectedMinor: order.TotalMinor,
			ActualMinor:   flow.AmountMinor,
			Detail: fmt.Sprintf("支付单 %s 金额 %d ≠ 订单 gross %d（差额 %d）",
				flow.ChannelTxnID, flow.AmountMinor, order.TotalMinor, flow.AmountMinor-order.TotalMinor),
		})
	}

	if order.RefundedMinor != row.RefundedMinor {
		out = append(out, Discrepancy{
			Type:          DiscRefundMismatch,
			OrderNo:       row.OrderNo,
			OrderID:       row.OrderID,
			ExpectedMinor: row.RefundedMinor,
			ActualMinor:   order.RefundedMinor,
			Detail: fmt.Sprintf("结算行 refunded=%d ≠ 订单 refunded=%d",
				row.RefundedMinor, order.RefundedMinor),
		})
	}
	return out
}

// collectDiscrepancies 逐行对订单与支付流水取数并归类。非 404 的查询错误直接上抛：
// "查不到"（差异）和"查失败"（500）必须分开，不能把基础设施故障静默成一条差异或零差异。
// 这里是一行两次查询的 N+1，对账是低频人工操作，先保证语义清晰。
func (s *Service) collectDiscrepancies(ctx context.Context, r *Reconciliation) error {
	tradeSvc := trade.NewService(s.db)
	all := make([]Discrepancy, 0)
	for _, ln := range r.Lines {
		order, orderErr := tradeSvc.GetOrder(ctx, ln.OrderID)
		if orderErr != nil && !isNotFound(orderErr) {
			return orderErr
		}
		var flow *payclient.OrderView
		var flowErr error
		if orderErr == nil && order != nil {
			// 支付单按父单幂等键（trade_group/<groupId>）查，与支付插件的幂等口径一致。
			flow, flowErr = payclient.QueryByBiz(ctx, "trade_group", strconv.FormatInt(int64(order.GroupID), 10))
			if flowErr != nil && !isNotFound(flowErr) {
				return flowErr
			}
		}
		all = append(all, classify(ln, order, flow, orderErr, flowErr)...)
	}
	r.SetDiscrepancies(all)
	return nil
}

// isNotFound 只按业务错误的 HTTP 状态码判断 404，不匹配错误文案。
func isNotFound(err error) bool {
	var re *response.Error
	return errors.As(err, &re) && re.Status == http.StatusNotFound
}

// isSettleable 判断订单状态是否属于参与结算的四种状态。
func isSettleable(status string) bool {
	for _, st := range settleableStatuses {
		if status == st {
			return true
		}
	}
	return false
}
