package trade

import (
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/member"
	"nextMall--git/pkg/idgen"
)

// ListGroupbuys GET /groupbuys
func (h *Handler) ListGroupbuys(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListGroupbuys(c.Request.Context(), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// CreateGroupbuy POST /groupbuys
func (h *Handler) CreateGroupbuy(c *gin.Context) {
	var f GroupbuyForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateGroupbuy(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateGroupbuy PUT /groupbuys/:id
func (h *Handler) UpdateGroupbuy(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f GroupbuyForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateGroupbuy(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteGroupbuy DELETE /groupbuys/:id —— 停用而不是删除。
func (h *Handler) DeleteGroupbuy(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.DeleteGroupbuy(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// GroupbuyActivities GET /groupbuys/:id/activities
func (h *Handler) GroupbuyActivities(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	list, err := h.svc.GroupbuyActivities(c.Request.Context(), id, 50)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// PublicGroupbuys GET /mall/groupbuys?skuId=
func (h *Handler) PublicGroupbuys(c *gin.Context) {
	list, err := h.svc.PublicGroupbuys(c.Request.Context(), c.Query("skuId"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"items": list})
}

// JoinGroupbuy POST /mall/groupbuys/checkout —— 开团或参团，返回待支付父单。
func (h *Handler) JoinGroupbuy(c *gin.Context) {
	var f GBJoinForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.JoinGroupbuy(c.Request.Context(), f, member.MemberID(c))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// GroupbuyActivity GET /mall/groupbuys/activities/:id —— 团状态（前台轮询/分享页用）。
func (h *Handler) GroupbuyActivity(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.ActivityByID(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ExpireGroupbuys POST /admin/groupbuys/expire?beforeMinutes=N —— 超管演练：把到期未成团的团置为失败并退款。
// beforeMinutes 可为负数（表示「未来 N 分钟内到期的也算」），仅用于演练。
func (h *Handler) ExpireGroupbuys(c *gin.Context) {
	cutoff := time.Now()
	if raw := strings.TrimSpace(c.Query("beforeMinutes")); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n < -100000 || n > 100000 {
			response.Fail(c, response.BadRequest("error.bad_request"))
			return
		}
		cutoff = time.Now().Add(-time.Duration(n) * time.Minute)
	}
	failed, refunded, err := h.svc.ExpireGroupbuys(c.Request.Context(), cutoff, 100)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"failed": failed, "refunded": refunded})
}
