package member

import (
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/seed"
)

// seedCountryProfiles 幂等补齐首发市场的地址画像：只插入缺失的 country，已存在（哪怕被改过）一律不动。
// 每次启动先做一次 IN 查询，齐全时不写库。
func seedCountryProfiles(db *gorm.DB) error {
	profiles := []CountryProfile{
		{
			Country:       "CN",
			Mode:          AddressStructured,
			PostalPattern: `^\d{6}$`,
			// 允许带 +86 / 86 前缀与纯 11 位手机号，均可保存；国际展示由业务侧统一加前缀。
			PhonePattern:  `^(\+?86)?1[3-9]\d{9}$`,
			RequiredJSON:  `["locality","street1"]`,
			TaxScheme:     "vat",
			DefaultLocale: "zh-CN",
			CODAllowed:    true,
		},
		{
			Country:       "US",
			Mode:          AddressStructured,
			PostalPattern: `^\d{5}(-\d{4})?$`,
			PhonePattern:  `^\+1\d{10}$`,
			RequiredJSON:  `["region1"]`, // 州必填
			TaxScheme:     "sales_tax",
			DefaultLocale: "en-US",
		},
		{
			Country:       "DE",
			Mode:          AddressStructured,
			PostalPattern: `^\d{5}$`,
			PhonePattern:  `^\+49\d{6,11}$`,
			RequiredJSON:  `[]`,
			TaxScheme:     "vat",
			DefaultLocale: "de-DE",
		},
		{
			Country:       "SA",
			Mode:          AddressFreeText, // 自由文本地址，电话必填
			PostalPattern: "",
			PhonePattern:  `^\+966\d{9}$`,
			RequiredJSON:  `["phone"]`,
			TaxScheme:     "vat",
			DefaultLocale: "ar-SA",
			RTL:           true,
			CODAllowed:    true,
		},
	}

	countries := make([]string, 0, len(profiles))
	for i := range profiles {
		countries = append(countries, profiles[i].Country)
	}
	var existing []string
	if err := db.Model(&CountryProfile{}).Where("country IN ?", countries).Pluck("country", &existing).Error; err != nil {
		return err
	}
	have := make(map[string]bool, len(existing))
	for _, c := range existing {
		have[c] = true
	}
	missing := make([]CountryProfile, 0, len(profiles))
	for i := range profiles {
		if !have[profiles[i].Country] {
			missing = append(missing, profiles[i])
		}
	}
	if len(missing) == 0 {
		return nil
	}
	// 多实例同时首次启动时用唯一索引兜底，先到者写入，后到者跳过。
	return db.Clauses(clause.OnConflict{DoNothing: true}).Create(&missing).Error
}

// seedTiers 幂等补齐三档会员等级：按 code 判断，已存在的档位（哪怕改过门槛 / 折扣）一律不动。
// 门槛与折扣改动走后台或下一次迁移，不在启动时覆盖。
func seedTiers(db *gorm.DB) error {
	tiers := []Tier{
		{Code: "BRONZE", Name: "Bronze", MinSpendMinor: 0, DiscountBp: 0, Sort: 10, Status: StatusActive},
		{Code: "SILVER", Name: "Silver", MinSpendMinor: 100000, DiscountBp: 200, Sort: 20, Status: StatusActive},
		{Code: "GOLD", Name: "Gold", MinSpendMinor: 500000, DiscountBp: 500, Sort: 30, Status: StatusActive},
	}

	codes := make([]string, 0, len(tiers))
	for i := range tiers {
		codes = append(codes, tiers[i].Code)
	}
	var existing []string
	if err := db.Model(&Tier{}).Where("code IN ?", codes).Pluck("code", &existing).Error; err != nil {
		return err
	}
	have := make(map[string]bool, len(existing))
	for _, c := range existing {
		have[c] = true
	}
	missing := make([]Tier, 0, len(tiers))
	for i := range tiers {
		if !have[tiers[i].Code] {
			missing = append(missing, tiers[i])
		}
	}
	if len(missing) == 0 {
		return nil
	}
	// 多实例同时首次启动时用唯一索引兜底，先到者写入，后到者跳过。
	return db.Clauses(clause.OnConflict{DoNothing: true}).Create(&missing).Error
}

// seedMenus 幂等补齐会员管理菜单：按业务键 code 判断，已存在（含被改名/停用）不覆盖。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "member:list", Type: "menu", Title: "member.menu", Icon: "Users", Path: "/member",
			Component: "member/page", Perm: "member:list", Sort: 155, KeepAlive: true},
	})
	return err
}
