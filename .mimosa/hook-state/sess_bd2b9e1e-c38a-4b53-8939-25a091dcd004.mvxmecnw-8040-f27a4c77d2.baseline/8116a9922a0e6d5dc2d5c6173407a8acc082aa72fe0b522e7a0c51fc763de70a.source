package trade

import (
	"errors"
	"testing"
)

func TestReturnAmount(t *testing.T) {
	cases := []struct {
		name      string
		total     int64
		refunded  int64
		requested int64
		want      int64
		wantErr   bool
	}{
		{name: "full by default", total: 1000, refunded: 0, requested: 0, want: 1000},
		{name: "partial", total: 1000, refunded: 0, requested: 400, want: 400},
		{name: "remaining after partial refund", total: 1000, refunded: 400, requested: 0, want: 600},
		{name: "remaining exact", total: 1000, refunded: 400, requested: 600, want: 600},
		{name: "exceeds remaining", total: 1000, refunded: 400, requested: 601, wantErr: true},
		{name: "negative", total: 1000, refunded: 0, requested: -1, wantErr: true},
		{name: "already refunded", total: 1000, refunded: 1000, requested: 0, wantErr: true},
		{name: "over refunded", total: 1000, refunded: 1200, requested: 0, wantErr: true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := returnAmount(tc.total, tc.refunded, tc.requested)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("expected error, got amount %d", got)
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if got != tc.want {
				t.Fatalf("amount = %d, want %d", got, tc.want)
			}
		})
	}
}

func TestReturnableStatus(t *testing.T) {
	cases := map[string]bool{
		OrderPaid:     true,
		OrderShipped:  true,
		OrderDone:     true,
		OrderPending:  false,
		OrderCancel:   false,
		OrderRefunded: false,
		"unknown":     false,
	}
	for status, want := range cases {
		if got := returnableStatus(status); got != want {
			t.Fatalf("returnableStatus(%q) = %v, want %v", status, got, want)
		}
	}
}

func TestIsUniqueViolation(t *testing.T) {
	if isUniqueViolation(nil) {
		t.Fatal("nil must not be a unique violation")
	}
	if !isUniqueViolation(errors.New("Error 1062: Duplicate entry '1' for key 'uk_biz_return_open'")) {
		t.Fatal("duplicate error not detected")
	}
	if !isUniqueViolation(errors.New("UNIQUE constraint failed: biz_return_request.open_order_id")) {
		t.Fatal("unique constraint error not detected")
	}
	if isUniqueViolation(errors.New("connection refused")) {
		t.Fatal("unrelated error misdetected")
	}
}
