package trade

import (
	"testing"
	"time"
)

func TestExpireTTL(t *testing.T) {
	cases := []struct {
		env  string
		want time.Duration
	}{
		{"", 30 * time.Minute},
		{"45", 45 * time.Minute},
		{"5", 5 * time.Minute},
		{"1", MinOrderTTL},   // 低于下限取 5 分钟
		{"-10", MinOrderTTL}, // 负数同样取下限
		{"abc", 30 * time.Minute},
	}
	for _, c := range cases {
		t.Setenv("NEXMALL_ORDER_TTL_MINUTES", c.env)
		if got := ExpireTTL(); got != c.want {
			t.Errorf("ExpireTTL(env=%q)=%v want %v", c.env, got, c.want)
		}
	}
}

func TestExpireCutoff(t *testing.T) {
	now := time.Date(2026, 10, 23, 12, 0, 0, 0, time.UTC)
	if got, want := expireCutoff(now, 30*time.Minute), now.Add(-30*time.Minute); !got.Equal(want) {
		t.Fatalf("cutoff=%v want %v", got, want)
	}
	if got := expireCutoff(now, 0); !got.Equal(now) {
		t.Fatalf("zero ttl cutoff=%v want now", got)
	}
}
