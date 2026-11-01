package fulfillment

import (
	"strings"
	"testing"
	"time"

	"nextMall--git/internal/modules/trade"
)

// 本文件只测面单渲染纯函数，不连数据库。需要真实库的用例（跨租户 404、地址缺失订单）见 service_test.go。

func TestRenderLabelEscapesUserInput(t *testing.T) {
	shipped := time.Date(2025, 3, 4, 5, 6, 0, 0, time.UTC)
	page := renderLabel(labelData{
		ShopName:   `<script>alert("shop")</script>`,
		OrderNo:    `O-1<&>"`,
		Carrier:    `<img src=x onerror=alert(1)>`,
		TrackingNo: `1Z999AA10123456784`,
		ShippedAt:  &shipped,
		Address: &trade.AddressView{
			RecipientName: `<script>alert("name")</script>`,
			Phone:         `+14155550123`,
			Country:       `US`,
			Region1:       `<b>CA</b>`,
			Locality:      `San <i>Francisco</i>`,
			PostalCode:    `94107`,
			Street1:       `1 Main St <script>alert(2)</script>`,
			FreeText:      `Leave at <front> & "back" door`,
		},
	})

	// 任何用户输入都不得以裸标签形式出现。
	for _, raw := range []string{`<script>`, `<img`, `<b>`, `<i>`, `<front>`} {
		if strings.Contains(page, raw) {
			t.Fatalf("label contains unescaped markup %q:\n%s", raw, page)
		}
	}
	for _, want := range []string{
		`&lt;script&gt;`,             // 姓名 / 店铺名 / 订单号里的尖括号被转义
		`O-1&lt;&amp;&gt;&#34;`,      // 订单号里的 & 与双引号被转义
		`1Z999AA10123456784`,         // 运单号原样出现
		`&lt;front&gt;`,              // 自由文本转义
		`2025-03-04 05:06 UTC`,       // 发货时间
		`@page { size: 105mm 148mm;`, // A6 打印尺寸
	} {
		if !strings.Contains(page, want) {
			t.Fatalf("label missing %q", want)
		}
	}
	if strings.Contains(page, labelMissingText) {
		t.Fatal("complete address must not render the missing placeholder")
	}
	if strings.Contains(page, `class="alert"`) {
		t.Fatal("complete address must not render the top warning banner")
	}
}

func TestRenderLabelMissingAddress(t *testing.T) {
	page := renderLabel(labelData{OrderNo: "O-2", Carrier: "DHL", TrackingNo: "JD014600006281230982"})

	if got := strings.Count(page, labelMissingText); got != 2 {
		t.Fatalf("placeholder count = %d, want 2 (banner + ship-to block)", got)
	}
	alertAt := strings.Index(page, labelMissingText)
	mainAt := strings.Index(page, `<main class="label">`)
	if alertAt < 0 || mainAt < 0 || alertAt > mainAt {
		t.Fatalf("warning must appear above the label body: placeholder=%d main=%d", alertAt, mainAt)
	}
	if !strings.Contains(page, `class="missing"`) {
		t.Fatal("missing address must render the [ADDRESS MISSING] block")
	}
	if !strings.Contains(page, `JD014600006281230982`) {
		t.Fatal("tracking number must still be printed when address is missing")
	}
}

func TestRenderLabelEmptyAddressIsMissing(t *testing.T) {
	page := renderLabel(labelData{OrderNo: "O-3", Address: &trade.AddressView{}})
	if !strings.Contains(page, `class="missing"`) {
		t.Fatal("all-empty address must be treated as missing")
	}
}

func TestLocalityLine(t *testing.T) {
	cases := []struct {
		name string
		a    trade.AddressView
		want string
	}{
		{"city region postal", trade.AddressView{Locality: "SF", Region1: "CA", PostalCode: "94107"}, "SF, CA 94107"},
		{"no postal", trade.AddressView{Locality: "SF", Region1: "CA"}, "SF, CA"},
		{"postal only", trade.AddressView{PostalCode: "94107"}, "94107"},
		{"empty", trade.AddressView{}, ""},
		{"region only", trade.AddressView{Region1: "CA"}, "CA"},
		{"region2 kept", trade.AddressView{Region1: "CA", Region2: "SF County"}, "CA, SF County"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := localityLine(&tc.a); got != tc.want {
				t.Fatalf("localityLine = %q, want %q", got, tc.want)
			}
		})
	}
}

func TestFormatShippedAt(t *testing.T) {
	if got := formatShippedAt(nil); got != "—" {
		t.Fatalf("nil shipped at = %q", got)
	}
	ts := time.Date(2025, 12, 31, 23, 59, 0, 0, time.FixedZone("CST", 8*3600))
	if got := formatShippedAt(&ts); got != "2025-12-31 15:59 UTC" {
		t.Fatalf("shipped at = %q, want UTC normalized", got)
	}
}
