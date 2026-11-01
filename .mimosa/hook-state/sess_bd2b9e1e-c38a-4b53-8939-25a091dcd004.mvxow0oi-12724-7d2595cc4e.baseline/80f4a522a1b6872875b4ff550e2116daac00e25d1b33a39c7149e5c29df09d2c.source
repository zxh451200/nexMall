// Package wechat 封装微信小程序服务端接口（目前只有 code2session）。
package wechat

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

// ErrNotConfigured 表示未设置 appid/secret，调用方应返回“微信登录未配置”。
var ErrNotConfigured = errors.New("wechat: appid/secret not configured")

const defaultBaseURL = "https://api.weixin.qq.com"

// Session 是 jscode2session 的返回。
type Session struct {
	OpenID     string
	UnionID    string
	SessionKey string
}

// Client 是微信开放接口客户端；测试可用 NEXMALL_WECHAT_API_BASE 指向 mock。
type Client struct {
	appID   string
	secret  string
	baseURL string
	http    *http.Client
}

// NewClientFromEnv 读取 NEXMALL_WECHAT_APPID / SECRET / API_BASE。
func NewClientFromEnv() *Client {
	base := strings.TrimSpace(os.Getenv("NEXMALL_WECHAT_API_BASE"))
	if base == "" {
		base = defaultBaseURL
	}
	return &Client{
		appID:   strings.TrimSpace(os.Getenv("NEXMALL_WECHAT_APPID")),
		secret:  strings.TrimSpace(os.Getenv("NEXMALL_WECHAT_SECRET")),
		baseURL: strings.TrimRight(base, "/"),
		http:    &http.Client{Timeout: 10 * time.Second},
	}
}

// Configured 报告 appid/secret 是否齐全。
func (c *Client) Configured() bool { return c != nil && c.appID != "" && c.secret != "" }

// Code2Session 用 wx.login 的 code 换 openid/unionid/session_key。
func (c *Client) Code2Session(ctx context.Context, code string) (*Session, error) {
	if !c.Configured() {
		return nil, ErrNotConfigured
	}
	code = strings.TrimSpace(code)
	if code == "" {
		return nil, errors.New("wechat: empty code")
	}
	q := url.Values{}
	q.Set("appid", c.appID)
	q.Set("secret", c.secret)
	q.Set("js_code", code)
	q.Set("grant_type", "authorization_code")
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+"/sns/jscode2session?"+q.Encode(), nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("wechat: code2session: %w", err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return nil, fmt.Errorf("wechat: read response: %w", err)
	}
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("wechat: code2session http %d", resp.StatusCode)
	}
	var out struct {
		OpenID     string `json:"openid"`
		UnionID    string `json:"unionid"`
		SessionKey string `json:"session_key"`
		ErrCode    int    `json:"errcode"`
		ErrMsg     string `json:"errmsg"`
	}
	if err := json.Unmarshal(body, &out); err != nil {
		return nil, fmt.Errorf("wechat: decode response: %w", err)
	}
	if out.ErrCode != 0 {
		return nil, fmt.Errorf("wechat: code2session %d: %s", out.ErrCode, out.ErrMsg)
	}
	if strings.TrimSpace(out.OpenID) == "" {
		return nil, errors.New("wechat: response missing openid")
	}
	return &Session{OpenID: out.OpenID, UnionID: out.UnionID, SessionKey: out.SessionKey}, nil
}
