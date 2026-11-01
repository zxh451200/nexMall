package settlement

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是佣金与结算单的 HTTP 层。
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

// ListRules GET /commission-rules
func (h *Handler) ListRules(c *gin.Context) {
	list, err := h.svc.ListRules(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// CreateRule POST /commission-rules
func (h *Handler) CreateRule(c *gin.Context) {
	var f RuleForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateRule(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateRule PUT /commission-rules/:id
func (h *Handler) UpdateRule(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f RuleForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateRule(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Generate POST /settlements/generate —— 按账期生成结算单（幂等）。
func (h *Handler) Generate(c *gin.Context) {
	var f GenerateForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Generate(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// List GET /settlements?page=&pageSize=&status=
func (h *Handler) List(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.List(c.Request.Context(), c.Query("status"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// Get GET /settlements/:id —— 含明细。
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

// UpdateStatus PUT /settlements/:id/status —— 只允许 draft -> confirmed -> paid。
func (h *Handler) UpdateStatus(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f StatusForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateStatus(c.Request.Context(), id, f.Status)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Reconciliation GET /settlements/:id/reconciliation —— 对账视图（明细 + 汇总），
// 明细与单据头不平返回 409 settlement.recon_mismatch。
func (h *Handler) Reconciliation(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	r, err := h.svc.Reconciliation(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, r)
}

// ReconciliationCSV GET /settlements/:id/reconciliation.csv —— 同一份对账视图的 CSV 下载，
// 带 UTF-8 BOM，Excel 可直接打开。
func (h *Handler) ReconciliationCSV(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	r, err := h.svc.Reconciliation(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	c.Header("Content-Disposition", `attachment; filename="settlement-`+id.String()+`.csv"`)
	c.Data(http.StatusOK, "text/csv; charset=utf-8", []byte(RenderCSV(r)))
}
