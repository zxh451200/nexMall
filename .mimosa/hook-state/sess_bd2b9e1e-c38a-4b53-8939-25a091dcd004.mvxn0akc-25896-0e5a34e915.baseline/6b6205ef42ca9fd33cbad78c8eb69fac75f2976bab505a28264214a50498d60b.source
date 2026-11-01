package catalog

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

func (module) Name() string { return "catalog" }

func (module) Seed(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedDemoProducts(db)
}

func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedDemoProducts(db)
}

// Register 注册商家侧商品接口与商城前台只读接口。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))
	registerImportSource(d.DB) // 向导入中心插件注册「商品导入」来源

	r.GET("/products", core.Perm("catalog:list"), h.List)
	r.GET("/products/low-stock", core.Perm("catalog:list"), h.LowStock)
	r.GET("/products/:id", core.Perm("catalog:list"), h.Get)
	r.POST("/products", core.Perm("catalog:edit"), audit.Middleware("商品管理", "create"), h.Create)
	r.PUT("/products/:id", core.Perm("catalog:edit"), audit.Middleware("商品管理", "update"), h.Update)
	r.DELETE("/products/:id", core.Perm("catalog:delete"), audit.Middleware("商品管理", "delete"), h.Delete)
	r.DELETE("/products", core.Perm("catalog:delete"), audit.Middleware("商品管理", "delete"), h.DeleteBatch)

	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.GET("/products", h.PublicList)
	// 固定路径必须在 /:id 之前注册。
	mall.GET("/products/facets", h.PublicFacets)
	mall.GET("/products/ranking", h.PublicRanking)
	mall.GET("/products/:id", h.PublicGet)
	// 演示商品封面：确定性 SVG，可长缓存；限流防刷。
	mall.GET("/demo-art/:name",
		middleware.RateLimit(d.Cache, d.Log, "mall-demo-art", middleware.ByIP(), 120, time.Minute), h.DemoArt)
	if d.Admin != nil {
		d.Admin.POST("/search/reindex", audit.Middleware("商品管理", "update"), h.ReindexSearch)
	}
}
