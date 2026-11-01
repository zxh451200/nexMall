package trade

import (
	"context"
	"errors"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/member"
	"nextMall--git/pkg/idgen"
)

// MemberOrders 返回登录会员的父单列表；小程序“我的订单”不依赖邮箱查询。
func (s *Service) MemberOrders(ctx context.Context, memberID idgen.ID, page, size int) ([]MemberOrderGroupView, int64, error) {
	if memberID == 0 {
		return nil, 0, response.Unauthorized("member.unauthorized")
	}
	skip := tenant.Skip(ctx)
	q := s.db.WithContext(skip).Model(&Group{}).Where("member_id = ?", int64(memberID))
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var groups []Group
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&groups).Error; err != nil {
		return nil, 0, err
	}
	out, err := s.memberGroupViews(ctx, groups, false)
	if err != nil {
		return nil, 0, err
	}
	return out, total, nil
}

// MemberOrderGroup 返回会员自己的一个父单详情（含子单、行、地址与退款）。
func (s *Service) MemberOrderGroup(ctx context.Context, memberID, groupID idgen.ID) (*MemberOrderGroupView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	var g Group
	err := s.db.WithContext(tenant.Skip(ctx)).
		Where("id = ? AND member_id = ?", int64(groupID), int64(memberID)).Take(&g).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.NotFound("trade.order_not_found")
	}
	if err != nil {
		return nil, err
	}
	views, err := s.memberGroupViews(ctx, []Group{g}, true)
	if err != nil {
		return nil, err
	}
	return &views[0], nil
}

// memberGroupViews 批量装配父单视图，避免按单 N+1 查询。
func (s *Service) memberGroupViews(ctx context.Context, groups []Group, detail bool) ([]MemberOrderGroupView, error) {
	out := make([]MemberOrderGroupView, 0, len(groups))
	if len(groups) == 0 {
		return out, nil
	}
	skip := tenant.Skip(ctx)
	groupIDs := make([]idgen.ID, 0, len(groups))
	for i := range groups {
		groupIDs = append(groupIDs, groups[i].ID)
	}
	var orders []Order
	if err := s.db.WithContext(skip).Where("group_id IN ?", groupIDs).Order("id").Find(&orders).Error; err != nil {
		return nil, err
	}
	var items []OrderItem
	if err := s.db.WithContext(skip).Where("group_id IN ?", groupIDs).Order("id").Find(&items).Error; err != nil {
		return nil, err
	}
	itemsByOrder := make(map[idgen.ID][]OrderItem, len(orders))
	for _, it := range items {
		itemsByOrder[it.OrderID] = append(itemsByOrder[it.OrderID], it)
	}
	ordersByGroup := make(map[idgen.ID][]Order, len(groups))
	for _, o := range orders {
		ordersByGroup[o.GroupID] = append(ordersByGroup[o.GroupID], o)
	}
	codes, err := s.couponCodesByGroup(ctx, groupIDs)
	if err != nil {
		return nil, err
	}
	var addrByOrder map[idgen.ID]AddressView
	var refundsByOrder map[idgen.ID][]Refund
	if detail {
		orderIDs := make([]idgen.ID, 0, len(orders))
		for i := range orders {
			orderIDs = append(orderIDs, orders[i].ID)
		}
		var addrs []OrderAddress
		if err := s.db.WithContext(skip).Where("order_id IN ?", orderIDs).Find(&addrs).Error; err != nil {
			return nil, err
		}
		addrByOrder = make(map[idgen.ID]AddressView, len(addrs))
		for i := range addrs {
			addrByOrder[addrs[i].OrderID] = *addrs[i].view()
		}
		var refunds []Refund
		if err := s.db.WithContext(skip).Where("order_id IN ?", orderIDs).Order("id").Find(&refunds).Error; err != nil {
			return nil, err
		}
		refundsByOrder = make(map[idgen.ID][]Refund, len(orders))
		for i := range refunds {
			refundsByOrder[refunds[i].OrderID] = append(refundsByOrder[refunds[i].OrderID], refunds[i])
		}
	}

	for i := range groups {
		g := groups[i]
		v := MemberOrderGroupView{
			ID: g.ID, GroupNo: g.GroupNo, Status: g.Status, PayStatus: g.PayStatus,
			TotalMinor: g.TotalMinor, DiscountMinor: g.DiscountMinor,
			TierDiscountMinor: g.TierDiscountMinor, TaxMinor: g.TaxMinor,
			Currency: g.Currency, CurrencyExpert: g.CurrencyExpert, CreatedAt: g.CreatedAt,
			Orders: []OrderView{},
		}
		for _, o := range ordersByGroup[g.ID] {
			ov := orderView(&o, itemsByOrder[o.ID])
			ov.CouponCode = codes[g.ID]
			if detail {
				if addr, ok := addrByOrder[o.ID]; ok {
					ov.Address = &addr
				}
				for _, r := range refundsByOrder[o.ID] {
					rv := r
					ov.Refunds = append(ov.Refunds, refundView(&rv))
				}
			}
			v.Orders = append(v.Orders, ov)
		}
		out = append(out, v)
	}
	return out, nil
}

// MemberOrders GET /mall/member/orders（RequireMember）
func (h *Handler) MemberOrders(c *gin.Context) {
	page, size := response.ParsePage(c)
	v, total, err := h.svc.MemberOrders(c.Request.Context(), member.MemberID(c), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, v, total, page, size)
}

// MemberOrder GET /mall/member/orders/:id（RequireMember）——id 是父单 ID。
func (h *Handler) MemberOrder(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.MemberOrderGroup(c.Request.Context(), member.MemberID(c), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
