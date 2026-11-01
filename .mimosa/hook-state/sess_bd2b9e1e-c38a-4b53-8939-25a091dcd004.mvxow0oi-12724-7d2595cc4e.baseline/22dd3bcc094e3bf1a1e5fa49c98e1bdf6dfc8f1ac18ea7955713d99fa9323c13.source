package fulfillment

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/shop"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
)

// demoTemplateName 是启动种子种入的演示运费模板名。
const demoTemplateName = "Standard"

// Service 是履约业务层：运费模板 CRUD + 发货单。所有表都是租户级，
// 查询 / 写入由 database.TenantModel 的租户插件自动带 tenant_id。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// ListTemplates 分页列出租户内的运费模板，keyword 匹配名称。
func (s *Service) ListTemplates(ctx context.Context, keyword string, page, size int) ([]TemplateView, int64, error) {
	q := s.db.WithContext(ctx).Model(&ShipTemplate{})
	if kw := strings.TrimSpace(keyword); kw != "" {
		q = q.Where("name LIKE ?", "%"+kw+"%")
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []ShipTemplate
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]TemplateView, len(rows))
	for i := range rows {
		out[i] = templateView(&rows[i])
	}
	return out, total, nil
}

// CreateTemplate 新建运费模板。
func (s *Service) CreateTemplate(ctx context.Context, f TemplateForm) (*TemplateView, error) {
	if err := ValidateTemplateForm(&f); err != nil {
		return nil, err
	}
	m := &ShipTemplate{
		Name: f.Name, Country: f.Country,
		BaseMinor: f.BaseMinor, PerKgMinor: f.PerKgMinor, FreeOverMinor: f.FreeOverMinor,
		Status: f.Status,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		return nil, err
	}
	v := templateView(m)
	return &v, nil
}

// UpdateTemplate 修改运费模板（先按租户取一次，跨租户 id 一律 404）。
func (s *Service) UpdateTemplate(ctx context.Context, id idgen.ID, f TemplateForm) (*TemplateView, error) {
	if err := ValidateTemplateForm(&f); err != nil {
		return nil, err
	}
	var m ShipTemplate
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("fulfillment.template_not_found")
		}
		return nil, err
	}
	if err := s.db.WithContext(ctx).Model(&ShipTemplate{}).Where("id = ?", int64(id)).Updates(map[string]any{
		"name": f.Name, "country": f.Country,
		"base_minor": f.BaseMinor, "per_kg_minor": f.PerKgMinor, "free_over_minor": f.FreeOverMinor,
		"status": f.Status,
	}).Error; err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		return nil, err
	}
	v := templateView(&m)
	return &v, nil
}

// DeleteTemplate 删除运费模板；跨租户或不存在返回 404。
func (s *Service) DeleteTemplate(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(ctx).Where("id = ?", int64(id)).Delete(&ShipTemplate{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("fulfillment.template_not_found")
	}
	return nil
}

// Ship 对已支付订单发货：建发货单 -> 推进订单状态为 shipped。
// 两张表属于不同模块，无法共用一个事务，所以订单状态推进失败时补偿删除刚建的发货单，
// 补偿也失败就把两个错误都写进 error，避免「订单已发货 / 发货单不存在」劈叉而不留痕。
func (s *Service) Ship(ctx context.Context, orderID idgen.ID, f ShipForm) (*ShipmentView, error) {
	if err := ValidateShipForm(&f); err != nil {
		return nil, err
	}

	// 跨模块读订单走 trade 的 Service：租户隔离、跨租户 404 都由它保证。
	o, err := trade.NewService(s.db).GetOrder(ctx, orderID)
	if err != nil {
		return nil, err
	}

	// 重复发货先判，保证「已发货订单再发一次」返回 already_shipped 而不是订单状态错误。
	var n int64
	if err := s.db.WithContext(ctx).Model(&Shipment{}).Where("order_id = ?", int64(orderID)).Count(&n).Error; err != nil {
		return nil, err
	}
	if n > 0 {
		return nil, response.Conflict("fulfillment.already_shipped")
	}
	if !CanShipOrder(o.Status) {
		return nil, response.Conflict("fulfillment.order_not_shippable")
	}

	now := time.Now().UTC()
	m := &Shipment{
		OrderID: orderID, Carrier: f.Carrier, TrackingNo: f.TrackingNo,
		Status: ShipmentCreated, ShippedAt: &now,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		// 并发下预检可能同时通过，唯一索引 uk_biz_shipment_order 兜底：冲突照样转 409。
		if isDuplicate(err) {
			return nil, response.Conflict("fulfillment.already_shipped")
		}
		return nil, err
	}

	if err := trade.NewService(s.db).SetStatus(ctx, orderID, trade.OrderShipped); err != nil {
		// 补偿：删除本次新建的发货单，回到「未发货」；失败时把两个错误都带出去。
		if cerr := s.db.WithContext(ctx).Where("id = ?", int64(m.ID)).Delete(&Shipment{}).Error; cerr != nil {
			return nil, fmt.Errorf("fulfillment: order %d status error, revert shipment %d also failed: %v (order error: %w)",
				int64(orderID), int64(m.ID), cerr, err)
		}
		return nil, err
	}
	v := shipmentView(m)
	return &v, nil
}

// Shipments 列出某订单的发货单（先按租户确认订单可见，跨租户 404）。
func (s *Service) Shipments(ctx context.Context, orderID idgen.ID) ([]ShipmentView, error) {
	if _, err := trade.NewService(s.db).GetOrder(ctx, orderID); err != nil {
		return nil, err
	}
	var rows []Shipment
	if err := s.db.WithContext(ctx).Where("order_id = ?", int64(orderID)).Order("id").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]ShipmentView, len(rows))
	for i := range rows {
		out[i] = shipmentView(&rows[i])
	}
	return out, nil
}

// Label 渲染某发货单的可打印面单（A6 HTML）：发货单 + 订单号 + 店铺名 + 订单的地址快照。
// 地址在结算时可能没填，此时面单顶部与收件人区块都显示 [ADDRESS MISSING] 占位。
func (s *Service) Label(ctx context.Context, id idgen.ID) (string, error) {
	d, err := s.labelDataFor(ctx, id)
	if err != nil {
		return "", err
	}
	return renderLabel(d), nil
}

// LabelPDF 渲染同一张面单的 PDF 版本（A6 竖版），返回 PDF 字节与订单号（用于下载文件名）。
// 注意：PDF 只用核心字体 Helvetica，非 ASCII 字符会被降级为 '?'，完整文本请看 HTML 面单。
func (s *Service) LabelPDF(ctx context.Context, id idgen.ID) ([]byte, string, error) {
	d, err := s.labelDataFor(ctx, id)
	if err != nil {
		return nil, "", err
	}
	pdf, err := renderLabelPDF(d)
	if err != nil {
		return nil, "", err
	}
	return pdf, d.OrderNo, nil
}

// labelDataFor 取面单所需的全部数据（发货单 + 订单地址快照 + 店铺名）。
// HTML 与 PDF 两个入口共用，保证两种格式内容一致。
func (s *Service) labelDataFor(ctx context.Context, id idgen.ID) (labelData, error) {
	var m Shipment
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return labelData{}, response.NotFound("fulfillment.shipment_not_found")
		}
		return labelData{}, err
	}
	// 订单与地址快照都走 trade：跨租户时由它统一返回 404，面单不会泄露别家订单。
	o, err := trade.NewService(s.db).GetOrder(ctx, m.OrderID)
	if err != nil {
		return labelData{}, err
	}
	d := labelData{
		OrderNo: o.OrderNo, Carrier: m.Carrier, TrackingNo: m.TrackingNo,
		ShippedAt: m.ShippedAt, Address: o.Address,
	}
	briefs, err := shop.NewService(s.db).BriefsByOwner(ctx, []idgen.ID{m.TenantID})
	if err != nil {
		return labelData{}, err
	}
	if b, ok := briefs[m.TenantID]; ok {
		d.ShopName = b.Name
	}
	return d, nil
}

// UpdateShipmentStatus 手工推进发货单状态：in_transit / delivered；
// delivered 重复置为 delivered 幂等返回当前值，不回退。
func (s *Service) UpdateShipmentStatus(ctx context.Context, id idgen.ID, f ShipmentStatusForm) (*ShipmentView, error) {
	var m Shipment
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("fulfillment.shipment_not_found")
		}
		return nil, err
	}
	next := strings.ToLower(strings.TrimSpace(f.Status))
	changed, err := NextShipmentStatus(m.Status, next)
	if err != nil {
		return nil, err
	}
	if !changed {
		v := shipmentView(&m)
		return &v, nil
	}
	updates := map[string]any{"status": next}
	if next == ShipmentDelivered {
		now := time.Now().UTC()
		updates["delivered_at"] = now
	}
	if err := s.db.WithContext(ctx).Model(&Shipment{}).Where("id = ?", int64(m.ID)).Updates(updates).Error; err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Where("id = ?", int64(m.ID)).Take(&m).Error; err != nil {
		return nil, err
	}
	v := shipmentView(&m)
	return &v, nil
}

// SeedDefaults 幂等种入演示运费模板：只补默认租户缺失的那一条 Standard。
// 启动种子的 context 不带租户，显式 Skip 并写死 tenant_id（TenantModel.BeforeCreate 不覆盖非零值）。
func (s *Service) SeedDefaults(ctx context.Context) error {
	ctx = tenant.Skip(ctx)
	var n int64
	if err := s.db.WithContext(ctx).Model(&ShipTemplate{}).
		Where("tenant_id = ? AND name = ?", int64(tenant.DefaultID), demoTemplateName).
		Count(&n).Error; err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	m := &ShipTemplate{
		Name: demoTemplateName, Country: "US",
		BaseMinor: 800, PerKgMinor: 300, FreeOverMinor: 5000,
		Status: TemplateActive,
	}
	m.TenantID = tenant.DefaultID
	return s.db.WithContext(ctx).Create(m).Error
}

func templateView(m *ShipTemplate) TemplateView {
	return TemplateView{
		ID: m.ID, Name: m.Name, Country: m.Country,
		BaseMinor: m.BaseMinor, PerKgMinor: m.PerKgMinor, FreeOverMinor: m.FreeOverMinor,
		Status: m.Status, CreatedAt: m.CreatedAt, UpdatedAt: m.UpdatedAt,
	}
}

func shipmentView(m *Shipment) ShipmentView {
	return ShipmentView{
		ID: m.ID, OrderID: m.OrderID, Carrier: m.Carrier, TrackingNo: m.TrackingNo,
		Status: m.Status, ShippedAt: m.ShippedAt, DeliveredAt: m.DeliveredAt, CreatedAt: m.CreatedAt,
	}
}

// isDuplicate 识别唯一索引冲突：MySQL/MariaDB 报 Duplicate entry，Postgres 报 unique constraint。
func isDuplicate(err error) bool {
	if err == nil {
		return false
	}
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		return true
	}
	s := strings.ToLower(err.Error())
	return strings.Contains(s, "duplicate") || strings.Contains(s, "unique constraint") ||
		strings.Contains(s, "unique violation")
}
