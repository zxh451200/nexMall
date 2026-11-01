package customs

import (
	"gorm.io/gorm"

	"nextMall--git/core/seed"
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "customs:list", Type: "menu", Title: "customs.menu", Icon: "FileCheck", Path: "/customs",
			Component: "customs/page", Perm: "customs:list", Sort: 130, KeepAlive: true},
		{Parent: "customs:list", Code: "customs:edit", Type: "button", Title: "common.edit", Perm: "customs:edit", Sort: 10},
	})
	return err
}

// seedHSCodes 幂等种入 5 条常用 HS 编码：只插入缺失的 code，已存在（哪怕被改过）一律不动。
func seedHSCodes(db *gorm.DB) error {
	// 011 迁移尚未执行时直接跳过，编码表不是启动的硬依赖。
	if !db.Migrator().HasTable(&HSCode{}) {
		return nil
	}
	demo := []HSCode{
		{Code: "610910", ParentCode: "6109", DescEN: "T-shirts, singlets and other vests, of cotton",
			DutyDefaultBp: 1200, Status: HSStatusActive},
		{Code: "620342", ParentCode: "6203", DescEN: "Men's or boys' trousers and shorts, of cotton",
			DutyDefaultBp: 1200, Status: HSStatusActive},
		{Code: "640399", ParentCode: "6403", DescEN: "Footwear with outer soles of rubber or plastics, uppers of leather",
			DutyDefaultBp: 800, Status: HSStatusActive},
		{Code: "851713", ParentCode: "8517", DescEN: "Smartphones",
			DutyDefaultBp: 0, Status: HSStatusActive},
		{Code: "950300", ParentCode: "9503", DescEN: "Tricycles, scooters, dolls and other toys",
			DutyDefaultBp: 0, Status: HSStatusActive},
	}
	codes := make([]string, len(demo))
	for i := range demo {
		codes[i] = demo[i].Code
	}
	var existing []string
	if err := db.Model(&HSCode{}).Where("code IN ?", codes).Pluck("code", &existing).Error; err != nil {
		return err
	}
	have := make(map[string]bool, len(existing))
	for _, code := range existing {
		have[code] = true
	}
	missing := make([]HSCode, 0, len(demo))
	for i := range demo {
		if !have[demo[i].Code] {
			missing = append(missing, demo[i])
		}
	}
	if len(missing) == 0 {
		return nil
	}
	return db.Create(&missing).Error
}
