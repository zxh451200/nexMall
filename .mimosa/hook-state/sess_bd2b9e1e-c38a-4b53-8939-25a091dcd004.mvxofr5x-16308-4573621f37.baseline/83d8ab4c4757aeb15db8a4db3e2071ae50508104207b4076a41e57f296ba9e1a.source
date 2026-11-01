package member

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// ListFavorites GET /mall/member/favorites —— 收藏的商品卡片列表。
func (h *Handler) ListFavorites(c *gin.Context) {
	list, err := h.svc.ListFavorites(c.Request.Context(), MemberID(c))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// FavoriteIDs GET /mall/member/favorites/ids —— 轻量 ID 集合（心形按钮选中态）。
func (h *Handler) FavoriteIDs(c *gin.Context) {
	ids, err := h.svc.FavoriteIDs(c.Request.Context(), MemberID(c))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, ids)
}

// AddFavorite POST /mall/member/favorites {"productId":"..."}
func (h *Handler) AddFavorite(c *gin.Context) {
	var f struct {
		ProductID string `json:"productId" binding:"required"`
	}
	if !response.BindJSON(c, &f) {
		return
	}
	pid, err := idgen.Parse(f.ProductID)
	if err != nil || pid == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if err := h.svc.AddFavorite(c.Request.Context(), MemberID(c), pid); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// RemoveFavorite DELETE /mall/member/favorites/:productId
func (h *Handler) RemoveFavorite(c *gin.Context) {
	pid, err := idgen.Parse(c.Param("productId"))
	if err != nil || pid == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if err := h.svc.RemoveFavorite(c.Request.Context(), MemberID(c), pid); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}
