package member

import (
	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Handler 是消费者账号与地址簿的 HTTP 层。
type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

// Register POST /mall/member/register
func (h *Handler) Register(c *gin.Context) {
	var f RegisterForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Register(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Login POST /mall/member/login
func (h *Handler) Login(c *gin.Context) {
	var f LoginForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Login(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Refresh POST /mall/member/refresh
func (h *Handler) Refresh(c *gin.Context) {
	var f RefreshForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.Refresh(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Me GET /mall/member/me（RequireMember）
func (h *Handler) Me(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	v, err := h.svc.Me(c.Request.Context(), memberID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Logout POST /mall/member/logout（RequireMember）——P0 无状态，返回空。
func (h *Handler) Logout(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	var f struct {
		RefreshToken string `json:"refreshToken"`
	}
	if c.Request.ContentLength > 0 {
		_ = c.ShouldBindJSON(&f)
	}
	if err := h.svc.Logout(c.Request.Context(), memberID, bearerToken(c.GetHeader("Authorization")), f.RefreshToken); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// Points GET /mall/member/points（RequireMember）——积分账户与最近 20 条流水。
func (h *Handler) Points(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	v, err := h.svc.Points(c.Request.Context(), memberID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Tier GET /mall/member/tier（RequireMember）——当前等级、累计实付与下一档门槛。
func (h *Handler) Tier(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	v, err := h.svc.TierOf(c.Request.Context(), memberID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// RedeemPoints POST /mall/member/points/redeem（RequireMember）——扣积分换一张积分券。
func (h *Handler) RedeemPoints(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	var f RedeemPointsForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.RedeemPoints(c.Request.Context(), memberID, f.Points)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ListAddresses GET /mall/member/addresses（RequireMember）
func (h *Handler) ListAddresses(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	list, err := h.svc.ListAddresses(c.Request.Context(), memberID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// CreateAddress POST /mall/member/addresses（RequireMember）
func (h *Handler) CreateAddress(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	var f AddressForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateAddress(c.Request.Context(), memberID, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// UpdateAddress PUT /mall/member/addresses/:id（RequireMember）
func (h *Handler) UpdateAddress(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	addressID, ok := paramAddressID(c)
	if !ok {
		return
	}
	var f AddressForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.UpdateAddress(c.Request.Context(), memberID, addressID, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// DeleteAddress DELETE /mall/member/addresses/:id（RequireMember）
func (h *Handler) DeleteAddress(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	addressID, ok := paramAddressID(c)
	if !ok {
		return
	}
	if err := h.svc.DeleteAddress(c.Request.Context(), memberID, addressID); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// Countries GET /mall/countries（公开）
func (h *Handler) Countries(c *gin.Context) {
	list, err := h.svc.Countries(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

func paramAddressID(c *gin.Context) (idgen.ID, bool) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return 0, false
	}
	return id, true
}
