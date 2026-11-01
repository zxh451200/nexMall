package review

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐评价管理菜单：按业务键 code 幂等，已存在（含被改名/停用）不覆盖。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "review:list", Type: "menu", Title: "review.menu", Icon: "Star", Path: "/review",
			Component: "review/page", Perm: "review:list", Sort: 156, KeepAlive: true},
	})
	return err
}
