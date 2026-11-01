package privacy

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/member"
)

// Handler 是消费者自助的数据权利接口。
type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

// Export GET /mall/member/me/export
func (h *Handler) Export(c *gin.Context) {
	id := member.MemberID(c)
	if id == 0 {
		response.Fail(c, response.Unauthorized("error.unauthorized"))
		return
	}
	data, err := h.svc.Export(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	c.Header("Content-Disposition", `attachment; filename="my-data.json"`)
	c.Header("X-Content-Type-Options", "nosniff")
	response.OK(c, data)
}

// EraseReq 是注销请求；必须显式确认，避免误触。
type EraseReq struct {
	Confirm bool `json:"confirm"`
}

// Erase DELETE /mall/member/me
func (h *Handler) Erase(c *gin.Context) {
	id := member.MemberID(c)
	if id == 0 {
		response.Fail(c, response.Unauthorized("error.unauthorized"))
		return
	}
	var req EraseReq
	if c.Request.ContentLength > 0 {
		if !response.BindJSON(c, &req) {
			return
		}
	}
	if !req.Confirm {
		response.Fail(c, response.BadRequest("member.erase_confirm_required"))
		return
	}
	if err := h.svc.Erase(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"erased": true})
}
