package member

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"nextMall--git/pkg/idgen"
)

// TestMemberIDEmptyContext 覆盖没有中间件、未登录时的空 context：一律返回 0。
func TestMemberIDEmptyContext(t *testing.T) {
	gin.SetMode(gin.TestMode)
	c, _ := gin.CreateTestContext(httptest.NewRecorder())

	if got := MemberID(c); got != 0 {
		t.Fatalf("MemberID(empty) = %d, want 0", got)
	}
}

// TestMemberIDContextValues 覆盖注入值与非法值：只认非零的 idgen.ID。
func TestMemberIDContextValues(t *testing.T) {
	gin.SetMode(gin.TestMode)
	cases := []struct {
		name  string
		value any
		want  idgen.ID
	}{
		{"有效会员", testMemberID, testMemberID},
		{"零值按未登录处理", idgen.ID(0), 0},
		{"类型不符按未登录处理", fmt.Sprint(int64(testMemberID)), 0},
		{"nil 按未登录处理", nil, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			c, _ := gin.CreateTestContext(httptest.NewRecorder())
			c.Set(memberIDKey, tc.value)
			if got := MemberID(c); got != tc.want {
				t.Fatalf("MemberID = %d, want %d", got, tc.want)
			}
		})
	}
}

// TestOptionalMemberMiddleware 覆盖包级中间件（trade 的 /mall 分组复用）：
// 无令牌按匿名放行，有效令牌注入会员，无效令牌也按匿名放行。
func TestOptionalMemberMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	tm := newTokenManager([]byte(testSecret))
	pair, err := tm.IssuePair(testMemberID)
	if err != nil {
		t.Fatalf("IssuePair: %v", err)
	}
	defaultTokenManager.Store(tm)
	t.Cleanup(func() { defaultTokenManager.Store(nil) })

	r := gin.New()
	r.GET("/who", OptionalMember(), func(c *gin.Context) {
		c.String(http.StatusOK, "%d", int64(MemberID(c)))
	})

	cases := []struct {
		name   string
		header string
		want   string
	}{
		{"无令牌", "", "0"},
		{"有效 access", "Bearer " + pair.AccessToken, fmt.Sprint(int64(testMemberID))},
		{"refresh 不能当 access", "Bearer " + pair.RefreshToken, "0"},
		{"非法令牌", "Bearer not-a-token", "0"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/who", nil)
			if tc.header != "" {
				req.Header.Set("Authorization", tc.header)
			}
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			if w.Body.String() != tc.want {
				t.Fatalf("body = %q, want %q", w.Body.String(), tc.want)
			}
		})
	}
}

// TestOptionalMemberWithoutTokenManager 覆盖 member 模块未注册（停用）时中间件不 panic、按匿名放行。
func TestOptionalMemberWithoutTokenManager(t *testing.T) {
	gin.SetMode(gin.TestMode)
	defaultTokenManager.Store(nil)

	r := gin.New()
	r.GET("/who", OptionalMember(), func(c *gin.Context) {
		c.String(http.StatusOK, "%d", int64(MemberID(c)))
	})
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/who", nil))
	if w.Body.String() != "0" {
		t.Fatalf("body = %q, want 0", w.Body.String())
	}
}
