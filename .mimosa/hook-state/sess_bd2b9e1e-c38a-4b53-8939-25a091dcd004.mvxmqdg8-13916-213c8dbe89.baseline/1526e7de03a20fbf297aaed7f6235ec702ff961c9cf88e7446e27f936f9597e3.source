package promo

import (
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "promo:list", Type: "menu", Title: "promo.menu", Icon: "Ticket", Path: "/promo",
			Component: "promo/page", Perm: "promo:list", Sort: 110, KeepAlive: true},
		{Parent: "promo:list", Code: "promo:edit", Type: "button", Title: "common.edit", Perm: "promo:edit", Sort: 10},
		{Parent: "promo:list", Code: "promo:delete", Type: "button", Title: "common.delete", Perm: "promo:delete", Sort: 20},
	})
	return err
}

// seedCoupons 幂等种三张演示券：WELCOME10（固定 10）、SAVE5（5%）、BIG100（满 200 减 100）。
// 009 迁移尚未执行时直接跳过，券表不是启动的硬依赖。
func seedCoupons(db *gorm.DB) error {
	if !db.Migrator().HasTable(&Coupon{}) {
		return nil
	}
	now := time.Now().UTC()
	starts := now.Add(-time.Hour)
	ends := now.AddDate(10, 0, 0)
	demo := []Coupon{
		{
			Code: "WELCOME10", Name: "Welcome $10 off", Type: TypeFixed, Value: 1000,
			StartsAt: starts, EndsAt: &ends, TotalQty: 0, PerMember: 1, Status: StatusActive,
		},
		{
			Code: "SAVE5", Name: "Save 5%", Type: TypePercent, Value: 500,
			StartsAt: starts, EndsAt: &ends, TotalQty: 0, PerMember: 1, Status: StatusActive,
		},
		{
			Code: "BIG100", Name: "Big order $100 off", Type: TypeFixed, Value: 10000,
			MinSubtotalMinor: 20000,
			StartsAt:         starts, EndsAt: &ends, TotalQty: 0, PerMember: 1, Status: StatusActive,
		},
	}
	codes := make([]string, len(demo))
	for i := range demo {
		codes[i] = demo[i].Code
	}
	var existing []string
	if err := db.Model(&Coupon{}).Where("code IN ?", codes).Pluck("code", &existing).Error; err != nil {
		return err
	}
	have := make(map[string]bool, len(existing))
	for _, code := range existing {
		have[code] = true
	}
	missing := make([]Coupon, 0, len(demo))
	for i := range demo {
		if !have[demo[i].Code] {
			missing = append(missing, demo[i])
		}
	}
	if len(missing) == 0 {
		return nil
	}
	// 多实例同时启动时用唯一索引兜底：先到者写入，后到者跳过。
	return db.Clauses(clause.OnConflict{DoNothing: true}).Create(&missing).Error
}
