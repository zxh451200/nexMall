package fulfillment

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "fulfillment:list", Type: "menu", Title: "fulfillment.menu", Icon: "Truck", Path: "/fulfillment",
			Component: "fulfillment/page", Perm: "fulfillment:list", Sort: 120, KeepAlive: true},
		{Parent: "fulfillment:list", Code: "fulfillment:edit", Type: "button", Title: "common.edit", Perm: "fulfillment:edit", Sort: 10},
		{Parent: "fulfillment:list", Code: "fulfillment:delete", Type: "button", Title: "common.delete", Perm: "fulfillment:delete", Sort: 20},
	})
	return err
}
