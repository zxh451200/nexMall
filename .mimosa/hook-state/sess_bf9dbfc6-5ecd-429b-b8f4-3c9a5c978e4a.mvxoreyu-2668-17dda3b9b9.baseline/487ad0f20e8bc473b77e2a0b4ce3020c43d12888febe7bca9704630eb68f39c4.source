package pricing

import (
	"context"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/internal/pkg/audit"
	"nextMall--git/internal/pkg/reqid"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "pricing" }

func (module) Seed(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return NewService(db).SeedDefaults(context.Background())
}

func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return NewService(db).SeedDefaults(context.Background())
}

// Register 注册市场只读接口、秒杀管理与公开报价接口。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))
	r.GET("/markets", core.Perm("pricing:list"), h.List)
	r.GET("/markets/:code", core.Perm("pricing:list"), h.Get)

	r.GET("/flash-sales", core.Perm("pricing:list"), h.ListFlash)
	r.POST("/flash-sales", core.Perm("pricing:edit"), audit.Middleware("营销管理", "create"), h.CreateFlash)
	r.PUT("/flash-sales/:id", core.Perm("pricing:edit"), audit.Middleware("营销管理", "update"), h.UpdateFlash)
	r.DELETE("/flash-sales/:id", core.Perm("pricing:delete"), audit.Middleware("营销管理", "delete"), h.DeleteFlash)

	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.POST("/quote",
		middleware.RateLimit(d.Cache, d.Log, "mall-quote", middleware.ByIP(), 120, time.Minute), h.Quote)
	mall.GET("/flash-sales",
		middleware.RateLimit(d.Cache, d.Log, "mall-flash", middleware.ByIP(), 120, time.Minute), h.PublicFlash)
}
