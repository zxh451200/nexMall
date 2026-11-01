package member

import (
	"testing"
	"time"

	"nextMall--git/pkg/idgen"
)

func TestIssuedTokensCarryDistinctJTI(t *testing.T) {
	tm := newTokenManager([]byte("01234567890123456789012345678901"))
	pair, err := tm.IssuePair(idgen.ID(42))
	if err != nil {
		t.Fatalf("IssuePair: %v", err)
	}
	access, err := tm.InspectAccess(pair.AccessToken)
	if err != nil {
		t.Fatalf("InspectAccess: %v", err)
	}
	refresh, err := tm.InspectRefresh(pair.RefreshToken)
	if err != nil {
		t.Fatalf("InspectRefresh: %v", err)
	}
	if access.JTI == "" || refresh.JTI == "" {
		t.Fatal("both tokens must carry a jti so they can be revoked")
	}
	if access.JTI == refresh.JTI {
		t.Fatal("access and refresh must have different jti")
	}
	if access.MemberID != 42 || refresh.MemberID != 42 {
		t.Fatalf("member id mismatch: %d / %d", access.MemberID, refresh.MemberID)
	}
	if access.ExpiresAt.IsZero() || refresh.ExpiresAt.IsZero() {
		t.Fatal("expiry must be exposed for revocation TTL")
	}
	if !refresh.ExpiresAt.After(access.ExpiresAt) {
		t.Fatal("refresh must outlive access")
	}
}

func TestRevocationTTL(t *testing.T) {
	now := time.Date(2026, 10, 23, 12, 0, 0, 0, time.UTC)
	if got := RevocationTTL(now.Add(10*time.Minute), now); got != 10*time.Minute {
		t.Fatalf("future exp: got %v want 10m", got)
	}
	if got := RevocationTTL(now.Add(-time.Second), now); got != 0 {
		t.Fatalf("expired token: got %v want 0", got)
	}
	if got := RevocationTTL(now, now); got != 0 {
		t.Fatalf("exp == now: got %v want 0", got)
	}
}
