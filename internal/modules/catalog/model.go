package catalog

import (
	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

const (
	StatusActive   = "active"
	StatusDraft    = "draft"
	StatusArchived = "archived"
)

// Category 是平台级类目树（租户不能私自增加类目）。
type Category struct {
	database.PlatformModel
	ParentID idgen.ID `gorm:"column:parent_id"`
	Name     string   `gorm:"column:name"`
	Sort     int      `gorm:"column:sort"`
	Status   string   `gorm:"column:status"`
}

func (Category) TableName() string { return "biz_category" }

// Product 是租户级商品（SPU）。嵌入 TenantModel：查询/写入自动带 tenant_id。
// shop_tid 与 tenant_id 相同，冗余一列是为了和店铺表直接 join 时不必做映射。
type Product struct {
	database.TenantModel
	ShopTID        idgen.ID `gorm:"column:shop_tid"`
	Title          string   `gorm:"column:title"`
	Status         string   `gorm:"column:status"`
	CategoryID     idgen.ID `gorm:"column:category_id"`
	Cover          string   `gorm:"column:cover"`
	BaseAmount     int64    `gorm:"column:base_amount"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
	Description    string   `gorm:"column:description"`
}

func (Product) TableName() string { return "biz_product" }

// SKU 是商品的销售单元。价格与币种放在 SKU 上，商品上的 base_amount 是最低价展示冗余。
type SKU struct {
	database.TenantModel
	ProductID      idgen.ID `gorm:"column:product_id"`
	SKUCode        string   `gorm:"column:sku_code"`
	Title          string   `gorm:"column:title"`
	BaseAmount     int64    `gorm:"column:base_amount"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
	WeightG        int      `gorm:"column:weight_g"`
	Status         string   `gorm:"column:status"`
}

func (SKU) TableName() string { return "biz_product_sku" }

// Inventory 是 SKU 的可用库存。扣减必须用条件更新（qty_on_hand - qty_locked - qty_reserved >= n），
// 本仓库没有分布式锁，条件更新是唯一可靠的防超卖手段。
type Inventory struct {
	database.TenantModel
	SKUID       idgen.ID `gorm:"column:sku_id"`
	WarehouseID idgen.ID `gorm:"column:warehouse_id"`
	QtyOnHand   int64    `gorm:"column:qty_on_hand"`
	QtyLocked   int64    `gorm:"column:qty_locked"`
	QtyReserved int64    `gorm:"column:qty_reserved"`
}

func (Inventory) TableName() string { return "biz_inventory" }
