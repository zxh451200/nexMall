package member

import (
	"context"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/promo"
	"nextMall--git/pkg/idgen"
)

const (
	// pointsRecentLimit 是积分接口返回的最近流水条数。
	pointsRecentLimit = 20
	// maxRedeemPoints 是单次兑换上限（与请求体的 binding 上限一致）。
	maxRedeemPoints int64 = 100000
)

// PointsLedgerView 是一条积分流水，字段名与接口契约一致。
type PointsLedgerView struct {
	Delta        int64     `json:"delta"`
	Reason       string    `json:"reason"`
	RefType      string    `json:"refType"`
	RefID        idgen.ID  `json:"refId"`
	BalanceAfter int64     `json:"balanceAfter"`
	CreatedAt    time.Time `json:"createdAt"`
}

// PointsView 是积分账户 + 最近流水。
type PointsView struct {
	Balance     int64              `json:"balance"`
	EarnedTotal int64              `json:"earnedTotal"`
	UsedTotal   int64              `json:"usedTotal"`
	Recent      []PointsLedgerView `json:"recent"`
}

// RedeemPointsForm 是积分兑换请求：单次 1..100000 分。
type RedeemPointsForm struct {
	Points int64 `json:"points" binding:"required,min=1,max=100000"`
}

// RedeemPointsResult 是一次兑换的结果：券码、券面值（minor units）与兑换后的积分余额。
type RedeemPointsResult struct {
	Code       string `json:"code"`
	ValueMinor int64  `json:"valueMinor"`
	Balance    int64  `json:"balance"`
}

// Points 返回会员的积分账户与最近 20 条流水；积分表由 promo 模块维护，member 不直接读写。
func (s *Service) Points(ctx context.Context, memberID idgen.ID) (*PointsView, error) {
	ps := promo.NewService(s.db)
	acc, err := ps.Account(ctx, memberID)
	if err != nil {
		return nil, err
	}
	rows, err := ps.Ledger(ctx, memberID, pointsRecentLimit)
	if err != nil {
		return nil, err
	}
	out := &PointsView{
		Balance:     acc.Balance,
		EarnedTotal: acc.EarnedTotal,
		UsedTotal:   acc.UsedTotal,
		Recent:      make([]PointsLedgerView, 0, len(rows)),
	}
	for _, row := range rows {
		out.Recent = append(out.Recent, PointsLedgerView{
			Delta:        row.Delta,
			Reason:       row.Reason,
			RefType:      row.RefType,
			RefID:        row.RefID,
			BalanceAfter: row.BalanceAfter,
			CreatedAt:    row.CreatedAt,
		})
	}
	return out, nil
}

// RedeemPoints 扣积分并兑换一张积分券：扣分与发券在同一事务里，任一步失败整体回滚。
// 余额不足返回 409 points.insufficient；RedeemInTx 的条件更新是并发下的真正闸门，
// 这里先读一次余额，让顺序请求拿到稳定的 409 而不是 500。
func (s *Service) RedeemPoints(ctx context.Context, memberID idgen.ID, points int64) (*RedeemPointsResult, error) {
	if points < 1 || points > maxRedeemPoints {
		return nil, response.BadRequest("member.points_invalid")
	}
	ps := promo.NewService(s.db)
	acc, err := ps.Account(ctx, memberID)
	if err != nil {
		return nil, err
	}
	if acc.Balance < points {
		return nil, response.Conflict("points.insufficient")
	}

	var out *RedeemPointsResult
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		balance, err := ps.RedeemInTx(tx, memberID, points)
		if err != nil {
			return err
		}
		coupon, err := ps.IssuePointsCoupon(tx, memberID, points)
		if err != nil {
			return err
		}
		out = &RedeemPointsResult{Code: coupon.Code, ValueMinor: coupon.Value, Balance: balance}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}
