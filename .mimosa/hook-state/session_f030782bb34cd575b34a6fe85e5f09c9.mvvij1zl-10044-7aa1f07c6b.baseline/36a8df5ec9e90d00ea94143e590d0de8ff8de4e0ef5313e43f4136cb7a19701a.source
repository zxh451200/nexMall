package settlement

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedRuleCurrency 是启动种子默认规则的币种。
const seedRuleCurrency = "USD"

// seedMenus 补齐佣金与结算菜单 / 按钮权限：按业务键 code 匹配，不存在才插入。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "settlement:list", Type: "menu", Title: "settlement.menu", Icon: "Wallet", Path: "/settlement",
			Component: "settlement/page", Perm: "settlement:list", Sort: 140, KeepAlive: true},
		{Parent: "settlement:list", Code: "settlement:edit", Type: "button", Title: "common.edit", Perm: "settlement:edit", Sort: 10},
	})
	return err
}

// seedDefaultRule 幂等种入默认佣金规则（category 0、500bp、fixed 0、USD）。
// 012 迁移尚未执行时直接跳过：规则表不是启动的硬依赖。
func seedDefaultRule(db *gorm.DB) error {
	if !db.Migrator().HasTable(&CommissionRule{}) {
		return nil
	}
	var n int64
	if err := db.Model(&CommissionRule{}).
		Where("category_id = ? AND currency = ?", DefaultCategoryID, seedRuleCurrency).
		Count(&n).Error; err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	return db.Create(&CommissionRule{
		CategoryID: DefaultCategoryID,
		RateBp:     DefaultRateBp,
		FixedMinor: 0,
		Currency:   seedRuleCurrency,
		Status:     RuleActive,
	}).Error
}
