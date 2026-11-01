package review

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/member"
	"nextMall--git/pkg/idgen"
)

// Handler 是评价 HTTP 层：公开列表 + 会员发表。
type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func paramProductID(c *gin.Context) (idgen.ID, bool) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return 0, false
	}
	return id, true
}

// List GET /mall/products/:id/reviews
func (h *Handler) List(c *gin.Context) {
	id, ok := paramProductID(c)
	if !ok {
		return
	}
	v, err := h.svc.List(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Create POST /mall/products/:id/reviews（RequireMember）——仅已验证购买的会员可发表。
func (h *Handler) Create(c *gin.Context) {
	id, ok := paramProductID(c)
	if !ok {
		return
	}
	var f CreateForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Create(c.Request.Context(), member.MemberID(c), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// AdminList GET /reviews?status=&productId=&page=&pageSize=
func (h *Handler) AdminList(c *gin.Context) {
	page, size := response.ParsePage(c)
	f := AdminFilter{Status: c.Query("status")}
	if raw := c.Query("productId"); raw != "" {
		id, err := idgen.Parse(raw)
		if err != nil || id == 0 {
			response.Fail(c, response.BadRequest("error.bad_request"))
			return
		}
		f.ProductID = id
	}
	list, total, err := h.svc.AdminList(c.Request.Context(), f, page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// SetStatus PUT /reviews/:id/status
func (h *Handler) SetStatus(c *gin.Context) {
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

// Delete DELETE /reviews/:id
func (h *Handler) Delete(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if err := h.svc.Delete(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}
