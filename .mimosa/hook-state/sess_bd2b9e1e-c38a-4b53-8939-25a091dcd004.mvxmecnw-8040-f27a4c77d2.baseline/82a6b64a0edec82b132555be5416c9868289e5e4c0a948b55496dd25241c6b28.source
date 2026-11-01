package pdfkit

import (
	"strings"
	"testing"
)

func TestShapeKeepsNumbersAndLatinLTR(t *testing.T) {
	in := "فاتورة تجارية — 199.00 ر.س"
	got := Shape(in)
	if !strings.Contains(got, "199.00") {
		t.Fatalf("Shape() lost/reversed the amount: %q", got)
	}
	if strings.Contains(got, "00.991") {
		t.Fatalf("Shape() reversed the digits: %q", got)
	}
	// RTL 基向：逻辑上最后一段（ر.س）应出现在视觉字符串最左侧。
	// ToArabic 会把字母换成 Presentation Forms-B（U+FE70–U+FEFF），所以检查首字符落在该区段。
	first := []rune(got)[0]
	if first < 0xfe70 || first > 0xfeff {
		t.Fatalf("Shape() did not put a shaped RTL letter first: %q", got)
	}
	if strings.Index(got, "199.00") < strings.IndexRune(got, first) {
		t.Fatalf("Shape() put the amount before the RTL run: %q", got)
	}
}

func TestShapeKeepsChineseUntouched(t *testing.T) {
	in := "北京市朝阳区建国路 88 号"
	if got := Shape(in); got != in {
		t.Fatalf("Shape(chinese) = %q, want unchanged", got)
	}
}

func TestIsRTL(t *testing.T) {
	cases := map[string]bool{
		"محمد علي":   true,
		"Order 123":  false,
		"123 محمد":   true, // 首个强字符是阿拉伯字母
		"1Z999 محمد": false,
		"北京市朝阳区":     false,
	}
	for in, want := range cases {
		if got := IsRTL(in); got != want {
			t.Fatalf("IsRTL(%q) = %v, want %v", in, got, want)
		}
	}
}

func TestFontFor(t *testing.T) {
	if got := FontFor("hello"); got != "" {
		t.Fatalf("FontFor(ascii) = %q, want empty", got)
	}
	if got := FontFor("保温杯"); got != FontCJK {
		t.Fatalf("FontFor(chinese) = %q, want %q", got, FontCJK)
	}
	if got := FontFor("محمد"); got != FontArabic {
		t.Fatalf("FontFor(arabic) = %q, want %q", got, FontArabic)
	}
}

func TestClean(t *testing.T) {
	if got := Clean("a\nb\tc\x01中"); got != "a b c中" {
		t.Fatalf("Clean() = %q", got)
	}
}
