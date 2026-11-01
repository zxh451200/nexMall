package analytics

import (
	"strconv"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/member"
)

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

// Ingest POST /mall/events —— 公开批量上报；会员令牌可选。
func (h *Handler) Ingest(c *gin.Context) {
	var f IngestForm
	if !response.BindJSON(c, &f) {
		return
	}
	n, err := h.svc.Ingest(c.Request.Context(), member.MemberID(c), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"accepted": n})
}

// List GET /events?name=
func (h *Handler) List(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.List(c.Request.Context(), c.Query("name"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// Summary GET /events/summary?days=7
func (h *Handler) Summary(c *gin.Context) {
	days, _ := strconv.Atoi(c.DefaultQuery("days", "7"))
	items, err := h.svc.Summary(c.Request.Context(), days)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"days": days, "items": items})
}
