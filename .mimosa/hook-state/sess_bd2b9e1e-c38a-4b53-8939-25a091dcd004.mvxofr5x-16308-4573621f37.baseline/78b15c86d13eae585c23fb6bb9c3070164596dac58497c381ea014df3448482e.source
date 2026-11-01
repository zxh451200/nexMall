package catalog

import (
	"encoding/json"
	"time"

	"nextMall--git/pkg/idgen"
)

// SKUView 是 SKU 的接口表示，Available 是实时可售数（现存量 - 锁定 - 预留）。
type SKUView struct {
	ID             idgen.ID `json:"id"`
	ProductID      idgen.ID `json:"productId"`
	SKUCode        string   `json:"skuCode"`
	Title          string   `json:"title"`
	BaseAmount     int64    `json:"baseAmount"`
	Currency       string   `json:"currency"`
	CurrencyExpert int      `json:"currencyExpert"`
	WeightG        int      `json:"weightG"`
	Status         string   `json:"status"`
	Available      int64    `json:"available"`
}

// ProductView 是商品的接口表示（列表页不填 SKUs）。
type ProductView struct {
	ID             idgen.ID        `json:"id"`
	ShopTid        idgen.ID        `json:"shopTid"`
	Title          string          `json:"title"`
	Status         string          `json:"status"`
	CategoryID     idgen.ID        `json:"categoryId"`
	Cover          json.RawMessage `json:"cover"`
	BaseAmount     int64           `json:"baseAmount"`
	Currency       string          `json:"currency"`
	CurrencyExpert int             `json:"currencyExpert"`
	Description    string          `json:"description"`
	SKUs           []SKUView       `json:"skus,omitempty"`
	CreatedAt      time.Time       `json:"createdAt"`
	UpdatedAt      time.Time       `json:"updatedAt"`
}

// SKUForm 是新增 / 修改 SKU 的请求体。Qty 为 0 表示不动库存。
type SKUForm struct {
	ID         string `json:"id"`
	SKUCode    string `json:"skuCode" binding:"required,max=64"`
	Title      string `json:"title" binding:"max=255"`
	BaseAmount int64  `json:"baseAmount" binding:"gte=0"`
	Currency   string `json:"currency" binding:"required,len=3"`
	WeightG    int    `json:"weightG" binding:"gte=0"`
	Qty        int64  `json:"qty" binding:"gte=0"`
}

// ProductForm 是新增 / 修改商品的请求体。SKUs 为空时按 BaseAmount/Currency 自动建一个默认 SKU，
// 让 P0 的商家后台不必先做规格编辑器。
type ProductForm struct {
	Title       string          `json:"title" binding:"required,max=255"`
	Status      string          `json:"status" binding:"omitempty,oneof=draft active archived"`
	CategoryID  string          `json:"categoryId"`
	Cover       json.RawMessage `json:"cover"`
	BaseAmount  int64           `json:"baseAmount" binding:"gte=0"`
	Currency    string          `json:"currency" binding:"max=3"`
	Qty         int64           `json:"qty" binding:"gte=0"` // 仅在 skus 为空时生效：默认 SKU 的初始库存
	Description string          `json:"description"`
	SKUs        []SKUForm       `json:"skus" binding:"omitempty,dive"`
}
