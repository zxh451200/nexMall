package customs

import (
	"bytes"
	"fmt"
	"strings"

	"github.com/go-pdf/fpdf"

	"nextMall--git/internal/pkg/pdfkit"
)

// 本文件把 InvoiceView 渲染成 A4 竖版商业发票 PDF；JSON 版本（GET /declarations/:id/invoice）保持不变。
//
// 【Unicode】非 ASCII 文本走内嵌 OFL 字体：中文用 Noto Sans SC，阿拉伯语用 Amiri 并做
// 上下文选形 + RTL 视觉顺序（金额/单号保持原顺序）。ASCII 文档不注册字体，仍走 Helvetica。

const (
	// A4 竖版 210mm x 297mm，单位 pt。
	invoicePDFPageWidth  = 595.3
	invoicePDFPageHeight = 841.9
	invoicePDFMargin     = 40.0
	// invoicePDFFooter 是每页都带的说明：JSON 仍是机读的完整版本。用纯 ASCII，
	// 保证页脚与页码始终走核心字体、可被文本检索。
	invoicePDFFooter = "Unicode PDF - JSON remains the reference copy"
)

// 明细表各列宽度（pt）。除 Line Value 外都是固定宽度，Line Value 吃掉剩余宽度，
// 保证六列严格铺满正文宽度（A4 减去左右页边距 = 515.3pt）。
const (
	invoiceColHS     = 78.0
	invoiceColDesc   = 190.0
	invoiceColOrigin = 55.0
	invoiceColQty    = 45.0
	invoiceColUnit   = 70.0
	invoiceRowHeight = 18.0
)

// renderInvoicePDF 是纯函数：入参是已经组装好的 InvoiceView（见 BuildInvoice），不碰数据库。
// 金额字段都是「分」，输出时统一转成两位小数的主币单位。
func renderInvoicePDF(inv InvoiceView) ([]byte, error) {
	pdf := fpdf.NewCustom(&fpdf.InitType{
		UnitStr: "pt",
		Size:    fpdf.SizeType{Wd: invoicePDFPageWidth, Ht: invoicePDFPageHeight},
	})
	// 不压缩内容流：发票只有几十 KB，未压缩时文本可直接检索，便于测试与线上排障。
	pdf.SetCompression(false)
	pdf.SetMargins(0, 0, 0)
	pdf.SetAutoPageBreak(false, 0)
	pdf.AddPage()
	if invoiceNeedsUnicode(inv) {
		pdfkit.Register(pdf)
	}
	pdf.SetTextColor(17, 17, 17)
	pdf.SetDrawColor(17, 17, 17)

	left := invoicePDFMargin
	right := invoicePDFPageWidth - invoicePDFMargin
	width := right - left
	// 正文下限：再往下会撞上页脚声明。
	contentBottom := invoicePDFPageHeight - 56

	y := invoicePDFMargin

	// 标题
	pdf.SetFont("helvetica", "B", 20)
	pdfText(pdf, left, y+18, "COMMERCIAL INVOICE")
	pdf.SetLineWidth(1.2)
	pdf.Line(left, y+28, right, y+28)
	y += 44

	// 表头字段：两列四行。
	fields := invoiceHeaderFields(inv)
	columnWidth := (width - 24) / 2
	for i, f := range fields {
		col := i % 2
		row := i / 2
		x := left + float64(col)*(columnWidth+24)
		base := y + float64(row)*26
		pdf.SetFont("helvetica", "", 7)
		pdf.SetTextColor(85, 85, 85)
		pdfText(pdf, x, base+8, pdfClean(f.label))
		pdf.SetTextColor(17, 17, 17)
		pdf.SetFont("helvetica", "B", 10.5)
		pdfkit.TextAuto(pdf, x, x+columnWidth, base+21, pdfOrDashPDF(f.value), columnWidth)
	}
	rows := (len(fields) + 1) / 2
	y += float64(rows)*26 + 6
	pdf.SetLineWidth(0.6)
	pdf.Line(left, y, right, y)
	y += 14

	// 明细表
	y = writeInvoiceTableHeader(pdf, left, y, width)
	for _, item := range inv.Items {
		if y+invoiceRowHeight > contentBottom {
			pdf.AddPage()
			y = invoicePDFMargin + 12
			y = writeInvoiceTableHeader(pdf, left, y, width)
		}
		y = writeInvoiceRow(pdf, left, y, width, item)
	}

	// 合计行：金额守恒由 BuildInvoice 保证 sum(lineValueMinor) == totalMinor。
	if y+34 > contentBottom {
		pdf.AddPage()
		y = invoicePDFMargin + 12
		y = writeInvoiceTableHeader(pdf, left, y, width)
	}
	y += 10
	pdf.SetLineWidth(1)
	pdf.Line(left, y, right, y)
	pdf.SetFont("helvetica", "B", 10.5)
	pdfTextRight(pdf, left+width-invoiceColLineWidth(width)-8, y+16, "TOTAL ("+pdfClean(pdfOrDashPDF(inv.Currency))+")")
	pdf.SetFont("helvetica", "B", 11)
	pdfTextRight(pdf, right, y+16, pdfMoney(inv.TotalMinor))

	writeInvoiceFooters(pdf, left, right)

	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, fmt.Errorf("customs: render invoice pdf: %w", err)
	}
	if buf.Len() == 0 {
		return nil, fmt.Errorf("customs: render invoice pdf: empty output")
	}
	return buf.Bytes(), nil
}

// invoiceField 是表头的一个「标签 + 值」字段。
type invoiceField struct{ label, value string }

// invoiceHeaderFields 返回表头字段。InvoiceView.InvoiceNo 就是报关单号
// （BuildInvoice 直接取 DeclarationNo），所以两行同值；这里显式各印一行，
// 便于报关员按「Invoice / Declaration No」两个口径核对。
func invoiceHeaderFields(inv InvoiceView) []invoiceField {
	return []invoiceField{
		{"Invoice No", inv.InvoiceNo},
		{"Declaration No", inv.InvoiceNo},
		{"Order No", inv.OrderNo},
		{"Incoterm", inv.Incoterm},
		{"Currency", inv.Currency},
		{"Seller VAT No", inv.SellerVATNo},
		{"Buyer Tax ID", inv.BuyerTaxID},
		{"Responsible Person", inv.ResponsiblePerson},
	}
}

// invoiceNeedsUnicode 判断发票是否需要注册 Unicode 字体（纯 ASCII 不付字体解析成本）。
func invoiceNeedsUnicode(inv InvoiceView) bool {
	texts := []string{invoicePDFFooter}
	for _, f := range invoiceHeaderFields(inv) {
		texts = append(texts, f.value)
	}
	for _, it := range inv.Items {
		texts = append(texts, it.HSCode, it.DescEN, it.OriginCountry)
	}
	return pdfkit.NeedsUnicode(texts...)
}

// invoiceColLineWidth 返回 Line Value 列宽：正文宽度减去其它五列，保证表头与数据行对齐。
func invoiceColLineWidth(width float64) float64 {
	return width - (invoiceColHS + invoiceColDesc + invoiceColOrigin + invoiceColQty + invoiceColUnit)
}

// writeInvoiceTableHeader 画表头并返回下一行的 y。
func writeInvoiceTableHeader(pdf *fpdf.Fpdf, left, y, width float64) float64 {
	const height = 22.0
	lineWidth := invoiceColLineWidth(width)

	pdf.SetFillColor(238, 238, 238)
	pdf.Rect(left, y, width, height, "F")
	pdf.SetDrawColor(17, 17, 17)
	pdf.SetLineWidth(0.8)

	pdf.SetFont("helvetica", "B", 8)
	pdf.SetTextColor(17, 17, 17)
	baseline := y + height - 7
	x := left
	for _, col := range []struct {
		title string
		width float64
		align string
	}{
		{"HS Code", invoiceColHS, "L"},
		{"Description", invoiceColDesc, "L"},
		{"Origin", invoiceColOrigin, "C"},
		{"Qty", invoiceColQty, "R"},
		{"Unit Value", invoiceColUnit, "R"},
		{"Line Value", lineWidth, "R"},
	} {
		text := pdfFit(pdf, col.title, col.width-8)
		switch col.align {
		case "R":
			pdfTextRight(pdf, x+col.width-4, baseline, text)
		case "C":
			pdfText(pdf, x+(col.width-pdf.GetStringWidth(text))/2, baseline, text)
		default:
			pdfText(pdf, x+4, baseline, text)
		}
		x += col.width
	}
	pdf.Line(left, y+height, left+width, y+height)
	return y + height
}

// writeInvoiceRow 画一条明细并返回下一行的 y。
func writeInvoiceRow(pdf *fpdf.Fpdf, left, y, width float64, item InvoiceItemView) float64 {
	lineWidth := invoiceColLineWidth(width)
	baseline := y + invoiceRowHeight - 6

	pdf.SetFont("helvetica", "", 8.5)
	pdf.SetTextColor(17, 17, 17)

	// HS Code
	x := left
	pdfText(pdf, x+4, baseline, pdfFit(pdf, pdfClean(item.HSCode), invoiceColHS-8))
	x += invoiceColHS
	// Description：阿语描述在单元格内右对齐，中文/英文保持左对齐。
	pdfkit.TextAuto(pdf, x+4, x+invoiceColDesc-4, baseline, pdfClean(item.DescEN), invoiceColDesc-8)
	x += invoiceColDesc
	// Origin（居中）
	origin := pdfFit(pdf, pdfClean(pdfOrDashPDF(item.OriginCountry)), invoiceColOrigin-8)
	pdfText(pdf, x+(invoiceColOrigin-pdf.GetStringWidth(origin))/2, baseline, origin)
	x += invoiceColOrigin
	// Qty
	pdf.SetFont("helvetica", "", 8.5)
	pdfTextRight(pdf, x+invoiceColQty-4, baseline, fmt.Sprintf("%d", item.Qty))
	x += invoiceColQty
	// Unit Value
	pdf.SetFont("helvetica", "", 8.5)
	pdfTextRight(pdf, x+invoiceColUnit-4, baseline, pdfMoney(item.UnitValueMinor))
	x += invoiceColUnit
	// Line Value
	pdf.SetFont("helvetica", "", 8.5)
	pdfTextRight(pdf, x+lineWidth-4, baseline, pdfMoney(item.LineValueMinor))

	// 行分隔线：浅灰细线，避免和表头、合计的粗线抢视觉。
	pdf.SetDrawColor(150, 150, 150)
	pdf.SetLineWidth(0.3)
	pdf.Line(left, y+invoiceRowHeight, left+width, y+invoiceRowHeight)
	pdf.SetDrawColor(17, 17, 17)
	pdf.SetLineWidth(0.8)
	return y + invoiceRowHeight
}

// writeInvoiceFooters 给每一页补页脚：左侧是 ASCII 降级声明，右侧是页码。
func writeInvoiceFooters(pdf *fpdf.Fpdf, left, right float64) {
	total := pdf.PageNo()
	for page := 1; page <= total; page++ {
		pdf.SetPage(page)
		pdf.SetFont("helvetica", "", 7)
		pdf.SetTextColor(90, 90, 90)
		pdfText(pdf, left, invoicePDFPageHeight-24, invoicePDFFooter)
		pdf.SetFont("helvetica", "", 7)
		pdfTextRight(pdf, right, invoicePDFPageHeight-24, fmt.Sprintf("Page %d of %d", page, total))
	}
	pdf.SetTextColor(17, 17, 17)
}

// pdfMoney 把「分」转成带千分位的两位小数（纯 ASCII）：123456 -> "1,234.56"。
func pdfMoney(minor int64) string {
	neg := minor < 0
	if neg {
		minor = -minor
	}
	digits := fmt.Sprintf("%d", minor/100)
	frac := minor % 100

	var b strings.Builder
	b.Grow(len(digits) + len(digits)/3 + 3)
	for i := 0; i < len(digits); i++ {
		if i > 0 && (len(digits)-i)%3 == 0 {
			b.WriteByte(',')
		}
		b.WriteByte(digits[i])
	}
	out := fmt.Sprintf("%s.%02d", b.String(), frac)
	if neg {
		return "-" + out
	}
	return out
}

// pdfOrDashPDF 是 PDF 版的空值占位符。
func pdfOrDashPDF(s string) string {
	if strings.TrimSpace(s) == "" {
		return "-"
	}
	return s
}

// pdfText 以 y 为基线绘制一行文本（空串直接跳过），按内容自动选 Unicode 字体。
func pdfText(pdf *fpdf.Fpdf, x, y float64, s string) {
	pdfkit.Text(pdf, x, y, s)
}

// pdfTextRight 右对齐绘制：x 是右边界。
func pdfTextRight(pdf *fpdf.Fpdf, right, y float64, s string) {
	pdfkit.TextRight(pdf, right, y, s)
}

// pdfFit 用 "..." 把文本截断到 maxW 宽（Unicode 文本按选形后的宽度度量）。
func pdfFit(pdf *fpdf.Fpdf, s string, maxW float64) string {
	return pdfkit.Fit(pdf, s, maxW)
}

// pdfClean 去掉换行/控制字符，保留可打印 Unicode。
func pdfClean(s string) string {
	return pdfkit.Clean(s)
}

// invoicePDFFilename 生成 Content-Disposition 里的文件名：只保留 [A-Za-z0-9._-]，
// 其余字符（引号、换行、非 ASCII）一律换成 '_'，避免 HTTP 头注入或 header 被拒。
func invoicePDFFilename(invoiceNo string) string {
	var b strings.Builder
	b.Grow(len(invoiceNo))
	for _, r := range invoiceNo {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9':
			b.WriteRune(r)
		case r == '-', r == '_', r == '.':
			b.WriteRune(r)
		default:
			b.WriteByte('_')
		}
	}
	part := b.String()
	if part == "" {
		part = "unknown"
	}
	return "invoice-" + part + ".pdf"
}
