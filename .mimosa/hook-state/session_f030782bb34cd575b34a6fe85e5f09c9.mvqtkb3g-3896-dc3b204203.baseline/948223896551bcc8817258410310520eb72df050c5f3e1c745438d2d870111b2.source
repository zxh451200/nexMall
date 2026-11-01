package settlement

import (
	"strconv"
	"testing"
)

func TestParsePayoutSettlementIDs(t *testing.T) {
	ids, err := parsePayoutSettlementIDs([]string{"1", " 2 ", "1"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(ids) != 2 {
		t.Fatalf("dedupe failed: %v", ids)
	}

	if _, err := parsePayoutSettlementIDs(nil); err == nil {
		t.Fatal("empty list must fail")
	}
	if _, err := parsePayoutSettlementIDs([]string{"", "1"}); err == nil {
		t.Fatal("empty id must fail")
	}
	if _, err := parsePayoutSettlementIDs([]string{"abc"}); err == nil {
		t.Fatal("non-numeric id must fail")
	}

	tooMany := make([]string, 101)
	for i := range tooMany {
		tooMany[i] = strconv.Itoa(i + 1)
	}
	if _, err := parsePayoutSettlementIDs(tooMany); err == nil {
		t.Fatal("more than 100 settlements must fail")
	}
}

func TestNewPayoutNo(t *testing.T) {
	no := newPayoutNo()
	if len(no) != len("PO-20060102-ABCDEF") {
		t.Fatalf("unexpected batch no %q", no)
	}
	if no[:3] != "PO-" || no[11] != '-' {
		t.Fatalf("unexpected batch no format %q", no)
	}
	if newPayoutNo() == no {
		t.Fatal("batch numbers must not repeat")
	}
}
