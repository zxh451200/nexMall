package settlement

import (
	"encoding/csv"
	"math"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"nextMall--git/core"
)

// 本文件只测对账视图的纯函数（金额格式化、CSV 渲染、对账闸门），不连数据库。
// 需要真实库的用例见文件末尾的 TestReconciliationAgainstDatabase，默认跳过。

func readCSV(t *testing.T, body string) [][]string {
	t.Helper()
	rd := csv.NewReader(strings.NewReader(strings.TrimPrefix(body, csvBOM)))
	rd.FieldsPerRecord = -1
	recs, err := rd.ReadAll()
	if err != nil {
		t.Fatalf("CSV 不能被标准库解析: %v\n%s", err, body)
	}
	return recs
}

func TestFormatMinor(t *testing.T) {
	cases := []struct {
		name  string
		minor int64
		exp   int
		want  string
	}{
		{"USD 两位", 3998, 2, "39.98"},
		{"USD 尾零补满", 1200, 2, "12.00"},
		{"USD 零", 0, 2, "0.00"},
		{"USD 负值", -3998, 2, "-39.98"},
		{"KWD 三位", 12345, 3, "12.345"},
		{"KWD 三位补零", 5, 3, "0.005"},
		{"KWD 负三位", -5, 3, "-0.005"},
		{"JPY 零位", 1999, 0, "1999"},
		{"JPY 零值", 0, 0, "0"},
		{"脏数据负精度按 0 位", 7, -3, "7"},
		{"脏数据超大精度被夹住", 1, 99, "0.000001"},
		{"最小整数不溢出", math.MinInt64, 2, "-92233720368547758.08"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := formatMinor(tc.minor, tc.exp); got != tc.want {
				t.Fatalf("formatMinor(%d, %d) = %q, want %q", tc.minor, tc.exp, got, tc.want)
			}
		})
	}
}

// 对账视图：表头、明细、TOTAL 行与 BOM 前缀一次验完；用标准库 CSV 解析器回读，
// 顺带保证引号规则是合法的 RFC 4180。
func TestRenderCSV(t *testing.T) {
	r := &Reconciliation{
		SettlementID:    42,
		Currency:        "USD",
		CurrencyExpert:  2,
		GrossMinor:      16097,
		CommissionMinor: 805,
		RefundMinor:     1000,
		NetMinor:        14292,
		OrderCount:      2,
		Lines: []ReconLine{
			{OrderNo: "ORD-1001", GrossMinor: 3998, CommissionMinor: 200, RefundedMinor: 0, NetMinor: 3798},
			{OrderNo: "ORD-1002", GrossMinor: 12099, CommissionMinor: 605, RefundedMinor: 1000, NetMinor: 10494},
		},
	}
	body := RenderCSV(r)
	if !strings.HasPrefix(body, "\xEF\xBB\xBF") {
		t.Fatalf("缺少 UTF-8 BOM，前几个字节: %q", body[:min(len(body), 8)])
	}

	recs := readCSV(t, body)
	want := [][]string{
		{"order_no", "gross", "commission", "refunded", "net", "currency"},
		{"ORD-1001", "39.98", "2.00", "0.00", "37.98", "USD"},
		{"ORD-1002", "120.99", "6.05", "10.00", "104.94", "USD"},
		{"TOTAL", "160.97", "8.05", "10.00", "142.92", "USD"},
	}
	if len(recs) != len(want) {
		t.Fatalf("行数 = %d, want %d\n%s", len(recs), len(want), body)
	}
	for i := range want {
		if strings.Join(recs[i], "|") != strings.Join(want[i], "|") {
			t.Fatalf("第 %d 行 = %v, want %v", i+1, recs[i], want[i])
		}
	}

	// TOTAL 行等于明细四项累加（导出前的最后一道算术校验）。
	var gross, commission, refunded, net int64
	for _, l := range r.Lines {
		gross += l.GrossMinor
		commission += l.CommissionMinor
		refunded += l.RefundedMinor
		net += l.NetMinor
	}
	total := recs[len(recs)-1]
	if total[0] != "TOTAL" ||
		total[1] != formatMinor(gross, 2) || total[2] != formatMinor(commission, 2) ||
		total[3] != formatMinor(refunded, 2) || total[4] != formatMinor(net, 2) || total[5] != "USD" {
		t.Fatalf("TOTAL 行 = %v，与明细累加不一致", total)
	}
}

// 空明细也要有表头与 TOTAL 行，金额为 0。
func TestRenderCSVEmpty(t *testing.T) {
	cases := []struct {
		name  string
		cur   string
		exp   int
		total []string
	}{
		{"USD 空单据", "USD", 2, []string{"TOTAL", "0.00", "0.00", "0.00", "0.00", "USD"}},
		{"JPY 空单据", "JPY", 0, []string{"TOTAL", "0", "0", "0", "0", "JPY"}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			body := RenderCSV(&Reconciliation{Currency: tc.cur, CurrencyExpert: tc.exp})
			if !strings.HasPrefix(body, csvBOM) {
				t.Fatal("空单据也必须带 BOM")
			}
			recs := readCSV(t, body)
			if len(recs) != 2 {
				t.Fatalf("行数 = %d, want 2（表头 + TOTAL）\n%s", len(recs), body)
			}
			if strings.Join(recs[0], "|") != strings.Join(csvHeader, "|") {
				t.Fatalf("表头 = %v, want %v", recs[0], csvHeader)
			}
			if strings.Join(recs[1], "|") != strings.Join(tc.total, "|") {
				t.Fatalf("TOTAL = %v, want %v", recs[1], tc.total)
			}
		})
	}
}

// 三个币种精度都要在 CSV 里体现：KWD 3 位、JPY 0 位。
func TestRenderCSVCurrencyPrecision(t *testing.T) {
	body := RenderCSV(&Reconciliation{
		Currency: "KWD", CurrencyExpert: 3, OrderCount: 1,
		GrossMinor: 12345, CommissionMinor: 617, RefundMinor: 0, NetMinor: 11728,
		Lines: []ReconLine{{OrderNo: "K-1", GrossMinor: 12345, CommissionMinor: 617, NetMinor: 11728}},
	})
	recs := readCSV(t, body)
	if got := strings.Join(recs[1], "|"); got != "K-1|12.345|0.617|0.000|11.728|KWD" {
		t.Fatalf("KWD 明细 = %q", got)
	}

	body = RenderCSV(&Reconciliation{
		Currency: "JPY", CurrencyExpert: 0, OrderCount: 1,
		GrossMinor: 1999, CommissionMinor: 100, NetMinor: 1899,
		Lines: []ReconLine{{OrderNo: "J-1", GrossMinor: 1999, CommissionMinor: 100, NetMinor: 1899}},
	})
	recs = readCSV(t, body)
	if got := strings.Join(recs[1], "|"); got != "J-1|1999|100|0|1899|JPY" {
		t.Fatalf("JPY 明细 = %q", got)
	}
}

// 逗号 / 双引号 / 换行的字段必须加引号，内部双引号写成两个；回读后原文不变。
func TestRenderCSVQuoting(t *testing.T) {
	names := []string{
		`ORD-1001, "gift"`,
		"two\nlines",
		"plain",
	}
	r := &Reconciliation{
		Currency: "USD", CurrencyExpert: 2, OrderCount: len(names),
		GrossMinor: 1000, CommissionMinor: 50, RefundMinor: 0, NetMinor: 950,
		Lines: []ReconLine{
			{OrderNo: names[0], GrossMinor: 500, CommissionMinor: 50, NetMinor: 450},
			{OrderNo: names[1], GrossMinor: 500, NetMinor: 500},
			{OrderNo: names[2]},
		},
	}
	body := RenderCSV(r)

	if !strings.Contains(body, `"ORD-1001, ""gift"""`) {
		t.Fatalf("逗号 + 引号字段未按 RFC 4180 转义:\n%s", body)
	}
	if !strings.Contains(body, "\"two\nlines\"") {
		t.Fatalf("换行字段未加引号:\n%s", body)
	}
	if !strings.Contains(body, "\nplain,0.00,") {
		t.Fatalf("普通字段不应加引号:\n%s", body)
	}

	recs := readCSV(t, body)
	if len(recs) != len(names)+2 {
		t.Fatalf("行数 = %d, want %d", len(recs), len(names)+2)
	}
	for i, name := range names {
		if recs[i+1][0] != name {
			t.Fatalf("第 %d 条明细订单号回读 = %q, want %q", i+1, recs[i+1][0], name)
		}
	}

	// 交付样例：订单号含逗号与双引号，金额按 2 位小数。
	sample := &Reconciliation{
		Currency: "USD", CurrencyExpert: 2, OrderCount: 1,
		GrossMinor: 3998, CommissionMinor: 200, NetMinor: 3798,
		Lines: []ReconLine{{OrderNo: `ORD-1001, "gift"`, GrossMinor: 3998, CommissionMinor: 200, NetMinor: 3798}},
	}
	t.Logf("RenderCSV 样例（BOM 已省略，共 3 行）:\n%s", strings.TrimPrefix(RenderCSV(sample), csvBOM))
}

// 对账闸门：明细与单据头严格相等才算平账。
func TestReconciliationBalanced(t *testing.T) {
	base := func() *Reconciliation {
		return &Reconciliation{
			Currency: "USD", CurrencyExpert: 2, OrderCount: 1,
			GrossMinor: 1000, CommissionMinor: 50, RefundMinor: 100, NetMinor: 850,
			Lines: []ReconLine{{OrderNo: "A", GrossMinor: 1000, CommissionMinor: 50, RefundedMinor: 100, NetMinor: 850}},
		}
	}
	if !base().Balanced() {
		t.Fatal("明细与单据头一致的账应判为平账")
	}
	if (&Reconciliation{}).Balanced() != true {
		t.Fatal("空明细空单据（0 == 0）应判为平账")
	}
	if (*Reconciliation)(nil).Balanced() {
		t.Fatal("nil 应判为不平")
	}

	cases := []struct {
		name string
		edit func(r *Reconciliation)
	}{
		{"gross 不一致", func(r *Reconciliation) { r.GrossMinor++ }},
		{"commission 不一致", func(r *Reconciliation) { r.CommissionMinor-- }},
		{"refund 不一致", func(r *Reconciliation) { r.RefundMinor++ }},
		{"net 不一致", func(r *Reconciliation) { r.NetMinor-- }},
		{"明细条数不一致", func(r *Reconciliation) { r.OrderCount = 2 }},
		{"明细金额被改", func(r *Reconciliation) { r.Lines[0].GrossMinor = 1001 }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r := base()
			tc.edit(r)
			if r.Balanced() {
				t.Fatal("不平的账必须被拦下")
			}
		})
	}
}

// TestRegisterRoutes 只装配路由，不连库：确认对账两个 GET 与既有 :id 路由不冲突（Gin 冲突会 panic）。
func TestRegisterRoutes(t *testing.T) {
	gin.SetMode(gin.TestMode)
	e := gin.New()
	module{}.Register(e.Group("/api/v1"), &core.Deps{})

	got := make(map[string]bool, len(e.Routes()))
	for _, rt := range e.Routes() {
		got[rt.Method+" "+rt.Path] = true
	}
	for _, want := range []string{
		"GET /api/v1/settlements/:id/reconciliation",
		"GET /api/v1/settlements/:id/reconciliation.csv",
	} {
		if !got[want] {
			t.Fatalf("路由 %q 未注册，实际路由: %v", want, got)
		}
	}
}

// TestReconciliationAgainstDatabase 预留连库用例：明细与单据头一致时返回视图，
// 被改坏的账返回 409 settlement.recon_mismatch，跨租户返回 404；默认跳过。
func TestReconciliationAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库与租户上下文：验证 biz_settlement / biz_settlement_item 对账视图与 404；默认跳过")
}
