package promo

import (
	"strconv"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是优惠券 HTTP 层：后台 CRUD + 商城前台券码校验。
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

// List GET /coupons
func (h *Handler) List(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.List(c.Request.Context(), c.Query("keyword"), c.Query("status"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// Create POST /coupons
func (h *Handler) Create(c *gin.Context) {
	var f CouponForm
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

// Update PUT /coupons/:id
func (h *Handler) Update(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f CouponForm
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

// Delete DELETE /coupons/:id
func (h *Handler) Delete(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.Delete(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// Available GET /mall/coupons/available?subtotal=12900 —— 前台券后价展示（公开、只读）。
// subtotal 缺省为 0，此时只返回无门槛券。
func (h *Handler) Available(c *gin.Context) {
	subtotal, err := strconv.ParseInt(c.Query("subtotal"), 10, 64)
	if err != nil || subtotal < 0 {
		subtotal = 0
	}
	list, err := h.svc.Available(c.Request.Context(), subtotal)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"list": list})
}

// Check POST /mall/coupon/check —— 公开券码校验，不落库、不消耗次数。
func (h *Handler) Check(c *gin.Context) {
	var f CheckForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Evaluate(c.Request.Context(), f.Code, f.SubtotalMinor)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
