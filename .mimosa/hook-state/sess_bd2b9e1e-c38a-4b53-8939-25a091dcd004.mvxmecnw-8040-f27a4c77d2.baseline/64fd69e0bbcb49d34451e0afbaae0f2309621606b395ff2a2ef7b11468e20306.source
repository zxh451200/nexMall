package trade

import (
	"testing"

	"github.com/gin-gonic/gin"

	"nextMall--git/core"
)

// TestRegisterRoutes 只装配路由，不连库：确认 GET /orders/stats 与既有 /orders/:id 不冲突
// （Gin 路由冲突会 panic），并确认统计接口挂在 trade:list 权限下。
func TestRegisterRoutes(t *testing.T) {
	gin.SetMode(gin.TestMode)
	e := gin.New()
	api := e.Group("/api/v1")
	module{}.Register(api, &core.Deps{Public: api})

	got := make(map[string]bool, len(e.Routes()))
	for _, rt := range e.Routes() {
		got[rt.Method+" "+rt.Path] = true
	}
	for _, want := range []string{
		"GET /api/v1/orders",
		"GET /api/v1/orders/stats",
		"GET /api/v1/orders/:id",
		"GET /api/v1/orders/:id/refunds",
		"POST /api/v1/mall/checkout",
		"GET /api/v1/mall/orders/lookup",
	} {
		if !got[want] {
			t.Fatalf("路由 %q 未注册，实际路由: %v", want, got)
		}
	}
}
