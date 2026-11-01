package fulfillment

import (
	"html"
	"strings"
	"time"

	"nextMall--git/internal/modules/trade"
)

// labelMissingText 是订单没有收货地址快照时的占位文案：页面顶部提示与收件人区块各出现一次。
const labelMissingText = "[ADDRESS MISSING]"

// labelData 是面单渲染所需的全部字段；Address 为 nil 表示该订单没有地址快照。
// 独立成结构体是为了让 renderLabel 成为不碰数据库的纯函数，便于单测。
type labelData struct {
	ShopName   string
	OrderNo    string
	Carrier    string
	TrackingNo string
	ShippedAt  *time.Time
	Address    *trade.AddressView
}

// hasAddress 判断是否有可打印的收件地址；全空视同缺失。
func (d labelData) hasAddress() bool {
	a := d.Address
	if a == nil {
		return false
	}
	return a.RecipientName != "" || a.Phone != "" || a.Country != "" || a.Region1 != "" ||
		a.Region2 != "" || a.Locality != "" || a.PostalCode != "" || a.Street1 != "" ||
		a.Street2 != "" || a.FreeText != ""
}

// renderLabel 输出一张可直接打印的 A6（105mm x 148mm）面单。
// 页面自包含（内嵌 CSS，无外部字体/脚本/图片），所有动态内容一律经 html.EscapeString 转义，
// 因此姓名、街道、自由文本里的 <script> 等只会以文本形式出现，不会成为标签。
func renderLabel(d labelData) string {
	missing := !d.hasAddress()
	var b strings.Builder
	b.WriteString("<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n")
	b.WriteString("<title>Shipping Label ")
	b.WriteString(labelEsc(d.OrderNo))
	b.WriteString("</title>\n<style>\n")
	b.WriteString(labelCSS)
	b.WriteString("</style>\n</head>\n<body>\n")

	// 地址缺失时先给整张面单一个醒目提示，避免操作员直接把包裹交给承运商。
	if missing {
		b.WriteString("<p class=\"alert\" role=\"alert\">")
		b.WriteString(labelEsc(labelMissingText))
		b.WriteString(" recipient address is not recorded for this order. Do not hand the parcel to the carrier.</p>\n")
	}

	b.WriteString("<main class=\"label\">\n")
	b.WriteString("<section class=\"block\">\n<div class=\"eyebrow\">SHIP FROM</div>\n<div class=\"shop\">")
	b.WriteString(labelEsc(labelOrDash(d.ShopName)))
	b.WriteString("</div>\n</section>\n")

	b.WriteString("<section class=\"block line\">\n<span class=\"eyebrow\">ORDER NO</span>\n<span class=\"value strong\">")
	b.WriteString(labelEsc(labelOrDash(d.OrderNo)))
	b.WriteString("</span>\n</section>\n")

	b.WriteString("<section class=\"block carrier\">\n<div class=\"grow\">\n<div class=\"eyebrow\">CARRIER</div>\n<div class=\"value strong\">")
	b.WriteString(labelEsc(labelOrDash(d.Carrier)))
	b.WriteString("</div>\n</div>\n<div class=\"tracking-wrap\">\n<div class=\"eyebrow\">TRACKING NO</div>\n<div class=\"tracking\">")
	b.WriteString(labelEsc(labelOrDash(d.TrackingNo)))
	b.WriteString("</div>\n</div>\n</section>\n")

	b.WriteString("<section class=\"block line\">\n<span class=\"eyebrow\">SHIPPED AT</span>\n<span class=\"value\">")
	b.WriteString(labelEsc(formatShippedAt(d.ShippedAt)))
	b.WriteString("</span>\n</section>\n")

	b.WriteString("<section class=\"block to\">\n<div class=\"eyebrow\">SHIP TO</div>\n")
	if missing {
		b.WriteString("<div class=\"missing\">")
		b.WriteString(labelEsc(labelMissingText))
		b.WriteString("</div>\n")
	} else {
		writeLabelAddress(&b, d.Address)
	}
	b.WriteString("</section>\n</main>\n</body>\n</html>\n")
	return b.String()
}

// writeLabelAddress 逐行输出收件人信息；空字段跳过，空行不占位。
func writeLabelAddress(b *strings.Builder, a *trade.AddressView) {
	if a.RecipientName != "" {
		b.WriteString("<div class=\"recipient\">")
		b.WriteString(labelEsc(a.RecipientName))
		b.WriteString("</div>\n")
	}
	if a.Phone != "" {
		b.WriteString("<div class=\"phone\">")
		b.WriteString(labelEsc(a.Phone))
		b.WriteString("</div>\n")
	}
	for _, street := range []string{a.Street1, a.Street2} {
		if street == "" {
			continue
		}
		b.WriteString("<div class=\"addr\">")
		b.WriteString(labelEsc(street))
		b.WriteString("</div>\n")
	}
	if line := localityLine(a); line != "" {
		b.WriteString("<div class=\"addr\">")
		b.WriteString(labelEsc(line))
		b.WriteString("</div>\n")
	}
	if a.Country != "" {
		b.WriteString("<div class=\"addr country\">")
		b.WriteString(labelEsc(a.Country))
		b.WriteString("</div>\n")
	}
	if a.FreeText != "" {
		b.WriteString("<div class=\"free-text\">")
		b.WriteString(labelEsc(a.FreeText))
		b.WriteString("</div>\n")
	}
}

// localityLine 把城市 / 省州 / 区县 / 邮编拼成一行：San Francisco, California 94107。
func localityLine(a *trade.AddressView) string {
	parts := make([]string, 0, 3)
	for _, v := range []string{a.Locality, a.Region1, a.Region2} {
		if v != "" {
			parts = append(parts, v)
		}
	}
	line := strings.Join(parts, ", ")
	if a.PostalCode == "" {
		return line
	}
	if line == "" {
		return a.PostalCode
	}
	return line + " " + a.PostalCode
}

// formatShippedAt 统一用 UTC 展示发货时间；未发货时给占位符。
func formatShippedAt(t *time.Time) string {
	if t == nil {
		return "—"
	}
	return t.UTC().Format("2006-01-02 15:04 UTC")
}

// labelEsc 是面单唯一的转义入口：HTML 里的所有动态值都必须经过它。
func labelEsc(s string) string { return html.EscapeString(s) }

func labelOrDash(s string) string {
	if strings.TrimSpace(s) == "" {
		return "—"
	}
	return s
}

// labelCSS 是内嵌样式：A6 竖版、打印时按 @page 尺寸铺满，屏幕上同尺寸预览。
const labelCSS = `@page { size: 105mm 148mm; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  width: 105mm;
  min-height: 148mm;
  padding: 4mm;
  background: #ffffff;
  color: #111111;
  font-family: "Helvetica Neue", Arial, "Noto Sans", sans-serif;
  font-size: 9pt;
  line-height: 1.35;
}
.alert {
  margin: 0 0 3mm;
  padding: 2.5mm 3mm;
  border: 1.5pt solid #111111;
  background: #fff4c2;
  font-size: 8pt;
  font-weight: 700;
  text-align: center;
}
.label { border: 1pt solid #111111; }
.block { padding: 3mm 4mm; border-bottom: 0.75pt solid #111111; }
.block:last-child { border-bottom: 0; }
.eyebrow {
  font-size: 6.5pt;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #555555;
  margin-bottom: 1mm;
}
.shop { font-size: 12pt; font-weight: 700; word-break: break-word; }
.line { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; }
.line .value { text-align: right; word-break: break-all; }
.value { font-size: 9.5pt; }
.value.strong { font-weight: 700; }
.carrier { display: flex; justify-content: space-between; align-items: flex-start; gap: 3mm; }
.carrier .grow { flex: 1 1 auto; min-width: 0; }
.tracking-wrap { flex: 0 1 auto; min-width: 0; text-align: right; }
.tracking {
  font-family: "Courier New", Courier, monospace;
  font-size: 14pt;
  font-weight: 700;
  letter-spacing: 0.03em;
  word-break: break-all;
}
.to .recipient { font-size: 13pt; font-weight: 700; word-break: break-word; }
.to .phone { font-size: 10.5pt; margin-top: 0.5mm; }
.to .addr { margin-top: 1.5mm; font-size: 9.5pt; word-break: break-word; }
.to .free-text {
  margin-top: 2mm;
  padding-top: 2mm;
  border-top: 0.75pt dashed #777777;
  font-size: 8.5pt;
  white-space: pre-wrap;
  word-break: break-word;
}
.missing {
  margin-top: 1mm;
  padding: 6mm 3mm;
  border: 1pt dashed #111111;
  text-align: center;
  font-size: 11pt;
  font-weight: 700;
  letter-spacing: 0.08em;
}
@media print { body { width: 105mm; height: 148mm; } }
`
