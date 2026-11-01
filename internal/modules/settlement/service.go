package settlement

import (
	"context"
	"errors"
	"strings"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

// settleableStatuses 是参与结算的订单状态：已付款、已发货、已完成、已退款。
// pending / cancelled 不计佣金。
var settleableStatuses = []string{
	trade.OrderPaid, trade.OrderShipped, trade.OrderDone, trade.OrderRefunded,
}

// Service 是佣金规则与结算单业务层。规则表是平台级，结算单 / 明细是租户级，
// 租户隔离由 database.TenantModel 的租户插件自动完成。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// ListRules 列出全部佣金规则（默认规则在前）。
func (s *Service) ListRules(ctx context.Context) ([]RuleView, error) {
	var rows []CommissionRule
	if err := s.db.WithContext(ctx).
		Order("category_id ASC, currency ASC, id ASC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]RuleView, len(rows))
	for i := range rows {
		out[i] = ruleView(&rows[i])
	}
	return out, nil
}

// CreateRule 新建佣金规则；category_id=0 时同一币种只允许一条默认规则。
func (s *Service) CreateRule(ctx context.Context, f RuleForm) (*RuleView, error) {
	if err := ValidateRuleForm(&f); err != nil {
		return nil, err
	}
	if err := s.ensureRuleUnique(ctx, f, 0); err != nil {
		return nil, err
	}
	m := &CommissionRule{
		CategoryID: f.CategoryID, RateBp: f.RateBp, FixedMinor: f.FixedMinor,
		Currency: f.Currency, Status: f.Status,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		return nil, err
	}
	v := ruleView(m)
	return &v, nil
}

// UpdateRule 全量修改佣金规则；跨租户 / 不存在返回 404，默认规则币种冲突返回 409。
func (s *Service) UpdateRule(ctx context.Context, id idgen.ID, f RuleForm) (*RuleView, error) {
	if err := ValidateRuleForm(&f); err != nil {
		return nil, err
	}
	var m CommissionRule
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("settlement.rule_not_found")
		}
		return nil, err
	}
	if err := s.ensureRuleUnique(ctx, f, id); err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Model(&CommissionRule{}).Where("id = ?", int64(id)).Updates(map[string]any{
		"category_id": f.CategoryID,
		"rate_bp":     f.RateBp,
		"fixed_minor": f.FixedMinor,
		"currency":    f.Currency,
		"status":      f.Status,
	}).Error; err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		return nil, err
	}
	v := ruleView(&m)
	return &v, nil
}

// ensureRuleUnique 校验默认规则（category_id=0）在币种维度唯一，重复返回 409 settlement.rule_exists。
// 非默认分类的规则允许多条，留给按商品分类计佣的后续版本。
func (s *Service) ensureRuleUnique(ctx context.Context, f RuleForm, exclude idgen.ID) error {
	if f.CategoryID != DefaultCategoryID {
		return nil
	}
	q := s.db.WithContext(ctx).Model(&CommissionRule{}).
		Where("category_id = ? AND currency = ?", DefaultCategoryID, f.Currency)
	if exclude != 0 {
		q = q.Where("id <> ?", int64(exclude))
	}
	var n int64
	if err := q.Count(&n).Error; err != nil {
		return err
	}
	if n > 0 {
		return response.Conflict("settlement.rule_exists")
	}
	return nil
}

// Generate 按账期生成结算单：
//  1. 解析账期（end > start，跨度 ≤ 92 天），区间按 [start 00:00Z, end 00:00Z) 解释；
//  2. 同租户同账期已有结算单时直接返回既有单据（幂等，200），不重算；
//  3. 取区间内已付款 / 已发货 / 已完成 / 已退款订单，按币种匹配佣金规则逐单计算，
//     汇总与明细在同一事务内写入，四项总额由明细累加得到（父子守恒）。
func (s *Service) Generate(ctx context.Context, f GenerateForm) (*SettlementView, error) {
	period, err := ParsePeriod(f.PeriodStart, f.PeriodEnd)
	if err != nil {
		return nil, err
	}

	existing, err := s.findByPeriod(ctx, period)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return s.detail(ctx, existing.ID)
	}

	orders, err := s.loadOrders(ctx, period)
	if err != nil {
		return nil, err
	}
	rules, err := s.loadRules(ctx)
	if err != nil {
		return nil, err
	}
	calc := BuildSettlement(orders, rules)
	if !calc.Conserved() {
		// 纯函数保证恒等；走到这里说明代码被改坏了，宁可 500 也不写入不平的账。
		return nil, response.Internal()
	}

	m := &Settlement{
		ShopTID:         calc.ShopTID,
		PeriodStart:     period.Start,
		PeriodEnd:       period.End,
		GrossMinor:      calc.GrossMinor,
		CommissionMinor: calc.CommissionMinor,
		RefundMinor:     calc.RefundMinor,
		NetMinor:        calc.NetMinor,
		OrderCount:      calc.OrderCount,
		Currency:        calc.Currency,
		CurrencyExpert:  money.Exponent(calc.Currency),
		Status:          StatusDraft,
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(m).Error; err != nil {
			return err
		}
		if len(calc.Lines) == 0 {
			return nil
		}
		items := make([]SettlementItem, len(calc.Lines))
		for i, line := range calc.Lines {
			items[i] = SettlementItem{
				SettlementID:    m.ID,
				OrderID:         line.ID,
				OrderNo:         line.OrderNo,
				GrossMinor:      line.GrossMinor,
				CommissionMinor: line.CommissionMinor,
				RefundedMinor:   line.RefundedMinor,
				NetMinor:        line.NetMinor,
			}
		}
		return tx.CreateInBatches(items, 200).Error
	})
	if err != nil {
		// 并发生成同一账期时由唯一索引兜底：先到者写入，后到者读回既有单据。
		if isDuplicate(err) {
			if again, findErr := s.findByPeriod(ctx, period); findErr == nil && again != nil {
				return s.detail(ctx, again.ID)
			}
		}
		return nil, err
	}
	return s.detail(ctx, m.ID)
}

// List 分页列出本租户的结算单，可按 status 过滤。
func (s *Service) List(ctx context.Context, status string, page, size int) ([]SettlementView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Settlement{})
	if st := strings.ToLower(strings.TrimSpace(status)); st != "" {
		q = q.Where("status = ?", st)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Settlement
	if err := q.Order("period_start DESC, id DESC").
		Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]SettlementView, len(rows))
	for i := range rows {
		out[i] = settlementView(&rows[i])
	}
	return out, total, nil
}

// Get 取单张结算单（含明细）。
func (s *Service) Get(ctx context.Context, id idgen.ID) (*SettlementView, error) {
	return s.detail(ctx, id)
}

// UpdateStatus 推进结算单状态：draft -> confirmed -> paid，其它一律 409。
func (s *Service) UpdateStatus(ctx context.Context, id idgen.ID, next string) (*SettlementView, error) {
	var m Settlement
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("settlement.not_found")
		}
		return nil, err
	}
	if err := NextStatus(m.Status, next); err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Model(&Settlement{}).
		Where("id = ?", int64(id)).Update("status", next).Error; err != nil {
		return nil, err
	}
	return s.detail(ctx, id)
}

// detail 读取结算单与明细；跨租户或不存在的 id 一律 404。
func (s *Service) detail(ctx context.Context, id idgen.ID) (*SettlementView, error) {
	var m Settlement
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("settlement.not_found")
		}
		return nil, err
	}
	var items []SettlementItem
	if err := s.db.WithContext(ctx).Where("settlement_id = ?", int64(id)).
		Order("id ASC").Find(&items).Error; err != nil {
		return nil, err
	}
	v := settlementView(&m)
	v.Items = make([]SettlementItemView, len(items))
	for i := range items {
		v.Items[i] = itemView(&items[i])
	}
	return &v, nil
}

// findByPeriod 按 (period_start, period_end) 查既有结算单，没有返回 (nil, nil)。
// 用日期字符串比较 DATE 列，MySQL / PostgreSQL 都按日期语义处理。
func (s *Service) findByPeriod(ctx context.Context, p Period) (*Settlement, error) {
	var m Settlement
	err := s.db.WithContext(ctx).
		Where("period_start = ? AND period_end = ?", p.StartDate, p.EndDate).
		Take(&m).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &m, nil
}

// loadOrders 取账期内参与结算的订单快照。一张结算单只有一个币种，
// 同账期出现多币种时返回 400（不同币种金额不可相加，需拆分账期）。
func (s *Service) loadOrders(ctx context.Context, p Period) ([]SettleOrder, error) {
	var rows []trade.Order
	if err := s.db.WithContext(ctx).Model(&trade.Order{}).
		Where("created_at >= ? AND created_at < ?", p.Start, p.End).
		Where("status IN ?", settleableStatuses).
		Order("created_at ASC, id ASC").
		Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]SettleOrder, 0, len(rows))
	var currency string
	for i := range rows {
		o := &rows[i]
		c := trimCurrency(o.Currency)
		if len(out) > 0 && c != currency {
			return nil, response.BadRequest("settlement.currency_mismatch")
		}
		currency = c
		out = append(out, SettleOrder{
			ID: o.ID, OrderNo: o.OrderNo, ShopTID: o.ShopTID,
			GrossMinor: o.TotalMinor, RefundedMinor: o.RefundedMinor, Currency: c,
		})
	}
	return out, nil
}

// loadRules 读取平台级佣金规则，交给 RuleSet 按币种匹配。
func (s *Service) loadRules(ctx context.Context) (RuleSet, error) {
	var rows []CommissionRule
	if err := s.db.WithContext(ctx).Find(&rows).Error; err != nil {
		return nil, err
	}
	return RuleSet(rows), nil
}

// isDuplicate 识别唯一索引冲突（MySQL 1062 / PostgreSQL 23505）。
func isDuplicate(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "duplicate") ||
		strings.Contains(msg, "unique constraint") ||
		strings.Contains(msg, "unique violation")
}
