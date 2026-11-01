package fulfillment

import (
	"context"
	"errors"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/database"
	"nextMall--git/core/response"
	"nextMall--git/internal/pkg/carrier"
	"nextMall--git/pkg/idgen"
)

// ShipmentEvent 是一条归一化物流轨迹；provider 原始报文保留在 raw，便于排障。
type ShipmentEvent struct {
	database.TenantModel
	ShipmentID  idgen.ID  `gorm:"column:shipment_id"`
	Carrier     string    `gorm:"column:carrier"`
	TrackingNo  string    `gorm:"column:tracking_no"`
	EventKey    string    `gorm:"column:event_key"`
	Status      string    `gorm:"column:status"`
	Description string    `gorm:"column:description"`
	Location    string    `gorm:"column:location"`
	OccurredAt  time.Time `gorm:"column:occurred_at"`
	Raw         string    `gorm:"column:raw"`
}

func (ShipmentEvent) TableName() string { return "biz_shipment_event" }

// ShipmentEventView 是轨迹接口表示。
type ShipmentEventView struct {
	ID          idgen.ID  `json:"id"`
	ShipmentID  idgen.ID  `json:"shipmentId"`
	Carrier     string    `json:"carrier"`
	TrackingNo  string    `json:"trackingNo"`
	Status      string    `json:"status"`
	Description string    `json:"description"`
	Location    string    `json:"location"`
	OccurredAt  time.Time `json:"occurredAt"`
}

func shipmentEventView(row *ShipmentEvent) ShipmentEventView {
	return ShipmentEventView{
		ID: row.ID, ShipmentID: row.ShipmentID, Carrier: row.Carrier, TrackingNo: row.TrackingNo,
		Status: row.Status, Description: row.Description, Location: row.Location, OccurredAt: row.OccurredAt,
	}
}

// TrackShipment 调用配置的轨迹服务并落库；同一 (shipment, event_key) 重复同步不产生重复行。
func (s *Service) TrackShipment(ctx context.Context, id idgen.ID) ([]ShipmentEventView, error) {
	var shipment Shipment
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&shipment).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("fulfillment.shipment_not_found")
		}
		return nil, err
	}
	tracker := carrier.FromEnv()
	if tracker == nil {
		return nil, response.Unavailable("fulfillment.tracker_not_configured")
	}
	events, err := tracker.Track(ctx, shipment.Carrier, shipment.TrackingNo)
	if err != nil {
		return nil, response.Unavailable("fulfillment.tracking_failed")
	}
	rows := make([]ShipmentEvent, 0, len(events))
	for _, event := range events {
		raw := event.Raw
		if len(raw) > 60000 {
			raw = raw[:60000]
		}
		row := ShipmentEvent{
			ShipmentID: shipment.ID, Carrier: shipment.Carrier, TrackingNo: shipment.TrackingNo,
			EventKey: event.Key, Status: cut(event.Status, 32), Description: cut(event.Description, 255),
			Location: cut(event.Location, 120), OccurredAt: event.OccurredAt, Raw: raw,
		}
		row.TenantID = shipment.TenantID
		rows = append(rows, row)
	}
	if len(rows) > 0 {
		if err := s.db.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&rows).Error; err != nil {
			return nil, err
		}
	}
	return s.ShipmentEvents(ctx, id)
}

// ShipmentEvents 读取本租户某发货单的轨迹（最新在前）。
func (s *Service) ShipmentEvents(ctx context.Context, id idgen.ID) ([]ShipmentEventView, error) {
	var shipment Shipment
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&shipment).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("fulfillment.shipment_not_found")
		}
		return nil, err
	}
	var rows []ShipmentEvent
	if err := s.db.WithContext(ctx).Where("shipment_id = ?", int64(id)).
		Order("occurred_at DESC, id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]ShipmentEventView, len(rows))
	for i := range rows {
		out[i] = shipmentEventView(&rows[i])
	}
	return out, nil
}

func cut(value string, max int) string {
	if len(value) <= max {
		return value
	}
	return value[:max]
}

// Track POST /shipments/:id/track —— 同步承运商轨迹。
func (h *Handler) Track(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	events, err := h.svc.TrackShipment(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, events)
}

// Tracking GET /shipments/:id/tracking —— 读取已落库轨迹。
func (h *Handler) Tracking(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	events, err := h.svc.ShipmentEvents(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, events)
}
