package fulfillment

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// TemplateView 是运费模板对外结构；金额均为分。
type TemplateView struct {
	ID            idgen.ID  `json:"id"`
	Name          string    `json:"name"`
	Country       string    `json:"country"`
	BaseMinor     int64     `json:"baseMinor"`
	PerKgMinor    int64     `json:"perKgMinor"`
	FreeOverMinor int64     `json:"freeOverMinor"`
	Status        string    `json:"status"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

// TemplateForm 是新建 / 修改运费模板的请求体；status 省略时默认 active。
type TemplateForm struct {
	Name          string `json:"name" binding:"max=100"`
	Country       string `json:"country" binding:"max=2"`
	BaseMinor     int64  `json:"baseMinor"`
	PerKgMinor    int64  `json:"perKgMinor"`
	FreeOverMinor int64  `json:"freeOverMinor"`
	Status        string `json:"status" binding:"max=16"`
}

// ShipForm 是发货请求体：承运商 + 运单号。
type ShipForm struct {
	Carrier    string `json:"carrier" binding:"max=64"`
	TrackingNo string `json:"trackingNo" binding:"max=64"`
}

// ShipmentStatusForm 是发货单状态变更请求体：只接受 in_transit / delivered。
type ShipmentStatusForm struct {
	Status string `json:"status" binding:"max=16"`
}

// ShipmentView 是发货单对外结构。shippedAt / deliveredAt 未发生时为 null。
type ShipmentView struct {
	ID          idgen.ID   `json:"id"`
	OrderID     idgen.ID   `json:"orderId"`
	Carrier     string     `json:"carrier"`
	TrackingNo  string     `json:"trackingNo"`
	Status      string     `json:"status"`
	ShippedAt   *time.Time `json:"shippedAt"`
	DeliveredAt *time.Time `json:"deliveredAt"`
	CreatedAt   time.Time  `json:"createdAt"`
}
