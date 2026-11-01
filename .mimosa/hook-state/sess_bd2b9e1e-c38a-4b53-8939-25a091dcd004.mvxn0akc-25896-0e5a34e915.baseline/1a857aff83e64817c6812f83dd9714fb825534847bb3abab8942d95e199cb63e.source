package content

import (
	"context"
	"errors"
	"regexp"
	"strings"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// slugRe 约束文章 slug：小写字母 / 数字，单词间用单个连字符，保证能直接拼进 URL。
var slugRe = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)

// Service 是内容运营业务层。biz_banner / biz_article / biz_article_lang / biz_legal_doc
// 都是平台级表（无 tenant_id），不参与租户隔离。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// ---- 公开接口 ----

// PublicBanners 返回某市场当前在投的 Banner：market_code 为空（全市场）或等于请求市场的都命中，
// 再按投放窗口过滤（start_at 为空视为已开始，end_at 为空视为不结束），按 sort 升序。
// market 为空时只返回全市场 Banner。
func (s *Service) PublicBanners(ctx context.Context, market string) (*PublicBannerList, error) {
	market = normalizeMarket(market)
	q := s.db.WithContext(ctx).Model(&Banner{}).Where("status = ?", StatusActive)
	if market != "" {
		q = q.Where("(market_code = ? OR market_code = '')", market)
	} else {
		q = q.Where("market_code = ''")
	}
	var rows []Banner
	if err := q.Order("sort ASC, id ASC").Find(&rows).Error; err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	items := make([]PublicBanner, 0, len(rows))
	for i := range rows {
		b := &rows[i]
		if !isBannerLive(b, now) {
			continue
		}
		items = append(items, PublicBanner{ID: b.ID, Title: b.Title, Image: b.Image, Link: b.Link, Sort: b.Sort})
	}
	return &PublicBannerList{Market: market, Items: items}, nil
}

// PublicArticles 分页返回已发布且至少有一个语言版本的文章，标题 / 摘要按语言回退链取。
func (s *Service) PublicArticles(ctx context.Context, lang string, page, size int) ([]PublicArticleItem, int64, error) {
	q := s.db.WithContext(ctx).Model(&Article{}).
		Where("status = ?", StatusPublished).
		Where("id IN (SELECT article_id FROM biz_article_lang)")
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Article
	if err := q.Order("CASE WHEN published_at IS NULL THEN 1 ELSE 0 END, published_at DESC, id DESC").
		Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	ids := make([]idgen.ID, len(rows))
	for i := range rows {
		ids[i] = rows[i].ID
	}
	byArticle, err := s.langsOf(ctx, ids)
	if err != nil {
		return nil, 0, err
	}
	items := make([]PublicArticleItem, 0, len(rows))
	for i := range rows {
		picked := pickLang(byArticle[rows[i].ID], lang)
		if picked == nil {
			continue
		}
		items = append(items, PublicArticleItem{
			ID: rows[i].ID, Slug: rows[i].Slug, Title: picked.Title, Summary: picked.Summary,
			PublishedAt: rows[i].PublishedAt,
		})
	}
	return items, total, nil
}

// PublicArticle 按 slug 取已发布文章详情，正文按语言回退链取（返回实际语言）。
func (s *Service) PublicArticle(ctx context.Context, slug, lang string) (*PublicArticleDetail, error) {
	var a Article
	err := s.db.WithContext(ctx).
		Where("slug = ? AND status = ?", strings.TrimSpace(slug), StatusPublished).
		Take(&a).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.NotFound("content.article_not_found")
	}
	if err != nil {
		return nil, err
	}
	var langs []ArticleLang
	if err := s.db.WithContext(ctx).Where("article_id = ?", int64(a.ID)).Order("lang ASC").Find(&langs).Error; err != nil {
		return nil, err
	}
	picked := pickLang(langs, lang)
	if picked == nil {
		return nil, response.NotFound("content.article_not_found")
	}
	return &PublicArticleDetail{
		ID: a.ID, Slug: a.Slug, Title: picked.Title, Summary: picked.Summary, BodyHTML: picked.BodyHTML,
		PublishedAt: a.PublishedAt, Lang: picked.Lang,
	}, nil
}

// PublicLegal 返回某类型法务页的当前生效版本：market 精确匹配优先，其次全局；
// 同档内取 effective_at 最新的一条；找不到返回 404 content.legal_not_found。
func (s *Service) PublicLegal(ctx context.Context, typ, market, lang string) (*PublicLegal, error) {
	typ = strings.TrimSpace(typ)
	if typ == "" {
		return nil, response.NotFound("content.legal_not_found")
	}
	market = normalizeMarket(market)
	var rows []LegalDoc
	if err := s.db.WithContext(ctx).Where("type = ? AND lang = ?", typ, normalizeLang(lang)).Find(&rows).Error; err != nil {
		return nil, err
	}
	doc := pickLegal(rows, market, time.Now().UTC())
	if doc == nil {
		return nil, response.NotFound("content.legal_not_found")
	}
	return &PublicLegal{
		Type: doc.Type, Market: doc.MarketCode, Lang: doc.Lang, Version: doc.Version,
		HTML: doc.HTML, EffectiveAt: doc.EffectiveAt,
	}, nil
}

// ---- Banner 后台 ----

// ListBanners 返回全部 Banner，按 sort 升序、同序时新写入的在前。
func (s *Service) ListBanners(ctx context.Context) ([]BannerView, error) {
	var rows []Banner
	if err := s.db.WithContext(ctx).Order("sort ASC, id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]BannerView, len(rows))
	for i := range rows {
		out[i] = bannerView(&rows[i])
	}
	return out, nil
}

// CreateBanner 新建 Banner；status 缺省为 active。
func (s *Service) CreateBanner(ctx context.Context, f BannerForm) (*BannerView, error) {
	b := &Banner{}
	if err := applyBannerForm(b, f); err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Create(b).Error; err != nil {
		return nil, err
	}
	v := bannerView(b)
	return &v, nil
}

// UpdateBanner 全量修改 Banner。
func (s *Service) UpdateBanner(ctx context.Context, id idgen.ID, f BannerForm) (*BannerView, error) {
	var b Banner
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&b).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("content.banner_not_found")
		}
		return nil, err
	}
	if err := applyBannerForm(&b, f); err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Save(&b).Error; err != nil {
		return nil, err
	}
	v := bannerView(&b)
	return &v, nil
}

// DeleteBanner 物理删除 Banner。
func (s *Service) DeleteBanner(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(ctx).Where("id = ?", int64(id)).Delete(&Banner{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("content.banner_not_found")
	}
	return nil
}

// ---- 文章后台 ----

// ListArticles 分页列出文章；keyword 同时匹配 slug 与任一语言的标题。
func (s *Service) ListArticles(ctx context.Context, keyword string, page, size int) ([]ArticleView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Article{})
	if kw := strings.TrimSpace(keyword); kw != "" {
		q = q.Where("(slug LIKE ? OR id IN (SELECT article_id FROM biz_article_lang WHERE title LIKE ?))",
			likeArg(kw), likeArg(kw))
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Article
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	views, err := s.articleViews(ctx, rows)
	if err != nil {
		return nil, 0, err
	}
	return views, total, nil
}

// CreateArticle 在一个事务里写主表与全部语言行；slug 冲突返回 409。
func (s *Service) CreateArticle(ctx context.Context, f ArticleForm) (*ArticleView, error) {
	slug, status, langs, err := normalizeArticleForm(f)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	a := &Article{Slug: slug, Status: status, PublishedAt: nextPublishedAt(nil, status, now)}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(a).Error; err != nil {
			return conflictOnDuplicate(err, "content.slug_taken")
		}
		rows := make([]ArticleLang, 0, len(langs))
		for _, l := range langs {
			rows = append(rows, ArticleLang{
				ArticleID: a.ID, Lang: l.Lang, Title: l.Title, Summary: l.Summary, BodyHTML: l.BodyHTML,
			})
		}
		return tx.Create(&rows).Error
	})
	if err != nil {
		return nil, err
	}
	return s.articleByID(ctx, a.ID)
}

// UpdateArticle 全量修改文章，语言行按 (article_id, lang) upsert（请求里没带到的语言保留原样）。
func (s *Service) UpdateArticle(ctx context.Context, id idgen.ID, f ArticleForm) (*ArticleView, error) {
	slug, status, langs, err := normalizeArticleForm(f)
	if err != nil {
		return nil, err
	}
	var a Article
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&a).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("content.article_not_found")
		}
		return nil, err
	}
	var n int64
	if err := s.db.WithContext(ctx).Model(&Article{}).
		Where("slug = ? AND id <> ?", slug, int64(id)).Count(&n).Error; err != nil {
		return nil, err
	}
	if n > 0 {
		return nil, response.Conflict("content.slug_taken")
	}
	a.Slug = slug
	a.Status = status
	a.PublishedAt = nextPublishedAt(a.PublishedAt, status, time.Now().UTC())
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(&a).Error; err != nil {
			return conflictOnDuplicate(err, "content.slug_taken")
		}
		rows := make([]ArticleLang, 0, len(langs))
		for _, l := range langs {
			rows = append(rows, ArticleLang{
				ArticleID: a.ID, Lang: l.Lang, Title: l.Title, Summary: l.Summary, BodyHTML: l.BodyHTML,
			})
		}
		return tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "article_id"}, {Name: "lang"}},
			DoUpdates: clause.AssignmentColumns([]string{"title", "summary", "body_html", "updated_at"}),
		}).Create(&rows).Error
	})
	if err != nil {
		return nil, err
	}
	return s.articleByID(ctx, a.ID)
}

// DeleteArticle 在一个事务里删主表与全部语言行。
func (s *Service) DeleteArticle(ctx context.Context, id idgen.ID) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		res := tx.Where("id = ?", int64(id)).Delete(&Article{})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return response.NotFound("content.article_not_found")
		}
		return tx.Where("article_id = ?", int64(id)).Delete(&ArticleLang{}).Error
	})
}

// ---- 法务页后台 ----

// ListLegalDocs 列出法务页版本；typ 非空时按类型过滤。
func (s *Service) ListLegalDocs(ctx context.Context, typ string) ([]LegalDocView, error) {
	q := s.db.WithContext(ctx).Model(&LegalDoc{})
	if t := strings.TrimSpace(typ); t != "" {
		q = q.Where("type = ?", t)
	}
	var rows []LegalDoc
	if err := q.Order("type ASC, market_code ASC, lang ASC, effective_at DESC, id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]LegalDocView, len(rows))
	for i := range rows {
		out[i] = legalDocView(&rows[i])
	}
	return out, nil
}

// CreateLegalDoc 新建一个法务页版本；(market_code, type, lang, version) 冲突返回 409。
func (s *Service) CreateLegalDoc(ctx context.Context, f LegalForm) (*LegalDocView, error) {
	typ := strings.TrimSpace(f.Type)
	version := strings.TrimSpace(f.Version)
	if typ == "" || version == "" {
		return nil, response.BadRequest("error.bad_request")
	}
	eff, err := parseOptionalTime(f.EffectiveAt)
	if err != nil {
		return nil, response.BadRequest("content.time_invalid").Wrap(err)
	}
	d := &LegalDoc{
		MarketCode: normalizeMarket(f.Market), Type: typ, Lang: normalizeLang(f.Lang),
		Version: version, HTML: f.HTML, EffectiveAt: eff,
	}
	if err := s.db.WithContext(ctx).Create(d).Error; err != nil {
		return nil, conflictOnDuplicate(err, "content.legal_duplicate")
	}
	v := legalDocView(d)
	return &v, nil
}

// DeleteLegalDoc 物理删除一个法务页版本。
func (s *Service) DeleteLegalDoc(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(ctx).Where("id = ?", int64(id)).Delete(&LegalDoc{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("content.legal_not_found")
	}
	return nil
}

// ---- 内部 ----

// applyBannerForm 把请求体规整进模型；status 缺省为 active。
func applyBannerForm(b *Banner, f BannerForm) error {
	title := strings.TrimSpace(f.Title)
	if title == "" {
		return response.BadRequest("content.title_required")
	}
	status := strings.ToLower(strings.TrimSpace(f.Status))
	if status == "" {
		status = StatusActive
	}
	if status != StatusActive && status != StatusDisabled {
		return response.BadRequest("content.status_invalid")
	}
	start, err := parseOptionalTime(f.StartAt)
	if err != nil {
		return response.BadRequest("content.time_invalid").Wrap(err)
	}
	end, err := parseOptionalTime(f.EndAt)
	if err != nil {
		return response.BadRequest("content.time_invalid").Wrap(err)
	}
	if start != nil && end != nil && !end.After(*start) {
		return response.BadRequest("content.window_invalid")
	}
	b.MarketCode = normalizeMarket(f.Market)
	b.Title = title
	b.Image = strings.TrimSpace(f.Image)
	b.Link = strings.TrimSpace(f.Link)
	b.Sort = f.Sort
	b.Status = status
	b.StartAt = start
	b.EndAt = end
	return nil
}

// normalizeArticleForm 校验并规整整篇文章请求体：slug 归一为小写、状态缺省 draft、语言去重。
func normalizeArticleForm(f ArticleForm) (string, string, []ArticleLangForm, error) {
	slug := strings.ToLower(strings.TrimSpace(f.Slug))
	if !slugRe.MatchString(slug) {
		return "", "", nil, response.BadRequest("content.slug_invalid")
	}
	status := strings.ToLower(strings.TrimSpace(f.Status))
	if status == "" {
		status = StatusDraft
	}
	if status != StatusDraft && status != StatusPublished {
		return "", "", nil, response.BadRequest("content.status_invalid")
	}
	if len(f.Langs) == 0 {
		return "", "", nil, response.BadRequest("content.langs_required")
	}
	seen := make(map[string]bool, len(f.Langs))
	langs := make([]ArticleLangForm, 0, len(f.Langs))
	for _, l := range f.Langs {
		lang := strings.TrimSpace(l.Lang)
		if lang == "" || len(lang) > 10 {
			return "", "", nil, response.BadRequest("content.lang_invalid")
		}
		if seen[lang] {
			return "", "", nil, response.BadRequest("content.lang_duplicate")
		}
		seen[lang] = true
		langs = append(langs, ArticleLangForm{
			Lang: lang, Title: strings.TrimSpace(l.Title), Summary: strings.TrimSpace(l.Summary),
			BodyHTML: l.BodyHTML,
		})
	}
	return slug, status, langs, nil
}

// articleByID 读取一篇文章并组装后台视图。
func (s *Service) articleByID(ctx context.Context, id idgen.ID) (*ArticleView, error) {
	var a Article
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&a).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("content.article_not_found")
		}
		return nil, err
	}
	views, err := s.articleViews(ctx, []Article{a})
	if err != nil {
		return nil, err
	}
	return &views[0], nil
}

// articleViews 批量组装后台视图：一次查询取回所有语言行，避免 N+1。
func (s *Service) articleViews(ctx context.Context, rows []Article) ([]ArticleView, error) {
	out := make([]ArticleView, 0, len(rows))
	if len(rows) == 0 {
		return out, nil
	}
	ids := make([]idgen.ID, len(rows))
	for i := range rows {
		ids[i] = rows[i].ID
	}
	byArticle, err := s.langsOf(ctx, ids)
	if err != nil {
		return nil, err
	}
	for i := range rows {
		out = append(out, articleView(&rows[i], byArticle[rows[i].ID]))
	}
	return out, nil
}

// langsOf 按文章 ID 批量取语言行，结果内按 lang 升序。
func (s *Service) langsOf(ctx context.Context, ids []idgen.ID) (map[idgen.ID][]ArticleLang, error) {
	out := make(map[idgen.ID][]ArticleLang, len(ids))
	if len(ids) == 0 {
		return out, nil
	}
	var rows []ArticleLang
	if err := s.db.WithContext(ctx).Where("article_id IN ?", ids).Order("lang ASC").Find(&rows).Error; err != nil {
		return nil, err
	}
	for i := range rows {
		out[rows[i].ArticleID] = append(out[rows[i].ArticleID], rows[i])
	}
	return out, nil
}

func articleView(a *Article, langs []ArticleLang) ArticleView {
	views := make([]ArticleLangView, len(langs))
	for i := range langs {
		views[i] = ArticleLangView{
			Lang: langs[i].Lang, Title: langs[i].Title, Summary: langs[i].Summary, BodyHTML: langs[i].BodyHTML,
		}
	}
	return ArticleView{
		ID: a.ID, Slug: a.Slug, Status: a.Status, PublishedAt: a.PublishedAt,
		CreatedAt: a.CreatedAt, UpdatedAt: a.UpdatedAt, Langs: views,
	}
}
