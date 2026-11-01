package member

import (
	"context"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

// 管理端会员管理：列表、搜索与启用/停用。
// biz_member 是平台级表，跨租户读取需要 tenant.Skip；
// 停用即时生效：status 置 disabled 且 token_version +1，所有在发令牌立刻失效
//（MemberAuth 同时校验状态与版本，Register/Login/Refresh 也都会拦）。

// AdminView 是后台看到的一位会员；不暴露密码哈希与微信绑定信息。
type AdminView struct {
	ID            idgen.ID  `json:"id"`
	Email         string    `json:"email"`
	Nickname      string    `json:"nickname"`
	Phone         string    `json:"phone,omitempty"`
	Market        string    `json:"market"`
	Locale        string    `json:"locale"`
	Status        string    `json:"status"`
	EmailVerified bool      `json:"emailVerified"`
	SpendMinor    int64     `json:"spendMinor"`
	CreatedAt     time.Time `json:"createdAt"`
}

// AdminFilter 是会员列表的筛选：keyword 模糊匹配邮箱/昵称，status 为空表示全部。
type AdminFilter struct {
	Keyword string
	Status  string
}

// AdminList 分页列出会员。
func (s *Service) AdminList(ctx context.Context, f AdminFilter, page, size int) ([]AdminView, int64, error) {
	q := s.db.WithContext(tenant.Skip(ctx)).Model(&Member{})
	if kw := strings.TrimSpace(f.Keyword); kw != "" {
		like := "%" + strings.ToLower(kw) + "%"
		q = q.Where("(LOWER(email) LIKE ? OR LOWER(nickname) LIKE ?)", like, like)
	}
	if f.Status == StatusActive || f.Status == StatusDisabled {
		q = q.Where("status = ?", f.Status)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Member
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]AdminView, 0, len(rows))
	for i := range rows {
		out = append(out, adminViewOf(&rows[i]))
	}
	return out, total, nil
}

// SetStatus 启用或停用会员；停用时 token_version +1 让在发令牌全部失效。
func (s *Service) SetStatus(ctx context.Context, id idgen.ID, status string) (*AdminView, error) {
	if status != StatusActive && status != StatusDisabled {
		return nil, response.BadRequest("member.status_invalid")
	}
	var m Member
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("member.not_found")
		}
		return nil, err
	}
	updates := map[string]any{"status": status}
	if status == StatusDisabled {
		updates["token_version"] = gorm.Expr("token_version + 1")
	}
	if err := s.db.WithContext(ctx).Model(&Member{}).Where("id = ?", int64(m.ID)).
		Updates(updates).Error; err != nil {
		return nil, err
	}
	m.Status = status
	v := adminViewOf(&m)
	return &v, nil
}

func adminViewOf(m *Member) AdminView {
	return AdminView{
		ID: m.ID, Email: m.Email, Nickname: m.Nickname, Phone: m.PhoneE164,
		Market: m.MarketCode, Locale: m.Locale, Status: m.Status,
		EmailVerified: m.EmailVerified, SpendMinor: m.SpendMinor, CreatedAt: m.CreatedAt,
	}
}

// AdminList GET /members?keyword=&status=&page=&pageSize=
func (h *Handler) AdminList(c *gin.Context) {
	page, size := response.ParsePage(c)
	f := AdminFilter{Keyword: c.Query("keyword"), Status: c.Query("status")}
	list, total, err := h.svc.AdminList(c.Request.Context(), f, page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// SetStatus PUT /members/:id/status
func (h *Handler) AdminSetStatus(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	var f struct {
		Status string `json:"status" binding:"required"`
	}
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.SetStatus(c.Request.Context(), id, f.Status)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
