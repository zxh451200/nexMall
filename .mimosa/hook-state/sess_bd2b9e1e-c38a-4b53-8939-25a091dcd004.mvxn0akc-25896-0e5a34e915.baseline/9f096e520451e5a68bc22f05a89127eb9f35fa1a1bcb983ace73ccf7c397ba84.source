package fulfillment

import (
	"context"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
)

// MemberShipmentView 是会员订单详情里的发货单 + 已落库轨迹。
type MemberShipmentView struct {
	ShipmentView
	Events []ShipmentEventView `json:"events"`
}

// MemberOrderShipments 返回会员自己某个父单下所有子单的发货单与轨迹。
// 物流只按会员归属读取，不依赖下单邮箱（微信占位邮箱也能看到）。
func (s *Service) MemberOrderShipments(ctx context.Context, memberID, groupID idgen.ID) ([]MemberShipmentView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	skip := tenant.Skip(ctx)
	var g trade.Group
	if err := s.db.WithContext(skip).Where("id = ? AND member_id = ?", int64(groupID), int64(memberID)).Take(&g).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	var orders []trade.Order
	if err := s.db.WithContext(skip).Where("group_id = ?", int64(groupID)).Order("id").Find(&orders).Error; err != nil {
		return nil, err
	}
	orderIDs := make([]idgen.ID, 0, len(orders))
	for i := range orders {
		orderIDs = append(orderIDs, orders[i].ID)
	}
	out := make([]MemberShipmentView, 0)
	if len(orderIDs) == 0 {
		return out, nil
	}
	var shipments []Shipment
	if err := s.db.WithContext(skip).Where("order_id IN ?", orderIDs).Order("id").Find(&shipments).Error; err != nil {
		return nil, err
	}
	if len(shipments) == 0 {
		return out, nil
	}
	shipmentIDs := make([]idgen.ID, 0, len(shipments))
	for i := range shipments {
		shipmentIDs = append(shipmentIDs, shipments[i].ID)
	}
	var events []ShipmentEvent
	if err := s.db.WithContext(skip).Where("shipment_id IN ?", shipmentIDs).
		Order("occurred_at DESC, id DESC").Find(&events).Error; err != nil {
		return nil, err
	}
	byShipment := map[idgen.ID][]ShipmentEventView{}
	for i := range events {
		byShipment[events[i].ShipmentID] = append(byShipment[events[i].ShipmentID], shipmentEventView(&events[i]))
	}
	for i := range shipments {
		view := MemberShipmentView{ShipmentView: shipmentView(&shipments[i]), Events: byShipment[shipments[i].ID]}
		if view.Events == nil {
			view.Events = []ShipmentEventView{}
		}
		out = append(out, view)
	}
	return out, nil
}

// MemberOrderShipments GET /mall/member/orders/:id/shipments（RequireMember）
func (h *Handler) MemberOrderShipments(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.MemberOrderShipments(c.Request.Context(), member.MemberID(c), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
