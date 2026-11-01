package shop

import (
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/internal/pkg/audit"
	"nextMall--git/internal/pkg/reqid"
)

// 与 internal/modules/modules.go 里的空导入配合：init 注册，main.go 不用再改。
func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "shop" }

// Seed 种入菜单与按钮权限（初始化向导 / init 时），幂等。
func (module) Seed(db *gorm.DB) error { return seedMenus(db) }

// SeedOnStartup 每次启动补齐缺失的菜单（setup.StartupSeeder）。
func (module) SeedOnStartup(db *gorm.DB) error { return seedMenus(db) }

// Register 注册路由。r 是 /api/v1 下要求登录的组；d.Public 是匿名组。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	r.GET("/shops", core.Perm("shop:list"), h.List)
	r.GET("/shops/:id", core.Perm("shop:list"), h.Get)
	r.POST("/shops", core.Perm("shop:edit"), audit.Middleware("店铺管理", "create"), h.Create)
	r.PUT("/shops/:id", core.Perm("shop:edit"), audit.Middleware("店铺管理", "update"), h.Update)
	r.DELETE("/shops/:id", core.Perm("shop:delete"), audit.Middleware("店铺管理", "delete"), h.Delete)
	r.DELETE("/shops", core.Perm("shop:delete"), audit.Middleware("店铺管理", "delete"), h.DeleteBatch)

	// 商户 KYC：商家维护自己的资质草稿并提交，平台超管审核。
	r.GET("/merchant/kyc", core.Perm("shop:list"), h.GetKYC)
	r.PUT("/merchant/kyc", core.Perm("shop:edit"), audit.Middleware("店铺管理", "update"), h.SaveKYC)
	r.POST("/merchant/kyc/submit", core.Perm("shop:edit"), audit.Middleware("店铺管理", "update"), h.SubmitKYC)
	if d.Admin != nil {
		d.Admin.GET("/kycs", h.AdminListKYC)
		d.Admin.GET("/kycs/:id", h.AdminGetKYC)
		d.Admin.POST("/kycs/:id/approve", audit.Middleware("店铺管理", "update"), h.AdminApproveKYC)
		d.Admin.POST("/kycs/:id/reject", audit.Middleware("店铺管理", "update"), h.AdminRejectKYC)
	}

	// 商家自助入驻：公开接口，按 IP 限流，防止批量建租户。
	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.POST("/onboard",
		middleware.RateLimit(d.Cache, d.Log, "mall-onboard", middleware.ByIP(), 5, time.Hour),
		h.Onboard)
	mall.GET("/shops/:handle", h.PublicInfo)
}
