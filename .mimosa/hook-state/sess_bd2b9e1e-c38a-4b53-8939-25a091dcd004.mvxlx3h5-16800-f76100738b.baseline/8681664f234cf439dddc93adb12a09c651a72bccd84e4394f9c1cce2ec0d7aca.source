package pricing

import (
	"context"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Service 是市场与定价规则业务层。P0 只有单市场；派生价在 P1 接入。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// List 列出全部市场。
func (s *Service) List(ctx context.Context) ([]MarketView, error) {
	var rows []Market
	if err := s.db.WithContext(ctx).Order("id").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]MarketView, len(rows))
	for i := range rows {
		out[i] = marketView(&rows[i])
	}
	return out, nil
}

// Get 按编码取市场。
func (s *Service) Get(ctx context.Context, code string) (*MarketView, error) {
	var m Market
	if err := s.db.WithContext(ctx).Where("code = ?", code).Take(&m).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("pricing.market_not_found")
		}
		return nil, err
	}
	v := marketView(&m)
	return &v, nil
}

// defaultMarkets 是首装默认市场：US 不含税展示、EU / SA 含税展示。
var defaultMarkets = []Market{
	{
		Code: "US", Name: "United States", BaseCurrency: "USD",
		PriceDisplay: DisplayTaxExclusive, MarkupBp: 0, RoundingStep: 0,
		Timezone: "America/New_York", Status: "active",
	},
	{
		Code: "EU", Name: "European Union", BaseCurrency: "EUR",
		PriceDisplay: DisplayTaxInclusive, MarkupBp: 150, RoundingStep: 0,
		Timezone: "Europe/Berlin", Status: "active",
	},
	{
		Code: "SA", Name: "Saudi Arabia", BaseCurrency: "SAR",
		PriceDisplay: DisplayTaxInclusive, MarkupBp: 200, RoundingStep: 5,
		Timezone: "Asia/Riyadh", Status: "active",
	},
	{
		Code: "CN", Name: "China", BaseCurrency: "CNY",
		PriceDisplay: DisplayTaxInclusive, MarkupBp: 0, RoundingStep: 1,
		Timezone: "Asia/Shanghai", Status: "active",
	},
}

// defaultTaxes 是首装默认税费规则（按国家 + 税种幂等）。
// US 的 sales 税率必须保持 0：端到端断言「US 市场下单总额 = 3998（不含税）」依赖这一点，
// 要开征美国销售税请让运营在后台新增辖区，不要改这里的种子。
var defaultTaxes = []struct {
	Country string
	Scheme  string
	RateBp  int64
}{
	{Country: "US", Scheme: "sales", RateBp: 0},
	{Country: "DE", Scheme: "vat", RateBp: 1900},
	{Country: "SA", Scheme: "vat", RateBp: 1500},
	{Country: "CN", Scheme: "vat", RateBp: 1300},
}

// SeedDefaults 幂等写入默认市场与税费辖区：按 code（税费按国家 + 税种）查到记录就跳过，
// 不覆盖运营改过的配置。
func (s *Service) SeedDefaults(ctx context.Context) error {
	for i := range defaultMarkets {
		m := defaultMarkets[i]
		var n int64
		if err := s.db.WithContext(ctx).Model(&Market{}).Where("code = ?", m.Code).Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			continue
		}
		if err := s.db.WithContext(ctx).Create(&m).Error; err != nil {
			return err
		}
	}
	if err := s.seedFxDefaults(ctx); err != nil {
		return err
	}
	return s.seedTaxDefaults(ctx)
}

// seedFxDefaults 给跨币种市场种一条占位汇率，保证报价可用。
// 真实汇率由 P3 的汇率源任务覆盖（source='seed' 的行会被新来源替代）。
func (s *Service) seedFxDefaults(ctx context.Context) error {
	if !s.db.Migrator().HasTable("biz_fx_rate") {
		return nil
	}
	rates := []struct{ market, pair, rate string }{
		{"US", "CNY/USD", "0.1379"}, // US 是默认市场：非 USD 商品（如 CNY）缺这条会 400，USD 商品同币种不走汇率
		{"EU", "USD/EUR", "0.9200"},
		{"SA", "USD/SAR", "3.7500"},
		{"CN", "USD/CNY", "7.2500"},
	}
	now := time.Now().UTC()
	for _, r := range rates {
		var n int64
		if err := s.db.WithContext(ctx).Table("biz_fx_rate").Where("market_code = ?", r.market).Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			continue
		}
		id, err := idgen.Next()
		if err != nil {
			return err
		}
		if err := s.db.WithContext(ctx).Exec(
			`INSERT INTO biz_fx_rate (id, market_code, pair, rate, source, effective_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			int64(id), r.market, r.pair, r.rate, "seed", now, now, now,
		).Error; err != nil {
			return err
		}
	}
	return nil
}

// seedTaxDefaults 种税费辖区。008 迁移尚未执行（例如 setup 阶段早于建表）时直接跳过：
// 税表不是启动的硬依赖，缺表不应 panic 或中断启动。
func (s *Service) seedTaxDefaults(ctx context.Context) error {
	if !s.db.Migrator().HasTable(&TaxJurisdiction{}) {
		return nil
	}
	// effective_from 用当天 UTC 零点，避免同一天多次启动种出不同生效时间的重复行。
	from := time.Now().UTC().Truncate(24 * time.Hour)
	for _, t := range defaultTaxes {
		var n int64
		if err := s.db.WithContext(ctx).Model(&TaxJurisdiction{}).
			Where("country = ? AND region = ? AND scheme = ?", t.Country, "", t.Scheme).
			Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			continue
		}
		row := &TaxJurisdiction{
			Country: t.Country, Region: "", Scheme: t.Scheme, RateBp: t.RateBp,
			ThresholdMinor: 0, RegNo: "", EffectiveFrom: from,
		}
		if err := s.db.WithContext(ctx).Create(row).Error; err != nil {
			return err
		}
	}
	return nil
}
