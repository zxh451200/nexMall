package trade

import (
	"context"

	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

// PurchasedOrderForProduct 返回会员最近一笔包含该商品的有效订单（paid/shipped/completed）。
// 评价模块用它做「已验证购买」校验；没有符合条件的订单返回 0，不报错。
func (s *Service) PurchasedOrderForProduct(ctx context.Context, memberID, shopTID, productID idgen.ID) (idgen.ID, error) {
	if memberID == 0 || shopTID == 0 || productID == 0 {
		return 0, nil
	}
	var row struct {
		ID idgen.ID `gorm:"column:id"`
	}
	err := s.db.WithContext(tenant.Skip(ctx)).Raw(`
SELECT o.id FROM biz_trade_order o
JOIN biz_trade_group g ON g.id = o.group_id
JOIN biz_trade_order_item oi ON oi.trade_order_id = o.id
WHERE g.member_id = ? AND o.tenant_id = ? AND oi.product_id = ?
  AND o.status IN (?, ?, ?) AND o.refunded_minor < o.total_minor
ORDER BY o.id DESC LIMIT 1`,
		int64(memberID), int64(shopTID), int64(productID), OrderPaid, OrderShipped, OrderDone,
	).Scan(&row).Error
	if err != nil {
		return 0, err
	}
	return row.ID, nil
}
