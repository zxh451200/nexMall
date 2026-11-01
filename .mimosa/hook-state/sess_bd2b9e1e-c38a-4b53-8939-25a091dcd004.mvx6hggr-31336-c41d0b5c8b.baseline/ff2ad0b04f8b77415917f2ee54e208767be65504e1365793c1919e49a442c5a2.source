package trade

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入，已存在（哪怕被改过）一律不动。
// 新增的菜单超管默认可见，普通角色需要到「角色管理」里分配。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "trade:list", Type: "menu", Title: "trade.menu", Icon: "FileText", Path: "/trade",
			Component: "trade/TradePage", Perm: "trade:list", Sort: 100, KeepAlive: true},
		{Parent: "trade:list", Code: "trade:edit", Type: "button", Title: "common.edit", Perm: "trade:edit", Sort: 10},
		{Parent: "trade:list", Code: "trade:delete", Type: "button", Title: "common.delete", Perm: "trade:delete", Sort: 20},
	})
	return err
}
