package fulfillment

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// 发货单状态：created -> in_transit -> delivered，delivered 是终态。
const (
	ShipmentCreated   = "created"
	ShipmentInTransit = "in_transit"
	ShipmentDelivered = "delivered"
)

// 运费模板状态。
const (
	TemplateActive   = "active"
	TemplateDisabled = "disabled"
)

// ShipTemplate 是租户级运费模板：基础运费 + 每公斤续费 + 满额包邮门槛（金额单位均为分）。
type ShipTemplate struct {
	database.TenantModel
	Name          string `gorm:"column:name"`
	Country       string `gorm:"column:country"`
	BaseMinor     int64  `gorm:"column:base_minor"`
	PerKgMinor    int64  `gorm:"column:per_kg_minor"`
	FreeOverMinor int64  `gorm:"column:free_over_minor"`
	Status        string `gorm:"column:status"`
}

func (ShipTemplate) TableName() string { return "biz_ship_template" }

// Shipment 是租户级发货单：一张订单最多一条，由唯一索引 uk_biz_shipment_order (tenant_id, order_id) 兜底。
type Shipment struct {
	database.TenantModel
	OrderID     idgen.ID   `gorm:"column:order_id"`
	Carrier     string     `gorm:"column:carrier"`
	TrackingNo  string     `gorm:"column:tracking_no"`
	Status      string     `gorm:"column:status"`
	ShippedAt   *time.Time `gorm:"column:shipped_at"`
	DeliveredAt *time.Time `gorm:"column:delivered_at"`
}

func (Shipment) TableName() string { return "biz_shipment" }
