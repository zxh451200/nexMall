package shop

import (
	"strings"
	"testing"
)

func TestNormalizeKYCDocuments(t *testing.T) {
	body, err := normalizeKYCDocuments([]string{" https://cdn.example.com/a.pdf ", "", "/uploads/b.png"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if body != `["https://cdn.example.com/a.pdf","/uploads/b.png"]` {
		t.Fatalf("unexpected documents: %s", body)
	}

	for _, value := range []string{"javascript:alert(1)", "ftp://x/a.pdf", "https://x/a\nb", strings.Repeat("a", 501)} {
		if _, err := normalizeKYCDocuments([]string{value}); err == nil {
			t.Fatalf("expected rejection for %q", value)
		}
	}

	tooMany := make([]string, maxKYCDocuments+1)
	for i := range tooMany {
		tooMany[i] = "https://x/" + strings.Repeat("a", i+1)
	}
	if _, err := normalizeKYCDocuments(tooMany); err == nil {
		t.Fatal("expected too many documents error")
	}
}

func TestKYCEmail(t *testing.T) {
	for _, value := range []string{"a@b.co", "ops+kyc@shop.example"} {
		if !kycEmailRe.MatchString(value) {
			t.Fatalf("%q should be valid", value)
		}
	}
	for _, value := range []string{"", "a@b", "a b@c.d", "@x.y"} {
		if kycEmailRe.MatchString(value) {
			t.Fatalf("%q should be invalid", value)
		}
	}
}

func TestKYCStatusRules(t *testing.T) {
	if !kycEditable("") || !kycEditable(KYCDraft) || !kycEditable(KYCRejected) {
		t.Fatal("draft/rejected/empty must be editable")
	}
	if kycEditable(KYCPending) || kycEditable(KYCApproved) {
		t.Fatal("pending/approved must be locked")
	}
	doc := ""
	if got := parseKYCDocuments(doc); len(got) != 0 {
		t.Fatalf("empty documents parsed as %v", got)
	}
}
