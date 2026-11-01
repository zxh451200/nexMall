package privacy

import (
	"strings"
	"testing"

	"nextMall--git/pkg/idgen"
)

func TestDeletedEmailIsStableAndOpaque(t *testing.T) {
	id := idgen.ID(123456789)
	got := deletedEmail(id)
	want := "deleted+123456789@invalid"
	if got != want {
		t.Fatalf("deletedEmail=%q want %q", got, want)
	}
	if strings.Contains(got, "@example.com") || !strings.HasSuffix(got, "@invalid") {
		t.Fatalf("placeholder must use the reserved .invalid TLD: %q", got)
	}
	if deletedEmail(idgen.ID(2)) == got {
		t.Fatal("different members must get different placeholders")
	}
}

func TestMaskEmail(t *testing.T) {
	cases := []struct{ in, want string }{
		{"buyer@example.com", "b***@example.com"},
		{"a@b.co", "a***@b.co"},
		{"no-at-sign", "***"},
		{"@leading.com", "***"},
		{"", "***"},
	}
	for _, c := range cases {
		if got := maskEmail(c.in); got != c.want {
			t.Errorf("maskEmail(%q)=%q want %q", c.in, got, c.want)
		}
	}
}
