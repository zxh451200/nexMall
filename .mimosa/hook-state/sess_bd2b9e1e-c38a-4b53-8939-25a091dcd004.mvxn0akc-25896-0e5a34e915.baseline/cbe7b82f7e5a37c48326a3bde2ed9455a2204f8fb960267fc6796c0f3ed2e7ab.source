package content

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// BannerView 是后台 Banner 列表 / 表单回显的表示（比公开接口多出状态与时间窗）。
type BannerView struct {
	ID        idgen.ID   `json:"id"`
	Market    string     `json:"market"`
	Title     string     `json:"title"`
	Image     string     `json:"image"`
	Link      string     `json:"link"`
	Sort      int        `json:"sort"`
	Status    string     `json:"status"`
	StartAt   *time.Time `json:"startAt"`
	EndAt     *time.Time `json:"endAt"`
	CreatedAt time.Time  `json:"createdAt"`
	UpdatedAt time.Time  `json:"updatedAt"`
}

// BannerForm 是新建 / 修改 Banner 的请求体。market 空串表示全市场；
// startAt / endAt 为空表示不限，支持 RFC 3339 或 "2006-01-02 15:04:05" 等常见格式。
type BannerForm struct {
	Market  string  `json:"market" binding:"max=16"`
	Title   string  `json:"title" binding:"required,max=120"`
	Image   string  `json:"image" binding:"max=500"`
	Link    string  `json:"link" binding:"max=500"`
	Sort    int     `json:"sort"`
	Status  string  `json:"status" binding:"omitempty,oneof=active disabled"`
	StartAt *string `json:"startAt"`
	EndAt   *string `json:"endAt"`
}

// PublicBanner 是商城前台看到的一条 Banner，字段与公开接口契约一致。
type PublicBanner struct {
	ID    idgen.ID `json:"id"`
	Title string   `json:"title"`
	Image string   `json:"image"`
	Link  string   `json:"link"`
	Sort  int      `json:"sort"`
}

// PublicBannerList 是 GET /mall/banners 的响应体。
type PublicBannerList struct {
	Market string         `json:"market"`
	Items  []PublicBanner `json:"items"`
}

// ArticleLangForm 是文章某个语言的正文。bodyHtml 为管理端录入的原始 HTML，前端渲染前净化。
type ArticleLangForm struct {
	Lang     string `json:"lang" binding:"required,max=10"`
	Title    string `json:"title" binding:"max=200"`
	Summary  string `json:"summary" binding:"max=500"`
	BodyHTML string `json:"bodyHtml"`
}

// ArticleForm 是新建 / 修改文章的请求体；langs 至少一条，lang 不得重复。
type ArticleForm struct {
	Slug   string            `json:"slug" binding:"required,max=120"`
	Status string            `json:"status" binding:"omitempty,oneof=draft published"`
	Langs  []ArticleLangForm `json:"langs" binding:"required,min=1,dive"`
}

// ArticleLangView 是后台回显的单个语言版本。
type ArticleLangView struct {
	Lang     string `json:"lang"`
	Title    string `json:"title"`
	Summary  string `json:"summary"`
	BodyHTML string `json:"bodyHtml"`
}

// ArticleView 是后台文章列表项：带全部语言版本，供列表直接展开编辑。
type ArticleView struct {
	ID          idgen.ID          `json:"id"`
	Slug        string            `json:"slug"`
	Status      string            `json:"status"`
	PublishedAt *time.Time        `json:"publishedAt"`
	CreatedAt   time.Time         `json:"createdAt"`
	UpdatedAt   time.Time         `json:"updatedAt"`
	Langs       []ArticleLangView `json:"langs"`
}

// PublicArticleItem 是公开文章列表项（按语言回退后的标题 / 摘要）。
type PublicArticleItem struct {
	ID          idgen.ID   `json:"id"`
	Slug        string     `json:"slug"`
	Title       string     `json:"title"`
	Summary     string     `json:"summary"`
	PublishedAt *time.Time `json:"publishedAt"`
}

// PublicArticleDetail 是公开文章详情；lang 是实际返回的语言（可能与请求不同，走回退）。
type PublicArticleDetail struct {
	ID          idgen.ID   `json:"id"`
	Slug        string     `json:"slug"`
	Title       string     `json:"title"`
	Summary     string     `json:"summary"`
	BodyHTML    string     `json:"bodyHtml"`
	PublishedAt *time.Time `json:"publishedAt"`
	Lang        string     `json:"lang"`
}

// LegalDocView 是后台法务页列表项。
type LegalDocView struct {
	ID          idgen.ID   `json:"id"`
	Market      string     `json:"market"`
	Type        string     `json:"type"`
	Lang        string     `json:"lang"`
	Version     string     `json:"version"`
	HTML        string     `json:"html"`
	EffectiveAt *time.Time `json:"effectiveAt"`
	CreatedAt   time.Time  `json:"createdAt"`
	UpdatedAt   time.Time  `json:"updatedAt"`
}

// LegalForm 是新建法务页版本的请求体；market 空串表示全局，effectiveAt 为空表示已生效。
type LegalForm struct {
	Market      string  `json:"market" binding:"max=16"`
	Type        string  `json:"type" binding:"required,max=32"`
	Lang        string  `json:"lang" binding:"required,max=10"`
	Version     string  `json:"version" binding:"required,max=20"`
	HTML        string  `json:"html" binding:"required"`
	EffectiveAt *string `json:"effectiveAt"`
}

// PublicLegal 是 GET /mall/legal/:type 的响应体。
type PublicLegal struct {
	Type        string     `json:"type"`
	Market      string     `json:"market"`
	Lang        string     `json:"lang"`
	Version     string     `json:"version"`
	HTML        string     `json:"html"`
	EffectiveAt *time.Time `json:"effectiveAt"`
}

func bannerView(b *Banner) BannerView {
	return BannerView{
		ID: b.ID, Market: b.MarketCode, Title: b.Title, Image: b.Image, Link: b.Link, Sort: b.Sort,
		Status: b.Status, StartAt: b.StartAt, EndAt: b.EndAt, CreatedAt: b.CreatedAt, UpdatedAt: b.UpdatedAt,
	}
}

func legalDocView(d *LegalDoc) LegalDocView {
	return LegalDocView{
		ID: d.ID, Market: d.MarketCode, Type: d.Type, Lang: d.Lang, Version: d.Version, HTML: d.HTML,
		EffectiveAt: d.EffectiveAt, CreatedAt: d.CreatedAt, UpdatedAt: d.UpdatedAt,
	}
}
