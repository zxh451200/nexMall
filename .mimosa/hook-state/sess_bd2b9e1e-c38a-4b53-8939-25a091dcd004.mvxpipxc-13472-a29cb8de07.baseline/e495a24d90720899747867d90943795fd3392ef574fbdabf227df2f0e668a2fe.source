package fulfillment

import (
	"bytes"
	"strings"
	"testing"
	"time"

	"nextMall--git/internal/modules/trade"
)

// 本文件只测 PDF 面单渲染纯函数，不连数据库。
// 内容流未压缩（renderLabelPDF 里 SetCompression(false)），因此可以直接在字节里做文本断言。

func TestRenderLabelPDFIsA6AndUnicode(t *testing.T) {
	shipped := time.Date(2025, 3, 4, 5, 6, 0, 0, time.UTC)
	raw, err := renderLabelPDF(labelData{
		ShopName:   "Nex 商铺",
		OrderNo:    "SO-2026-0001",
		Carrier:    "DHL",
		TrackingNo: "JD014600006281230982",
		ShippedAt:  &shipped,
		Address: &trade.AddressView{
			RecipientName: "张三",
			Phone:         "+8613800000000",
			Country:       "CN",
			Locality:      "上海",
			PostalCode:    "200000",
			Street1:       "Calle Ñ 5",
		},
	})
	if err != nil {
		t.Fatalf("renderLabelPDF: %v", err)
	}
	if len(raw) == 0 {
		t.Fatal("pdf is empty")
	}
	if !bytes.HasPrefix(raw, []byte("%PDF-")) {
		t.Fatal("pdf must start with %PDF-")
	}

	doc := string(raw)
	for _, want := range []string{
		"SO-2026-0001",         // 订单号
		"DHL",                  // 承运商
		"JD014600006281230982", // 运单号
		"2025-03-04 05:06 UTC", // 发货时间（UTC）
		"CN",                   // 国家（纯 ASCII 行仍可用字面量检索）
		"297.6",                // A6 竖版宽度（MediaBox）
		"419.5",                // A6 竖版高度（MediaBox）
		labelPDFFooter,         // 页脚说明
		"FontFile2",            // 内嵌了 TTF 子集
		"Identity-H",           // Type0 / CID 编码
	} {
		if !strings.Contains(doc, want) {
			t.Fatalf("pdf missing %q", want)
		}
	}

	// 中文/阿语不能再被降级成 '?'。
	for _, bad := range []string{"(?) Tj", "(??) Tj", "(???) Tj"} {
		if strings.Contains(doc, bad) {
			t.Fatalf("unicode text must not degrade: found %q", bad)
		}
	}

	if strings.Contains(doc, labelMissingText) {
		t.Fatal("complete address must not render the missing placeholder")
	}
}

func TestRenderLabelPDFMissingAddress(t *testing.T) {
	raw, err := renderLabelPDF(labelData{OrderNo: "SO-2026-0002", Carrier: "DHL"})
	if err != nil {
		t.Fatalf("renderLabelPDF: %v", err)
	}
	doc := string(raw)
	for _, want := range []string{
		labelMissingText,
		"Recipient address is not recorded for this order.",
		"Do not hand the parcel to the carrier.",
		labelPDFFooter,
	} {
		if !strings.Contains(doc, want) {
			t.Fatalf("missing-address pdf missing %q", want)
		}
	}
}

func TestRenderLabelPDFEmptyFieldsUseAsciiDash(t *testing.T) {
	raw, err := renderLabelPDF(labelData{})
	if err != nil {
		t.Fatalf("renderLabelPDF: %v", err)
	}
	doc := string(raw)
	// 空字段必须是 '-'，不能变成 '?/??'。
	if strings.Contains(doc, "(?) Tj") || strings.Contains(doc, "(??) Tj") {
		t.Fatalf("empty fields must degrade to '-', got %q", doc)
	}
	if !strings.Contains(doc, "(-)") {
		t.Fatal("empty fields must render a '-' placeholder")
	}
	if !strings.Contains(doc, "(SHIPPED AT)") {
		t.Fatal("shipped-at label is missing")
	}
	// 纯 ASCII 文档不应注册 / 嵌入 Unicode 字体（负控制：懒加载真的没触发）。
	if strings.Contains(doc, "FontFile2") {
		t.Fatal("ascii-only label must not embed an unicode font")
	}
}

func TestLabelPDFFilename(t *testing.T) {
	cases := []struct{ in, want string }{
		{"SO-2026-0001", "label-SO-2026-0001.pdf"},
		{`O 1"<x>`, "label-O_1__x_.pdf"}, // 空格 / 引号 / 尖括号换成 '_'，防止响应头注入
		{"订单-1", "label-__-1.pdf"},       // 每个非 ASCII 字符换成一个 '_'
		{"", "label-unknown-order.pdf"},
	}
	for _, tc := range cases {
		t.Run(tc.in, func(t *testing.T) {
			if got := labelPDFFilename(tc.in); got != tc.want {
				t.Fatalf("labelPDFFilename(%q) = %q, want %q", tc.in, got, tc.want)
			}
		})
	}
}

func TestPDFClean(t *testing.T) {
	cases := []struct{ in, want string }{
		{"Plain ASCII 123", "Plain ASCII 123"},
		{"张三", "张三"},
		{"Calle Ñ 5", "Calle Ñ 5"},
		{"A\nB\tC\rD", "A B C D"},
		{"a\x00b\x1fc", "abc"},
		{"", ""},
	}
	for _, tc := range cases {
		if got := pdfClean(tc.in); got != tc.want {
			t.Fatalf("pdfClean(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}
