package promo

import (
	"context"
	"errors"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// maxFixedValue 限制固定额券的单张面额（minor units），避免误填把订单打成负数。
const maxFixedValue int64 = 100000000

// Service 是优惠券业务层。biz_coupon 是平台级表，不参与租户隔离。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// List 分页列出优惠券；keyword 同时匹配 code 与 name，status 精确过滤。
func (s *Service) List(ctx context.Context, keyword, status string, page, size int) ([]CouponView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Coupon{})
	if kw := strings.TrimSpace(keyword); kw != "" {
		// 码表统一大写，名称保留原始大小写；PG 的 LIKE 区分大小写，所以两边各用各的写法。
		// 括号不能省：后面还可能追加 status 条件，否则 OR 会与 AND 抢优先级。
		q = q.Where("(code LIKE ? OR name LIKE ?)", likeArg(NormalizeCode(kw)), likeArg(kw))
	}
	if st := strings.TrimSpace(status); st != "" {
		q = q.Where("status = ?", st)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Coupon
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]CouponView, len(rows))
	for i := range rows {
		out[i] = couponView(&rows[i])
	}
	return out, total, nil
}

// Create 新建优惠券：code 统一大写去空白，value 按类型校验，used_qty 从 0 开始。
func (s *Service) Create(ctx context.Context, f CouponForm) (*CouponView, error) {
	now := time.Now().UTC()
	c := &Coupon{}
	if err := applyCouponForm(c, f, now, true); err != nil {
		return nil, err
	}
	var n int64
	if err := s.db.WithContext(ctx).Model(&Coupon{}).Where("code = ?", c.Code).Count(&n).Error; err != nil {
		return nil, err
	}
	if n > 0 {
		return nil, response.Conflict("promo.code_taken")
	}
	if err := s.db.WithContext(ctx).Create(c).Error; err != nil {
		if isDuplicate(err) {
			return nil, response.Conflict("promo.code_taken")
		}
		return nil, err
	}
	v := couponView(c)
	return &v, nil
}

// Update 全量修改优惠券；used_qty 不可由请求体改写。
func (s *Service) Update(ctx context.Context, id idgen.ID, f CouponForm) (*CouponView, error) {
	var c Coupon
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&c).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("promo.not_found")
		}
		return nil, err
	}
	oldCode := c.Code
	if err := applyCouponForm(&c, f, time.Now().UTC(), false); err != nil {
		return nil, err
	}
	if c.TotalQty > 0 && c.TotalQty < c.UsedQty {
		return nil, response.BadRequest("promo.total_below_used")
	}
	if c.Code != oldCode {
		var n int64
		if err := s.db.WithContext(ctx).Model(&Coupon{}).
			Where("code = ? AND id <> ?", c.Code, int64(c.ID)).Count(&n).Error; err != nil {
			return nil, err
		}
		if n > 0 {
			return nil, response.Conflict("promo.code_taken")
		}
	}
	if err := s.db.WithContext(ctx).Save(&c).Error; err != nil {
		if isDuplicate(err) {
			return nil, response.Conflict("promo.code_taken")
		}
		return nil, err
	}
	v := couponView(&c)
	return &v, nil
}

// Delete 物理删除优惠券定义；历史核销记录保留 code / amount 快照，仍可追溯。
func (s *Service) Delete(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(ctx).Where("id = ?", int64(id)).Delete(&Coupon{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("promo.not_found")
	}
	return nil
}

// Evaluate 按券码取券并校验（不落库、不消耗次数）；券不存在也返回 valid=false，而不是 404。
func (s *Service) Evaluate(ctx context.Context, code string, subtotalMinor int64) (*EvalResult, error) {
	normalized := NormalizeCode(code)
	if normalized == "" {
		return &EvalResult{Reason: ReasonNotFound}, nil
	}
	var c Coupon
	err := s.db.WithContext(ctx).Where("code = ?", normalized).Take(&c).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return &EvalResult{Reason: ReasonNotFound}, nil
	}
	if err != nil {
		return nil, err
	}
	discount, reason := Evaluate(&c, subtotalMinor, time.Now().UTC())
	return &EvalResult{
		Coupon:        &c,
		Valid:         reason == "",
		DiscountMinor: discount,
		Reason:        reason,
	}, nil
}

// Available 返回在给定小计下立即可用的券，按减免额从大到小排（同额取门槛更高的）。
// 前台券后价与迷你购物袋取第一张展示；金额口径与结算页一致——都按当前市场报价的小计算。
func (s *Service) Available(ctx context.Context, subtotalMinor int64) ([]PublicCouponView, error) {
	now := time.Now().UTC()
	var rows []Coupon
	if err := s.db.WithContext(ctx).
		Where("status = ? AND starts_at <= ?", StatusActive, now).
		Where("ends_at IS NULL OR ends_at > ?", now).
		Order("id").Find(&rows).Error; err != nil {
		return nil, err
	}
	return availableViews(rows, subtotalMinor, now), nil
}

// availableViews 是 Available 的纯函数部分：逐张按结算同一套规则求减免，
// 丢掉不可用的，再按「减免额 desc → 门槛 desc → 原始顺序」排序。
func availableViews(rows []Coupon, subtotalMinor int64, now time.Time) []PublicCouponView {
	out := make([]PublicCouponView, 0, len(rows))
	for i := range rows {
		c := &rows[i]
		discount, reason := Evaluate(c, subtotalMinor, now)
		if reason != "" || discount <= 0 {
			continue
		}
		out = append(out, PublicCouponView{
			Code: c.Code, Name: c.Name, Type: c.Type, Value: c.Value,
			MinSubtotalMinor: c.MinSubtotalMinor, DiscountMinor: discount,
		})
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].DiscountMinor != out[j].DiscountMinor {
			return out[i].DiscountMinor > out[j].DiscountMinor
		}
		return out[i].MinSubtotalMinor > out[j].MinSubtotalMinor
	})
	return out
}

// applyCouponForm 把请求体规整进模型；creating=false 时缺省 startsAt 保留原值。
func applyCouponForm(c *Coupon, f CouponForm, now time.Time, creating bool) error {
	code := NormalizeCode(f.Code)
	if code == "" || utf8.RuneCountInString(code) > 32 {
		return response.BadRequest("promo.code_invalid")
	}
	typ := strings.ToLower(strings.TrimSpace(f.Type))
	switch typ {
	case TypeFixed:
		if f.Value <= 0 || f.Value > maxFixedValue {
			return response.BadRequest("promo.value_invalid")
		}
	case TypePercent:
		if f.Value < 1 || f.Value > percentScale {
			return response.BadRequest("promo.value_invalid")
		}
	default:
		return response.BadRequest("promo.type_invalid")
	}
	status := strings.ToLower(strings.TrimSpace(f.Status))
	if status == "" {
		status = StatusActive
	}
	if status != StatusActive && status != StatusDisabled {
		return response.BadRequest("promo.status_invalid")
	}
	starts, err := parseOptionalTime(f.StartsAt)
	if err != nil {
		return response.BadRequest("promo.time_invalid").Wrap(err)
	}
	if starts == nil {
		if creating {
			t := now
			starts = &t
		} else {
			t := c.StartsAt
			starts = &t
		}
	}
	ends, err := parseOptionalTime(f.EndsAt)
	if err != nil {
		return response.BadRequest("promo.time_invalid").Wrap(err)
	}
	if ends != nil && !ends.After(*starts) {
		return response.BadRequest("promo.window_invalid")
	}

	c.Code = code
	c.Name = strings.TrimSpace(f.Name)
	c.Type = typ
	c.Value = f.Value
	c.MinSubtotalMinor = f.MinSubtotalMinor
	c.StartsAt = *starts
	c.EndsAt = ends
	c.TotalQty = f.TotalQty
	c.PerMember = f.PerMember
	c.Status = status
	return nil
}
