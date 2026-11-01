package content

import (
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/seed"
)

// 出厂占位内容的业务键，seed 幂等判断只认它们。
const (
	seedBannerMarket = "US"
	seedBannerTitle  = "Welcome to NexMall"
	seedArticleSlug  = "about-us"
	seedLegalVersion = "1.0"
	// seedLegalHTML 是明确的占位文案：法务条款必须由业务方换成经法务审核的文本，这里不编造条款。
	seedLegalHTML = "[PLACEHOLDER] Replace with legal-approved text."
)

// seedMenus 补齐菜单与按钮权限：按业务键 code 匹配，不存在才插入。
func seedMenus(db *gorm.DB) error {
	_, err := seed.Menus(db, []seed.MenuItem{
		{Code: "content:list", Type: "menu", Title: "content.menu", Icon: "Newspaper", Path: "/content",
			Component: "content/page", Perm: "content:list", Sort: 150, KeepAlive: true},
		{Parent: "content:list", Code: "content:edit", Type: "button", Title: "common.edit", Perm: "content:edit", Sort: 10},
	})
	return err
}

// seedAll 是 Seed 与 SeedOnStartup 的共同实现：菜单 + Banner + 文章 + 法务占位。
func seedAll(db *gorm.DB) error {
	if err := seedMenus(db); err != nil {
		return err
	}
	if err := seedBanner(db); err != nil {
		return err
	}
	if err := seedArticle(db); err != nil {
		return err
	}
	return seedLegalDocs(db)
}

// seedBanner 种一条全站演示 Banner；013 迁移尚未执行时直接跳过。
func seedBanner(db *gorm.DB) error {
	if !db.Migrator().HasTable(&Banner{}) {
		return nil
	}
	var n int64
	if err := db.Model(&Banner{}).
		Where("market_code = ? AND title = ?", seedBannerMarket, seedBannerTitle).Count(&n).Error; err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	b := &Banner{MarketCode: seedBannerMarket, Title: seedBannerTitle, Sort: 10, Status: StatusActive}
	return db.Create(b).Error
}

// seedArticle 种一篇 about-us 演示文章（zh-CN + en-US，已发布）。
// 主表与语言行在同一个事务里写入；多实例并发启动时由唯一索引兜底，后到者跳过。
func seedArticle(db *gorm.DB) error {
	if !db.Migrator().HasTable(&Article{}) || !db.Migrator().HasTable(&ArticleLang{}) {
		return nil
	}
	var n int64
	if err := db.Model(&Article{}).Where("slug = ?", seedArticleSlug).Count(&n).Error; err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	now := time.Now().UTC()
	a := &Article{Slug: seedArticleSlug, Status: StatusPublished, PublishedAt: &now}
	return db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(a).Error; err != nil {
			if isDuplicate(err) {
				return nil // 另一个实例已经写好主表，语言行也由它负责
			}
			return err
		}
		langs := []ArticleLang{
			{
				ArticleID: a.ID, Lang: "zh-CN", Title: "关于 NexMall",
				Summary: "NexMall 是一个多市场电商平台。",
				BodyHTML: "<p>NexMall 帮助商家在一个后台管理多市场的商品、订单与物流。</p>" +
					"<p>本页是演示文章，可在内容运营中修改。</p>",
			},
			{
				ArticleID: a.ID, Lang: "en-US", Title: "About NexMall",
				Summary: "NexMall is a multi-market commerce platform.",
				BodyHTML: "<p>NexMall helps merchants run catalog, orders and fulfillment across markets from one console.</p>" +
					"<p>This is a demo article; edit it under Content.</p>",
			},
		}
		return tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&langs).Error
	})
}

// seedLegalDocs 种三份法务占位（US / DE / SA），html 只写占位文案。
func seedLegalDocs(db *gorm.DB) error {
	if !db.Migrator().HasTable(&LegalDoc{}) {
		return nil
	}
	now := time.Now().UTC()
	docs := []LegalDoc{
		{MarketCode: "US", Type: "privacy", Lang: "en-US", Version: seedLegalVersion, HTML: seedLegalHTML, EffectiveAt: &now},
		{MarketCode: "DE", Type: "privacy", Lang: "en-US", Version: seedLegalVersion, HTML: seedLegalHTML, EffectiveAt: &now},
		{MarketCode: "SA", Type: "privacy", Lang: "ar-SA", Version: seedLegalVersion, HTML: seedLegalHTML, EffectiveAt: &now},
	}
	for i := range docs {
		d := &docs[i]
		var n int64
		if err := db.Model(&LegalDoc{}).
			Where("market_code = ? AND type = ? AND lang = ? AND version = ?",
				d.MarketCode, d.Type, d.Lang, d.Version).Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			continue
		}
		if err := db.Clauses(clause.OnConflict{DoNothing: true}).Create(d).Error; err != nil {
			return err
		}
	}
	return nil
}
