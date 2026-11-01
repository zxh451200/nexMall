package trade

import (
	"testing"
	"time"
)

func TestGBNextStatus(t *testing.T) {
	cases := []struct {
		joined, target int
		want           string
	}{
		{1, 2, GBForming},
		{2, 2, GBSuccess},
		{3, 2, GBSuccess},
		{1, 0, GBForming}, // target 非法时按未成团处理，不误判成功
	}
	for _, c := range cases {
		if got := gbNextStatus(c.joined, c.target); got != c.want {
			t.Errorf("gbNextStatus(%d,%d)=%s want %s", c.joined, c.target, got, c.want)
		}
	}
}

func TestParseWindow(t *testing.T) {
	start, end, err := parseWindow("2026-10-23T10:00:00Z", "2026-10-24T10:00:00Z")
	if err != nil || !start.Equal(time.Date(2026, 10, 23, 10, 0, 0, 0, time.UTC)) || !end.Equal(time.Date(2026, 10, 24, 10, 0, 0, 0, time.UTC)) {
		t.Fatalf("rfc3339 window: %v %v %v", start, end, err)
	}
	if _, _, err := parseWindow("2026-10-23 10:00", "2026-10-23 12:00"); err != nil {
		t.Fatalf("space format rejected: %v", err)
	}
	if _, _, err := parseWindow("2026-10-24 10:00", "2026-10-23 10:00"); err == nil {
		t.Fatal("end before start must be rejected")
	}
	if _, _, err := parseWindow("not-a-time", "2026-10-23 10:00"); err == nil {
		t.Fatal("invalid start must be rejected")
	}
}
