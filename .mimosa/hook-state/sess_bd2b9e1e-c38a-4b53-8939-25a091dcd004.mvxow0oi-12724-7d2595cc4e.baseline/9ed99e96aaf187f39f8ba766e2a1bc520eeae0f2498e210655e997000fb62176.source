package member

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/cache"
	"nextMall--git/core/database"
	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// 商城前台第三方快捷登录（OAuth 授权码流程）：Google 与微信开放平台（PC 扫码）。
// 凭据从环境变量读取（未配置 = 该渠道在前台不可用，providers 接口不会返回它）：
//
//	MEMBER_OAUTH_GOOGLE_CLIENT_ID / MEMBER_OAUTH_GOOGLE_CLIENT_SECRET
//	MEMBER_OAUTH_WECHAT_APPID     / MEMBER_OAUTH_WECHAT_SECRET
//
// 流程：start 生成 state（含 redirect_uri / return path，10 分钟一次性）→ 授权 →
// callback 换用户身份 → find-or-create（已有同邮箱会员则绑定，否则建号）→
// 签发会员令牌并以 URL fragment 回跳前台（#at=..&rt=..，fragment 不进服务器日志）。

const (
	oauthStateTTL    = 10 * time.Minute
	oauthHTTPTimeout = 10 * time.Second
	wechatOpenScope  = "snsapi_login"
)

// MemberOauth 是第三方身份绑定：provider + external_id 唯一定位一个外部账号。
type MemberOauth struct {
	database.PlatformModel
	MemberID   idgen.ID `gorm:"column:member_id"`
	Provider   string   `gorm:"column:provider"`
	ExternalID string   `gorm:"column:external_id"`
}

func (MemberOauth) TableName() string { return "biz_member_oauth" }

type oauthCreds struct {
	ID, Secret string
}

// oauthProviders 里 provider id 与前端/迁移保持一致：google / wechat。
type oauthProviderDef struct {
	id          string
	authorize   func(c oauthCreds, redirectURI, state string) string
	exchange    func(ctx context.Context, c oauthCreds, code, redirectURI string) (oauthIdentity, error)
	configured  func() bool
}

type oauthIdentity struct {
	ExternalID string
	Email      string // 可空（微信开放平台只给 openid/unionid）
	Nickname   string
	UnionID    string
}

var oauthProviderDefs = map[string]oauthProviderDef{
	"google": {
		configured: func() bool {
			return os.Getenv("MEMBER_OAUTH_GOOGLE_CLIENT_ID") != "" && os.Getenv("MEMBER_OAUTH_GOOGLE_CLIENT_SECRET") != ""
		},
		authorize: func(c oauthCreds, redirectURI, state string) string {
			q := url.Values{}
			q.Set("client_id", c.ID)
			q.Set("redirect_uri", redirectURI)
			q.Set("response_type", "code")
			q.Set("scope", "openid email profile")
			q.Set("state", state)
			return "https://accounts.google.com/o/oauth2/v2/auth?" + q.Encode()
		},
		exchange: exchangeGoogle,
	},
	"wechat": {
		configured: func() bool {
			return os.Getenv("MEMBER_OAUTH_WECHAT_APPID") != "" && os.Getenv("MEMBER_OAUTH_WECHAT_SECRET") != ""
		},
		authorize: func(c oauthCreds, redirectURI, state string) string {
			q := url.Values{}
			q.Set("appid", c.ID)
			q.Set("redirect_uri", redirectURI)
			q.Set("response_type", "code")
			q.Set("scope", wechatOpenScope)
			q.Set("state", state)
			return "https://open.weixin.qq.com/connect/qrconnect?" + q.Encode() + "#wechat_redirect"
		},
		exchange: exchangeWechatOpen,
	},
}

func oauthCredsFor(provider string) (oauthCreds, bool) {
	var c oauthCreds
	switch provider {
	case "google":
		c = oauthCreds{ID: os.Getenv("MEMBER_OAUTH_GOOGLE_CLIENT_ID"), Secret: os.Getenv("MEMBER_OAUTH_GOOGLE_CLIENT_SECRET")}
	case "wechat":
		c = oauthCreds{ID: os.Getenv("MEMBER_OAUTH_WECHAT_APPID"), Secret: os.Getenv("MEMBER_OAUTH_WECHAT_SECRET")}
	default:
		return c, false
	}
	if c.ID == "" || c.Secret == "" {
		return c, false
	}
	return c, true
}

// ConfiguredOauthProviders 返回已配置好凭据的渠道 id 列表（前台据此渲染快捷登录按钮）。
func (s *Service) ConfiguredOauthProviders() []string {
	ids := make([]string, 0, len(oauthProviderDefs))
	for id, def := range oauthProviderDefs {
		if def.configured() {
			ids = append(ids, id)
		}
	}
	return ids
}

type oauthState struct {
	Provider    string `json:"provider"`
	RedirectURI string `json:"redirectUri"`
	ReturnPath  string `json:"returnPath"`
}

func oauthStateKey(state string) string {
	return cache.GlobalKey("member", "oauth", "state", state)
}

// StartOAuth 生成带一次性 state 的授权跳转地址；redirectURI 必须是 https（或本地 http）。
func (s *Service) StartOAuth(ctx context.Context, provider, redirectURI, returnPath string) (string, error) {
	def, ok := oauthProviderDefs[provider]
	if !ok {
		return "", response.BadRequest("member.oauth_provider_unknown")
	}
	creds, ok := oauthCredsFor(provider)
	if !ok {
		return "", response.Unavailable("member.oauth_not_configured")
	}
	redirectURI = strings.TrimSpace(redirectURI)
	if !strings.HasPrefix(redirectURI, "https://") && !strings.HasPrefix(redirectURI, "http://localhost") && !strings.HasPrefix(redirectURI, "http://127.0.0.1") {
		return "", response.BadRequest("member.oauth_redirect_invalid")
	}
	returnPath = sanitizeReturnPath(returnPath)
	buf := make([]byte, 16)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	state := hex.EncodeToString(buf)
	raw, _ := json.Marshal(oauthState{Provider: provider, RedirectURI: redirectURI, ReturnPath: returnPath})
	if s.otp != nil && s.otp.cache != nil {
		if err := s.otp.cache.Set(ctx, oauthStateKey(state), string(raw), oauthStateTTL); err != nil {
			return "", err
		}
	}
	return def.authorize(creds, redirectURI, state), nil
}

// HandleOAuthCallback 校验 state → 换身份 → find-or-create → 签发令牌，返回带 fragment 的回跳地址。
func (s *Service) HandleOAuthCallback(ctx context.Context, provider, code, state string) (string, error) {
	def, ok := oauthProviderDefs[provider]
	if !ok {
		return "", response.BadRequest("member.oauth_provider_unknown")
	}
	creds, ok := oauthCredsFor(provider)
	if !ok {
		return "", response.Unavailable("member.oauth_not_configured")
	}
	var st oauthState
	if s.otp != nil && s.otp.cache != nil {
		raw, err := s.otp.cache.Get(ctx, oauthStateKey(strings.TrimSpace(state)))
		if err != nil {
			return "", response.BadRequest("member.oauth_state_invalid")
		}
		_ = s.otp.cache.Del(ctx, oauthStateKey(strings.TrimSpace(state)))
		if json.Unmarshal([]byte(raw), &st) != nil || st.Provider != provider {
			return "", response.BadRequest("member.oauth_state_invalid")
		}
	} else {
		return "", response.Unavailable("member.oauth_not_configured")
	}

	identity, err := def.exchange(ctx, creds, code, st.RedirectURI)
	if err != nil {
		return "", response.BadRequest("member.oauth_failed").Wrap(err)
	}

	m, err := s.upsertOauthMember(ctx, provider, identity)
	if err != nil {
		return "", err
	}
	view, err := s.authView(m)
	if err != nil {
		return "", err
	}
	sep := "?"
	if strings.Contains(st.ReturnPath, "?") {
		sep = "&"
	}
	return st.ReturnPath + sep + "#at=" + url.QueryEscape(view.AccessToken) +
		"&rt=" + url.QueryEscape(view.RefreshToken), nil
}

// upsertOauthMember 按 (provider, external_id) 找绑定；没绑过则按邮箱认领既有会员，否则建新号。
func (s *Service) upsertOauthMember(ctx context.Context, provider string, identity oauthIdentity) (*Member, error) {
	var link MemberOauth
	err := s.db.WithContext(ctx).
		Where("provider = ? AND external_id = ?", provider, identity.ExternalID).
		Take(&link).Error
	if err == nil {
		var m Member
		if err := s.db.WithContext(ctx).Where("id = ?", int64(link.MemberID)).Take(&m).Error; err != nil {
			return nil, err
		}
		if m.Status != StatusActive {
			return nil, response.Unauthorized("member.unauthorized")
		}
		return &m, nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, err
	}

	// 有真实邮箱时认领既有会员（同一邮箱只认领一次，避免多个外部账号挂到同一会员）。
	if identity.Email != "" {
		var existing Member
		lookup := s.db.WithContext(ctx).Where("email = ?", strings.ToLower(identity.Email)).Take(&existing).Error
		if errors.Is(lookup, gorm.ErrRecordNotFound) {
			// 落新号
		} else if lookup != nil {
			return nil, lookup
		} else if existing.Status == StatusActive {
			if err := s.createOauthLink(ctx, existing.ID, provider, identity.ExternalID); err != nil {
				return nil, err
			}
			return &existing, nil
		}
	}

	nickname := strings.TrimSpace(identity.Nickname)
	if nickname == "" {
		nickname = provider + " 用户"
	}
	m := &Member{
		Email:        oauthPlaceholderEmail(provider, identity.ExternalID, identity.Email),
		PasswordHash: "",
		Nickname:     nickname,
		Locale:       "zh-CN",
		Status:       StatusActive,
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(m).Error; err != nil {
			return err
		}
		return s.createOauthLinkTx(tx, m.ID, provider, identity.ExternalID)
	})
	if err != nil {
		return nil, err
	}
	return m, nil
}

func (s *Service) createOauthLink(ctx context.Context, memberID idgen.ID, provider, externalID string) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return s.createOauthLinkTx(tx, memberID, provider, externalID)
	})
}

func (s *Service) createOauthLinkTx(tx *gorm.DB, memberID idgen.ID, provider, externalID string) error {
	link := MemberOauth{MemberID: memberID, Provider: provider, ExternalID: externalID}
	if err := tx.Create(&link).Error; err != nil {
		return err
	}
	return nil
}

// oauthPlaceholderEmail 微信开放平台拿不到邮箱：与小程序同族占位邮箱（@wechat.invalid），
// 复用既有的隐藏/跳过找回密码语义。Google 一定有邮箱，不走占位。
func oauthPlaceholderEmail(provider, externalID, email string) string {
	if email != "" {
		return strings.ToLower(email)
	}
	return "wxo_" + phoneDigest(provider+"|"+externalID)[:24] + wechatEmailSuffix
}

// sanitizeReturnPath 只允许站内路径，防止 OAuth 回调被拿来当开放重定向。
func sanitizeReturnPath(raw string) string {
	p := strings.TrimSpace(raw)
	if p == "" || !strings.HasPrefix(p, "/") || strings.HasPrefix(p, "//") {
		return "/"
	}
	return p
}

/* ---------- 渠道 HTTP 对接 ---------- */

func oauthHTTP() *http.Client {
	return &http.Client{Timeout: oauthHTTPTimeout}
}

func postForm(ctx context.Context, endpoint string, form url.Values, out any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(form.Encode()))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	return doJSON(req, out)
}

func getJSON(ctx context.Context, endpoint string, out any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return err
	}
	return doJSON(req, out)
}

func doJSON(req *http.Request, out any) error {
	resp, err := oauthHTTP().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return err
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("oauth http %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}
	return json.Unmarshal(body, out)
}

func exchangeGoogle(ctx context.Context, c oauthCreds, code, redirectURI string) (oauthIdentity, error) {
	var token struct {
		AccessToken string `json:"access_token"`
	}
	form := url.Values{}
	form.Set("client_id", c.ID)
	form.Set("client_secret", c.Secret)
	form.Set("code", code)
	form.Set("grant_type", "authorization_code")
	form.Set("redirect_uri", redirectURI)
	if err := postForm(ctx, "https://oauth2.googleapis.com/token", form, &token); err != nil {
		return oauthIdentity{}, err
	}
	if token.AccessToken == "" {
		return oauthIdentity{}, errors.New("google token response missing access_token")
	}
	var info struct {
		Sub   string `json:"sub"`
		Email string `json:"email"`
		Name  string `json:"name"`
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://openidconnect.googleapis.com/v1/userinfo", nil)
	if err != nil {
		return oauthIdentity{}, err
	}
	req.Header.Set("Authorization", "Bearer "+token.AccessToken)
	if err := doJSON(req, &info); err != nil {
		return oauthIdentity{}, err
	}
	if info.Sub == "" {
		return oauthIdentity{}, errors.New("google userinfo missing sub")
	}
	return oauthIdentity{ExternalID: info.Sub, Email: strings.ToLower(info.Email), Nickname: info.Name}, nil
}

func exchangeWechatOpen(ctx context.Context, c oauthCreds, code, _ string) (oauthIdentity, error) {
	q := url.Values{}
	q.Set("appid", c.ID)
	q.Set("secret", c.Secret)
	q.Set("code", code)
	q.Set("grant_type", "authorization_code")
	var token struct {
		AccessToken string `json:"access_token"`
		OpenID      string `json:"openid"`
		UnionID     string `json:"unionid"`
		ErrCode     int    `json:"errcode"`
		ErrMsg      string `json:"errmsg"`
	}
	if err := getJSON(ctx, "https://api.weixin.qq.com/sns/oauth2/access_token?"+q.Encode(), &token); err != nil {
		return oauthIdentity{}, err
	}
	if token.ErrCode != 0 || token.AccessToken == "" {
		return oauthIdentity{}, fmt.Errorf("wechat sns token err %d: %s", token.ErrCode, token.ErrMsg)
	}
	var info struct {
		Nickname string `json:"nickname"`
		ErrCode  int    `json:"errcode"`
	}
	uq := url.Values{}
	uq.Set("access_token", token.AccessToken)
	uq.Set("openid", token.OpenID)
	if err := getJSON(ctx, "https://api.weixin.qq.com/sns/userinfo?"+uq.Encode(), &info); err != nil {
		return oauthIdentity{}, err
	}
	if info.ErrCode != 0 && info.Nickname == "" {
		return oauthIdentity{}, fmt.Errorf("wechat sns userinfo err %d", info.ErrCode)
	}
	return oauthIdentity{ExternalID: token.OpenID, UnionID: token.UnionID, Nickname: info.Nickname}, nil
}
