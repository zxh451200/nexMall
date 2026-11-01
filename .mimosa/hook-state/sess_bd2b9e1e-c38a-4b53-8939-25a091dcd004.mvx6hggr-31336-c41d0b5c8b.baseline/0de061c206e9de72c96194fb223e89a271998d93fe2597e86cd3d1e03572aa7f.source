package fulfillment

import (
	"bytes"
	"fmt"
	"strings"
	"time"

	"github.com/go-pdf/fpdf"

	"nextMall--git/internal/modules/trade"
	"nextMall--git/internal/pkg/pdfkit"
)

// 本文件把 labelData 渲染成 A6 竖版 PDF 面单，与 label.go 的 HTML 面单并列，HTML 仍是完整保真版本。
//
// 【Unicode】非 ASCII 文本走内嵌 OFL 字体：中文用 Noto Sans SC，阿拉伯语用 Amiri 并做
// 上下文选形 + RTL 视觉顺序（数字/单号保持原顺序）。ASCII 文档不注册字体，仍走 Helvetica。

const (
	// A6 竖版 105mm x 148mm，换算成 pt：105mm = 297.64pt，148mm = 419.53pt。
	labelPDFPageWidth  = 297.6
	labelPDFPageHeight = 419.5
	labelPDFMargin     = 14.0
	// labelPDFFooter 是每张 PDF 都带的说明：PDF 与 HTML 并存，HTML 是完整参照版。
	// 用纯 ASCII，保证页脚始终走核心字体、可被文本检索。
	labelPDFFooter = "Unicode PDF - HTML remains the reference copy"
)

// renderLabelPDF 是纯函数：入参是已经取好的 labelData，不碰数据库，便于单测。
// 布局与 HTML 面单一一对应（SHIP FROM / ORDER NO / CARRIER / TRACKING NO / SHIPPED AT / SHIP TO）。
func renderLabelPDF(d labelData) ([]byte, error) {
	pdf := fpdf.NewCustom(&fpdf.InitType{
		UnitStr: "pt",
		Size:    fpdf.SizeType{Wd: labelPDFPageWidth, Ht: labelPDFPageHeight},
	})
	// 不压缩内容流：面单只有几 KB，未压缩时文本可直接检索，便于测试与线上排障。
	pdf.SetCompression(false)
	pdf.SetMargins(0, 0, 0)
	pdf.SetAutoPageBreak(false, 0)
	pdf.AddPage()
	if labelNeedsUnicode(d) {
		pdfkit.Register(pdf)
	}
	pdf.SetTextColor(17, 17, 17)
	pdf.SetDrawColor(17, 17, 17)

	left := labelPDFMargin
	right := labelPDFPageWidth - labelPDFMargin
	width := right - left
	y := labelPDFMargin

	// 地址缺失时与 HTML 一致：先在整张面单最上方给出禁止交付的醒目提示。
	if !d.hasAddress() {
		pdf.SetLineWidth(1.2)
		pdf.Rect(left, y, width, 44, "D")
		pdf.SetFont("helvetica", "B", 10)
		pdfText(pdf, left+8, y+16, labelMissingText)
		pdf.SetFont("helvetica", "", 8)
		pdfText(pdf, left+8, y+28, "Recipient address is not recorded for this order.")
		pdfText(pdf, left+8, y+39, "Do not hand the parcel to the carrier.")
		y += 52
	}

	bodyTop := y
	bodyBottom := labelPDFPageHeight - 24
	pdf.SetLineWidth(1)
	pdf.Rect(left, bodyTop, width, bodyBottom-bodyTop, "D")

	// SHIP FROM
	pdfEyebrow(pdf, left+8, bodyTop+13, "SHIP FROM")
	pdf.SetFont("helvetica", "B", 12)
	pdfkit.TextAuto(pdf, left+8, right-8, bodyTop+30, pdfOrDash(d.ShopName), width-16)
	pdf.Line(left, bodyTop+38, right, bodyTop+38)

	// ORDER NO
	pdfEyebrow(pdf, left+8, bodyTop+51, "ORDER NO")
	pdf.SetFont("helvetica", "B", 10.5)
	pdfTextRight(pdf, right-8, bodyTop+51, pdfFit(pdf, pdfClean(pdfOrDash(d.OrderNo)), width*0.6))
	pdf.Line(left, bodyTop+59, right, bodyTop+59)

	// CARRIER / TRACKING NO：左右两栏，运单号右对齐，空间不够时以 "..." 截断。
	const carrierColumnWidth = 140.0
	pdfEyebrow(pdf, left+8, bodyTop+71, "CARRIER")
	pdf.SetFont("helvetica", "B", 11)
	pdfText(pdf, left+8, bodyTop+84, pdfFit(pdf, pdfClean(pdfOrDash(d.Carrier)), width-carrierColumnWidth-16))
	pdfEyebrowRight(pdf, right-8, bodyTop+71, "TRACKING NO")
	pdf.SetFont("helvetica", "B", 11.5)
	pdfTextRight(pdf, right-8, bodyTop+84, pdfFit(pdf, pdfClean(pdfOrDash(d.TrackingNo)), carrierColumnWidth))
	pdf.Line(left, bodyTop+88, right, bodyTop+88)

	// SHIPPED AT
	pdfEyebrow(pdf, left+8, bodyTop+101, "SHIPPED AT")
	pdf.SetFont("helvetica", "", 9.5)
	pdfTextRight(pdf, right-8, bodyTop+101, formatShippedAtPDF(d.ShippedAt))
	pdf.Line(left, bodyTop+109, right, bodyTop+109)

	// SHIP TO
	pdfEyebrow(pdf, left+8, bodyTop+122, "SHIP TO")
	if !d.hasAddress() {
		pdf.SetLineWidth(0.8)
		pdf.Rect(left+8, bodyTop+132, width-16, 52, "D")
		pdf.SetLineWidth(1)
		pdf.SetFont("helvetica", "B", 11)
		textWidth := pdf.GetStringWidth(labelMissingText)
		pdfText(pdf, left+8+(width-16-textWidth)/2, bodyTop+163, labelMissingText)
	} else {
		writeLabelPDFAddress(pdf, left+8, bodyTop+140, bodyBottom-10, width-16, d.Address)
	}

	// 页脚：固定的 ASCII 降级声明（居中）。
	pdf.SetFont("helvetica", "", 6.5)
	pdf.SetTextColor(85, 85, 85)
	footerWidth := pdf.GetStringWidth(labelPDFFooter)
	pdfText(pdf, (labelPDFPageWidth-footerWidth)/2, labelPDFPageHeight-9, labelPDFFooter)
	pdf.SetTextColor(17, 17, 17)

	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, fmt.Errorf("fulfillment: render label pdf: %w", err)
	}
	if buf.Len() == 0 {
		return nil, fmt.Errorf("fulfillment: render label pdf: empty output")
	}
	return buf.Bytes(), nil
}

// labelPDFLine 是收件人区块的一行；字号 / 粗体 / 灰色在渲染时决定。
type labelPDFLine struct {
	Text string
	Size float64
	Bold bool
	Gray bool
}

// labelAddressLines 按 HTML 面单的顺序把收件人信息拆成 PDF 行，空字段跳过、不占位。
// 文本保留 Unicode（中文/阿语），绘制时再按内容选字体与方向。
func labelAddressLines(a *trade.AddressView) []labelPDFLine {
	if a == nil {
		return nil
	}
	out := make([]labelPDFLine, 0, 8)
	add := func(s string, size float64, bold, gray bool) {
		text := strings.TrimSpace(pdfkit.Clean(s))
		if text == "" {
			return
		}
		out = append(out, labelPDFLine{Text: text, Size: size, Bold: bold, Gray: gray})
	}
	add(a.RecipientName, 12, true, false)
	add(a.Phone, 9.5, false, false)
	add(a.Street1, 9.5, false, false)
	add(a.Street2, 9.5, false, false)
	add(localityLine(a), 9.5, false, false)
	add(a.Country, 9.5, true, false)
	add(a.FreeText, 8.5, false, true)
	return out
}

// labelNeedsUnicode 判断面单是否需要注册 Unicode 字体（纯 ASCII 文档不付字体解析成本）。
func labelNeedsUnicode(d labelData) bool {
	texts := []string{d.ShopName, d.OrderNo, d.Carrier, d.TrackingNo, labelPDFFooter, labelMissingText}
	if a := d.Address; a != nil {
		texts = append(texts, a.RecipientName, a.Phone, a.Country, a.Region1, a.Region2,
			a.Locality, a.PostalCode, a.Street1, a.Street2, a.FreeText)
	}
	return pdfkit.NeedsUnicode(texts...)
}

// writeLabelPDFAddress 逐行绘制收件人信息；超出可用高度时停止，不压倒页脚。
// 地址整体为阿语时整块右对齐（电话、国家代码也跟着靠右），其它情况逐行按内容对齐。
func writeLabelPDFAddress(pdf *fpdf.Fpdf, x, y, bottom, width float64, a *trade.AddressView) {
	const lineHeight = 14.0
	rtlBlock := a != nil && (pdfkit.IsRTL(a.RecipientName) || pdfkit.IsRTL(a.Street1) || pdfkit.IsRTL(a.Locality))
	for _, line := range labelAddressLines(a) {
		if y > bottom {
			return
		}
		style := ""
		if line.Bold {
			style = "B"
		}
		pdf.SetFont("helvetica", style, line.Size)
		if line.Gray {
			pdf.SetTextColor(85, 85, 85)
		}
		if rtlBlock {
			pdfkit.TextRight(pdf, x+width, y, pdfkit.Fit(pdf, line.Text, width))
		} else {
			pdfkit.TextAuto(pdf, x, x+width, y, line.Text, width)
		}
		if line.Gray {
			pdf.SetTextColor(17, 17, 17)
		}
		y += lineHeight
	}
}

// formatShippedAtPDF 与 formatShippedAt 同义，空值用 ASCII 的 "-"。
func formatShippedAtPDF(t *time.Time) string {
	if t == nil {
		return "-"
	}
	return t.UTC().Format("2006-01-02 15:04 UTC")
}

// pdfOrDash 是 PDF 版的空值占位符。
func pdfOrDash(s string) string {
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

// pdfEyebrow 绘制小号灰色字段名（对应 HTML 的 .eyebrow）。
func pdfEyebrow(pdf *fpdf.Fpdf, x, y float64, s string) {
	pdf.SetFont("helvetica", "", 6.5)
	pdf.SetTextColor(85, 85, 85)
	pdf.Text(x, y, s)
	pdf.SetTextColor(17, 17, 17)
}

// pdfEyebrowRight 同 pdfEyebrow，但右对齐到 right。
func pdfEyebrowRight(pdf *fpdf.Fpdf, right, y float64, s string) {
	pdf.SetFont("helvetica", "", 6.5)
	pdf.SetTextColor(85, 85, 85)
	pdf.Text(right-pdf.GetStringWidth(s), y, s)
	pdf.SetTextColor(17, 17, 17)
}

// pdfFit 用 "..." 把文本截断到 maxW 宽（Unicode 文本按选形后的宽度度量）。
func pdfFit(pdf *fpdf.Fpdf, s string, maxW float64) string {
	return pdfkit.Fit(pdf, s, maxW)
}

// pdfClean 去掉换行/控制字符，保留可打印 Unicode。
func pdfClean(s string) string {
	return pdfkit.Clean(s)
}

// labelPDFFilename 生成 Content-Disposition 里的文件名：只保留 [A-Za-z0-9._-]，
// 其余字符（引号、换行、非 ASCII）一律换成 '_'，避免 HTTP 头注入或 header 被拒。
func labelPDFFilename(orderNo string) string {
	part := pdfFilenamePart(orderNo)
	if part == "" {
		part = "unknown-order"
	}
	return "label-" + part + ".pdf"
}

// pdfFilenamePart 是文件名的清洗实现，空串表示没有可用字符。
func pdfFilenamePart(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range s {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9':
			b.WriteRune(r)
		case r == '-', r == '_', r == '.':
			b.WriteRune(r)
		default:
			b.WriteByte('_')
		}
	}
	return b.String()
}
