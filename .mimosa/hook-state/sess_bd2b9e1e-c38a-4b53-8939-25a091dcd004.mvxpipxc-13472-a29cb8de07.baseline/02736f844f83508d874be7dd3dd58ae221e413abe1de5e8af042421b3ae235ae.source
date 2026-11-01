package shop

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入，已存在（哪怕被改过）一律不动。
// 新增的菜单超管默认可见，普通角色需要到「角色管理」里分配。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "shop:list", Type: "menu", Title: "shop.menu", Icon: "FileText", Path: "/shop",
			Component: "shop/ShopPage", Perm: "shop:list", Sort: 100, KeepAlive: true},
		{Parent: "shop:list", Code: "shop:edit", Type: "button", Title: "common.edit", Perm: "shop:edit", Sort: 10},
		{Parent: "shop:list", Code: "shop:delete", Type: "button", Title: "common.delete", Perm: "shop:delete", Sort: 20},
		{Code: "shop:kyc", Type: "menu", Title: "kyc.menu", Icon: "BadgeCheck", Path: "/merchant/kyc",
			Component: "kyc/page", Perm: "shop:list", Sort: 145, KeepAlive: true},
		{Code: "shop:kyc_admin", Type: "menu", Title: "kyc.adminMenu", Icon: "ShieldCheck", Path: "/admin/kyc",
			Component: "kyc-admin/page", Perm: "*", Sort: 146, KeepAlive: true},
	})
	return err
}
