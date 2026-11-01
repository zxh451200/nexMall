package content

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// Banner 状态：active 投放中，disabled 停用。
const (
	StatusActive   = "active"
	StatusDisabled = "disabled"
)

// 文章状态：draft 草稿，published 已发布（只有已发布对外可见）。
const (
	StatusDraft     = "draft"
	StatusPublished = "published"
)

// DefaultLang 是语言回退链的中间一站，也是后台缺省展示语言。
const DefaultLang = "zh-CN"

// Banner 是平台级运营位：market_code 为空表示全市场；start_at / end_at 为空表示不限。
type Banner struct {
	database.PlatformModel
	MarketCode string     `gorm:"column:market_code"`
	Title      string     `gorm:"column:title"`
	Image      string     `gorm:"column:image"`
	Link       string     `gorm:"column:link"`
	Sort       int        `gorm:"column:sort"`
	Status     string     `gorm:"column:status"`
	StartAt    *time.Time `gorm:"column:start_at"`
	EndAt      *time.Time `gorm:"column:end_at"`
}

func (Banner) TableName() string { return "biz_banner" }

// Article 是平台级文章主表：slug 全局唯一，语言无关的元数据放这里。
type Article struct {
	database.PlatformModel
	Slug        string     `gorm:"column:slug"`
	Status      string     `gorm:"column:status"`
	PublishedAt *time.Time `gorm:"column:published_at"`
}

func (Article) TableName() string { return "biz_article" }

// ArticleLang 是文章的语言版本，(article_id, lang) 唯一。
// BodyHTML 存管理端录入的原始 HTML：信任边界是只有 content:edit 权限的后台用户能写入，
// 前端渲染前由 DOMPurify 净化（web/src/framework/editor/sanitize.ts），后端不重复做白名单。
type ArticleLang struct {
	database.PlatformModel
	ArticleID idgen.ID `gorm:"column:article_id"`
	Lang      string   `gorm:"column:lang"`
	Title     string   `gorm:"column:title"`
	Summary   string   `gorm:"column:summary"`
	BodyHTML  string   `gorm:"column:body_html"`
}

func (ArticleLang) TableName() string { return "biz_article_lang" }

// LegalDoc 是法务页的带版本快照，(market_code, type, lang, version) 唯一。
// HTML 与文章正文同一信任边界：后台录入 + 前端净化。
type LegalDoc struct {
	database.PlatformModel
	MarketCode  string     `gorm:"column:market_code"`
	Type        string     `gorm:"column:type"`
	Lang        string     `gorm:"column:lang"`
	Version     string     `gorm:"column:version"`
	HTML        string     `gorm:"column:html"`
	EffectiveAt *time.Time `gorm:"column:effective_at"`
}

func (LegalDoc) TableName() string { return "biz_legal_doc" }
