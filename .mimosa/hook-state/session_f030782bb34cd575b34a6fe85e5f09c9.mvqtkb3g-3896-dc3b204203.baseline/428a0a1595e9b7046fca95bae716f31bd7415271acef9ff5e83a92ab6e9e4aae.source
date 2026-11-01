package customs

import (
	"bytes"
	"strings"
	"testing"
)

// 本文件只测 PDF 发票渲染纯函数，不连数据库。
// 内容流未压缩（renderInvoicePDF 里 SetCompression(false)），因此可以直接在字节里做文本断言。

func TestRenderInvoicePDF(t *testing.T) {
	decl := &Declaration{
		DeclarationNo: "D20261022102030ABCDEF", Incoterm: IncotermDDP,
		SellerVATNo: "DE123456", BuyerTaxID: "US654321", ResponsiblePerson: "Alice",
		Currency: "USD", CurrencyExpert: 2, TotalValueMinor: 9000,
	}
	items := []DeclarationItem{
		{HSCode: "610910", OriginCountry: "US", DescEN: "Cotton Tee", Qty: 2, UnitValueMinor: 3000},
		{HSCode: "620342", OriginCountry: "US", DescEN: "Trousers", Qty: 1, UnitValueMinor: 4000},
	}
	inv := BuildInvoice(decl, items, "SO-2026-0001")

	// 纯函数里能算的部分先算清：行金额合计必须等于总额（BuildInvoice 的分摊保证）。
	var sum int64
	for _, item := range inv.Items {
		sum += item.LineValueMinor
	}
	if sum != inv.TotalMinor {
		t.Fatalf("sum(lineValueMinor) = %d, want total %d", sum, inv.TotalMinor)
	}

	raw, err := renderInvoicePDF(inv)
	if err != nil {
		t.Fatalf("renderInvoicePDF: %v", err)
	}
	if len(raw) == 0 {
		t.Fatal("pdf is empty")
	}
	if !bytes.HasPrefix(raw, []byte("%PDF-")) {
		t.Fatal("pdf must start with %PDF-")
	}
	if !bytes.HasSuffix(bytes.TrimSpace(raw), []byte("%%EOF")) {
		t.Fatalf("pdf must end with %q", "%%EOF")
	}

	doc := string(raw)
	for _, want := range []string{
		"COMMERCIAL INVOICE",
		"Invoice No",
		"Declaration No",
		"Order No",
		"Incoterm",
		"Currency",
		"HS Code",
		"Description",
		"Origin",
		"Qty",
		"Unit Value",
		"Line Value",
		"SO-2026-0001",          // 订单号
		"D20261022102030ABCDEF", // 报关单 / 发票号
		"DDP",                   // 贸易术语
		"610910",                // HS 编码
		"Cotton Tee",            // 品名
		"90.00",                 // 合计（9000 分）
		"Page 1 of 1",           // 页脚页码
		invoicePDFFooter,        // 页脚 ASCII 降级声明
	} {
		if !strings.Contains(doc, want) {
			t.Fatalf("invoice pdf missing %q", want)
		}
	}
	// 合计行标签是 "TOTAL (USD)"，括号在 PDF 字面量字符串里被转义成 \( \)，所以分开断言。
	if !strings.Contains(doc, "TOTAL") || !strings.Contains(doc, "USD") {
		t.Fatal("total row must print TOTAL and the currency code")
	}
	// 纯 ASCII 发票不应注册 / 嵌入 Unicode 字体（负控制：懒加载真的没触发）。
	if strings.Contains(doc, "FontFile2") {
		t.Fatal("ascii-only invoice must not embed an unicode font")
	}
}

func TestRenderInvoicePDFUnicode(t *testing.T) {
	decl := &Declaration{
		DeclarationNo: "D20261022102030ZZZZZZ", Incoterm: IncotermDDU,
		ResponsiblePerson: "张三", Currency: "USD", TotalValueMinor: 1000,
	}
	items := []DeclarationItem{
		{HSCode: "610910", OriginCountry: "US", DescEN: "棉质T恤", Qty: 1, UnitValueMinor: 1000},
	}
	raw, err := renderInvoicePDF(BuildInvoice(decl, items, "SO-2026-0003"))
	if err != nil {
		t.Fatalf("renderInvoicePDF: %v", err)
	}
	doc := string(raw)
	if !strings.Contains(doc, "FontFile2") || !strings.Contains(doc, "Identity-H") {
		t.Fatal("unicode invoice must embed a TTF subset with CID encoding")
	}
	for _, bad := range []string{"(?) Tj", "(??) Tj"} {
		if strings.Contains(doc, bad) {
			t.Fatalf("unicode text must not degrade: found %q", bad)
		}
	}
	if !strings.Contains(doc, invoicePDFFooter) {
		t.Fatal("footer is missing")
	}
}

func TestRenderInvoicePDFPaginates(t *testing.T) {
	const lineCount = 60
	items := make([]DeclarationItem, lineCount)
	for i := range items {
		items[i] = DeclarationItem{
			HSCode: "610910", OriginCountry: "US", DescEN: "Cotton Tee",
			Qty: 1, UnitValueMinor: 1000,
		}
	}
	decl := &Declaration{
		DeclarationNo: "D20261022102030PAGE01", Incoterm: IncotermDDP,
		Currency: "USD", TotalValueMinor: lineCount * 1000,
	}
	raw, err := renderInvoicePDF(BuildInvoice(decl, items, "SO-2026-0004"))
	if err != nil {
		t.Fatalf("renderInvoicePDF: %v", err)
	}
	doc := string(raw)
	if !strings.Contains(doc, "Page 2 of") {
		t.Fatal("60 rows must spill onto a second page")
	}
	if got := strings.Count(doc, invoicePDFFooter); got < 2 {
		t.Fatalf("every page needs the footer, got %d occurrences", got)
	}
	// 表头必须在续页重画，否则第二页的列无从对照。
	if got := strings.Count(doc, "(Line Value)"); got < 2 {
		t.Fatalf("table header must repeat on every page, got %d", got)
	}
	if !strings.Contains(doc, "600.00") {
		t.Fatal("total must be 600.00 for 60 lines of 10.00")
	}
}

func TestInvoicePDFFilename(t *testing.T) {
	cases := []struct{ in, want string }{
		{"D20261022102030ABCDEF", "invoice-D20261022102030ABCDEF.pdf"},
		{`D1"<x>`, "invoice-D1__x_.pdf"}, // 引号 / 尖括号换成 '_'，防止响应头注入
		{"报关单-1", "invoice-___-1.pdf"},   // 每个非 ASCII 字符换成一个 '_'
		{"", "invoice-unknown.pdf"},
	}
	for _, tc := range cases {
		t.Run(tc.in, func(t *testing.T) {
			if got := invoicePDFFilename(tc.in); got != tc.want {
				t.Fatalf("invoicePDFFilename(%q) = %q, want %q", tc.in, got, tc.want)
			}
		})
	}
}

func TestPDFMoney(t *testing.T) {
	cases := []struct {
		minor int64
		want  string
	}{
		{0, "0.00"},
		{5, "0.05"},
		{100, "1.00"},
		{123456, "1,234.56"},
		{123456789, "1,234,567.89"},
		{-1234, "-12.34"},
	}
	for _, tc := range cases {
		if got := pdfMoney(tc.minor); got != tc.want {
			t.Fatalf("pdfMoney(%d) = %q, want %q", tc.minor, got, tc.want)
		}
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
