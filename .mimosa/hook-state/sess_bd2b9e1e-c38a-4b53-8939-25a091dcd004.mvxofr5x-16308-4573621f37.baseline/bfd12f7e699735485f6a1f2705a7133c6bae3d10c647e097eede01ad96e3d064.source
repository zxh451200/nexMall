package fulfillment

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是履约 HTTP 层：运费模板 CRUD + 发货单。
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

// ListTemplates GET /ship-templates?keyword=&page=&pageSize=
func (h *Handler) ListTemplates(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListTemplates(c.Request.Context(), c.Query("keyword"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// CreateTemplate POST /ship-templates
func (h *Handler) CreateTemplate(c *gin.Context) {
	var f TemplateForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateTemplate(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateTemplate PUT /ship-templates/:id
func (h *Handler) UpdateTemplate(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f TemplateForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateTemplate(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteTemplate DELETE /ship-templates/:id
func (h *Handler) DeleteTemplate(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.DeleteTemplate(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// Ship POST /orders/:id/shipment —— 对已支付订单发货。
func (h *Handler) Ship(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f ShipForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Ship(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Shipments GET /orders/:id/shipments —— 某订单的发货单数组。
func (h *Handler) Shipments(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	list, err := h.svc.Shipments(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// Label GET /shipments/:id/label —— 可直接打印的 A6 面单（HTML，自包含样式）。
func (h *Handler) Label(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	page, err := h.svc.Label(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	// 面单只由服务端渲染且已全部转义，按 HTML 返回；nosniff 防止浏览器把它当别的类型解析。
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(page))
}

// LabelPDF GET /shipments/:id/label.pdf —— 同一张面单的 A6 PDF 版本，作为附件下载。
// PDF 只用核心字体 Helvetica，非 ASCII 字符会被降级为 '?'（页脚有声明），完整文本仍看 HTML 面单。
func (h *Handler) LabelPDF(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	pdf, orderNo, err := h.svc.LabelPDF(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	// 文件名按订单号生成并已做字符清洗：Content-Disposition 属于响应头，不能带引号 / 换行 / 非 ASCII。
	c.Header("Content-Disposition", `attachment; filename="`+labelPDFFilename(orderNo)+`"`)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(http.StatusOK, "application/pdf", pdf)
}

// UpdateShipmentStatus PUT /shipments/:id/status —— 推进轨迹状态。
func (h *Handler) UpdateShipmentStatus(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f ShipmentStatusForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateShipmentStatus(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
