package pricing

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

const (
	// DefaultMarketCode 是没有显式指定市场时的默认市场。
	DefaultMarketCode = "US"
	// quoteMaxItems / quoteMaxQty 是公开报价接口的请求上限，防止一次打爆查询。
	quoteMaxItems = 50
	quoteMaxQty   = 99
)

// QuoteItem 是一行待报价商品：只认 SKU 与数量，价格由服务端按市场规则派生。
type QuoteItem struct {
	SKUID string `json:"skuId" binding:"required"`
	Qty   int64  `json:"qty" binding:"required,min=1,max=99"`
}

// QuoteInput 是报价请求。Market 缺省 US；Country 缺省取市场编码（US 即 US）。
type QuoteInput struct {
	Market  string      `json:"market" binding:"max=16"`
	Country string      `json:"country" binding:"max=2"`
	Items   []QuoteItem `json:"items" binding:"required,min=1,max=50,dive"`
}

// QuoteLine 是一行报价结果：单价与行金额都已按市场规则派生，税额为含税 / 不含税口径下的税额。
// FlashSaleID 非零表示该行命中了秒杀价，下单时会占用秒杀配额。
type QuoteLine struct {
	SKUID              idgen.ID `json:"skuId"`
	Qty                int64    `json:"qty"`
	UnitMinor          int64    `json:"unitMinor"`
	LineMinor          int64    `json:"lineMinor"`
	TaxMinor           int64    `json:"taxMinor"`
	TaxScheme          string   `json:"taxScheme"`
	FlashSaleID        idgen.ID `json:"flashSaleId,omitempty"`
	FlashPerOrderLimit int      `json:"-"`
}

// Quote 是一次报价：SubtotalMinor 为各行金额之和，TotalMinor = SubtotalMinor + TaxMinor（本期口径）。
type Quote struct {
	Currency       string      `json:"currency"`
	CurrencyExpert int         `json:"currencyExpert"`
	PriceDisplay   string      `json:"priceDisplay"`
	SubtotalMinor  int64       `json:"subtotalMinor"`
	TaxMinor       int64       `json:"taxMinor"`
	TotalMinor     int64       `json:"totalMinor"`
	Lines          []QuoteLine `json:"lines"`
	FxRate         string      `json:"fxRate"`
}

// quoteBase 是报价的中间态：SKU 的基准价（跨租户取到的卖价）与数量。
type quoteBase struct {
	skuID idgen.ID
	qty   int64
	base  money.Amount
}

// Quote 按市场规则给一组 SKU 报价：基准价 → 派生单价 → 按国家辖区计税 → 汇总。
// 跨租户取价由 catalog.Sellable 负责；市场 / SKU 不存在、币种不一致都返回明确错误。
func (s *Service) Quote(ctx context.Context, in QuoteInput) (*Quote, error) {
	marketCode := strings.ToUpper(strings.TrimSpace(in.Market))
	if marketCode == "" {
		marketCode = DefaultMarketCode
	}
	market, err := s.marketByCode(ctx, marketCode)
	if err != nil {
		return nil, err
	}
	if len(in.Items) < 1 || len(in.Items) > quoteMaxItems {
		return nil, response.BadRequest("pricing.items_out_of_range")
	}
	country := strings.ToUpper(strings.TrimSpace(in.Country))
	if country == "" {
		country = market.Code
	}

	fxRate, hasRate, err := s.latestFxRate(ctx, market.Code)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	rules, err := s.taxRules(ctx, country, market.PriceDisplay == DisplayTaxInclusive, now)
	if err != nil {
		return nil, err
	}

	cs := catalog.NewService(s.db)
	type parsedItem struct {
		skuID idgen.ID
		qty   int64
	}
	parsed := make([]parsedItem, 0, len(in.Items))
	skuIDs := make([]idgen.ID, 0, len(in.Items))
	for _, it := range in.Items {
		if it.Qty < 1 || it.Qty > quoteMaxQty {
			return nil, response.BadRequest("pricing.qty_out_of_range")
		}
		skuID, err := idgen.Parse(it.SKUID)
		if err != nil || skuID == 0 {
			return nil, response.BadRequest("error.bad_request").Wrap(err)
		}
		parsed = append(parsed, parsedItem{skuID: skuID, qty: it.Qty})
		skuIDs = append(skuIDs, skuID)
	}
	// 一次批量取价（固定 3 条查询），避免逐 SKU 的 N+1。
	sells, err := cs.SellableMany(ctx, skuIDs)
	if err != nil {
		return nil, err
	}
	// 秒杀也批量取：同一页多件商品只查一次活动表。
	tenantIDs := make([]idgen.ID, 0, len(sells))
	for _, sell := range sells {
		tenantIDs = append(tenantIDs, sell.TenantID)
	}
	flashSales, _ := s.activeFlashForMany(ctx, tenantIDs, skuIDs, now)

	bases := make([]quoteBase, 0, len(parsed))
	flash := map[idgen.ID]flashPrice{}
	for _, it := range parsed {
		sell := sells[it.skuID]
		if sell == nil {
			return nil, response.NotFound("catalog.sku_not_found")
		}
		base := money.Amount{Minor: sell.UnitAmount, Currency: sell.Currency}
		// 商家只维护基准价；跨币种市场必须按汇率换算，不能直接拒绝，也不能当 1:1。
		if base.Currency != market.BaseCurrency {
			if !hasRate {
				return nil, response.BadRequest("pricing.missing_fx_rate").
					WithMsg("pricing: no fx rate for market " + market.Code)
			}
			converted, err := convert(base, market.BaseCurrency, fxRate)
			if err != nil {
				return nil, response.BadRequest("pricing.invalid_fx_rate").Wrap(err)
			}
			base = converted
		}
		if sale := flashSales[sell.SKUID]; sale != nil {
			price := money.Amount{Minor: sale.PriceMinor, Currency: sale.Currency}
			if price.Currency != market.BaseCurrency {
				if !hasRate {
					return nil, response.BadRequest("pricing.missing_fx_rate").
						WithMsg("pricing: no fx rate for market " + market.Code)
				}
				price, err = convert(price, market.BaseCurrency, fxRate)
				if err != nil {
					return nil, response.BadRequest("pricing.invalid_fx_rate").Wrap(err)
				}
			}
			flash[sell.SKUID] = flashPrice{id: sale.ID, price: price, limit: sale.PerOrderLimit}
		}
		bases = append(bases, quoteBase{skuID: sell.SKUID, qty: it.qty, base: base})
	}
	// 币种换算已经在上面完成，纯函数层只负责加价、秒杀价与舍入。
	q, err := assembleQuoteWith(market, bases, rules, "1", flash)
	if err != nil {
		return nil, err
	}
	q.FxRate = fxRate
	return q, nil
}

// convert 把基准币金额换成市场币：先按汇率缩放，再按两个币种的 minor unit 位数调整。
// 实现下沉在 internal/pkg/money（catalog 列表页的市场价共用同一套公式）。
// MarketRate 是一个市场的换算参数（源币种 → 市场币种 + 汇率）。
// 由 MarketRateFor 解析一次，供列表类接口多行复用，避免逐行查市场与汇率。
type MarketRate struct {
	source string
	target string
	rate   string
	ok     bool
}

// MarketRateFor 解析市场换算参数。市场未知、缺汇率、源币种缺失或与市场币种相同时
// 返回不可用参数，调用方保持基准价——与报价接口在跨币种缺汇率时的兜底一致。
func (s *Service) MarketRateFor(ctx context.Context, sourceCurrency, marketCode string) MarketRate {
	source := strings.ToUpper(strings.TrimSpace(sourceCurrency))
	code := strings.ToUpper(strings.TrimSpace(marketCode))
	if source == "" || code == "" {
		return MarketRate{}
	}
	market, err := s.marketByCode(ctx, code)
	if err != nil || market == nil {
		return MarketRate{}
	}
	target := strings.ToUpper(strings.TrimSpace(market.BaseCurrency))
	if target == "" || target == source {
		return MarketRate{}
	}
	rate, hasRate, err := s.latestFxRate(ctx, market.Code)
	if err != nil || !hasRate {
		return MarketRate{}
	}
	return MarketRate{source: source, target: target, rate: strings.TrimSpace(rate), ok: true}
}

// Convert 换算一笔金额；参数不可用、币种不匹配或换算失败时原样返回。
// 只按汇率换算，不加价、不做展示舍入——与报价里对秒杀价的处理同一口径。
func (m MarketRate) Convert(a money.Amount) (money.Amount, bool) {
	if !m.ok || strings.ToUpper(strings.TrimSpace(a.Currency)) != m.source {
		return a, false
	}
	converted, err := convert(a, m.target, m.rate)
	if err != nil {
		return a, false
	}
	return converted, true
}

// convert(a money.Amount, currency, rate string) (money.Amount, error) 见下方。
func convert(a money.Amount, currency, rate string) (money.Amount, error) {
	return money.Convert(a, currency, rate)
}

func pow10(n int) int64 {
	out := int64(1)
	for i := 0; i < n; i++ {
		out *= 10
	}
	return out
}

// divRoundHalfEven 是整除的银行家舍入；只用于正数金额（价格不会是负数）。
func divRoundHalfEven(v, d int64) int64 {
	if d <= 0 || v == 0 {
		return v
	}
	neg := v < 0
	if neg {
		v = -v
	}
	q, r := v/d, v%d
	twice := r * 2
	if twice > d || (twice == d && q%2 != 0) {
		q++
	}
	if neg {
		return -q
	}
	return q
}

// assembleQuote 是报价的纯函数层：不碰数据库、不读时钟，便于覆盖金额不变式。
// 所有行必须与市场基准币种一致；单价由 Derive 一次算出，税额逐行交给 Compute。
func assembleQuote(market *Market, bases []quoteBase, rules []TaxRule, fxRate string) (*Quote, error) {
	return assembleQuoteWith(market, bases, rules, fxRate, nil)
}

// flashPrice 是已换算到市场币种的秒杀价（含来源 id，落单时占用配额）。
type flashPrice struct {
	id    idgen.ID
	price money.Amount
	limit int
}

func assembleQuoteWith(market *Market, bases []quoteBase, rules []TaxRule, fxRate string, flash map[idgen.ID]flashPrice) (*Quote, error) {
	if market == nil {
		return nil, fmt.Errorf("pricing: quote without market")
	}
	if len(bases) < 1 || len(bases) > quoteMaxItems {
		return nil, response.BadRequest("pricing.items_out_of_range")
	}
	currency := strings.ToUpper(strings.TrimSpace(market.BaseCurrency))
	if _, err := money.New(0, currency); err != nil {
		return nil, response.BadRequest("pricing.currency_invalid").Wrap(err)
	}
	rate := strings.TrimSpace(fxRate)
	if rate == "" {
		rate = "1"
	}
	if _, _, err := parseRate(rate); err != nil {
		return nil, response.BadRequest("pricing.invalid_fx_rate").Wrap(err)
	}

	out := &Quote{
		Currency:       currency,
		CurrencyExpert: money.Exponent(currency),
		PriceDisplay:   market.PriceDisplay,
		Lines:          make([]QuoteLine, 0, len(bases)),
		FxRate:         rate,
	}
	for _, b := range bases {
		if b.qty < 1 || b.qty > quoteMaxQty {
			return nil, response.BadRequest("pricing.qty_out_of_range")
		}
		if b.base.Currency != currency {
			return nil, response.BadRequest("pricing.currency_mismatch").
				WithMsg(fmt.Sprintf("pricing: sku currency %s, market %s", b.base.Currency, currency))
		}
		unit, err := Derive(b.base, rate, market.MarkupBp, market.RoundingStep, nil)
		if err != nil {
			return nil, response.BadRequest("pricing.derive_failed").Wrap(err)
		}
		var flashID idgen.ID
		flashLimit := 0
		if fp, ok := flash[b.skuID]; ok && fp.price.Currency == currency && fp.price.Minor < unit.Minor {
			unit = fp.price // 秒杀价只能更低；高于派生价时忽略，避免误伤常规价
			flashID = fp.id
			flashLimit = fp.limit
		}
		lineAmount := money.Amount{Minor: unit.Minor * b.qty, Currency: currency}
		tax, err := Compute([]TaxLine{{Amount: lineAmount}}, rules, currency)
		if err != nil {
			return nil, response.BadRequest("pricing.tax_failed").Wrap(err)
		}
		out.Lines = append(out.Lines, QuoteLine{
			SKUID: b.skuID, Qty: b.qty, UnitMinor: unit.Minor, LineMinor: lineAmount.Minor,
			TaxMinor: tax.Total.Minor, TaxScheme: joinSchemes(tax.Items), FlashSaleID: flashID,
			FlashPerOrderLimit: flashLimit,
		})
		out.SubtotalMinor += lineAmount.Minor
		out.TaxMinor += tax.Total.Minor
	}
	// 含税市场：税已包含在小计里，再加一遍就会多收；不含税市场才相加。
	if market.PriceDisplay == DisplayTaxInclusive {
		out.TotalMinor = out.SubtotalMinor
	} else {
		out.TotalMinor = out.SubtotalMinor + out.TaxMinor
	}
	return out, nil
}

// joinSchemes 把一行命中的多个税种拼成 "vat+duty"；没有命中任何规则时为空串。
func joinSchemes(items []TaxItem) string {
	schemes := make([]string, 0, len(items))
	for _, it := range items {
		if it.Scheme == "" || containsString(schemes, it.Scheme) {
			continue
		}
		schemes = append(schemes, it.Scheme)
	}
	return strings.Join(schemes, "+")
}

func containsString(list []string, v string) bool {
	for _, s := range list {
		if s == v {
			return true
		}
	}
	return false
}

// marketByCode 取市场原始行（接口层用 MarketView，计价需要码表字段）。
func (s *Service) marketByCode(ctx context.Context, code string) (*Market, error) {
	var m Market
	if err := s.db.WithContext(ctx).Where("code = ?", code).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("pricing.market_not_found")
		}
		return nil, err
	}
	return &m, nil
}

// latestFxRate 取该市场最新一条汇率；返回 ok=false 表示没有配置汇率。
// 同币种市场不需要汇率；跨币种市场缺汇率时必须报错，不能静默按 1:1 计价。
func (s *Service) latestFxRate(ctx context.Context, marketCode string) (string, bool, error) {
	var rate string
	row := s.db.WithContext(ctx).Raw(
		"SELECT rate FROM biz_fx_rate WHERE market_code = ? ORDER BY effective_at DESC, id DESC LIMIT 1",
		marketCode,
	).Row()
	switch err := row.Scan(&rate); {
	case err == sql.ErrNoRows:
		return "1", false, nil
	case err != nil:
		return "", false, err
	}
	rate = strings.TrimSpace(rate)
	if rate == "" {
		return "1", false, nil
	}
	return trimRate(rate), true, nil
}

// trimRate 去掉 DECIMAL(18,8) 回读时补的尾零，接口与快照都用人类可读的写法。
func trimRate(s string) string {
	if !strings.Contains(s, ".") {
		return s
	}
	s = strings.TrimRight(s, "0")
	s = strings.TrimSuffix(s, ".")
	if s == "" || s == "-" {
		return "0"
	}
	return s
}

// taxRules 取该国家当前生效的辖区税率。类目级减免（biz_tax_rule）本期没有类目入参，
// 只按辖区税率组装通用规则；含税与否由市场展示口径决定。
func (s *Service) taxRules(ctx context.Context, country string, inclusive bool, now time.Time) ([]TaxRule, error) {
	var rows []TaxJurisdiction
	err := s.db.WithContext(ctx).
		Where("country = ?", country).
		Where("effective_from <= ?", now).
		Where("(effective_to IS NULL OR effective_to > ?)", now).
		Order("scheme, region").Find(&rows).Error
	if err != nil {
		return nil, err
	}
	rules := make([]TaxRule, 0, len(rows))
	for _, r := range rows {
		rules = append(rules, TaxRule{
			Scheme: r.Scheme, RateBp: r.RateBp, Inclusive: inclusive, CategoryID: "",
		})
	}
	return rules, nil
}
