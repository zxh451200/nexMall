package content

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是内容运营 HTTP 层：后台 Banner / 文章 / 法务页管理 + 商城前台只读。
// 正文 HTML 的净化在前端渲染时完成（管理端录入 + DOMPurify），这里只做存取。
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

// PublicBanners GET /mall/banners?market=US
func (h *Handler) PublicBanners(c *gin.Context) {
	v, err := h.svc.PublicBanners(c.Request.Context(), c.Query("market"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// PublicArticles GET /mall/articles?lang=zh-CN&page=1&pageSize=10
func (h *Handler) PublicArticles(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.PublicArticles(c.Request.Context(), c.Query("lang"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// PublicArticle GET /mall/articles/:slug?lang=en-US
func (h *Handler) PublicArticle(c *gin.Context) {
	v, err := h.svc.PublicArticle(c.Request.Context(), c.Param("slug"), c.Query("lang"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// PublicLegal GET /mall/legal/:type?market=US&lang=en-US
func (h *Handler) PublicLegal(c *gin.Context) {
	v, err := h.svc.PublicLegal(c.Request.Context(), c.Param("type"), c.Query("market"), c.Query("lang"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ListBanners GET /banners
func (h *Handler) ListBanners(c *gin.Context) {
	list, err := h.svc.ListBanners(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// CreateBanner POST /banners
func (h *Handler) CreateBanner(c *gin.Context) {
	var f BannerForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateBanner(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateBanner PUT /banners/:id
func (h *Handler) UpdateBanner(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f BannerForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateBanner(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteBanner DELETE /banners/:id
func (h *Handler) DeleteBanner(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.DeleteBanner(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// ListArticles GET /articles?keyword=&page=&pageSize=
func (h *Handler) ListArticles(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListArticles(c.Request.Context(), c.Query("keyword"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// CreateArticle POST /articles
func (h *Handler) CreateArticle(c *gin.Context) {
	var f ArticleForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateArticle(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateArticle PUT /articles/:id
func (h *Handler) UpdateArticle(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f ArticleForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateArticle(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteArticle DELETE /articles/:id
func (h *Handler) DeleteArticle(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.DeleteArticle(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// ListLegalDocs GET /legal-docs?type=privacy
func (h *Handler) ListLegalDocs(c *gin.Context) {
	list, err := h.svc.ListLegalDocs(c.Request.Context(), c.Query("type"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// CreateLegalDoc POST /legal-docs
func (h *Handler) CreateLegalDoc(c *gin.Context) {
	var f LegalForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateLegalDoc(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteLegalDoc DELETE /legal-docs/:id
func (h *Handler) DeleteLegalDoc(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := h.svc.DeleteLegalDoc(c.Request.Context(), id); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}
