package member

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"nextMall--git/core/config"
	"nextMall--git/pkg/idgen"
)

const (
	// MemberAudience 是消费者令牌的 audience：后台令牌没有这个 aud，两边互不通用。
	MemberAudience = "mall-member"

	TokenKindAccess  = "access"
	TokenKindRefresh = "refresh"

	MemberAccessTTL  = 15 * time.Minute
	MemberRefreshTTL = 30 * 24 * time.Hour

	// MemberJWTSecretEnv 是消费者令牌密钥的首选来源；未设置时从 data/member.jwt.secret 读取或生成。
	MemberJWTSecretEnv = "NEXMALL_MEMBER_JWT_SECRET"

	memberSecretFile = "member.jwt.secret"
	memberSecretMin  = 32
)

// errInvalidMemberToken 是消费者令牌校验失败的唯一对外错误，调用方统一映射为 401。
var errInvalidMemberToken = errors.New("member: invalid or expired token")

// memberClaims 是消费者令牌载荷：aud 固定 mall-member，sub 是 member id，kind 区分 access / refresh。
type memberClaims struct {
	Kind string `json:"kind"`
	// Ver 是签发时的 member.token_version；密码重置后旧令牌因版本不符而失效。
	Ver int `json:"ver"`
	jwt.RegisteredClaims
}

// TokenPair 是一次签发得到的 access + refresh。
type TokenPair struct {
	AccessToken  string `json:"accessToken"`
	RefreshToken string `json:"refreshToken"`
}

// TokenInfo 是一次校验通过的令牌关键信息（jti 用于登出吊销）。
type TokenInfo struct {
	MemberID  idgen.ID
	JTI       string
	Kind      string
	Version   int
	ExpiresAt time.Time
}

// TokenManager 只负责消费者令牌的签发与校验，与 core/auth（后台登录）完全独立。
type TokenManager struct {
	secret     []byte
	accessTTL  time.Duration
	refreshTTL time.Duration
	now        func() time.Time
}

// NewTokenManager 读取 NEXMALL_MEMBER_JWT_SECRET；未设置时读取或生成 <dataDir>/member.jwt.secret（0600）。
// 环境变量一旦设置就优先使用，长度不足直接报错，不会悄悄回退到文件。
func NewTokenManager(cfg *config.Config) (*TokenManager, error) {
	secret := strings.TrimSpace(os.Getenv(MemberJWTSecretEnv))
	if secret == "" {
		dir := "data"
		if cfg != nil && cfg.DataDir != "" {
			dir = cfg.DataDir
		}
		s, err := loadOrCreateMemberSecret(filepath.Join(dir, memberSecretFile))
		if err != nil {
			return nil, err
		}
		secret = s
	}
	if len(secret) < memberSecretMin {
		return nil, fmt.Errorf("member: %s must be at least %d characters", MemberJWTSecretEnv, memberSecretMin)
	}
	return newTokenManager([]byte(secret)), nil
}

func newTokenManager(secret []byte) *TokenManager {
	return &TokenManager{
		secret:     secret,
		accessTTL:  MemberAccessTTL,
		refreshTTL: MemberRefreshTTL,
		now:        time.Now,
	}
}

// loadOrCreateMemberSecret 复用已有密钥；首次启动生成 32 字节随机数的 hex（0600）。
// 用 O_EXCL 创建，另一个进程抢先写入时退回读取，避免多实例同时启动互相覆盖。
func loadOrCreateMemberSecret(path string) (string, error) {
	if s, err := readMemberSecret(path); err == nil {
		return s, nil
	} else if !os.IsNotExist(err) {
		return "", err
	}
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("member: generate jwt secret: %w", err)
	}
	secret := hex.EncodeToString(buf)
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return "", fmt.Errorf("member: create secret dir: %w", err)
	}
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600)
	if errors.Is(err, os.ErrExist) {
		// 另一个实例抢先创建了文件：等它写完再读，避免读到空文件。
		for i := 0; i < 20; i++ {
			if s, rerr := readMemberSecret(path); rerr == nil {
				return s, nil
			}
			time.Sleep(5 * time.Millisecond)
		}
		return "", fmt.Errorf("member: read %s: another instance did not finish writing", path)
	}
	if err != nil {
		return "", fmt.Errorf("member: create %s: %w", path, err)
	}
	if _, err := f.WriteString(secret); err != nil {
		_ = f.Close()
		return "", fmt.Errorf("member: write %s: %w", path, err)
	}
	if err := f.Close(); err != nil {
		return "", fmt.Errorf("member: close %s: %w", path, err)
	}
	return secret, nil
}

func readMemberSecret(path string) (string, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	s := strings.TrimSpace(string(b))
	if len(s) < memberSecretMin {
		return "", fmt.Errorf("member: %s is shorter than %d characters", path, memberSecretMin)
	}
	return s, nil
}

// IssuePair 为会员签发 access + refresh；两种令牌都带 aud、sub、kind、exp。
func (m *TokenManager) IssuePair(memberID idgen.ID) (TokenPair, error) {
	return m.IssuePairVersion(memberID, 0)
}

// IssuePairVersion 按会员当前的 token_version 签发；密码重置后版本 +1，旧令牌自然失效。
func (m *TokenManager) IssuePairVersion(memberID idgen.ID, version int) (TokenPair, error) {
	access, err := m.issue(memberID, TokenKindAccess, m.accessTTL, version)
	if err != nil {
		return TokenPair{}, err
	}
	refresh, err := m.issue(memberID, TokenKindRefresh, m.refreshTTL, version)
	if err != nil {
		return TokenPair{}, err
	}
	return TokenPair{AccessToken: access, RefreshToken: refresh}, nil
}

func (m *TokenManager) issue(memberID idgen.ID, kind string, ttl time.Duration, version int) (string, error) {
	now := m.now()
	cl := memberClaims{
		Kind: kind,
		Ver:  version,
		RegisteredClaims: jwt.RegisteredClaims{
			Audience:  jwt.ClaimStrings{MemberAudience},
			Subject:   strconv.FormatInt(int64(memberID), 10),
			ID:        newJTI(),
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(ttl)),
		},
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, cl).SignedString(m.secret)
}

// ParseAccess 只接受 kind=access 的令牌；refresh 不能当 access 用。
func (m *TokenManager) ParseAccess(token string) (idgen.ID, error) {
	info, err := m.InspectAccess(token)
	if err != nil {
		return 0, err
	}
	return info.MemberID, nil
}

// ParseRefresh 只接受 kind=refresh 的令牌。
func (m *TokenManager) ParseRefresh(token string) (idgen.ID, error) {
	info, err := m.InspectRefresh(token)
	if err != nil {
		return 0, err
	}
	return info.MemberID, nil
}

// InspectAccess / InspectRefresh 返回校验通过的令牌信息（含 jti 与到期时间），供登出吊销使用。
func (m *TokenManager) InspectAccess(token string) (*TokenInfo, error) {
	return m.parse(token, TokenKindAccess)
}

func (m *TokenManager) InspectRefresh(token string) (*TokenInfo, error) {
	return m.parse(token, TokenKindRefresh)
}

func (m *TokenManager) parse(token, wantKind string) (*TokenInfo, error) {
	if strings.TrimSpace(token) == "" {
		return nil, errInvalidMemberToken
	}
	var cl memberClaims
	tok, err := jwt.ParseWithClaims(token, &cl, func(t *jwt.Token) (any, error) {
		if t.Method.Alg() != jwt.SigningMethodHS256.Alg() {
			return nil, errInvalidMemberToken
		}
		return m.secret, nil
	},
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
		jwt.WithAudience(MemberAudience),
		jwt.WithExpirationRequired(),
	)
	if err != nil || tok == nil || !tok.Valid || cl.Kind != wantKind {
		return nil, errInvalidMemberToken
	}
	id, err := idgen.Parse(cl.Subject)
	if err != nil || id == 0 {
		return nil, errInvalidMemberToken
	}
	info := &TokenInfo{MemberID: id, JTI: cl.ID, Kind: cl.Kind, Version: cl.Ver}
	if cl.ExpiresAt != nil {
		info.ExpiresAt = cl.ExpiresAt.Time
	}
	return info, nil
}

// newJTI 生成令牌唯一标识（16 字节随机 hex）。
func newJTI() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
