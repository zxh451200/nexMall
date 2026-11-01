package member

import (
	"context"
	"errors"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// NewTierService 构造只依赖数据库的等级服务（不签发令牌），
// 供 trade 在结算时读档位、在支付事务里累计实付，避免为了一个构造参数引入令牌管理器。
func NewTierService(db *gorm.DB) *Service { return &Service{db: db} }

// TierOf 返回会员当前等级、累计实付与下一档门槛。
// 档位按 min_spend 取满足 min_spend <= spend 的最高一档；下一档是门槛严格更高的最近一档。
func (s *Service) TierOf(ctx context.Context, memberID idgen.ID) (*TierView, error) {
	var m Member
	err := s.db.WithContext(ctx).Select("id", "spend_minor").Where("id = ?", int64(memberID)).Take(&m).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.Unauthorized("member.unauthorized")
	}
	if err != nil {
		return nil, err
	}
	var tiers []Tier
	if err := s.db.WithContext(ctx).
		Where("status = ?", StatusActive).
		Order("min_spend_minor ASC, sort ASC").
		Find(&tiers).Error; err != nil {
		return nil, err
	}
	v := buildTierView(tiers, m.SpendMinor)
	return &v, nil
}

// AddSpendInTx 在调用方事务里累加会员累计实付（minor units）。amount<=0 或会员为 0 时直接返回。
// 唯一写入方是 trade 支付成功后的累计，失败不影响支付本身（调用方用 SAVEPOINT 隔离并吞掉错误）。
func (s *Service) AddSpendInTx(tx *gorm.DB, memberID idgen.ID, amountMinor int64) error {
	if amountMinor <= 0 || memberID == 0 {
		return nil
	}
	return tx.Model(&Member{}).
		Where("id = ?", int64(memberID)).
		Update("spend_minor", gorm.Expr("spend_minor + ?", amountMinor)).Error
}

// pickTier 返回满足 min_spend <= spend 的最高档；同门槛时取 sort 更大的一档。
// 不依赖入参顺序：档位表按 sort 允许同门槛，选档只认 min_spend 与 sort。没有满足的档返回 nil。
func pickTier(tiers []Tier, spend int64) *Tier {
	var best *Tier
	for i := range tiers {
		t := &tiers[i]
		if t.MinSpendMinor > spend {
			continue
		}
		if best == nil || t.MinSpendMinor > best.MinSpendMinor ||
			(t.MinSpendMinor == best.MinSpendMinor && t.Sort > best.Sort) {
			best = t
		}
	}
	return best
}

// nextTier 返回门槛严格高于 spend 的最近一档：min_spend 最小的那个，同门槛取 sort 更小的一档。
// 已经是最高档时返回 nil。
func nextTier(tiers []Tier, spend int64) *Tier {
	var next *Tier
	for i := range tiers {
		t := &tiers[i]
		if t.MinSpendMinor <= spend {
			continue
		}
		if next == nil || t.MinSpendMinor < next.MinSpendMinor ||
			(t.MinSpendMinor == next.MinSpendMinor && t.Sort < next.Sort) {
			next = t
		}
	}
	return next
}

// buildTierView 把档位表与累计实付折成接口视图；没有命中任何档位时 code/name 为空、折扣按 0 处理。
func buildTierView(tiers []Tier, spend int64) TierView {
	v := TierView{SpendMinor: spend}
	if cur := pickTier(tiers, spend); cur != nil {
		v.Code, v.Name, v.DiscountBp = cur.Code, cur.Name, cur.DiscountBp
	}
	if next := nextTier(tiers, spend); next != nil {
		v.NextCode, v.NextAtMinor = next.Code, next.MinSpendMinor
	}
	return v
}
