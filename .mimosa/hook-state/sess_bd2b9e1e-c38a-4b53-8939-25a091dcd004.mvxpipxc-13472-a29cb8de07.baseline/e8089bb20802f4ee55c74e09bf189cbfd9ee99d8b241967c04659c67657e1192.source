// Package pdfkit 给面单 / 发票 PDF 提供 Unicode 文本支持。
//
// 默认核心字体 Helvetica 只有 ASCII；这里内嵌两套 OFL 字体：
//   - Noto Sans SC（简体中文、全角标点）
//   - Amiri（阿拉伯字母与 Presentation Forms-B）
//
// 阿拉伯语没有 bidi/OpenType 引擎，Shape 用「按字母/非字母切 run + gopdf.ToArabic 选形 +
// RTL 基向时反转 run 顺序」的轻量方案：数字、单号、拉丁词保持原顺序，不会被镜像。
package pdfkit

import (
	"strings"
	"unicode"

	"github.com/go-pdf/fpdf"
	"github.com/signintech/gopdf"
)

const (
	// FontCJK 是中文/全角文本使用的字体族名。
	FontCJK = "nexcjk"
	// FontArabic 是阿拉伯语文本使用的字体族名。
	FontArabic = "nexarabic"
)

// Register 注册内嵌字体；对纯 ASCII 文档可以不调用。
func Register(pdf *fpdf.Fpdf) {
	pdf.AddUTF8FontFromBytes(FontCJK, "", cjkFont)
	pdf.AddUTF8FontFromBytes(FontArabic, "", arabicFont)
}

// NeedsUnicode 报告一组文本里是否有非 ASCII 字符（调用方据此决定是否注册字体）。
func NeedsUnicode(texts ...string) bool {
	for _, s := range texts {
		for _, r := range s {
			if r > 0x7e {
				return true
			}
		}
	}
	return false
}

// Clean 去掉控制字符（换行/制表压成空格），保留所有可打印 Unicode。
func Clean(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range s {
		switch {
		case r == '\n' || r == '\r' || r == '\t':
			b.WriteByte(' ')
		case r < 0x20 || r == 0x7f:
			// 丢弃控制字符，避免污染 PDF 内容流。
		default:
			b.WriteRune(r)
		}
	}
	return b.String()
}

// HasArabic 报告字符串里是否有阿拉伯字母。
func HasArabic(s string) bool {
	for _, r := range s {
		if isArabicLetter(r) {
			return true
		}
	}
	return false
}

// HasHan 报告字符串里是否有汉字（含全角标点）。
func HasHan(s string) bool {
	for _, r := range s {
		if unicode.Is(unicode.Han, r) || (r >= 0x3000 && r <= 0x303f) || (r >= 0xff00 && r <= 0xffef) {
			return true
		}
	}
	return false
}

// IsRTL 以第一个强字符判断基向：先出现阿拉伯字母就是 RTL，否则按 LTR。
func IsRTL(s string) bool {
	for _, r := range s {
		if unicode.IsLetter(r) {
			return isArabicLetter(r)
		}
	}
	return false
}

// FontFor 返回最合适的字体族；ASCII 返回空串表示继续使用核心字体。
func FontFor(s string) string {
	if HasArabic(s) && !HasHan(s) {
		return FontArabic
	}
	for _, r := range s {
		if r > 0x7e {
			return FontCJK
		}
	}
	return ""
}

// Shape 把逻辑文本转成可直接绘制的视觉顺序：
//   - 阿拉伯字母按上下文选 isolated/initial/medial/final 形，并在 run 内反序；
//   - 数字、拉丁词、标点等非阿拉伯 run 保持内部顺序；
//   - RTL 基向时反转 run 顺序，使整行从右往左阅读。
func Shape(s string) string {
	if !HasArabic(s) {
		return s
	}
	runs := splitRuns(s)
	for i := range runs {
		if runs[i].arabic {
			runs[i].text = gopdf.ToArabic(runs[i].text)
		}
	}
	if IsRTL(s) {
		for i, j := 0, len(runs)-1; i < j; i, j = i+1, j-1 {
			runs[i], runs[j] = runs[j], runs[i]
		}
	}
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range runs {
		b.WriteString(r.text)
	}
	return b.String()
}

type textRun struct {
	text   string
	arabic bool
}

func splitRuns(s string) []textRun {
	var runs []textRun
	var b strings.Builder
	current := false
	started := false
	for _, r := range s {
		ar := isArabicLetter(r)
		if !started {
			current, started = ar, true
		}
		if ar != current {
			runs = append(runs, textRun{text: b.String(), arabic: current})
			b.Reset()
			current = ar
		}
		b.WriteRune(r)
	}
	if b.Len() > 0 {
		runs = append(runs, textRun{text: b.String(), arabic: current})
	}
	return runs
}

// isArabicLetter 只把阿拉伯字母/附加符号当作需要选形的 run；数字（含阿拉伯-印度数字）、
// 标点、拉丁词都归入中性 run，避免被整体反序。
func isArabicLetter(r rune) bool {
	if unicode.IsDigit(r) {
		return false
	}
	return unicode.Is(unicode.Arabic, r) && (unicode.IsLetter(r) || unicode.IsMark(r))
}

// Prepare 为一行文本切换字体并返回视觉顺序；ASCII 文本保持调用方已设置的字体与样式。
func Prepare(pdf *fpdf.Fpdf, s string, size float64) string {
	if family := FontFor(s); family != "" {
		pdf.SetFont(family, "", size)
	}
	return Shape(s)
}

// Text 以 y 为基线绘制一行文本（空串跳过）。
func Text(pdf *fpdf.Fpdf, x, y float64, s string) {
	if s == "" {
		return
	}
	size, _ := pdf.GetFontSize()
	pdf.Text(x, y, Prepare(pdf, s, size))
}

// TextRight 右对齐绘制：right 是右边界。
func TextRight(pdf *fpdf.Fpdf, right, y float64, s string) {
	if s == "" {
		return
	}
	size, _ := pdf.GetFontSize()
	shaped := Prepare(pdf, s, size)
	pdf.Text(right-pdf.GetStringWidth(shaped), y, shaped)
}

// TextAuto 在 RTL 文本时右对齐到 right，其它情况左对齐到 left。
// maxW <= 0 表示不截断。
func TextAuto(pdf *fpdf.Fpdf, left, right, y float64, s string, maxW float64) {
	if s == "" {
		return
	}
	text := s
	if maxW > 0 {
		text = Fit(pdf, s, maxW)
	}
	if IsRTL(text) {
		TextRight(pdf, right, y, text)
		return
	}
	Text(pdf, left, y, text)
}

// Fit 把文本按当前字号截断到 maxW（逻辑文本返回，绘制时再 Shape）。
// 纯 ASCII 与 Unicode 都支持；省略号固定为三个点。
func Fit(pdf *fpdf.Fpdf, s string, maxW float64) string {
	if maxW <= 0 {
		return ""
	}
	size, _ := pdf.GetFontSize()
	width := func(v string) float64 {
		return pdf.GetStringWidth(Prepare(pdf, v, size))
	}
	if width(s) <= maxW {
		return s
	}
	const ellipsis = "..."
	runes := []rune(s)
	for len(runes) > 0 {
		runes = runes[:len(runes)-1]
		candidate := string(runes) + ellipsis
		if width(candidate) <= maxW {
			return candidate
		}
	}
	return ellipsis
}
