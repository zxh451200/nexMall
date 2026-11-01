package content

import (
	"context"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/database"
	"nextMall--git/core/response"
)

// 页脚邮件订阅：匿名可订阅，邮箱唯一；重复订阅幂等成功（不向调用方暴露是否已订阅，
// 防止用它反查邮箱是否注册过）。运营后续可通过导出/后台查询使用这份数据。

// NewsletterSubscriber 是一条订阅记录。
type NewsletterSubscriber struct {
	database.PlatformModel
	Email  string `gorm:"column:email"`
	Market string `gorm:"column:market"`
	Locale string `gorm:"column:locale"`
	Source string `gorm:"column:source"`
}

func (NewsletterSubscriber) TableName() string { return "biz_newsletter_subscriber" }

// SubscribeForm 是订阅请求体；market/locale 由前端带上当前语境。
type SubscribeForm struct {
	Email  string `json:"email" binding:"required,max=100"`
	Market string `json:"market" binding:"omitempty,max=8"`
	Locale string `json:"locale" binding:"omitempty,max=10"`
}

// Subscribe 落一条订阅；重复邮箱静默幂等（唯一索引兜底并发）。
func (s *Service) Subscribe(ctx context.Context, f SubscribeForm) error {
	email := strings.ToLower(strings.TrimSpace(f.Email))
	if !looksLikeEmail(email) {
		return response.BadRequest("content.newsletter_invalid")
	}
	market := strings.ToUpper(strings.TrimSpace(f.Market))
	if len(market) > 8 {
		market = market[:8]
	}
	locale := strings.TrimSpace(f.Locale)
	if len(locale) > 10 {
		locale = locale[:10]
	}
	row := NewsletterSubscriber{
		Email: email, Market: market, Locale: locale, Source: "footer",
	}
	if err := s.db.WithContext(ctx).Create(&row).Error; err != nil {
		if isDuplicateInsert(err) {
			return nil
		}
		return err
	}
	return nil
}

// isDuplicateInsert 识别唯一索引冲突（MySQL 1062 / PostgreSQL 23505）。
func isDuplicateInsert(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "duplicate") ||
		strings.Contains(msg, "unique constraint") ||
		strings.Contains(msg, "unique violation")
}

// looksLikeEmail 轻量格式校验：一个 @、非空两端、不含空格。
func looksLikeEmail(email string) bool {
	at := strings.Index(email, "@")
	return at > 0 && at < len(email)-1 && !strings.Contains(email, " ") &&
		strings.Count(email, "@") == 1 && !strings.ContainsAny(email, "\r\n\t")
}

// Subscribe POST /mall/newsletter/subscribe —— 公开，限流在路由上。
func (h *Handler) Subscribe(c *gin.Context) {
	var f SubscribeForm
	if !response.BindJSON(c, &f) {
		return
	}
	if err := h.svc.Subscribe(c.Request.Context(), f); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"subscribed": true})
}

// AdminList 分页列出订阅记录（运营查看）。
func (s *Service) AdminList(ctx context.Context, page, size int) ([]NewsletterSubscriber, int64, error) {
	q := s.db.WithContext(ctx).Model(&NewsletterSubscriber{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []NewsletterSubscriber
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	return rows, total, nil
}

// AdminAll 全量订阅记录（CSV 导出用，按时间正序）。
func (s *Service) AdminAll(ctx context.Context) ([]NewsletterSubscriber, error) {
	var rows []NewsletterSubscriber
	if err := s.db.WithContext(ctx).Order("id ASC").Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

// AdminSubscribers GET /newsletter/subscribers —— 订阅列表（需登录 + content:list）。
func (h *Handler) AdminSubscribers(c *gin.Context) {
	page, size := response.ParsePage(c)
	rows, total, err := h.svc.AdminList(c.Request.Context(), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, rows, total, page, size)
}

// AdminSubscribersCSV GET /newsletter/subscribers.csv —— 全量 CSV 下载（带 UTF-8 BOM，Excel 直接打开）。
func (h *Handler) AdminSubscribersCSV(c *gin.Context) {
	rows, err := h.svc.AdminAll(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	var b strings.Builder
	b.WriteString("\uFEFF") // UTF-8 BOM：Excel 识别中文
	b.WriteString("email,market,locale,source,created_at\r\n")
	for _, row := range rows {
		email := strings.ReplaceAll(row.Email, `"`, `""`)
		b.WriteString(`"` + email + `"`)
		b.WriteString("," + csvCell(row.Market) + "," + csvCell(row.Locale) + "," + csvCell(row.Source))
		b.WriteString(",\"" + row.CreatedAt.Format("2006-01-02 15:04:05") + "\"\r\n")
	}
	c.Header("Content-Disposition", `attachment; filename="newsletter-subscribers.csv"`)
	c.Data(http.StatusOK, "text/csv; charset=utf-8", []byte(b.String()))
}

// csvCell 防公式注入与逗号：包裹引号并转义内部引号；以 =+-@ 开头的值前置单引号。
func csvCell(v string) string {
	v = strings.ReplaceAll(v, `"`, `""`)
	if v == "" {
		return `""`
	}
	if v[0] == '=' || v[0] == '+' || v[0] == '-' || v[0] == '@' {
		v = "'" + v
	}
	return `"` + v + `"`
}
