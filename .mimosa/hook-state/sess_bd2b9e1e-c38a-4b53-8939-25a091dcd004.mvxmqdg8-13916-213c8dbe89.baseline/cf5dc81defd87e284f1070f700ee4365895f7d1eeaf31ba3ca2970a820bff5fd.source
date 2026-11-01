package pricing

import (
	"context"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

// 秒杀状态
const (
	FlashActive   = "active"
	FlashDisabled = "disabled"
)

// FlashView 是秒杀的后台/前台表示。
type FlashView struct {
	ID             idgen.ID  `json:"id"`
	SKUID          idgen.ID  `json:"skuId"`
	ProductID      idgen.ID  `json:"productId"`
	Title          string    `json:"title"`
	PriceMinor     int64     `json:"priceMinor"`
	Currency       string    `json:"currency"`
	CurrencyExpert int       `json:"currencyExpert"`
	StartAt        time.Time `json:"startAt"`
	EndAt          time.Time `json:"endAt"`
	Quota          int64     `json:"quota"`
	SoldQty        int64     `json:"soldQty"`
	PerOrderLimit  int       `json:"perOrderLimit"`
	Status         string    `json:"status"`
	Remaining      int64     `json:"remaining"` // -1 表示不限量
	ShopName       string    `json:"shopName,omitempty"`
	// Cover 是商品封面（cover 列 JSON 原文），只有公开接口填充，供前台营销卡片出图。
	Cover string `json:"cover,omitempty"`
}

// FlashForm 是后台新增/修改秒杀的请求体。
type FlashForm struct {
	SKUID         string `json:"skuId" binding:"required"`
	Title         string `json:"title" binding:"max=120"`
	PriceMinor    int64  `json:"priceMinor" binding:"required,gt=0"`
	StartAt       string `json:"startAt" binding:"required"`
	EndAt         string `json:"endAt" binding:"required"`
	Quota         int64  `json:"quota" binding:"gte=0"`
	PerOrderLimit int    `json:"perOrderLimit" binding:"gte=0,max=99"`
	Status        string `json:"status" binding:"omitempty,oneof=active disabled"`
}

// ListFlash 列出本租户的秒杀（含已结束的，便于运营复盘）。
func (s *Service) ListFlash(ctx context.Context, page, size int) ([]FlashView, int64, error) {
	q := s.db.WithContext(ctx).Model(&FlashSale{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []FlashSale
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]FlashView, len(rows))
	for i := range rows {
		out[i] = flashView(&rows[i])
	}
	return out, total, nil
}

// CreateFlash 新建秒杀；SKU 必须属于当前租户且币种与 SKU 一致。
func (s *Service) CreateFlash(ctx context.Context, f FlashForm) (*FlashView, error) {
	sale, err := s.flashFromForm(ctx, f, nil)
	if err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Create(sale).Error; err != nil {
		return nil, err
	}
	v := flashView(sale)
	return &v, nil
}

// UpdateFlash 修改秒杀（不改 sold_qty）。
func (s *Service) UpdateFlash(ctx context.Context, id idgen.ID, f FlashForm) (*FlashView, error) {
	var cur FlashSale
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&cur).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("pricing.flash_not_found")
		}
		return nil, err
	}
	sale, err := s.flashFromForm(ctx, f, &cur)
	if err != nil {
		return nil, err
	}
	sale.ID = cur.ID
	sale.SoldQty = cur.SoldQty
	if err := s.db.WithContext(ctx).Save(sale).Error; err != nil {
		return nil, err
	}
	v := flashView(sale)
	return &v, nil
}

// DeleteFlash 停用而不是物理删除：历史订单行还引用它。
func (s *Service) DeleteFlash(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(ctx).Model(&FlashSale{}).Where("id = ?", int64(id)).Update("status", FlashDisabled)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("pricing.flash_not_found")
	}
	return nil
}

// PublicFlash 列出当前生效的秒杀（跨店铺）。传 market 时价格换算到该市场币种，
// 与报价、商品列表同一口径；缺省返回基准币种。
func (s *Service) PublicFlash(ctx context.Context, scope string, limit int, market string) ([]FlashView, error) {
	if limit <= 0 || limit > 50 {
		limit = 20
	}
	now := time.Now().UTC()
	var rows []FlashSale
	q := s.db.WithContext(tenant.Skip(ctx)).Where("status = ?", FlashActive)
	switch scope {
	case "upcoming":
		q = q.Where("start_at > ?", now)
	case "ended":
		q = q.Where("end_at <= ?", now)
	default:
		q = q.Where("start_at <= ? AND end_at > ?", now, now).Where("quota = 0 OR sold_qty < quota")
	}
	if err := q.Order("end_at").Limit(limit).Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]FlashView, 0, len(rows))
	products := make([]idgen.ID, 0, len(rows))
	for i := range rows {
		v := flashView(&rows[i])
		if sell, err := catalog.NewService(s.db).Sellable(ctx, rows[i].SKUID); err == nil {
			v.Title = firstNonEmpty(rows[i].Title, sell.Title)
			v.ProductID = sell.ProductID
			if sell.ProductID != 0 {
				products = append(products, sell.ProductID)
			}
		}
		out = append(out, v)
	}
	if covers := catalog.NewService(s.db).CoversByProductIDs(ctx, products); len(covers) > 0 {
		for i := range out {
			if cover, ok := covers[out[i].ProductID]; ok {
				out[i].Cover = cover
			}
		}
	}
	if len(out) > 0 && strings.TrimSpace(market) != "" {
		mr := s.MarketRateFor(ctx, out[0].Currency, market)
		for i := range out {
			amt, ok := mr.Convert(money.Amount{Minor: out[i].PriceMinor, Currency: out[i].Currency})
			if !ok {
				continue
			}
			out[i].PriceMinor = amt.Minor
			out[i].Currency = amt.Currency
			out[i].CurrencyExpert = money.Exponent(amt.Currency)
		}
	}
	return out, nil
}

// activeFlashFor 取某 SKU 当前生效的秒杀（跨租户查询；调用方已拿到 sell.TenantID）。
func (s *Service) activeFlashFor(ctx context.Context, tenantID, skuID idgen.ID, now time.Time) (*FlashSale, error) {
	var sale FlashSale
	err := s.db.WithContext(tenant.Skip(ctx)).
		Where("tenant_id = ? AND sku_id = ? AND status = ? AND start_at <= ? AND end_at > ?",
			int64(tenantID), int64(skuID), FlashActive, now, now).
		Where("quota = 0 OR sold_qty < quota").
		Order("end_at").Take(&sale).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, nil
		}
		return nil, err
	}
	return &sale, nil
}

// activeFlashForMany 一次取回多个 SKU 的当前秒杀活动；同一 SKU 有多场时取最早结束的一场。
// 查询失败按「没有秒杀」处理，与原先逐 SKU 查询的容错口径一致。
func (s *Service) activeFlashForMany(ctx context.Context, tenantIDs, skuIDs []idgen.ID, now time.Time) (map[idgen.ID]*FlashSale, error) {
	out := make(map[idgen.ID]*FlashSale, len(skuIDs))
	if len(skuIDs) == 0 {
		return out, nil
	}
	var sales []FlashSale
	err := s.db.WithContext(tenant.Skip(ctx)).
		Where("tenant_id IN ? AND sku_id IN ? AND status = ? AND start_at <= ? AND end_at > ?",
			toInt64s(tenantIDs), toInt64s(skuIDs), FlashActive, now, now).
		Where("quota = 0 OR sold_qty < quota").
		Order("end_at").Find(&sales).Error
	if err != nil {
		return out, err
	}
	for i := range sales {
		if _, ok := out[sales[i].SKUID]; !ok {
			out[sales[i].SKUID] = &sales[i]
		}
	}
	return out, nil
}

func toInt64s(ids []idgen.ID) []int64 {
	out := make([]int64, len(ids))
	for i, id := range ids {
		out[i] = int64(id)
	}
	return out
}

// ReserveFlashInTx 在调用方事务内占用秒杀配额；quota=0 表示不限量，但仍记录 sold_qty。
// perOrderLimit>0 时校验单笔数量上限。
func ReserveFlashInTx(tx *gorm.DB, saleID idgen.ID, qty int64, perOrderLimit int) error {
	if saleID == 0 || qty <= 0 {
		return nil
	}
	if perOrderLimit > 0 && qty > int64(perOrderLimit) {
		return response.Conflict("pricing.flash_limit_exceeded")
	}
	res := tx.Exec(
		"UPDATE biz_flash_sale SET sold_qty = sold_qty + ?, updated_at = ? WHERE id = ? AND status = ? AND (quota = 0 OR sold_qty + ? <= quota)",
		qty, time.Now().UTC(), int64(saleID), FlashActive, qty,
	)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.Conflict("pricing.flash_sold_out")
	}
	return nil
}

// ReleaseFlashInTx 在关单/退款回补时归还秒杀配额。
func ReleaseFlashInTx(tx *gorm.DB, saleID idgen.ID, qty int64) error {
	if saleID == 0 || qty <= 0 {
		return nil
	}
	return tx.Exec(
		"UPDATE biz_flash_sale SET sold_qty = GREATEST(sold_qty - ?, 0), updated_at = ? WHERE id = ?",
		qty, time.Now().UTC(), int64(saleID),
	).Error
}

func (s *Service) flashFromForm(ctx context.Context, f FlashForm, cur *FlashSale) (*FlashSale, error) {
	skuID, err := idgen.Parse(strings.TrimSpace(f.SKUID))
	if err != nil || skuID == 0 {
		return nil, response.BadRequest("error.bad_request")
	}
	start, err := time.Parse(time.RFC3339, strings.TrimSpace(f.StartAt))
	if err != nil {
		if start, err = time.Parse("2006-01-02 15:04", strings.TrimSpace(f.StartAt)); err != nil {
			return nil, response.BadRequest("pricing.time_invalid")
		}
	}
	end, err := time.Parse(time.RFC3339, strings.TrimSpace(f.EndAt))
	if err != nil {
		if end, err = time.Parse("2006-01-02 15:04", strings.TrimSpace(f.EndAt)); err != nil {
			return nil, response.BadRequest("pricing.time_invalid")
		}
	}
	if !end.After(start) {
		return nil, response.BadRequest("pricing.time_invalid")
	}
	sell, err := catalog.NewService(s.db).Sellable(ctx, skuID)
	if err != nil {
		return nil, err
	}
	curTenant, _ := tenant.From(ctx)
	if curTenant != 0 && sell.TenantID != curTenant {
		return nil, response.NotFound("catalog.sku_not_found")
	}
	cur2 := strings.ToUpper(strings.TrimSpace(sell.Currency))
	if _, err := money.New(f.PriceMinor, cur2); err != nil {
		return nil, response.BadRequest("pricing.currency_invalid")
	}
	limit := f.PerOrderLimit
	if limit <= 0 {
		limit = 1
	}
	status := f.Status
	if status == "" {
		status = FlashActive
	}
	sale := &FlashSale{
		SKUID: skuID, Title: strings.TrimSpace(f.Title), PriceMinor: f.PriceMinor,
		Currency: cur2, CurrencyExpert: money.Exponent(cur2), StartAt: start.UTC(), EndAt: end.UTC(),
		Quota: f.Quota, PerOrderLimit: limit, Status: status,
	}
	if cur != nil {
		sale.TenantID = cur.TenantID
	}
	return sale, nil
}

func flashView(m *FlashSale) FlashView {
	remaining := int64(-1)
	if m.Quota > 0 {
		remaining = m.Quota - m.SoldQty
		if remaining < 0 {
			remaining = 0
		}
	}
	return FlashView{
		ID: m.ID, SKUID: m.SKUID, Title: m.Title, PriceMinor: m.PriceMinor,
		Currency: m.Currency, CurrencyExpert: m.CurrencyExpert,
		StartAt: m.StartAt, EndAt: m.EndAt, Quota: m.Quota, SoldQty: m.SoldQty,
		PerOrderLimit: m.PerOrderLimit, Status: m.Status, Remaining: remaining,
	}
}

func firstNonEmpty(a, b string) string {
	if strings.TrimSpace(a) != "" {
		return a
	}
	return b
}
