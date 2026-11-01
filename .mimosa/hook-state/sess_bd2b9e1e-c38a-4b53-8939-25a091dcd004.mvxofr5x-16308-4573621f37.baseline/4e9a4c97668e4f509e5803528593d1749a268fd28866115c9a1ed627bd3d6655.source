package shop

import (
	"strings"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是店铺 HTTP 层：平台运营 CRUD + 商家入驻 + 商城前台读取。
type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func paramID(c *gin.Context) (idgen.ID, bool) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return 0, false
	}
	return id, true
}

// List GET /shops
func (h *Handler) List(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.List(c.Request.Context(), c.Query("keyword"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// Get GET /shops/:id
func (h *Handler) Get(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.Get(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Create POST /shops —— 平台运营代建店铺（租户需已存在）。
func (h *Handler) Create(c *gin.Context) {
	var f CreateForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Create(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Update PUT /shops/:id
func (h *Handler) Update(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f Form
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Update(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Delete DELETE /shops/:id
func (h *Handler) Delete(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.Delete(c.Request.Context(), []idgen.ID{id}); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// DeleteBatch DELETE /shops?ids=1,2
func (h *Handler) DeleteBatch(c *gin.Context) {
	raw := strings.Split(c.Query("ids"), ",")
	ids := make([]idgen.ID, 0, len(raw))
	for _, s := range raw {
		s = strings.TrimSpace(s)
		if s == "" {
			continue
		}
		id, err := idgen.Parse(s)
		if err != nil || id == 0 {
			response.Fail(c, response.BadRequest("error.bad_request"))
			return
		}
		ids = append(ids, id)
	}
	if err := h.svc.Delete(c.Request.Context(), ids); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// Onboard POST /mall/onboard —— 公开接口，由限流中间件保护。
func (h *Handler) Onboard(c *gin.Context) {
	var f OnboardForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Onboard(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// PublicInfo GET /mall/shops/:handle —— 商城前台展示店铺名，不暴露联系方式。
func (h *Handler) PublicInfo(c *gin.Context) {
	m, err := h.svc.ByHandle(c.Request.Context(), c.Param("handle"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{
		"id":         m.ID,
		"name":       m.Name,
		"handle":     m.Handle,
		"status":     m.Status,
		"marketCode": m.MarketCode,
	})
}
