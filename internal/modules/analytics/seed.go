package analytics

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐事件分析菜单：按业务键 code 幂等，已存在（含被改名/停用）不覆盖。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "analytics:list", Type: "menu", Title: "analytics.menu", Icon: "BarChart3", Path: "/analytics",
			Component: "analytics/page", Perm: "analytics:list", Sort: 150, KeepAlive: true},
	})
	return err
}
