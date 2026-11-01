package customs

import (
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/internal/pkg/audit"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "customs" }

// Seed 在首次初始化时种入菜单与常用 HS 编码。
func (module) Seed(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedHSCodes(db)
}

// SeedOnStartup 每次启动补齐菜单与常用 HS 编码（已存在则不动）。
func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedHSCodes(db)
}

// Register 注册商家后台的关务接口（r 已要求登录，权限点用 customs: 前缀）。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	r.GET("/hs-codes", core.Perm("customs:list"), h.ListHSCodes)
	r.POST("/hs-codes", core.Perm("customs:edit"), audit.Middleware("关务管理", "create"), h.CreateHSCode)
	r.PUT("/hs-codes/:id", core.Perm("customs:edit"), audit.Middleware("关务管理", "update"), h.UpdateHSCode)

	r.POST("/orders/:id/declaration", core.Perm("customs:edit"), audit.Middleware("关务管理", "create"), h.CreateDeclaration)
	r.GET("/orders/:id/declarations", core.Perm("customs:list"), h.OrderDeclarations)

	r.GET("/declarations/:id", core.Perm("customs:list"), h.GetDeclaration)
	r.POST("/declarations/:id/submit", core.Perm("customs:edit"), audit.Middleware("关务管理", "update"), h.SubmitDeclaration)
	r.GET("/declarations/:id/invoice", core.Perm("customs:list"), h.Invoice)
	r.GET("/declarations/:id/invoice.pdf", core.Perm("customs:list"), h.InvoicePDF)
}
