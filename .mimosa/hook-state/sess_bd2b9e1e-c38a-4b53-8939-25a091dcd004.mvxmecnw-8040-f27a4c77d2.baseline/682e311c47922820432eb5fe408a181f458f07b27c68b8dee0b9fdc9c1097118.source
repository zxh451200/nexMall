package catalog

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是商品 HTTP 层：商家侧 CRUD + 商城前台只读。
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

// List GET /products
func (h *Handler) List(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.List(c.Request.Context(), c.Query("keyword"), c.Query("status"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// Get GET /products/:id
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

// Create POST /products
func (h *Handler) Create(c *gin.Context) {
	var f ProductForm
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

// Update PUT /products/:id
func (h *Handler) Update(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f ProductForm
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

// Delete DELETE /products/:id —— 下架而非物理删除。
func (h *Handler) Delete(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.Archive(c.Request.Context(), []idgen.ID{id}); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// DeleteBatch DELETE /products?ids=1,2
func (h *Handler) DeleteBatch(c *gin.Context) {
	ids, ok := parseIDs(c.Query("ids"))
	if !ok {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if err := h.svc.Archive(c.Request.Context(), ids); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// LowStock GET /products/low-stock?threshold=10&limit=20
func (h *Handler) LowStock(c *gin.Context) {
	threshold, _ := strconv.ParseInt(strings.TrimSpace(c.DefaultQuery("threshold", "10")), 10, 64)
	limit, _ := strconv.ParseInt(strings.TrimSpace(c.DefaultQuery("limit", "20")), 10, 64)
	list, err := h.svc.LowStock(c.Request.Context(), threshold, limit)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

func parsePublicFilter(c *gin.Context) (PublicFilter, bool) {
	f := PublicFilter{Keyword: c.Query("keyword"), Sort: c.Query("sort"), Market: c.Query("market")}
	if raw := strings.TrimSpace(c.Query("categoryId")); raw != "" {
		id, err := idgen.Parse(raw)
		if err != nil || id == 0 {
			response.Fail(c, response.BadRequest("error.bad_request"))
			return f, false
		}
		f.CategoryID = id
	}
	return f, true
}

// PublicList GET /mall/products?keyword=&categoryId=&sort=price_asc|price_desc
func (h *Handler) PublicList(c *gin.Context) {
	page, size := response.ParsePage(c)
	f, ok := parsePublicFilter(c)
	if !ok {
		return
	}
	list, total, err := h.svc.PublicListFiltered(c.Request.Context(), f, page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// PublicRanking GET /mall/products/ranking?limit=10&market=US —— 首页热销榜（按已支付销量）。
func (h *Handler) PublicRanking(c *gin.Context) {
	limit, _ := strconv.Atoi(strings.TrimSpace(c.DefaultQuery("limit", "10")))
	list, err := h.svc.PublicRanking(c.Request.Context(), c.Query("market"), limit)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"list": list})
}

// ReindexSearch POST /admin/search/reindex —— 全量重建商品索引（仅超管）。
func (h *Handler) ReindexSearch(c *gin.Context) {
	n, err := h.svc.ReindexSearch(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"indexed": n})
}

// PublicFacets GET /mall/products/facets?keyword=
func (h *Handler) PublicFacets(c *gin.Context) {
	f, ok := parsePublicFilter(c)
	if !ok {
		return
	}
	view, err := h.svc.PublicFacets(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, view)
}

// PublicGet GET /mall/products/:id
func (h *Handler) PublicGet(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.PublicGet(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

func parseIDs(v string) ([]idgen.ID, bool) {
	parts := strings.Split(v, ",")
	out := make([]idgen.ID, 0, len(parts))
	for _, s := range parts {
		s = strings.TrimSpace(s)
		if s == "" {
			continue
		}
		id, err := idgen.Parse(s)
		if err != nil || id == 0 {
			return nil, false
		}
		out = append(out, id)
	}
	return out, len(out) > 0
}
