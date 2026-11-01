package promo

import (
	"context"
	"errors"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// 卡包条目的展示状态；领取后是否还能用由券本身的有效期 / 状态与剩余份数决定。
const (
	WalletAvailable  = "available"
	WalletUsed       = "used"
	WalletExpired    = "expired"
	WalletDisabled   = "disabled"
	WalletNotStarted = "not_started"
)

// maxWalletQty 是 perMember=0（不限领）时的领取兜底上限，避免单人把卡包堆到失控。
const maxWalletQty = 99

// WalletCouponView 是会员卡包里的一张券：数量与核销次数分开展示，避免把「领了几张」和「用了几次」混为一谈。
type WalletCouponView struct {
	CouponID         idgen.ID   `json:"couponId"`
	Code             string     `json:"code"`
	Name             string     `json:"name"`
	Type             string     `json:"type"`
	Value            int64      `json:"value"`
	MinSubtotalMinor int64      `json:"minSubtotalMinor"`
	StartsAt         time.Time  `json:"startsAt"`
	EndsAt           *time.Time `json:"endsAt"`
	ClaimedQty       int        `json:"claimedQty"`
	UsedQty          int64      `json:"usedQty"`
	AvailableQty     int        `json:"availableQty"`
	State            string     `json:"state"`
	ClaimedAt        time.Time  `json:"claimedAt"`
}

// walletState 是纯函数：不读库、不读时钟，把券定义 + 领取份数 + 已核销次数折成展示状态。
func walletState(c *Coupon, claimed int, used int64, now time.Time) (state string, available int) {
	if c == nil {
		return WalletExpired, 0
	}
	if c.Status != StatusActive {
		return WalletDisabled, 0
	}
	if now.Before(c.StartsAt) {
		return WalletNotStarted, 0
	}
	if c.EndsAt != nil && !now.Before(*c.EndsAt) {
		return WalletExpired, 0
	}
	remaining := claimed - int(used)
	if remaining <= 0 {
		return WalletUsed, 0
	}
	return WalletAvailable, remaining
}

// Claim 把一张公开券领取到会员卡包：按 code 定位券，per_member 为每人限领份数（0 表示不限，按 99 兜底）。
// 并发领取由 (member_id, coupon_id) 唯一键 + 条件自增两道闸门保证，不会超领。
func (s *Service) Claim(ctx context.Context, memberID idgen.ID, code string) (*WalletCouponView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	normalized := NormalizeCode(code)
	if normalized == "" {
		return nil, response.BadRequest("promo.code_invalid")
	}
	now := time.Now().UTC()
	var c Coupon
	err := s.db.WithContext(ctx).Where("code = ?", normalized).Take(&c).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.NotFound("promo.not_found")
	}
	if err != nil {
		return nil, err
	}
	if c.TotalQty > 0 && c.UsedQty >= c.TotalQty {
		e := response.Conflict("promo.claim_closed")
		e.Reason = ReasonSoldOut
		return nil, e
	}
	if state, _ := walletState(&c, 1, 0, now); state != WalletAvailable {
		e := response.Conflict("promo.claim_closed")
		e.Reason = state
		return nil, e
	}

	limit := c.PerMember
	if limit <= 0 {
		limit = maxWalletQty
	}
	res := s.db.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&MemberCoupon{
		MemberID: memberID, CouponID: c.ID, Code: c.Code, Qty: 1,
	})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		// 已有卡包行：条件自增是并发下的真正闸门，qty 已达上限时 RowsAffected=0。
		upd := s.db.WithContext(ctx).Model(&MemberCoupon{}).
			Where("member_id = ? AND coupon_id = ? AND qty < ?", int64(memberID), int64(c.ID), limit).
			Update("qty", gorm.Expr("qty + 1"))
		if upd.Error != nil {
			return nil, upd.Error
		}
		if upd.RowsAffected == 0 {
			return nil, response.Conflict("promo.claim_limit")
		}
	}

	var saved MemberCoupon
	if err := s.db.WithContext(ctx).
		Where("member_id = ? AND coupon_id = ?", int64(memberID), int64(c.ID)).
		Take(&saved).Error; err != nil {
		return nil, err
	}
	used, err := s.usedByMember(ctx, memberID, c.ID)
	if err != nil {
		return nil, err
	}
	state, available := walletState(&c, saved.Qty, used, now)
	return &WalletCouponView{
		CouponID: c.ID, Code: c.Code, Name: c.Name, Type: c.Type, Value: c.Value,
		MinSubtotalMinor: c.MinSubtotalMinor, StartsAt: c.StartsAt, EndsAt: c.EndsAt,
		ClaimedQty: saved.Qty, UsedQty: used, AvailableQty: available,
		State: state, ClaimedAt: saved.CreatedAt,
	}, nil
}

// Wallet 返回会员卡包；券定义已被删除的领取记录仍保留 code 快照，状态按过期处理。
func (s *Service) Wallet(ctx context.Context, memberID idgen.ID) ([]WalletCouponView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	var rows []MemberCoupon
	if err := s.db.WithContext(ctx).Where("member_id = ?", int64(memberID)).
		Order("id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]WalletCouponView, 0, len(rows))
	if len(rows) == 0 {
		return out, nil
	}
	ids := make([]int64, 0, len(rows))
	for _, r := range rows {
		ids = append(ids, int64(r.CouponID))
	}
	var coupons []Coupon
	if err := s.db.WithContext(ctx).Where("id IN ?", ids).Find(&coupons).Error; err != nil {
		return nil, err
	}
	byID := make(map[idgen.ID]*Coupon, len(coupons))
	for i := range coupons {
		byID[coupons[i].ID] = &coupons[i]
	}
	uses, err := s.usedMapByMember(ctx, memberID, ids)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	for _, r := range rows {
		c := byID[r.CouponID]
		if c == nil {
			out = append(out, WalletCouponView{
				CouponID: r.CouponID, Code: r.Code, ClaimedQty: r.Qty,
				State: WalletExpired, ClaimedAt: r.CreatedAt,
			})
			continue
		}
		state, available := walletState(c, r.Qty, uses[c.ID], now)
		out = append(out, WalletCouponView{
			CouponID: c.ID, Code: c.Code, Name: c.Name, Type: c.Type, Value: c.Value,
			MinSubtotalMinor: c.MinSubtotalMinor, StartsAt: c.StartsAt, EndsAt: c.EndsAt,
			ClaimedQty: r.Qty, UsedQty: uses[c.ID], AvailableQty: available,
			State: state, ClaimedAt: r.CreatedAt,
		})
	}
	return out, nil
}

func (s *Service) usedByMember(ctx context.Context, memberID, couponID idgen.ID) (int64, error) {
	var n int64
	err := s.db.WithContext(ctx).Model(&CouponUse{}).
		Where("coupon_id = ? AND member_id = ?", int64(couponID), int64(memberID)).
		Count(&n).Error
	return n, err
}

// usedMapByMember 一次取回卡包里所有券的核销次数，避免逐张查库。
func (s *Service) usedMapByMember(ctx context.Context, memberID idgen.ID, couponIDs []int64) (map[idgen.ID]int64, error) {
	var rows []struct {
		CouponID idgen.ID `gorm:"column:coupon_id"`
		N        int64    `gorm:"column:n"`
	}
	if err := s.db.WithContext(ctx).Model(&CouponUse{}).
		Select("coupon_id, COUNT(*) AS n").
		Where("member_id = ? AND coupon_id IN ?", int64(memberID), couponIDs).
		Group("coupon_id").Scan(&rows).Error; err != nil {
		return nil, err
	}
	out := make(map[idgen.ID]int64, len(rows))
	for _, r := range rows {
		out[r.CouponID] = r.N
	}
	return out, nil
}
