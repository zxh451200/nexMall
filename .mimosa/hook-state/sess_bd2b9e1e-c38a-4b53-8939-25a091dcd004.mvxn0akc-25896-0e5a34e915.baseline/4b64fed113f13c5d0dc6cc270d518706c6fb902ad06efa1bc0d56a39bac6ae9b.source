package pricing

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入，已存在（哪怕被改过）一律不动。
// 新增的菜单超管默认可见，普通角色需要到「角色管理」里分配。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "pricing:list", Type: "menu", Title: "pricing.menu", Icon: "FileText", Path: "/pricing",
			Component: "pricing/PricingPage", Perm: "pricing:list", Sort: 100, KeepAlive: true},
		{Parent: "pricing:list", Code: "pricing:edit", Type: "button", Title: "common.edit", Perm: "pricing:edit", Sort: 10},
		{Parent: "pricing:list", Code: "pricing:delete", Type: "button", Title: "common.delete", Perm: "pricing:delete", Sort: 20},
		{Code: "marketing:list", Type: "menu", Title: "marketing.title", Icon: "Megaphone", Path: "/marketing",
			Component: "marketing/page", Perm: "pricing:list", Sort: 160, KeepAlive: true},
	})
	return err
}
