package member

import (
	"context"
	"strconv"

	"nextMall--git/core/database"
	"nextMall--git/core/response"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/pkg/idgen"
)

// 会员收藏（心愿单）：member + product 唯一；商品卡片实时从 catalog 读取，
// 不存快照——商品改价/下架时收藏列表永远与前台一致。

// MemberFavorite 是一条收藏记录。
type MemberFavorite struct {
	database.PlatformModel
	MemberID  idgen.ID `gorm:"column:member_id"`
	ProductID idgen.ID `gorm:"column:product_id"`
}

func (MemberFavorite) TableName() string { return "biz_member_favorite" }

// ListFavorites 返回收藏的商品卡片（按收藏时间倒序；已下架/删除的商品自动跳过）。
func (s *Service) ListFavorites(ctx context.Context, memberID idgen.ID) ([]catalog.PublicProduct, error) {
	var rows []MemberFavorite
	if err := s.db.WithContext(ctx).Where("member_id = ?", int64(memberID)).
		Order("id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	ids := make([]idgen.ID, 0, len(rows))
	for _, r := range rows {
		ids = append(ids, r.ProductID)
	}
	return catalog.NewService(s.db).CardsByProductIDs(ctx, ids)
}

// FavoriteIDs 返回收藏的商品 ID 集合（前台心形按钮的选中态用，轻量查询）。
func (s *Service) FavoriteIDs(ctx context.Context, memberID idgen.ID) ([]string, error) {
	var raw []int64
	if err := s.db.WithContext(ctx).Model(&MemberFavorite{}).
		Where("member_id = ?", int64(memberID)).Order("id DESC").
		Pluck("product_id", &raw).Error; err != nil {
		return nil, err
	}
	out := make([]string, 0, len(raw))
	for _, v := range raw {
		out = append(out, strconv.FormatInt(v, 10))
	}
	return out, nil
}

// AddFavorite 收藏商品；重复收藏幂等返回成功。商品必须存在且在售。
func (s *Service) AddFavorite(ctx context.Context, memberID idgen.ID, productID idgen.ID) error {
	if productID == 0 {
		return response.BadRequest("error.bad_request")
	}
	cards, err := catalog.NewService(s.db).CardsByProductIDs(ctx, []idgen.ID{productID})
	if err != nil {
		return err
	}
	if len(cards) == 0 {
		return response.NotFound("catalog.product_not_found")
	}
	var n int64
	if err := s.db.WithContext(ctx).Model(&MemberFavorite{}).
		Where("member_id = ? AND product_id = ?", int64(memberID), int64(productID)).
		Count(&n).Error; err != nil {
		return err
	}
	if n > 0 {
		return nil // 幂等
	}
	fav := MemberFavorite{MemberID: memberID, ProductID: productID}
	if err := s.db.WithContext(ctx).Create(&fav).Error; err != nil {
		return err
	}
	return nil
}

// RemoveFavorite 取消收藏；不存在也算成功（幂等）。
func (s *Service) RemoveFavorite(ctx context.Context, memberID idgen.ID, productID idgen.ID) error {
	res := s.db.WithContext(ctx).
		Where("member_id = ? AND product_id = ?", int64(memberID), int64(productID)).
		Delete(&MemberFavorite{})
	return res.Error
}
