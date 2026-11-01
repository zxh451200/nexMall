package content

import (
	"strings"
	"time"

	"nextMall--git/core/response"
)

var timeLayouts = []string{
	time.RFC3339Nano,
	"2006-01-02T15:04:05",
	"2006-01-02 15:04:05",
	"2006-01-02T15:04",
	"2006-01-02 15:04",
	"2006-01-02",
}

// parseOptionalTime 解析可选时间；nil 或空串返回 nil。统一转成 UTC 存储。
func parseOptionalTime(v *string) (*time.Time, error) {
	if v == nil || strings.TrimSpace(*v) == "" {
		return nil, nil
	}
	raw := strings.TrimSpace(*v)
	for _, layout := range timeLayouts {
		if t, err := time.Parse(layout, raw); err == nil {
			t = t.UTC()
			return &t, nil
		}
	}
	return nil, &time.ParseError{Value: raw, Message: "unsupported time format"}
}

// likeArg 转义 LIKE 通配符。
func likeArg(s string) string {
	r := strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)
	return "%" + r.Replace(s) + "%"
}

// isDuplicate 识别唯一索引冲突（MySQL 1062 / PostgreSQL 23505）。
func isDuplicate(err error) bool {
	if err == nil {
		return false
	}
	s := strings.ToLower(err.Error())
	return strings.Contains(s, "duplicate") || strings.Contains(s, "unique constraint") || strings.Contains(s, "unique violation")
}

// conflictOnDuplicate 把唯一索引冲突统一转成 409：两个请求同时写同一 slug / 法务版本时靠它兜底。
// 其他错误原样返回，交给 response.Fail 记为 500。
func conflictOnDuplicate(err error, key string) error {
	if isDuplicate(err) {
		return response.Conflict(key)
	}
	return err
}

// normalizeMarket 统一市场码：去空白转大写；空串表示全市场（biz_banner / biz_legal_doc 的约定）。
func normalizeMarket(v string) string { return strings.ToUpper(strings.TrimSpace(v)) }

// normalizeLang 统一语言码：去空白，空串落到默认语言。语言标签大小写按 BCP 47 原样保存（zh-CN / en-US）。
func normalizeLang(v string) string {
	if lang := strings.TrimSpace(v); lang != "" {
		return lang
	}
	return DefaultLang
}

// nextPublishedAt 维护发布时间：首次发布取当前时间，已发布保持原发布时间，草稿保留历史值。
func nextPublishedAt(old *time.Time, status string, now time.Time) *time.Time {
	if status != StatusPublished || old != nil {
		return old
	}
	t := now
	return &t
}
