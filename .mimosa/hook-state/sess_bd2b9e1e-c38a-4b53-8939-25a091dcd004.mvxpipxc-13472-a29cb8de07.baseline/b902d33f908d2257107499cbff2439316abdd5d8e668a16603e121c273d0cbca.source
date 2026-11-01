package trade

import (
	"context"
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// errMergeLost 表示并发合并中另一个请求先关掉了源车。
var errMergeLost = errors.New("trade: cart merge lost race")

// MergeCart 把当前设备的游客车并入会员车：登录 / 注册成功后调用一次。
// 会员还没有车时直接把游客车认领成会员车（anonToken 不变）；
// 会员已有同币种车时按 SKU 合并数量（单行上限 99），并把游客车置为 merged。
// 币种不同不做合并（返回 409 trade.currency_mismatch），两边都保持原样。
func (s *Service) MergeCart(ctx context.Context, memberID idgen.ID, anonToken string) (*CartView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	token := strings.TrimSpace(anonToken)
	if token == "" {
		return nil, response.BadRequest("error.bad_request")
	}
	source, err := s.cartByToken(ctx, token, "", 0)
	if err != nil {
		// 本设备没有购物车（或已经合并过）：返回会员已有车，没有就返回空车。
		if e, ok := err.(*response.Error); ok && e.Status == 404 {
			return s.memberCartOrEmpty(ctx, memberID, token)
		}
		return nil, err
	}
	if source.MemberID != 0 {
		// 已经属于某个会员的车不能再被另一个会员认领 / 合并。
		if source.MemberID != memberID {
			return nil, response.Forbidden("trade.cart_forbidden")
		}
		return s.cartView(ctx, source)
	}

	target, err := s.openMemberCart(ctx, memberID)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		res := s.db.WithContext(ctx).Model(&Cart{}).
			Where("id = ? AND member_id = 0 AND status = ?", int64(source.ID), CartOpen).
			Update("member_id", int64(memberID))
		if res.Error != nil {
			return nil, res.Error
		}
		if res.RowsAffected == 0 {
			return s.memberCartOrEmpty(ctx, memberID, token)
		}
		return s.cartView(ctx, source)
	}
	if err != nil {
		return nil, err
	}
	if target.ID == source.ID {
		return s.cartView(ctx, source)
	}

	var sourceItems, targetItems []CartItem
	if err := s.db.WithContext(ctx).Where("cart_id = ?", int64(source.ID)).Find(&sourceItems).Error; err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Where("cart_id = ?", int64(target.ID)).Find(&targetItems).Error; err != nil {
		return nil, err
	}
	if len(sourceItems) == 0 {
		if err := s.db.WithContext(ctx).Model(&Cart{}).Where("id = ?", int64(source.ID)).
			Update("status", CartMerged).Error; err != nil {
			return nil, err
		}
		return s.cartView(ctx, target)
	}
	if len(targetItems) == 0 {
		// 会员车是空的：认领游客车并关掉空车，避免同一会员挂着两张 open 车。
		// 认领用条件更新（member_id=0），并发下只有一个请求能成功。
		var claimed int64
		err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
			if err := tx.Model(&Cart{}).Where("id = ? AND status = ?", int64(target.ID), CartOpen).
				Update("status", CartMerged).Error; err != nil {
				return err
			}
			res := tx.Model(&Cart{}).
				Where("id = ? AND member_id = 0 AND status = ?", int64(source.ID), CartOpen).
				Update("member_id", int64(memberID))
			if res.Error != nil {
				return res.Error
			}
			claimed = res.RowsAffected
			return nil
		})
		if err != nil {
			return nil, err
		}
		if claimed == 0 {
			return s.memberCartOrEmpty(ctx, memberID, token)
		}
		return s.cartView(ctx, source)
	}
	if source.Currency != target.Currency {
		return nil, response.Conflict("trade.currency_mismatch")
	}

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// 先条件关闭源车：同一 token 被并发合并时只有一方能拿到 RowsAffected=1，
		// 另一方直接退出，避免重复插入 cart_item 触发唯一索引 500。
		res := tx.Model(&Cart{}).
			Where("id = ? AND member_id = 0 AND status = ?", int64(source.ID), CartOpen).
			Updates(map[string]any{"status": CartMerged, "member_id": int64(memberID)})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return errMergeLost
		}
		for _, it := range sourceItems {
			var existing CartItem
			lookup := tx.Where("cart_id = ? AND sku_id = ?", int64(target.ID), int64(it.SKUID)).Take(&existing).Error
			switch {
			case lookup == nil:
				qty := existing.Qty + it.Qty
				if qty > 99 {
					qty = 99 // 合并后超上限就夹到 99，不让一次登录因为数量太大而失败
				}
				if err := tx.Model(&CartItem{}).Where("id = ?", int64(existing.ID)).
					Update("qty", qty).Error; err != nil {
					return err
				}
			case errors.Is(lookup, gorm.ErrRecordNotFound):
				it.ID = 0
				it.CartID = target.ID
				it.CreatedAt = time.Time{}
				it.UpdatedAt = time.Time{}
				if err := tx.Create(&it).Error; err != nil {
					return err
				}
			default:
				return lookup
			}
		}
		return nil
	})
	if errors.Is(err, errMergeLost) {
		return s.memberCartOrEmpty(ctx, memberID, token)
	}
	if err != nil {
		return nil, err
	}
	return s.cartView(ctx, target)
}

// openMemberCart 取会员最近一张 open 车；没有返回 gorm.ErrRecordNotFound。
func (s *Service) openMemberCart(ctx context.Context, memberID idgen.ID) (*Cart, error) {
	var c Cart
	err := s.db.WithContext(ctx).
		Where("member_id = ? AND status = ?", int64(memberID), CartOpen).
		Order("id DESC").Take(&c).Error
	if err != nil {
		return nil, err
	}
	return &c, nil
}

// memberCartOrEmpty 在没有游客车可合并时返回会员车；会员也没有车就返回空车，
// anonToken 原样带回，客户端可以继续用这个 token 加购。
func (s *Service) memberCartOrEmpty(ctx context.Context, memberID idgen.ID, token string) (*CartView, error) {
	c, err := s.openMemberCart(ctx, memberID)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return &CartView{AnonToken: token, Items: []CartItemView{}}, nil
	}
	if err != nil {
		return nil, err
	}
	return s.cartView(ctx, c)
}
