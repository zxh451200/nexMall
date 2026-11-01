package wechat

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCode2Session(t *testing.T) {
	var gotPath, gotCode string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotPath = r.URL.Path
		gotCode = r.URL.Query().Get("js_code")
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"openid":"openid-1","unionid":"union-1","session_key":"sk-1"}`))
	}))
	defer srv.Close()

	t.Setenv("NEXMALL_WECHAT_APPID", "wx-test")
	t.Setenv("NEXMALL_WECHAT_SECRET", "secret")
	t.Setenv("NEXMALL_WECHAT_API_BASE", srv.URL)
	c := NewClientFromEnv()
	sess, err := c.Code2Session(context.Background(), "code-1")
	if err != nil {
		t.Fatalf("Code2Session: %v", err)
	}
	if gotPath != "/sns/jscode2session" || gotCode != "code-1" {
		t.Fatalf("request path/code = %q/%q", gotPath, gotCode)
	}
	if sess.OpenID != "openid-1" || sess.UnionID != "union-1" || sess.SessionKey != "sk-1" {
		t.Fatalf("session = %+v", *sess)
	}
}

func TestCode2SessionErrors(t *testing.T) {
	t.Setenv("NEXMALL_WECHAT_APPID", "")
	t.Setenv("NEXMALL_WECHAT_SECRET", "")
	if _, err := NewClientFromEnv().Code2Session(context.Background(), "c"); err != ErrNotConfigured {
		t.Fatalf("missing config err = %v, want ErrNotConfigured", err)
	}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"errcode":40029,"errmsg":"invalid code"}`))
	}))
	defer srv.Close()
	t.Setenv("NEXMALL_WECHAT_APPID", "wx-test")
	t.Setenv("NEXMALL_WECHAT_SECRET", "secret")
	t.Setenv("NEXMALL_WECHAT_API_BASE", srv.URL)
	_, err := NewClientFromEnv().Code2Session(context.Background(), "bad")
	if err == nil || !strings.Contains(err.Error(), "40029") {
		t.Fatalf("errcode err = %v", err)
	}
}
