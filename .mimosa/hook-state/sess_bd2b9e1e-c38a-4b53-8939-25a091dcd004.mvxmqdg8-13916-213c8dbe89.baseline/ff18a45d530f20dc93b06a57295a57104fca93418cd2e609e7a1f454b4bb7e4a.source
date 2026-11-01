package pricing

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// PriceDisplay 决定列表与详情页显示含税价还是不含税价（欧盟必须含税）。
const (
	DisplayTaxInclusive = "tax_inclusive"
	DisplayTaxExclusive = "tax_exclusive"
)

// Market 是市场（平台级）：币种、定价规则、时区与价格显示方式。
// 商家只维护基准价，展示价由本表的规则派生。
type Market struct {
	database.PlatformModel
	Code         string `gorm:"column:code"`
	Name         string `gorm:"column:name"`
	BaseCurrency string `gorm:"column:base_currency"`
	PriceDisplay string `gorm:"column:price_display"`
	MarkupBp     int64  `gorm:"column:markup_bp"`
	RoundingStep int64  `gorm:"column:rounding_step"`
	Timezone     string `gorm:"column:timezone"`
	Status       string `gorm:"column:status"`
}

func (Market) TableName() string { return "biz_market" }

// TaxJurisdiction 是一个国家 / 地区的税制：Scheme 取 vat / gst / sales / duty，
// RateBp 为基点，EffectiveTo 为空表示长期有效。平台级表，按国家 + 生效时间取规则。
type TaxJurisdiction struct {
	database.PlatformModel
	Country        string     `gorm:"column:country"`
	Region         string     `gorm:"column:region"`
	Scheme         string     `gorm:"column:scheme"`
	RateBp         int64      `gorm:"column:rate_bp"`
	ThresholdMinor int64      `gorm:"column:threshold_minor"`
	RegNo          string     `gorm:"column:reg_no"`
	EffectiveFrom  time.Time  `gorm:"column:effective_from"`
	EffectiveTo    *time.Time `gorm:"column:effective_to"`
}

func (TaxJurisdiction) TableName() string { return "biz_tax_jurisdiction" }

// FlashSale 是租户级秒杀：某个 SKU 在时间窗内按秒杀价出售，可用 quota 限制总量（0=不限）。
// 秒杀只改变展示/成交价，不改变库存：库存仍由 catalog 的锁定与扣减保证。
type FlashSale struct {
	database.TenantModel
	SKUID          idgen.ID  `gorm:"column:sku_id"`
	Title          string    `gorm:"column:title"`
	PriceMinor     int64     `gorm:"column:price_minor"`
	Currency       string    `gorm:"column:currency"`
	CurrencyExpert int       `gorm:"column:currency_expert"`
	StartAt        time.Time `gorm:"column:start_at"`
	EndAt          time.Time `gorm:"column:end_at"`
	Quota          int64     `gorm:"column:quota"`
	SoldQty        int64     `gorm:"column:sold_qty"`
	PerOrderLimit  int       `gorm:"column:per_order_limit"`
	Status         string    `gorm:"column:status"`
}

func (FlashSale) TableName() string { return "biz_flash_sale" }
