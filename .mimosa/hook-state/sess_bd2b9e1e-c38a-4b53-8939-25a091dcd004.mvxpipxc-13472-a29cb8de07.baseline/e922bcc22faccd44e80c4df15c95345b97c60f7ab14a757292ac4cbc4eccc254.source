package review

import (
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/pkg/audit"
	"nextMall--git/internal/pkg/reqid"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "review" }

// Seed 首次初始化时补菜单；SeedOnStartup 每次启动补齐缺失项（不覆盖人工改名/停用）。
func (module) Seed(db *gorm.DB) error { return seedMenus(db) }

func (module) SeedOnStartup(db *gorm.DB) error { return seedMenus(db) }

// Register 挂商品评价接口：列表公开，发表需要消费者令牌并单独限流；
// 管理端提供列表、隐藏/恢复与删除，写操作走操作日志。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.GET("/products/:id/reviews", h.List)
	mall.POST("/products/:id/reviews", member.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-review", middleware.ByIP(), 10, time.Minute), h.Create)

	r.GET("/reviews", core.Perm("review:list"), h.AdminList)
	r.PUT("/reviews/:id/status", core.Perm("review:edit"),
		audit.Middleware("评价管理", "update"), h.SetStatus)
	r.DELETE("/reviews/:id", core.Perm("review:edit"),
		audit.Middleware("评价管理", "delete"), h.Delete)
}
