package settlement

import (
	"errors"
	"testing"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
	payclient "nextMall--git/plugins/payment"
)

// 本文件只测差异归类的纯函数 classify，不连数据库：订单与流水用字面量构造，
// 两次查询的"结果"用 error 注入。需要真实库的端到端用例见 recon_test.go 末尾的 skip 用例。

const testOrderID idgen.ID = 1001

func testRow(gross, refunded int64) ReconLine {
	return ReconLine{
		OrderID:         testOrderID,
		OrderNo:         "ORD-1001",
		GrossMinor:      gross,
		CommissionMinor: 50,
		RefundedMinor:   refunded,
		NetMinor:        gross - 50 - refunded,
	}
}

func testOrder(status string, total, refunded int64) *trade.OrderView {
	return &trade.OrderView{
		ID: testOrderID, OrderNo: "ORD-1001", GroupID: 9001,
		Status: status, TotalMinor: total, RefundedMinor: refunded, Currency: "USD", CurrencyExpert: 2,
	}
}

func testFlow(amount int64) *payclient.OrderView {
	return &payclient.OrderView{
		Channel: "mock", ChannelTxnID: "mock_abc123",
		AmountMinor: amount, Currency: "USD", Status: payclient.StatusPaid,
	}
}

const flowGoneCode = "payment.order_not_found"

func flowGone() error { return response.NotFound(flowGoneCode) }

// 五种场景各一条：正常、订单不存在、无支付单、金额不符、退款不符。
// 每个场景都断言命中类型、期望值 / 实际值，以及 DiscrepancyCount 等于列表长度。
func TestClassify(t *testing.T) {
	orderGone := response.NotFound("trade.order_not_found")

	cases := []struct {
		name       string
		row        ReconLine
		order      *trade.OrderView
		flow       *payclient.OrderView
		orderErr   error
		flowErr    error
		wantTypes  []string
		wantExpect int64
		wantActual int64
	}{
		{
			name:  "正常：订单、流水、退款三方一致",
			row:   testRow(1000, 0),
			order: testOrder(trade.OrderPaid, 1000, 0),
			flow:  testFlow(1000),
		},
		{
			name:       "订单不存在：期望取结算行 gross，实际 0",
			row:        testRow(1000, 0),
			orderErr:   orderGone,
			wantTypes:  []string{DiscOrderNotFound},
			wantExpect: 1000,
			wantActual: 0,
		},
		{
			name:       "无流水：结算态订单查不到支付流水",
			row:        testRow(1000, 0),
			order:      testOrder(trade.OrderShipped, 1000, 0),
			flowErr:    flowGone(),
			wantTypes:  []string{DiscMissingPayment},
			wantExpect: 1000,
			wantActual: 0,
		},
		{
			name:       "金额不符：流水少付",
			row:        testRow(1000, 0),
			order:      testOrder(trade.OrderDone, 1000, 0),
			flow:       testFlow(900),
			wantTypes:  []string{DiscAmountMismatch},
			wantExpect: 1000,
			wantActual: 900,
		},
		{
			name:       "退款不符：订单已退多于结算行快照",
			row:        testRow(1000, 100),
			order:      testOrder(trade.OrderRefunded, 1000, 200),
			flow:       testFlow(1000),
			wantTypes:  []string{DiscRefundMismatch},
			wantExpect: 100,
			wantActual: 200,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := classify(tc.row, tc.order, tc.flow, tc.orderErr, tc.flowErr)

			r := &Reconciliation{Lines: []ReconLine{tc.row}, OrderCount: 1}
			r.SetDiscrepancies(got)
			if r.DiscrepancyCount != len(r.Discrepancies) {
				t.Fatalf("DiscrepancyCount = %d, len(Discrepancies) = %d", r.DiscrepancyCount, len(r.Discrepancies))
			}
			if len(got) != len(tc.wantTypes) {
				t.Fatalf("差异数 = %d, want %d, got %+v", len(got), len(tc.wantTypes), got)
			}
			for i, want := range tc.wantTypes {
				if got[i].Type != want {
					t.Fatalf("第 %d 条差异类型 = %q, want %q", i+1, got[i].Type, want)
				}
			}
			if len(tc.wantTypes) == 0 {
				if got == nil {
					t.Fatal("正常行也必须返回空切片而不是 nil（JSON 要输出 []）")
				}
				return
			}
			d := got[0]
			if d.OrderNo != tc.row.OrderNo || d.OrderID != tc.row.OrderID {
				t.Fatalf("差异未带上结算行的订单标识: %+v", d)
			}
			if d.ExpectedMinor != tc.wantExpect || d.ActualMinor != tc.wantActual {
				t.Fatalf("expected/actual = %d/%d, want %d/%d", d.ExpectedMinor, d.ActualMinor, tc.wantExpect, tc.wantActual)
			}
			if d.Detail == "" {
				t.Fatal("差异必须带有人工核对用的 detail")
			}
		})
	}
}

// 边界：不该报差异的情况一律不报——非结算态订单缺流水是正常的、非 404 的查询错误由调用方上抛、
// 流水金额大于订单同样算金额不符；两种差异可以同时命中。
func TestClassifyEdges(t *testing.T) {
	orderGone := response.NotFound("trade.order_not_found")
	dbDown := errors.New("connection refused")

	cases := []struct {
		name      string
		row       ReconLine
		order     *trade.OrderView
		flow      *payclient.OrderView
		orderErr  error
		flowErr   error
		wantTypes []string
	}{
		{
			name:    "pending 订单无流水不报差异",
			row:     testRow(1000, 0),
			order:   testOrder(trade.OrderPending, 1000, 0),
			flowErr: flowGone(),
		},
		{
			name:      "非 404 的订单查询错误不归类",
			row:       testRow(1000, 0),
			orderErr:  dbDown,
			wantTypes: nil,
		},
		{
			name:      "非 404 的流水查询错误不归类",
			row:       testRow(1000, 0),
			order:     testOrder(trade.OrderPaid, 1000, 0),
			flowErr:   dbDown,
			wantTypes: nil,
		},
		{
			name:      "流水多收也算金额不符",
			row:       testRow(1000, 0),
			order:     testOrder(trade.OrderPaid, 1000, 0),
			flow:      testFlow(1200),
			wantTypes: []string{DiscAmountMismatch},
		},
		{
			name:      "金额与退款同时不符时两条都报",
			row:       testRow(1000, 0),
			order:     testOrder(trade.OrderRefunded, 1000, 300),
			flow:      testFlow(800),
			wantTypes: []string{DiscAmountMismatch, DiscRefundMismatch},
		},
		{
			name:      "订单不存在时不再叠加退款差异",
			row:       testRow(1000, 100),
			orderErr:  orderGone,
			wantTypes: []string{DiscOrderNotFound},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := classify(tc.row, tc.order, tc.flow, tc.orderErr, tc.flowErr)
			if len(got) != len(tc.wantTypes) {
				t.Fatalf("差异数 = %d, want %d, got %+v", len(got), len(tc.wantTypes), got)
			}
			for i, want := range tc.wantTypes {
				if got[i].Type != want {
					t.Fatalf("第 %d 条差异类型 = %q, want %q", i+1, got[i].Type, want)
				}
			}
		})
	}
}

// SetDiscrepancies 是计数与列表的唯一同步点：nil 归一化为空数组，计数恒等于长度。
func TestSetDiscrepanciesKeepsCountInSync(t *testing.T) {
	r := &Reconciliation{}
	r.SetDiscrepancies(nil)
	if r.Discrepancies == nil || r.DiscrepancyCount != 0 {
		t.Fatalf("nil 应归一化为空数组且计数为 0, got %#v / %d", r.Discrepancies, r.DiscrepancyCount)
	}

	ds := []Discrepancy{{Type: DiscOrderNotFound}, {Type: DiscRefundMismatch}}
	r.SetDiscrepancies(ds)
	if r.DiscrepancyCount != len(ds) || len(r.Discrepancies) != len(ds) {
		t.Fatalf("计数 = %d, 列表 = %d, want %d", r.DiscrepancyCount, len(r.Discrepancies), len(ds))
	}
}
