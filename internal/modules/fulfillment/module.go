package fulfillment

import (
	"context"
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

func (module) Name() string { return "fulfillment" }

// Seed 在首次初始化时种入菜单与演示运费模板。
func (module) Seed(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return NewService(db).SeedDefaults(context.Background())
}

// SeedOnStartup 每次启动补齐菜单与演示运费模板（已存在则不动）。
func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return NewService(db).SeedDefaults(context.Background())
}

// Register 注册商家后台的运费模板与发货接口（r 已要求登录，权限点用 fulfillment: 前缀）。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	r.GET("/ship-templates", core.Perm("fulfillment:list"), h.ListTemplates)
	r.POST("/ship-templates", core.Perm("fulfillment:edit"), audit.Middleware("物流管理", "create"), h.CreateTemplate)
	r.PUT("/ship-templates/:id", core.Perm("fulfillment:edit"), audit.Middleware("物流管理", "update"), h.UpdateTemplate)
	r.DELETE("/ship-templates/:id", core.Perm("fulfillment:delete"), audit.Middleware("物流管理", "delete"), h.DeleteTemplate)

	r.POST("/orders/:id/shipment", core.Perm("fulfillment:edit"), audit.Middleware("物流管理", "create"), h.Ship)
	r.GET("/orders/:id/shipments", core.Perm("fulfillment:list"), h.Shipments)
	r.GET("/shipments/:id/label", core.Perm("fulfillment:list"), h.Label)
	r.GET("/shipments/:id/label.pdf", core.Perm("fulfillment:list"), h.LabelPDF)
	r.PUT("/shipments/:id/status", core.Perm("fulfillment:edit"), audit.Middleware("物流管理", "update"), h.UpdateShipmentStatus)
	r.POST("/shipments/:id/track", core.Perm("fulfillment:edit"), audit.Middleware("物流管理", "update"), h.Track)
	r.GET("/shipments/:id/tracking", core.Perm("fulfillment:list"), h.Tracking)

	// 消费者按「订单号 + 邮箱」查物流：公开、按 IP 限流。
	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.GET("/shipments/lookup",
		middleware.RateLimit(d.Cache, d.Log, "mall-shipment-lookup", middleware.ByIP(), 10, time.Minute), h.Lookup)
	mall.GET("/member/orders/:id/shipments", member.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-member-shipments", middleware.ByIP(), 60, time.Minute), h.MemberOrderShipments)
}
