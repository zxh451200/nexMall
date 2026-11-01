package customs

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是关务 HTTP 层：HS 编码维护 + 报关单 / 商业发票。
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

// ListHSCodes GET /hs-codes?page=&pageSize=&keyword=
func (h *Handler) ListHSCodes(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListHSCodes(c.Request.Context(), c.Query("keyword"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// CreateHSCode POST /hs-codes
func (h *Handler) CreateHSCode(c *gin.Context) {
	var f HSCodeForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateHSCode(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateHSCode PUT /hs-codes/:id
func (h *Handler) UpdateHSCode(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f HSCodeForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateHSCode(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// CreateDeclaration POST /orders/:id/declaration —— 对已支付 / 已发货 / 已完成订单报关。
func (h *Handler) CreateDeclaration(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f DeclarationForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateDeclaration(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// OrderDeclarations GET /orders/:id/declarations —— 某订单的报关单数组。
func (h *Handler) OrderDeclarations(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	list, err := h.svc.OrderDeclarations(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// GetDeclaration GET /declarations/:id —— 报关单详情（含 items）。
func (h *Handler) GetDeclaration(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.GetDeclaration(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// SubmitDeclaration POST /declarations/:id/submit —— draft -> submitted。
func (h *Handler) SubmitDeclaration(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.SubmitDeclaration(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Invoice GET /declarations/:id/invoice —— 商业发票 JSON。
func (h *Handler) Invoice(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.Invoice(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// InvoicePDF GET /declarations/:id/invoice.pdf —— 同一张商业发票的 A4 PDF 版本，作为附件下载。
// PDF 只用核心字体 Helvetica，非 ASCII 字符会被降级为 '?'（页脚有声明），完整文本看 JSON。
func (h *Handler) InvoicePDF(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	pdf, invoiceNo, err := h.svc.InvoicePDF(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	// 文件名按发票号生成并已做字符清洗：Content-Disposition 属于响应头，不能带引号 / 换行 / 非 ASCII。
	c.Header("Content-Disposition", `attachment; filename="`+invoicePDFFilename(invoiceNo)+`"`)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(http.StatusOK, "application/pdf", pdf)
}
