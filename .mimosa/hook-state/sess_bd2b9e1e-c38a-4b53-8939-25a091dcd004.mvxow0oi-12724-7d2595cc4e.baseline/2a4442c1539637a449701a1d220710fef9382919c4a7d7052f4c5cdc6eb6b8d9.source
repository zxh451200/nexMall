package customs

import (
	"context"
	"crypto/rand"
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
)

// Service 是关务业务层：HS 编码（平台级）+ 报关单 / 明细（租户级，tenant_id 由 TenantModel 自动隔离）。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// ListHSCodes 分页列出 HS 编码；keyword 同时匹配编码与英文描述。
func (s *Service) ListHSCodes(ctx context.Context, keyword string, page, size int) ([]HSCodeView, int64, error) {
	q := s.db.WithContext(ctx).Model(&HSCode{})
	if kw := strings.TrimSpace(keyword); kw != "" {
		like := "%" + kw + "%"
		// 括号不能省：编码与描述是 OR 关系，后续若追加状态过滤不能与 AND 抢优先级。
		q = q.Where("(code LIKE ? OR desc_en LIKE ?)", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []HSCode
	if err := q.Order("code ASC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]HSCodeView, len(rows))
	for i := range rows {
		out[i] = hsCodeView(&rows[i])
	}
	return out, total, nil
}

// CreateHSCode 新建 HS 编码；code 唯一，冲突返回 409。
func (s *Service) CreateHSCode(ctx context.Context, f HSCodeForm) (*HSCodeView, error) {
	if err := ValidateHSCodeForm(&f); err != nil {
		return nil, err
	}
	var n int64
	if err := s.db.WithContext(ctx).Model(&HSCode{}).Where("code = ?", f.Code).Count(&n).Error; err != nil {
		return nil, err
	}
	if n > 0 {
		return nil, response.Conflict("customs.hs_exists")
	}
	m := &HSCode{
		Code: f.Code, ParentCode: f.ParentCode, DescEN: f.DescEN,
		DutyDefaultBp: f.DutyDefaultBp, Restricted: f.Restricted, Status: f.Status,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		// 并发预检可能同时通过，唯一索引 uk_biz_hs_code 兜底。
		if isDuplicate(err) {
			return nil, response.Conflict("customs.hs_exists")
		}
		return nil, err
	}
	v := hsCodeView(m)
	return &v, nil
}

// UpdateHSCode 修改 HS 编码；不存在返回 404，改 code 时同样受唯一索引约束。
func (s *Service) UpdateHSCode(ctx context.Context, id idgen.ID, f HSCodeForm) (*HSCodeView, error) {
	if err := ValidateHSCodeForm(&f); err != nil {
		return nil, err
	}
	var m HSCode
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("customs.hs_not_found")
		}
		return nil, err
	}
	if f.Code != m.Code {
		var n int64
		if err := s.db.WithContext(ctx).Model(&HSCode{}).
			Where("code = ? AND id <> ?", f.Code, int64(id)).Count(&n).Error; err != nil {
			return nil, err
		}
		if n > 0 {
			return nil, response.Conflict("customs.hs_exists")
		}
	}
	if err := s.db.WithContext(ctx).Model(&HSCode{}).Where("id = ?", int64(id)).Updates(map[string]any{
		"code": f.Code, "parent_code": f.ParentCode, "desc_en": f.DescEN,
		"duty_default_bp": f.DutyDefaultBp, "restricted": f.Restricted, "status": f.Status,
	}).Error; err != nil {
		if isDuplicate(err) {
			return nil, response.Conflict("customs.hs_exists")
		}
		return nil, err
	}
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		return nil, err
	}
	v := hsCodeView(&m)
	return &v, nil
}

// CreateDeclaration 对 paid / shipped / completed 的订单创建报关单：
// 明细数量与单价取订单行快照，总价取订单 TotalMinor；报关单与明细同一事务落库。
func (s *Service) CreateDeclaration(ctx context.Context, orderID idgen.ID, f DeclarationForm) (*DeclarationView, error) {
	if err := ValidateDeclarationForm(&f); err != nil {
		return nil, err
	}

	// 跨模块读订单走 trade 的 Service：租户隔离、跨租户 404 都由它保证。
	o, err := trade.NewService(s.db).GetOrder(ctx, orderID)
	if err != nil {
		return nil, err
	}

	// 重复报关先判，保证幂等重试拿到 already_declared 而不是订单状态错误。
	var n int64
	if err := s.db.WithContext(ctx).Model(&Declaration{}).
		Where("order_id = ?", int64(orderID)).Count(&n).Error; err != nil {
		return nil, err
	}
	if n > 0 {
		return nil, response.Conflict("customs.already_declared")
	}
	if !CanDeclareOrder(o.Status) {
		return nil, response.Conflict("customs.order_not_declarable")
	}

	matched, err := MatchDeclarationItems(f.Items, o)
	if err != nil {
		return nil, err
	}
	if err := s.ensureHSCodes(ctx, matched); err != nil {
		return nil, err
	}

	no, err := newDeclarationNo(time.Now().UTC())
	if err != nil {
		return nil, err
	}
	decl := &Declaration{
		OrderID: orderID, DeclarationNo: no, Type: DeclTypeExport,
		Incoterm: f.Incoterm, SellerVATNo: f.SellerVATNo, BuyerTaxID: f.BuyerTaxID,
		ResponsiblePerson: f.ResponsiblePerson,
		TotalValueMinor:   o.TotalMinor, Currency: o.Currency, CurrencyExpert: o.CurrencyExpert,
		Status: DeclDraft,
	}
	rows := make([]DeclarationItem, len(matched))
	for i := range matched {
		rows[i] = DeclarationItem{
			SKUID: matched[i].SKUID, HSCode: matched[i].HSCode,
			OriginCountry: matched[i].OriginCountry, DescEN: matched[i].DescEN,
			Qty: matched[i].Qty, UnitWeightG: matched[i].UnitWeightG,
			UnitValueMinor: matched[i].UnitValueMinor,
			Currency:       o.Currency, CurrencyExpert: o.CurrencyExpert,
		}
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(decl).Error; err != nil {
			return err
		}
		for i := range rows {
			rows[i].DeclID = decl.ID
		}
		return tx.Create(&rows).Error
	})
	if err != nil {
		// 并发下预检可能同时通过，唯一索引 uk_biz_decl_order 兜底。
		// declaration_no 也是唯一索引，撞码概率极低，一并按重复报关处理。
		if isDuplicate(err) {
			return nil, response.Conflict("customs.already_declared")
		}
		return nil, err
	}
	v := declarationView(decl, rows)
	return &v, nil
}

// OrderDeclarations 列出某订单的报关单（先按租户确认订单可见，跨租户 404）。
func (s *Service) OrderDeclarations(ctx context.Context, orderID idgen.ID) ([]DeclarationView, error) {
	if _, err := trade.NewService(s.db).GetOrder(ctx, orderID); err != nil {
		return nil, err
	}
	var rows []Declaration
	if err := s.db.WithContext(ctx).Where("order_id = ?", int64(orderID)).Order("id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]DeclarationView, len(rows))
	for i := range rows {
		out[i] = declarationView(&rows[i], nil)
	}
	return out, nil
}

// GetDeclaration 取报关单详情（含明细）。
func (s *Service) GetDeclaration(ctx context.Context, id idgen.ID) (*DeclarationView, error) {
	decl, items, err := s.loadDeclaration(ctx, id)
	if err != nil {
		return nil, err
	}
	v := declarationView(decl, items)
	return &v, nil
}

// SubmitDeclaration 提交报关单：draft -> submitted，已提交返回 409。
func (s *Service) SubmitDeclaration(ctx context.Context, id idgen.ID) (*DeclarationView, error) {
	decl, items, err := s.loadDeclaration(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := CanSubmitDeclaration(decl.Status); err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Model(&Declaration{}).
		Where("id = ?", int64(decl.ID)).Update("status", DeclSubmitted).Error; err != nil {
		return nil, err
	}
	// 重新读一次拿到数据库里的 updated_at，避免响应里带着提交前的时间。
	if err := s.db.WithContext(ctx).Where("id = ?", int64(decl.ID)).Take(decl).Error; err != nil {
		return nil, err
	}
	v := declarationView(decl, items)
	return &v, nil
}

// Invoice 生成商业发票 JSON。PDF 版本见 InvoicePDF（/declarations/:id/invoice.pdf），
// 两者共用同一个 BuildInvoice 结构，保证金额与明细完全一致。
func (s *Service) Invoice(ctx context.Context, id idgen.ID) (*InvoiceView, error) {
	decl, items, err := s.loadDeclaration(ctx, id)
	if err != nil {
		return nil, err
	}
	// 发票要印订单号，订单号不在报关单表里，回 trade 取（顺带再做一次租户校验）。
	o, err := trade.NewService(s.db).GetOrder(ctx, decl.OrderID)
	if err != nil {
		return nil, err
	}
	inv := BuildInvoice(decl, items, o.OrderNo)
	return &inv, nil
}

// InvoicePDF 生成商业发票 PDF（A4 竖版），返回 PDF 字节与发票号（用于下载文件名）。
// 注意：PDF 只用核心字体 Helvetica，非 ASCII 字符会被降级为 '?'，完整文本请看 JSON 版本。
func (s *Service) InvoicePDF(ctx context.Context, id idgen.ID) ([]byte, string, error) {
	inv, err := s.Invoice(ctx, id)
	if err != nil {
		return nil, "", err
	}
	pdf, err := renderInvoicePDF(*inv)
	if err != nil {
		return nil, "", err
	}
	return pdf, inv.InvoiceNo, nil
}

// ensureHSCodes 校验明细引用的 HS 编码都已在平台编码表里登记。
func (s *Service) ensureHSCodes(ctx context.Context, items []MatchedItem) error {
	codes := make([]string, 0, len(items))
	seen := make(map[string]struct{}, len(items))
	for _, it := range items {
		if _, ok := seen[it.HSCode]; ok {
			continue
		}
		seen[it.HSCode] = struct{}{}
		codes = append(codes, it.HSCode)
	}
	var found []string
	if err := s.db.WithContext(ctx).Model(&HSCode{}).Where("code IN ?", codes).Pluck("code", &found).Error; err != nil {
		return err
	}
	if len(found) != len(codes) {
		return response.BadRequest("customs.hs_not_found")
	}
	return nil
}

// loadDeclaration 按租户取报关单及其明细；跨租户 id 一律 404。
func (s *Service) loadDeclaration(ctx context.Context, id idgen.ID) (*Declaration, []DeclarationItem, error) {
	var decl Declaration
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&decl).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil, response.NotFound("customs.declaration_not_found")
		}
		return nil, nil, err
	}
	var items []DeclarationItem
	if err := s.db.WithContext(ctx).Where("decl_id = ?", int64(decl.ID)).Order("id").Find(&items).Error; err != nil {
		return nil, nil, err
	}
	return &decl, items, nil
}

func hsCodeView(m *HSCode) HSCodeView {
	return HSCodeView{
		ID: m.ID, Code: m.Code, ParentCode: m.ParentCode, DescEN: m.DescEN,
		DutyDefaultBp: m.DutyDefaultBp, Restricted: m.Restricted, Status: m.Status,
		CreatedAt: m.CreatedAt, UpdatedAt: m.UpdatedAt,
	}
}

// declarationView 的 items 为 nil 时（列表接口）JSON 里省略 items 字段。
func declarationView(m *Declaration, items []DeclarationItem) DeclarationView {
	v := DeclarationView{
		ID: m.ID, OrderID: m.OrderID, DeclarationNo: m.DeclarationNo, Type: m.Type,
		Incoterm: m.Incoterm, SellerVATNo: m.SellerVATNo, BuyerTaxID: m.BuyerTaxID,
		ResponsiblePerson: m.ResponsiblePerson, TotalValueMinor: m.TotalValueMinor,
		Currency: m.Currency, CurrencyExpert: m.CurrencyExpert, Status: m.Status,
		CreatedAt: m.CreatedAt, UpdatedAt: m.UpdatedAt,
	}
	if items != nil {
		v.Items = make([]DeclarationItemView, len(items))
		for i := range items {
			v.Items[i] = DeclarationItemView{
				ID: items[i].ID, DeclID: items[i].DeclID, SKUID: items[i].SKUID,
				HSCode: items[i].HSCode, OriginCountry: items[i].OriginCountry, DescEN: items[i].DescEN,
				Qty: items[i].Qty, UnitWeightG: items[i].UnitWeightG,
				UnitValueMinor: items[i].UnitValueMinor,
				Currency:       items[i].Currency, CurrencyExpert: items[i].CurrencyExpert,
				CreatedAt: items[i].CreatedAt, UpdatedAt: items[i].UpdatedAt,
			}
		}
	}
	return v
}

// newDeclarationNo 生成报关单号：D + UTC 时间（yyyyMMddHHmmss）+ 6 位随机大写字母，
// 总长 21，远小于列宽 VARCHAR(40)；租户内唯一由 uk_biz_decl_no 兜底。
func newDeclarationNo(now time.Time) (string, error) {
	suffix, err := randomUpper(6)
	if err != nil {
		return "", err
	}
	return "D" + now.UTC().Format("20060102150405") + suffix, nil
}

// randomUpper 用 crypto/rand 生成 n 位大写字母；模 26 的偏差可忽略（256 不是 26 的整数倍）。
func randomUpper(n int) (string, error) {
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
	buf := make([]byte, n)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	for i, b := range buf {
		buf[i] = alphabet[int(b)%len(alphabet)]
	}
	return string(buf), nil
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
