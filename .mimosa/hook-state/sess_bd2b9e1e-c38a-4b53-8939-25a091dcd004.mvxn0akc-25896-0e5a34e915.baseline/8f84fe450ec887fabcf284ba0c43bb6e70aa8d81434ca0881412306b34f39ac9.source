package fulfillment

import (
	"context"
	"strings"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/trade"
)

// LookupShipments 供消费者按「子订单号 + 下单邮箱」查物流。
// 订单不存在与邮箱不匹配返回同一个 404，避免通过订单号枚举他人信息。
func (s *Service) LookupShipments(ctx context.Context, orderNo, email string) ([]ShipmentView, error) {
	orderNo = strings.TrimSpace(orderNo)
	email = strings.ToLower(strings.TrimSpace(email))
	if orderNo == "" || email == "" {
		return nil, response.BadRequest("error.bad_request")
	}
	ts := trade.NewService(s.db)
	o, err := ts.OrderByNo(ctx, orderNo)
	if err != nil {
		return nil, response.NotFound("fulfillment.shipment_not_found")
	}
	owner, err := ts.BuyerEmailOf(ctx, o.ID)
	if err != nil || !strings.EqualFold(strings.TrimSpace(owner), email) {
		return nil, response.NotFound("fulfillment.shipment_not_found")
	}
	var rows []Shipment
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("order_id = ?", int64(o.ID)).Order("id").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]ShipmentView, len(rows))
	for i := range rows {
		out[i] = shipmentView(&rows[i])
	}
	return out, nil
}

// Lookup GET /mall/shipments/lookup?orderNo=&email=
func (h *Handler) Lookup(c *gin.Context) {
	v, err := h.svc.LookupShipments(c.Request.Context(), c.Query("orderNo"), c.Query("email"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
