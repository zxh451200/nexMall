package settlement

import (
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/internal/pkg/audit"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "settlement" }

// Seed 在首次初始化时种入菜单、按钮权限与默认佣金规则。
func (module) Seed(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedDefaultRule(db)
}

// SeedOnStartup 每次启动补齐缺失的菜单与默认佣金规则；按 code / 币种幂等，已存在一律不动。
func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	return seedDefaultRule(db)
}

// Register 注册佣金规则与结算单接口（r 已要求登录，权限点用 settlement: 前缀）。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))

	r.GET("/commission-rules", core.Perm("settlement:list"), h.ListRules)
	r.POST("/commission-rules", core.Perm("settlement:edit"), audit.Middleware("结算管理", "create"), h.CreateRule)
	r.PUT("/commission-rules/:id", core.Perm("settlement:edit"), audit.Middleware("结算管理", "update"), h.UpdateRule)

	r.POST("/settlements/generate", core.Perm("settlement:edit"), audit.Middleware("结算管理", "create"), h.Generate)
	r.GET("/settlements", core.Perm("settlement:list"), h.List)
	r.GET("/settlements/:id", core.Perm("settlement:list"), h.Get)
	r.GET("/settlements/:id/reconciliation", core.Perm("settlement:list"), h.Reconciliation)
	r.GET("/settlements/:id/reconciliation.csv", core.Perm("settlement:list"), h.ReconciliationCSV)
	r.PUT("/settlements/:id/status", core.Perm("settlement:edit"), audit.Middleware("结算管理", "update"), h.UpdateStatus)

	// 打款批次：confirmed 结算单入批，标记 paid 时同事务推进结算单；取消仅限草稿。
	r.GET("/payouts", core.Perm("settlement:list"), h.ListPayouts)
	r.POST("/payouts", core.Perm("settlement:edit"), audit.Middleware("结算管理", "create"), h.CreatePayout)
	r.GET("/payouts/:id", core.Perm("settlement:list"), h.GetPayout)
	r.POST("/payouts/:id/pay", core.Perm("settlement:edit"), audit.Middleware("结算管理", "update"), h.PayPayout)
	r.POST("/payouts/:id/cancel", core.Perm("settlement:edit"), audit.Middleware("结算管理", "update"), h.CancelPayout)
}
