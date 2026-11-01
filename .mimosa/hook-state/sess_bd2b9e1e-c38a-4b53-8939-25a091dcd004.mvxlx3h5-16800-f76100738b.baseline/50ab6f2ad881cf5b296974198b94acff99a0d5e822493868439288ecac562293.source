package pricing

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
)

// Handler 是市场只读接口（P0 单市场，暂不开放增删改）。
type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

// List GET /markets
func (h *Handler) List(c *gin.Context) {
	list, err := h.svc.List(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// Get GET /markets/:code
func (h *Handler) Get(c *gin.Context) {
	v, err := h.svc.Get(c.Request.Context(), c.Param("code"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Quote POST /mall/quote —— 公开报价：按市场规则派生单价并按国家辖区计税。
func (h *Handler) Quote(c *gin.Context) {
	var in QuoteInput
	if !response.BindJSON(c, &in) {
		return
	}
	v, err := h.svc.Quote(c.Request.Context(), in)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
