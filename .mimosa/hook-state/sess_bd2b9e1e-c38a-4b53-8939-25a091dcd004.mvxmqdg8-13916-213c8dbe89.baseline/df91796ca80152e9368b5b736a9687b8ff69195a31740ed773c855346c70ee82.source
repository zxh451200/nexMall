package content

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

func (module) Name() string { return "content" }

// Seed 在首次初始化（setup）时种入菜单与占位内容。
func (module) Seed(db *gorm.DB) error { return seedAll(db) }

// SeedOnStartup 每次启动补齐缺失的菜单与占位内容；按业务键幂等，已存在（哪怕被改过）一律不动。
func (module) SeedOnStartup(db *gorm.DB) error { return seedAll(db) }

// Register 注册内容运营后台接口（需登录 + 权限）与商城前台只读接口。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	r.GET("/banners", core.Perm("content:list"), h.ListBanners)
	r.POST("/banners", core.Perm("content:edit"), audit.Middleware("内容管理", "create"), h.CreateBanner)
	r.PUT("/banners/:id", core.Perm("content:edit"), audit.Middleware("内容管理", "update"), h.UpdateBanner)
	r.DELETE("/banners/:id", core.Perm("content:edit"), audit.Middleware("内容管理", "delete"), h.DeleteBanner)

	r.GET("/articles", core.Perm("content:list"), h.ListArticles)
	r.POST("/articles", core.Perm("content:edit"), audit.Middleware("内容管理", "create"), h.CreateArticle)
	r.PUT("/articles/:id", core.Perm("content:edit"), audit.Middleware("内容管理", "update"), h.UpdateArticle)
	r.DELETE("/articles/:id", core.Perm("content:edit"), audit.Middleware("内容管理", "delete"), h.DeleteArticle)

	r.GET("/legal-docs", core.Perm("content:list"), h.ListLegalDocs)
	r.POST("/legal-docs", core.Perm("content:edit"), audit.Middleware("内容管理", "create"), h.CreateLegalDoc)
	r.DELETE("/legal-docs/:id", core.Perm("content:edit"), audit.Middleware("内容管理", "delete"), h.DeleteLegalDoc)

	// 邮件订阅：只读查看与 CSV 导出（数据由前台页脚匿名提交）。
	r.GET("/newsletter/subscribers", core.Perm("content:list"), h.AdminSubscribers)
	r.GET("/newsletter/subscribers.csv", core.Perm("content:list"), h.AdminSubscribersCSV)

	// 前台只读接口：共用一个 120 次/分钟（按 IP）的计数器，避免匿名读把库打穿。
	mall := d.Public.Group("/mall", reqid.Middleware())
	readLimit := middleware.RateLimit(d.Cache, d.Log, "mall-content", middleware.ByIP(), 120, time.Minute)
	mall.GET("/banners", readLimit, h.PublicBanners)
	mall.GET("/articles", readLimit, h.PublicArticles)
	mall.GET("/articles/:slug", readLimit, h.PublicArticle)
	mall.GET("/legal/:type", readLimit, h.PublicLegal)
	// 动态站点地图；生产反代 /sitemap.xml → /api/v1/mall/sitemap.xml。
	mall.GET("/sitemap.xml", readLimit, h.Sitemap)
	// 页脚邮件订阅：匿名可提交，单独限流防刷。
	mall.POST("/newsletter/subscribe",
		middleware.RateLimit(d.Cache, d.Log, "mall-newsletter", middleware.ByIP(), 10, time.Minute),
		h.Subscribe)
}
