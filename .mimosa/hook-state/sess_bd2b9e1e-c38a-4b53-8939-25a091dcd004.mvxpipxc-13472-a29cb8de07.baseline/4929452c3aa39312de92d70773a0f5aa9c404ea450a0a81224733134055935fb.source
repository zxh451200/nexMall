package member

import "testing"

// TestIssuePairVersion 锁住「密码重置后旧令牌失效」的载体：版本号必须写进令牌并可读回。
func TestIssuePairVersion(t *testing.T) {
	tm := newTokenManager([]byte(testSecret))

	pair, err := tm.IssuePairVersion(testMemberID, 7)
	if err != nil {
		t.Fatalf("IssuePairVersion: %v", err)
	}
	info, err := tm.InspectAccess(pair.AccessToken)
	if err != nil {
		t.Fatalf("InspectAccess: %v", err)
	}
	if info.Version != 7 {
		t.Fatalf("access version = %d, want 7", info.Version)
	}
	refresh, err := tm.InspectRefresh(pair.RefreshToken)
	if err != nil {
		t.Fatalf("InspectRefresh: %v", err)
	}
	if refresh.Version != 7 {
		t.Fatalf("refresh version = %d, want 7", refresh.Version)
	}

	// 旧调用方（测试 / 历史代码）不传版本时按 0 签发，与迁移后的默认值一致。
	plain, err := tm.IssuePair(testMemberID)
	if err != nil {
		t.Fatalf("IssuePair: %v", err)
	}
	plainInfo, err := tm.InspectAccess(plain.AccessToken)
	if err != nil {
		t.Fatalf("InspectAccess(plain): %v", err)
	}
	if plainInfo.Version != 0 {
		t.Fatalf("plain version = %d, want 0", plainInfo.Version)
	}
}

// TestResetTokenHelpers 覆盖令牌随机性与哈希形态：库里只能出现 64 位 hex，永远不存明文。
func TestResetTokenHelpers(t *testing.T) {
	a, err := newResetToken()
	if err != nil {
		t.Fatalf("newResetToken: %v", err)
	}
	b, err := newResetToken()
	if err != nil {
		t.Fatalf("newResetToken: %v", err)
	}
	if a == b {
		t.Fatal("two reset tokens are identical")
	}
	if len(a) < 32 {
		t.Fatalf("token length = %d, want >= 32", len(a))
	}
	if hashToken(a) == a {
		t.Fatal("hashToken returned the raw token")
	}
	if len(hashToken(a)) != 64 {
		t.Fatalf("hash length = %d, want 64", len(hashToken(a)))
	}
	if hashToken(a) != hashToken(a) {
		t.Fatal("hashToken is not deterministic")
	}
	if hashToken(a) == hashToken(b) {
		t.Fatal("different tokens produced the same hash")
	}
}
