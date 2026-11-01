package promo

import (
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

func (module) Name() string { return "promo" }

// Seed 在首次初始化（setup）时种入菜单与演示券，保证向导结束后马上可用。
func (module) Seed(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedCoupons(db)
}

// SeedOnStartup 每次启动补齐缺失的菜单与演示券；按 code 幂等，已存在（哪怕被改过）一律不动。
func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedCoupons(db)
}

// Register 注册优惠券后台接口（需登录 + 权限）与公开券码校验接口。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	r.GET("/coupons", core.Perm("promo:list"), h.List)
	r.POST("/coupons", core.Perm("promo:edit"), audit.Middleware("优惠券管理", "create"), h.Create)
	r.PUT("/coupons/:id", core.Perm("promo:edit"), audit.Middleware("优惠券管理", "update"), h.Update)
	r.DELETE("/coupons/:id", core.Perm("promo:delete"), audit.Middleware("优惠券管理", "delete"), h.Delete)

	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.GET("/coupons/available", h.Available)
	mall.POST("/coupon/check",
		middleware.RateLimit(d.Cache, d.Log, "mall-coupon", middleware.ByIP(), 60, time.Minute), h.Check)
}
