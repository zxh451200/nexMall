package pricing

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// ListFlash GET /flash-sales
func (h *Handler) ListFlash(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListFlash(c.Request.Context(), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// CreateFlash POST /flash-sales
func (h *Handler) CreateFlash(c *gin.Context) {
	var f FlashForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateFlash(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateFlash PUT /flash-sales/:id
func (h *Handler) UpdateFlash(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	var f FlashForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateFlash(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteFlash DELETE /flash-sales/:id —— 停用而不是删除。
func (h *Handler) DeleteFlash(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if err := h.svc.DeleteFlash(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// PublicFlash GET /mall/flash-sales?scope=active&market=US
func (h *Handler) PublicFlash(c *gin.Context) {
	list, err := h.svc.PublicFlash(c.Request.Context(), c.Query("scope"), 20, c.Query("market"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"items": list})
}
