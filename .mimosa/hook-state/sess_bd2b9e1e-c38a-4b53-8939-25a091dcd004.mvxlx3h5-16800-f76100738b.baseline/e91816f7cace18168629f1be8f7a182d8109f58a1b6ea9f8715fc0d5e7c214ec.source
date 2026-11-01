package content

import (
	"bytes"
	"encoding/xml"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/catalog"
)

type sitemapURL struct {
	Loc     string
	LastMod string
}

// Sitemap GET /mall/sitemap.xml —— 动态站点地图；生产需把 /sitemap.xml 反代到此路径。
func (h *Handler) Sitemap(c *gin.Context) {
	base := strings.TrimRight(strings.TrimSpace(os.Getenv("NEXMALL_PUBLIC_BASE_URL")), "/")
	if base == "" {
		base = "https://" + c.Request.Host
	}
	urls := []sitemapURL{
		{Loc: base + "/"},
		{Loc: base + "/shop"},
		{Loc: base + "/deals"},
		{Loc: base + "/articles"},
		{Loc: base + "/legal/privacy"},
		{Loc: base + "/legal/terms"},
		{Loc: base + "/legal/returns"},
		{Loc: base + "/legal/shipping"},
	}

	var products []catalog.Product
	if err := h.svc.db.WithContext(tenant.Skip(c.Request.Context())).
		Where("status = ?", catalog.StatusActive).
		Order("updated_at DESC").Limit(4000).Find(&products).Error; err != nil {
		response.Fail(c, response.Internal())
		return
	}
	for i := range products {
		urls = append(urls, sitemapURL{
			Loc:     base + "/p/" + products[i].ID.String(),
			LastMod: products[i].UpdatedAt.UTC().Format(time.RFC3339),
		})
	}

	var articles []Article
	if err := h.svc.db.WithContext(c.Request.Context()).
		Where("status = ?", StatusPublished).
		Order("published_at DESC").Limit(1000).Find(&articles).Error; err != nil {
		response.Fail(c, response.Internal())
		return
	}
	for i := range articles {
		item := sitemapURL{Loc: base + "/articles/" + articles[i].Slug}
		if articles[i].PublishedAt != nil {
			item.LastMod = articles[i].PublishedAt.UTC().Format(time.RFC3339)
		}
		urls = append(urls, item)
	}

	var buf bytes.Buffer
	buf.WriteString(`<?xml version="1.0" encoding="UTF-8"?>`)
	buf.WriteString("\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n")
	for _, item := range urls {
		buf.WriteString("<url><loc>")
		_ = xml.EscapeText(&buf, []byte(item.Loc))
		buf.WriteString("</loc>")
		if item.LastMod != "" {
			buf.WriteString("<lastmod>")
			_ = xml.EscapeText(&buf, []byte(item.LastMod))
			buf.WriteString("</lastmod>")
		}
		buf.WriteString("</url>\n")
	}
	buf.WriteString("</urlset>\n")

	c.Header("Cache-Control", "public, max-age=3600")
	c.Data(200, "application/xml; charset=utf-8", buf.Bytes())
}
