package member

import (
	"context"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/promo"
	"nextMall--git/pkg/idgen"
)

// ClaimCouponForm 是领取优惠券的请求体：只认券码，会员身份从令牌取。
type ClaimCouponForm struct {
	Code string `json:"code" binding:"required,max=32"`
}

// Coupons 返回会员卡包；券的数据仍归 promo 模块，member 只做身份与路由。
func (s *Service) Coupons(ctx context.Context, memberID idgen.ID) ([]promo.WalletCouponView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	return promo.NewService(s.db).Wallet(ctx, memberID)
}

// ClaimCoupon 领取一张公开券；每人限领份数由 promo 的 per_member 控制。
func (s *Service) ClaimCoupon(ctx context.Context, memberID idgen.ID, code string) (*promo.WalletCouponView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	return promo.NewService(s.db).Claim(ctx, memberID, code)
}

// Coupons GET /mall/member/coupons（RequireMember）——我的卡包。
func (h *Handler) Coupons(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	v, err := h.svc.Coupons(c.Request.Context(), memberID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ClaimCoupon POST /mall/member/coupons/claim（RequireMember）——按券码领取。
func (h *Handler) ClaimCoupon(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	var f ClaimCouponForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.ClaimCoupon(c.Request.Context(), memberID, f.Code)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
