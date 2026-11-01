package trade

import (
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/member"
	"nextMall--git/pkg/idgen"
)

// Handler 是交易 HTTP 层：前台购物车/结算/支付 + 商家订单。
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

// AddItem POST /mall/cart/items
func (h *Handler) AddItem(c *gin.Context) {
	var f AddItemForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.AddItem(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// GetCart GET /mall/cart?anonToken=
func (h *Handler) GetCart(c *gin.Context) {
	v, err := h.svc.GetCartMarket(c.Request.Context(), c.Query("anonToken"), c.Query("market"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// MergeCart POST /mall/cart/merge（RequireMember）——登录 / 注册后把本设备游客车并入会员车。
func (h *Handler) MergeCart(c *gin.Context) {
	var f MergeCartForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.MergeCart(c.Request.Context(), member.MemberID(c), f.AnonToken)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateItem PUT /mall/cart/items/:skuId  {"anonToken":"","qty":2}
func (h *Handler) UpdateItem(c *gin.Context) {
	skuID, err := idgen.Parse(c.Param("skuId"))
	if err != nil || skuID == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	var f UpdateCartItemForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.SetItemQty(c.Request.Context(), f.AnonToken, skuID, f.Qty)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// RemoveItem DELETE /mall/cart/items/:skuId?anonToken=
func (h *Handler) RemoveItem(c *gin.Context) {
	skuID, err := idgen.Parse(c.Param("skuId"))
	if err != nil || skuID == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.RemoveItem(c.Request.Context(), c.Query("anonToken"), skuID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Checkout POST /mall/checkout
func (h *Handler) Checkout(c *gin.Context) {
	var f CheckoutForm
	if !response.BindJSON(c, &f) {
		return
	}
	// 会员识别由 member.OptionalMember() 完成；没登录时 MemberID 返回 0，匿名下单不受影响。
	v, err := h.svc.Checkout(c.Request.Context(), f, member.MemberID(c))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Pay POST /mall/pay
func (h *Handler) Pay(c *gin.Context) {
	var f PayForm
	if !response.BindJSON(c, &f) {
		return
	}
	id, err := idgen.Parse(f.GroupID)
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.Pay(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// PayStatus GET /mall/pay/status?groupId=... —— 支付状态查询（事件丢失时的兜底路径）。
func (h *Handler) PayStatus(c *gin.Context) {
	id, err := idgen.Parse(c.Query("groupId"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.PayStatus(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Stats GET /orders/stats —— 本租户订单统计（状态分布、已付款金额、今日实付、最近 7 天趋势）。
func (h *Handler) Stats(c *gin.Context) {
	v, err := h.svc.OrderStats(c.Request.Context(), time.Now())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// List GET /orders —— 商家订单列表。
func (h *Handler) List(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListOrders(c.Request.Context(), c.Query("status"), c.Query("keyword"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// Get GET /orders/:id
func (h *Handler) Get(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.GetOrder(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// SetStatus PUT /orders/:id/status
func (h *Handler) SetStatus(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f StatusForm
	if !response.BindJSON(c, &f) {
		return
	}
	if err := h.svc.SetStatus(c.Request.Context(), id, f.Status); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// Refund POST /orders/:id/refund —— 全额 / 部分退款。
func (h *Handler) Refund(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f RefundForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Refund(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Refunds GET /orders/:id/refunds —— 某订单的退款记录。
func (h *Handler) Refunds(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	list, err := h.svc.Refunds(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}
