package member

import "testing"

func TestNormalizeMemberPhone(t *testing.T) {
	cases := []struct {
		in   string
		want string
		ok   bool
	}{
		{"13800138000", "+8613800138000", true},
		{"+86 138-0013-8000", "+8613800138000", true},
		{"+1 (415) 555-0100", "+14155550100", true},
		{"0049 30 123456", "+4930123456", true},
		{"", "", false},
		{"123", "", false},
		{"+0123456789", "", false},
		{"phone", "", false},
		{"+1234567890123456", "", false},
	}
	for _, c := range cases {
		got, err := normalizeMemberPhone(c.in)
		if c.ok && (err != nil || got != c.want) {
			t.Fatalf("normalize(%q) = %q, %v; want %q", c.in, got, err, c.want)
		}
		if !c.ok && err == nil {
			t.Fatalf("normalize(%q) should fail, got %q", c.in, got)
		}
	}
}

func TestPhoneCodeHashIsSalted(t *testing.T) {
	a := codeHash("salt-a", "+8613800138000", "123456")
	b := codeHash("salt-b", "+8613800138000", "123456")
	if a == b {
		t.Fatal("different salts must produce different hashes")
	}
	if got := codeHash("salt-a", "+8613800138000", "123456"); got != a {
		t.Fatal("hash must be deterministic")
	}
}
