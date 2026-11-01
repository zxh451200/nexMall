package trade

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

func (module) Name() string { return "trade" }

func (module) Seed(db *gorm.DB) error { return seedMenus(db) }

func (module) SeedOnStartup(db *gorm.DB) error { return seedMenus(db) }

// Register 注册前台交易接口（公开、按 IP 限流）与商家订单接口（需登录 + 权限）。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	svc := NewService(d.DB)
	h := NewHandler(svc)
	// 订阅支付插件的 payment.* 事件：支付成功/退款成功驱动本地落账（幂等）。
	SubscribePayEvents(svc)

	r.GET("/orders", core.Perm("trade:list"), h.List)
	r.GET("/orders/stats", core.Perm("trade:list"), h.Stats)
	r.GET("/orders/export.csv", core.Perm("trade:list"), h.ExportOrders)
	r.GET("/orders/:id", core.Perm("trade:list"), h.Get)
	r.PUT("/orders/:id/status", core.Perm("trade:edit"), audit.Middleware("订单管理", "update"), h.SetStatus)
	r.POST("/orders/:id/refund", core.Perm("trade:edit"), audit.Middleware("订单管理", "refund"), h.Refund)
	r.GET("/orders/:id/refunds", core.Perm("trade:list"), h.Refunds)

	// 退货申请（RMA）：会员发起，商家审核通过后复用退款与库存回补。
	r.GET("/returns", core.Perm("trade:list"), h.ListReturns)
	r.GET("/returns/:id", core.Perm("trade:list"), h.GetReturn)
	r.POST("/returns/:id/approve", core.Perm("trade:edit"), audit.Middleware("订单管理", "update"), h.ApproveReturn)
	r.POST("/returns/:id/reject", core.Perm("trade:edit"), audit.Middleware("订单管理", "update"), h.RejectReturn)

	r.GET("/groupbuys", core.Perm("trade:list"), h.ListGroupbuys)
	r.POST("/groupbuys", core.Perm("trade:edit"), audit.Middleware("拼团管理", "create"), h.CreateGroupbuy)
	r.PUT("/groupbuys/:id", core.Perm("trade:edit"), audit.Middleware("拼团管理", "update"), h.UpdateGroupbuy)
	r.DELETE("/groupbuys/:id", core.Perm("trade:edit"), audit.Middleware("拼团管理", "delete"), h.DeleteGroupbuy)
	r.GET("/groupbuys/:id/activities", core.Perm("trade:list"), h.GroupbuyActivities)

	// OptionalMember 只识别会员、不强制登录：游客照旧用 anonToken 下单，会员单记 member_id。
	mall := d.Public.Group("/mall", reqid.Middleware(), member.OptionalMember())
	mall.POST("/cart/items",
		middleware.RateLimit(d.Cache, d.Log, "mall-cart", middleware.ByIP(), 120, time.Minute), h.AddItem)
	mall.GET("/cart", h.GetCart)
	mall.POST("/cart/merge", member.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-cart-merge", middleware.ByIP(), 60, time.Minute), h.MergeCart)
	mall.PUT("/cart/items/:skuId", h.UpdateItem)
	mall.DELETE("/cart/items/:skuId", h.RemoveItem)
	mall.POST("/checkout",
		middleware.RateLimit(d.Cache, d.Log, "mall-checkout", middleware.ByIP(), 30, time.Minute), h.Checkout)
	mall.POST("/pay",
		middleware.RateLimit(d.Cache, d.Log, "mall-pay", middleware.ByIP(), 60, time.Minute), h.Pay)
	mall.GET("/pay/status",
		middleware.RateLimit(d.Cache, d.Log, "mall-pay-status", middleware.ByIP(), 60, time.Minute), h.PayStatus)
	mall.GET("/orders/lookup",
		middleware.RateLimit(d.Cache, d.Log, "mall-lookup", middleware.ByIP(), 10, time.Minute), h.Lookup)
	mall.GET("/member/orders", member.RequireMember(), h.MemberOrders)
	mall.GET("/member/orders/:id", member.RequireMember(), h.MemberOrder)
	mall.POST("/member/orders/:id/returns", member.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-return-create", middleware.ByIP(), 20, time.Minute), h.CreateReturn)
	mall.GET("/member/orders/:id/returns", member.RequireMember(), h.MemberOrderReturns)
	mall.GET("/member/returns", member.RequireMember(), h.MemberReturns)
	mall.GET("/member/returns/:id", member.RequireMember(), h.MemberReturn)
	mall.POST("/member/returns/:id/cancel", member.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-return-cancel", middleware.ByIP(), 30, time.Minute), h.CancelReturn)
	mall.GET("/groupbuys", h.PublicGroupbuys)
	mall.GET("/groupbuys/activities/:id", h.GroupbuyActivity)
	mall.POST("/groupbuys/checkout",
		middleware.RateLimit(d.Cache, d.Log, "mall-groupbuy", middleware.ByIP(), 30, time.Minute), h.JoinGroupbuy)

	// 超时未支付自动关单：每分钟扫描一次，多实例靠缓存租约互斥；超管也可手动触发。
	if d.Admin != nil {
		d.Admin.POST("/orders/expire", h.Expire)
		d.Admin.POST("/orders/autocomplete", h.AutoComplete)
		d.Admin.POST("/groupbuys/expire", h.ExpireGroupbuys)
	}
	if d.DB != nil {
		startExpireLoop(NewService(d.DB), d)
		startAutoCompleteLoop(NewService(d.DB), d)
	}
}
