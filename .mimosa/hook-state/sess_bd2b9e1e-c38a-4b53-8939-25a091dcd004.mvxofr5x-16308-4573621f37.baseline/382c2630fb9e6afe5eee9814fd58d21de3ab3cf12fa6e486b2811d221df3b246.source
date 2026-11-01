package analytics

import (
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/pkg/reqid"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "analytics" }

// Seed 首次初始化时补菜单；SeedOnStartup 每次启动补齐缺失项（不覆盖人工改名/停用）。
func (module) Seed(db *gorm.DB) error { return seedMenus(db) }

func (module) SeedOnStartup(db *gorm.DB) error { return seedMenus(db) }

func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	// 前台埋点：Public + 可选会员令牌；按 IP 限流，批量上限由 service 再校验一次。
	mall := d.Public.Group("/mall", reqid.Middleware(), member.OptionalMember())
	mall.POST("/events",
		middleware.RateLimit(d.Cache, d.Log, "mall-events", middleware.ByIP(), 240, time.Minute), h.Ingest)

	// 后台查询：事件是租户级数据，按当前登录租户隔离。
	r.GET("/events", core.Perm("analytics:list"), h.List)
	r.GET("/events/summary", core.Perm("analytics:list"), h.Summary)
}
