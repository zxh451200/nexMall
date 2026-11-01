package member

import (
	"errors"
	"strconv"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"nextMall--git/pkg/idgen"
)

const (
	testMemberID idgen.ID = 1234567890123
	testSecret            = "member-test-secret-0123456789abcdef"
)

func TestTokenIssueAndParse(t *testing.T) {
	tm := newTokenManager([]byte(testSecret))
	pair, err := tm.IssuePair(testMemberID)
	if err != nil {
		t.Fatalf("IssuePair: %v", err)
	}
	if pair.AccessToken == "" || pair.RefreshToken == "" || pair.AccessToken == pair.RefreshToken {
		t.Fatalf("unexpected token pair: %+v", pair)
	}

	id, err := tm.ParseAccess(pair.AccessToken)
	if err != nil || id != testMemberID {
		t.Fatalf("ParseAccess = %v, %v; want %v, nil", id, err, testMemberID)
	}
	id, err = tm.ParseRefresh(pair.RefreshToken)
	if err != nil || id != testMemberID {
		t.Fatalf("ParseRefresh = %v, %v; want %v, nil", id, err, testMemberID)
	}

	// 载荷必须带 aud=mall-member、sub=会员 ID、kind 与 exp。
	var cl memberClaims
	if _, err := jwt.ParseWithClaims(pair.AccessToken, &cl, func(*jwt.Token) (any, error) {
		return tm.secret, nil
	}, jwt.WithoutClaimsValidation()); err != nil {
		t.Fatalf("decode claims: %v", err)
	}
	if len(cl.Audience) != 1 || cl.Audience[0] != MemberAudience {
		t.Fatalf("aud = %v, want [%s]", cl.Audience, MemberAudience)
	}
	if cl.Subject != strconv.FormatInt(int64(testMemberID), 10) {
		t.Fatalf("sub = %q, want %d", cl.Subject, testMemberID)
	}
	if cl.Kind != TokenKindAccess {
		t.Fatalf("kind = %q, want %q", cl.Kind, TokenKindAccess)
	}
	if cl.ExpiresAt == nil {
		t.Fatal("exp is missing")
	}
}

func TestTokenWrongAudienceRejected(t *testing.T) {
	tm := newTokenManager([]byte(testSecret))
	raw := signTestToken(t, tm.secret, memberClaims{
		Kind: TokenKindAccess,
		RegisteredClaims: jwt.RegisteredClaims{
			Audience:  jwt.ClaimStrings{"nexadmin"},
			Subject:   strconv.FormatInt(int64(testMemberID), 10),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
		},
	})
	if _, err := tm.ParseAccess(raw); !errors.Is(err, errInvalidMemberToken) {
		t.Fatalf("wrong aud error = %v, want %v", err, errInvalidMemberToken)
	}
}

func TestTokenExpiredRejected(t *testing.T) {
	tm := newTokenManager([]byte(testSecret))
	tm.now = func() time.Time { return time.Now().Add(-2 * time.Hour) }
	pair, err := tm.IssuePair(testMemberID) // access 在 1 小时 45 分钟前就过期了
	if err != nil {
		t.Fatalf("IssuePair: %v", err)
	}
	tm.now = time.Now
	if _, err := tm.ParseAccess(pair.AccessToken); !errors.Is(err, errInvalidMemberToken) {
		t.Fatalf("expired access error = %v, want %v", err, errInvalidMemberToken)
	}
}

func TestRefreshTokenCannotBeUsedAsAccess(t *testing.T) {
	tm := newTokenManager([]byte(testSecret))
	pair, err := tm.IssuePair(testMemberID)
	if err != nil {
		t.Fatalf("IssuePair: %v", err)
	}
	if _, err := tm.ParseAccess(pair.RefreshToken); !errors.Is(err, errInvalidMemberToken) {
		t.Fatalf("refresh as access error = %v, want %v", err, errInvalidMemberToken)
	}
	if _, err := tm.ParseRefresh(pair.AccessToken); !errors.Is(err, errInvalidMemberToken) {
		t.Fatalf("access as refresh error = %v, want %v", err, errInvalidMemberToken)
	}
}

func signTestToken(t *testing.T, secret []byte, cl memberClaims) string {
	t.Helper()
	raw, err := jwt.NewWithClaims(jwt.SigningMethodHS256, cl).SignedString(secret)
	if err != nil {
		t.Fatalf("sign token: %v", err)
	}
	return raw
}
