package catalog

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入，已存在（哪怕被改过）一律不动。
// 新增的菜单超管默认可见，普通角色需要到「角色管理」里分配。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "catalog:list", Type: "menu", Title: "catalog.menu", Icon: "FileText", Path: "/catalog",
			Component: "catalog/CatalogPage", Perm: "catalog:list", Sort: 100, KeepAlive: true},
		{Parent: "catalog:list", Code: "catalog:edit", Type: "button", Title: "common.edit", Perm: "catalog:edit", Sort: 10},
		{Parent: "catalog:list", Code: "catalog:delete", Type: "button", Title: "common.delete", Perm: "catalog:delete", Sort: 20},
	})
	return err
}
