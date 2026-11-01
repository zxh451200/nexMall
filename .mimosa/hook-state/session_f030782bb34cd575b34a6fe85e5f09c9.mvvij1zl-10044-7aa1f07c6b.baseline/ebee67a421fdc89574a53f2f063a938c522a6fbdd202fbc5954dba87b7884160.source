package content

import (
	"errors"
	"testing"
	"time"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// fixedNow 是所有时间窗用例的基准时刻。
var fixedNow = time.Date(2025, 6, 1, 12, 0, 0, 0, time.UTC)

func TestPickLang(t *testing.T) {
	full := []ArticleLang{{Lang: "en-US", Title: "EN"}, {Lang: "zh-CN", Title: "ZH"}, {Lang: "de-DE", Title: "DE"}}
	cases := []struct {
		name string
		rows []ArticleLang
		lang string
		want string
	}{
		{name: "精确命中请求语言", rows: full, lang: "en-US", want: "en-US"},
		{name: "缺请求语言回退 zh-CN", rows: full, lang: "fr-FR", want: "zh-CN"},
		{name: "请求语言为空按 zh-CN", rows: full, lang: "", want: "zh-CN"},
		{name: "无 zh-CN 时回退任意一条（lang 字典序最小）", rows: []ArticleLang{{Lang: "en-US"}, {Lang: "de-DE"}}, lang: "fr-FR", want: "de-DE"},
		{name: "没有语言行返回 nil", rows: nil, lang: "en-US", want: ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := pickLang(tc.rows, tc.lang)
			if tc.want == "" {
				if got != nil {
					t.Fatalf("pickLang = %q, want nil", got.Lang)
				}
				return
			}
			if got == nil || got.Lang != tc.want {
				t.Fatalf("pickLang = %v, want %q", got, tc.want)
			}
		})
	}
}

func TestIsBannerLive(t *testing.T) {
	before := fixedNow.Add(-time.Hour)
	after := fixedNow.Add(time.Hour)
	exact := fixedNow
	cases := []struct {
		name string
		b    Banner
		want bool
	}{
		{name: "active 且无时间窗", b: Banner{Status: StatusActive}, want: true},
		{name: "disabled 不投放", b: Banner{Status: StatusDisabled}, want: false},
		{name: "未到开始时间", b: Banner{Status: StatusActive, StartAt: &after}, want: false},
		{name: "开始时间恰为 now 视为已开始", b: Banner{Status: StatusActive, StartAt: &exact}, want: true},
		{name: "已过结束时间", b: Banner{Status: StatusActive, EndAt: &before}, want: false},
		{name: "结束时间恰为 now 视为已结束", b: Banner{Status: StatusActive, EndAt: &exact}, want: false},
		{name: "窗口内", b: Banner{Status: StatusActive, StartAt: &before, EndAt: &after}, want: true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := isBannerLive(&tc.b, fixedNow); got != tc.want {
				t.Fatalf("isBannerLive = %v, want %v", got, tc.want)
			}
		})
	}
}

func TestPickLegal(t *testing.T) {
	early := fixedNow.Add(-72 * time.Hour)
	mid := fixedNow.Add(-48 * time.Hour)
	late := fixedNow.Add(-24 * time.Hour)
	future := fixedNow.Add(24 * time.Hour)
	doc := func(id int64, market, version string, eff *time.Time) LegalDoc {
		d := LegalDoc{MarketCode: market, Type: "privacy", Lang: "en-US", Version: version, EffectiveAt: eff}
		d.ID = idgen.ID(id) // 不能写进结构体字面量：go.mod 的 lang 是 go1.25，不允许提升字段参与字面量
		return d
	}
	cases := []struct {
		name   string
		rows   []LegalDoc
		market string
		wantID idgen.ID
	}{
		{
			name:   "市场精确匹配优先于生效更晚的全局版本",
			rows:   []LegalDoc{doc(1, "", "v2-global", &late), doc(2, "US", "v1-us", &early)},
			market: "US", wantID: 2,
		},
		{
			name:   "同一市场取 effective_at 最新",
			rows:   []LegalDoc{doc(1, "US", "v1", &early), doc(3, "US", "v3", &late), doc(2, "US", "v2", &mid)},
			market: "US", wantID: 3,
		},
		{
			name:   "未来生效的版本不参与选择",
			rows:   []LegalDoc{doc(1, "US", "v1", &early), doc(2, "US", "v2", &future)},
			market: "US", wantID: 1,
		},
		{
			name:   "只有全局版本时回退全局",
			rows:   []LegalDoc{doc(1, "US", "v1", &early), doc(2, "", "global", &late)},
			market: "DE", wantID: 2,
		},
		{
			name:   "未指定市场时只用全局",
			rows:   []LegalDoc{doc(1, "US", "v1", &late), doc(2, "", "global", &early)},
			market: "", wantID: 2,
		},
		{
			name:   "effective_at 为空视为已生效但最旧",
			rows:   []LegalDoc{doc(1, "US", "v1", nil), doc(2, "US", "v2", &early)},
			market: "US", wantID: 2,
		},
		{
			name:   "生效时间相同取 ID 大者",
			rows:   []LegalDoc{doc(2, "US", "v2", &early), doc(5, "US", "v5", &early)},
			market: "US", wantID: 5,
		},
		{
			name:   "没有可用版本返回 nil",
			rows:   []LegalDoc{doc(1, "US", "v1", &future)},
			market: "US", wantID: 0,
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := pickLegal(tc.rows, tc.market, fixedNow)
			if tc.wantID == 0 {
				if got != nil {
					t.Fatalf("pickLegal = %s, want nil", got.Version)
				}
				return
			}
			if got == nil || got.ID != tc.wantID {
				t.Fatalf("pickLegal = %v, want id %d", got, tc.wantID)
			}
		})
	}
}

func TestNormalizeArticleForm(t *testing.T) {
	f := ArticleForm{
		Slug: " About-Us ",
		Langs: []ArticleLangForm{
			{Lang: " zh-CN ", Title: " 标题 ", Summary: " 摘要 ", BodyHTML: "<p>x</p>"},
			{Lang: "en-US", Title: "Title"},
		},
	}
	slug, status, langs, err := normalizeArticleForm(f)
	if err != nil {
		t.Fatalf("normalizeArticleForm: %v", err)
	}
	if slug != "about-us" || status != StatusDraft {
		t.Fatalf("slug/status = %q/%q, want about-us/draft", slug, status)
	}
	if len(langs) != 2 || langs[0].Lang != "zh-CN" || langs[0].Title != "标题" {
		t.Fatalf("langs = %+v", langs)
	}

	cases := []struct {
		name string
		form ArticleForm
		key  string
	}{
		{name: "slug 含空格非法", form: ArticleForm{Slug: "About Us", Langs: f.Langs}, key: "content.slug_invalid"},
		{name: "slug 为空非法", form: ArticleForm{Slug: " ", Langs: f.Langs}, key: "content.slug_invalid"},
		{name: "语言重复", form: ArticleForm{Slug: "about-us", Langs: []ArticleLangForm{{Lang: "en-US"}, {Lang: "en-US"}}}, key: "content.lang_duplicate"},
		{name: "语言为空", form: ArticleForm{Slug: "about-us", Langs: []ArticleLangForm{{Lang: " "}}}, key: "content.lang_invalid"},
		{name: "没有语言版本", form: ArticleForm{Slug: "about-us"}, key: "content.langs_required"},
		{name: "状态非法", form: ArticleForm{Slug: "about-us", Status: "archived", Langs: f.Langs}, key: "content.status_invalid"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, _, _, err := normalizeArticleForm(tc.form)
			requireHTTPError(t, err, 400, tc.key)
		})
	}
}

func TestConflictOnDuplicate(t *testing.T) {
	cases := []struct {
		name string
		err  error
		want bool
	}{
		{name: "MySQL 1062", err: errors.New("Error 1062 (23000): Duplicate entry 'about-us' for key 'uk_biz_article_slug'"), want: true},
		{name: "PostgreSQL 23505", err: errors.New(`pq: duplicate key value violates unique constraint "uk_biz_article_slug"`), want: true},
		{name: "其他错误不转换", err: errors.New("connection reset by peer"), want: false},
		{name: "nil 原样返回", err: nil, want: false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := conflictOnDuplicate(tc.err, "content.slug_taken")
			var e *response.Error
			if !tc.want {
				if got != tc.err {
					t.Fatalf("conflictOnDuplicate = %v, want original error", got)
				}
				if errors.As(got, &e) {
					t.Fatalf("conflictOnDuplicate converted unexpected error: %+v", e)
				}
				return
			}
			requireHTTPError(t, got, 409, "content.slug_taken")
		})
	}
}

// TestServiceAgainstDatabase 覆盖事务写主表+语言行、语言 upsert、slug / 法务唯一索引并发冲突与 404，
// 必须连真实库（MySQL / MariaDB / PostgreSQL 任一）且执行过 migrations/business/*/013_content.sql。
func TestServiceAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库与已执行的 013_content.sql：本仓库单测不连库，留给集成测试环境")
}

// requireHTTPError 断言 err 是指定状态码与文案 key 的业务错误。
func requireHTTPError(t *testing.T, err error, status int, key string) {
	t.Helper()
	var e *response.Error
	if !errors.As(err, &e) {
		t.Fatalf("want *response.Error, got %T: %v", err, err)
	}
	if e.Status != status {
		t.Fatalf("status = %d, want %d (key %q)", e.Status, status, e.Key)
	}
	if key != "" && e.Key != key {
		t.Fatalf("key = %q, want %q", e.Key, key)
	}
}
