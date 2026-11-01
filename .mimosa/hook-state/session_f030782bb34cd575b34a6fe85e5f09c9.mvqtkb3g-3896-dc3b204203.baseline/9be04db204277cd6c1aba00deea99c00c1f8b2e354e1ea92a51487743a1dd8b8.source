package trade

import (
	"context"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

// GBDefaultExpire 是开团默认有效时长；规则结束时间更早时取规则。
const GBDefaultExpire = 24 * time.Hour

// GroupbuyView 是拼团规则的前台/后台表示。
type GroupbuyView struct {
	ID             idgen.ID       `json:"id"`
	SKUID          idgen.ID       `json:"skuId"`
	ProductID      idgen.ID       `json:"productId"`
	Title          string         `json:"title"`
	PriceMinor     int64          `json:"priceMinor"`
	Currency       string         `json:"currency"`
	CurrencyExpert int            `json:"currencyExpert"`
	MinMembers     int            `json:"minMembers"`
	PerOrderLimit  int            `json:"perOrderLimit"`
	StartAt        time.Time      `json:"startAt"`
	EndAt          time.Time      `json:"endAt"`
	Quota          int64          `json:"quota"`
	SoldQty        int64          `json:"soldQty"`
	Status         string         `json:"status"`
	Remaining      int64          `json:"remaining"`
	Activities     []ActivityView `json:"activities,omitempty"`
	// Cover 是商品封面（cover 列 JSON 原文），只有公开接口填充，供前台营销卡片出图。
	Cover string `json:"cover,omitempty"`
}

// ActivityView 是进行中的团。
type ActivityView struct {
	ID       idgen.ID  `json:"id"`
	Joined   int       `json:"joined"`
	Target   int       `json:"target"`
	Status   string    `json:"status"`
	ExpireAt time.Time `json:"expireAt"`
}

// GroupbuyForm 是后台新增/修改规则的请求体。
type GroupbuyForm struct {
	SKUID         string `json:"skuId" binding:"required"`
	Title         string `json:"title" binding:"max=120"`
	PriceMinor    int64  `json:"priceMinor" binding:"required,gt=0"`
	MinMembers    int    `json:"minMembers" binding:"gte=2,max=50"`
	PerOrderLimit int    `json:"perOrderLimit" binding:"gte=0,max=99"`
	StartAt       string `json:"startAt" binding:"required"`
	EndAt         string `json:"endAt" binding:"required"`
	Quota         int64  `json:"quota" binding:"gte=0"`
	Status        string `json:"status" binding:"omitempty,oneof=active disabled"`
}

// GBJoinForm 是开团/参团请求（公开接口）。
type GBJoinForm struct {
	GroupbuyID string       `json:"groupbuyId" binding:"required"`
	ActivityID string       `json:"activityId"`
	Qty        int64        `json:"qty" binding:"required,min=1,max=99"`
	Email      string       `json:"email" binding:"required,max=100"`
	Address    *AddressForm `json:"address"`
}

// GBJoinResult 是开团/参团结果：客户端随后用 groupId 走现有支付。
type GBJoinResult struct {
	ActivityID     idgen.ID  `json:"activityId"`
	GroupID        idgen.ID  `json:"groupId"`
	GroupNo        string    `json:"groupNo"`
	TotalMinor     int64     `json:"totalMinor"`
	Currency       string    `json:"currency"`
	CurrencyExpert int       `json:"currencyExpert"`
	Joined         int       `json:"joined"`
	Target         int       `json:"target"`
	Status         string    `json:"status"`
	ExpireAt       time.Time `json:"expireAt"`
}

// ListGroupbuys 列出本租户的拼团规则。
func (s *Service) ListGroupbuys(ctx context.Context, page, size int) ([]GroupbuyView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Groupbuy{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Groupbuy
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]GroupbuyView, len(rows))
	for i := range rows {
		out[i] = gbView(&rows[i])
	}
	return out, total, nil
}

// CreateGroupbuy 新建规则；SKU 必须属于当前租户。
func (s *Service) CreateGroupbuy(ctx context.Context, f GroupbuyForm) (*GroupbuyView, error) {
	g, err := s.groupbuyFromForm(ctx, f)
	if err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Create(g).Error; err != nil {
		return nil, err
	}
	v := gbView(g)
	return &v, nil
}

// UpdateGroupbuy 修改规则（不改 sold_qty）。
func (s *Service) UpdateGroupbuy(ctx context.Context, id idgen.ID, f GroupbuyForm) (*GroupbuyView, error) {
	var cur Groupbuy
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&cur).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.groupbuy_not_found")
		}
		return nil, err
	}
	g, err := s.groupbuyFromForm(ctx, f)
	if err != nil {
		return nil, err
	}
	g.ID = cur.ID
	g.SoldQty = cur.SoldQty
	if err := s.db.WithContext(ctx).Save(g).Error; err != nil {
		return nil, err
	}
	v := gbView(g)
	return &v, nil
}

// DeleteGroupbuy 停用规则：已开团的活Activity不受影响，新团不能再用。
func (s *Service) DeleteGroupbuy(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(ctx).Model(&Groupbuy{}).Where("id = ?", int64(id)).Update("status", "disabled")
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("trade.groupbuy_not_found")
	}
	return nil
}

// GroupbuyActivities 列出某规则下的活动（商家复盘用）。
func (s *Service) GroupbuyActivities(ctx context.Context, ruleID idgen.ID, limit int) ([]ActivityView, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	var rows []GroupbuyActivity
	if err := s.db.WithContext(ctx).Where("groupbuy_id = ?", int64(ruleID)).Order("id DESC").Limit(limit).Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]ActivityView, len(rows))
	for i := range rows {
		out[i] = ActivityView{ID: rows[i].ID, Joined: rows[i].Joined, Target: rows[i].Target, Status: rows[i].Status, ExpireAt: rows[i].ExpireAt}
	}
	return out, nil
}

// PublicGroupbuys 列出在售拼团（跨店铺），附带进行中的团。
func (s *Service) PublicGroupbuys(ctx context.Context, skuID string) ([]GroupbuyView, error) {
	now := time.Now().UTC()
	q := s.db.WithContext(tenant.Skip(ctx)).Model(&Groupbuy{}).
		Where("status = ? AND start_at <= ? AND end_at > ?", "active", now, now).
		Where("quota = 0 OR sold_qty < quota").
		Order("end_at").Limit(20)
	if v := strings.TrimSpace(skuID); v != "" {
		id, err := idgen.Parse(v)
		if err != nil || id == 0 {
			return nil, response.BadRequest("error.bad_request")
		}
		q = q.Where("sku_id = ?", int64(id))
	}
	var rows []Groupbuy
	if err := q.Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]GroupbuyView, 0, len(rows))
	products := make([]idgen.ID, 0, len(rows))
	for i := range rows {
		v := gbView(&rows[i])
		if sell, err := catalog.NewService(s.db).Sellable(ctx, rows[i].SKUID); err == nil {
			v.ProductID = sell.ProductID
			if strings.TrimSpace(v.Title) == "" {
				v.Title = sell.Title
			}
			if sell.ProductID != 0 {
				products = append(products, sell.ProductID)
			}
		}
		var acts []GroupbuyActivity
		if err := s.db.WithContext(tenant.Skip(ctx)).
			Where("groupbuy_id = ? AND status = ? AND expire_at > ?", int64(rows[i].ID), GBForming, now).
			Order("expire_at").Limit(5).Find(&acts).Error; err == nil {
			for _, a := range acts {
				v.Activities = append(v.Activities, ActivityView{ID: a.ID, Joined: a.Joined, Target: a.Target, Status: a.Status, ExpireAt: a.ExpireAt})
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
	return out, nil
}

// JoinGroupbuy 开团或参团：创建一张待支付订单（父单 + 一个子单）并锁库存。
// memberID 由 /mall 分组的 OptionalMember 注入：登录会员的单会记到会员订单里，游客传 0。
// 拼团价直接取规则价（不做市场换算与计税），这是本期有意的简化。
func (s *Service) JoinGroupbuy(ctx context.Context, f GBJoinForm, memberID idgen.ID) (*GBJoinResult, error) {
	email := strings.ToLower(strings.TrimSpace(f.Email))
	if email == "" {
		return nil, response.BadRequest("trade.address_required")
	}
	addr, err := normalizeAddress(f.Address)
	if err != nil {
		return nil, err
	}
	ruleID, err := idgen.Parse(strings.TrimSpace(f.GroupbuyID))
	if err != nil || ruleID == 0 {
		return nil, response.BadRequest("error.bad_request")
	}
	now := time.Now().UTC()
	skip := tenant.Skip(ctx)
	var rule Groupbuy
	if err := s.db.WithContext(skip).Where("id = ?", int64(ruleID)).Take(&rule).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.groupbuy_not_found")
		}
		return nil, err
	}
	if rule.Status != "active" || now.Before(rule.StartAt) || !now.Before(rule.EndAt) {
		return nil, response.Conflict("trade.groupbuy_closed")
	}
	if rule.PerOrderLimit > 0 && f.Qty > int64(rule.PerOrderLimit) {
		return nil, response.Conflict("trade.groupbuy_limit_exceeded")
	}
	sell, err := catalog.NewService(s.db).Sellable(ctx, rule.SKUID)
	if err != nil {
		return nil, err
	}
	if sell.ProductStatus != catalog.StatusActive || sell.SKUStatus != catalog.StatusActive {
		return nil, response.NotFound("catalog.product_not_found")
	}

	var activityID idgen.ID
	var joined, target int
	if raw := strings.TrimSpace(f.ActivityID); raw != "" {
		aid, err := idgen.Parse(raw)
		if err != nil || aid == 0 {
			return nil, response.BadRequest("error.bad_request")
		}
		var act GroupbuyActivity
		if err := s.db.WithContext(skip).Where("id = ? AND groupbuy_id = ?", int64(aid), int64(rule.ID)).Take(&act).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return nil, response.NotFound("trade.groupbuy_activity_not_found")
			}
			return nil, err
		}
		if act.Status != GBForming || !now.Before(act.ExpireAt) {
			return nil, response.Conflict("trade.groupbuy_activity_closed")
		}
		if act.Joined >= act.Target {
			return nil, response.Conflict("trade.groupbuy_activity_full")
		}
		var dup int64
		if err := s.db.WithContext(skip).Model(&GroupbuyJoin{}).
			Where("activity_id = ? AND email = ?", int64(act.ID), email).Count(&dup).Error; err != nil {
			return nil, err
		}
		if dup > 0 {
			return nil, response.Conflict("trade.groupbuy_joined")
		}
		activityID, joined, target = act.ID, act.Joined, act.Target
	}

	total := rule.PriceMinor * f.Qty
	out := &GBJoinResult{
		TotalMinor: total, Currency: rule.Currency, CurrencyExpert: rule.CurrencyExpert,
		Target: rule.MinMembers, Status: GBForming,
	}
	err = s.db.WithContext(skip).Transaction(func(tx *gorm.DB) error {
		// 配额条件更新：并发开团时只有配额足够的请求能成功。
		res := tx.Exec(
			"UPDATE biz_groupbuy SET sold_qty = sold_qty + ?, updated_at = ? WHERE id = ? AND status = ? AND (quota = 0 OR sold_qty + ? <= quota)",
			f.Qty, now, int64(rule.ID), "active", f.Qty,
		)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return response.Conflict("trade.groupbuy_sold_out")
		}

		g := &Group{
			GroupNo: newNo("G"), BuyerEmail: email, MemberID: memberID, TotalMinor: total,
			Currency: rule.Currency, CurrencyExpert: rule.CurrencyExpert,
			Status: GroupPending, PayStatus: PayUnpaid,
		}
		if err := tx.Create(g).Error; err != nil {
			return err
		}
		o := &Order{
			GroupID: g.ID, ShopTID: rule.TenantID, OrderNo: newNo("O"), Status: OrderPending,
			TotalMinor: total, Currency: rule.Currency, CurrencyExpert: rule.CurrencyExpert,
		}
		o.TenantID = rule.TenantID
		if err := tx.Create(o).Error; err != nil {
			return err
		}
		title := rule.Title
		if strings.TrimSpace(title) == "" {
			title = sell.Title
		}
		oi := &OrderItem{
			OrderID: o.ID, GroupID: g.ID, SKUID: rule.SKUID, ProductID: sell.ProductID,
			Title: title, Qty: f.Qty, UnitMinor: rule.PriceMinor, TotalMinor: total,
			Currency: rule.Currency, CurrencyExpert: rule.CurrencyExpert, FxRate: "1",
		}
		oi.TenantID = rule.TenantID
		if err := tx.Create(oi).Error; err != nil {
			return err
		}
		if addr != nil {
			if err := tx.Create(addr.model(o.ID, rule.TenantID)).Error; err != nil {
				return err
			}
		}
		if err := catalog.LockInTx(tx, rule.TenantID, rule.SKUID, f.Qty); err != nil {
			return err
		}
		join := &GroupbuyJoin{ActivityID: activityID, GroupID: g.ID, Email: email, Qty: f.Qty}
		join.TenantID = rule.TenantID

		if activityID == 0 {
			expire := now.Add(GBDefaultExpire)
			if rule.EndAt.Before(expire) {
				expire = rule.EndAt
			}
			act := &GroupbuyActivity{
				GroupbuyID: rule.ID, GroupID: g.ID, LeaderEmail: email,
				Target: rule.MinMembers, Joined: 1, Status: GBForming, ExpireAt: expire,
			}
			act.TenantID = rule.TenantID
			if err := tx.Create(act).Error; err != nil {
				return err
			}
			join.ActivityID = act.ID
			out.ActivityID, out.Joined, out.Target, out.ExpireAt = act.ID, 1, act.Target, act.ExpireAt
		} else {
			if err := tx.Create(join).Error; err != nil {
				return err
			}
			if err := tx.Model(&GroupbuyActivity{}).Where("id = ?", int64(activityID)).
				Update("joined", gorm.Expr("joined + 1")).Error; err != nil {
				return err
			}
			joined++
			next := gbNextStatus(joined, target)
			if next == GBSuccess {
				if err := tx.Model(&GroupbuyActivity{}).Where("id = ?", int64(activityID)).
					Updates(map[string]any{"status": GBSuccess, "joined": joined}).Error; err != nil {
					return err
				}
			}
			out.ActivityID, out.Joined, out.Target, out.Status = activityID, joined, target, next
		}
		if activityID == 0 {
			if err := tx.Create(join).Error; err != nil {
				return err
			}
		}
		out.GroupID, out.GroupNo = g.ID, g.GroupNo
		return nil
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}

// ExpireGroupbuys 把超时未成团的活动置为失败，并对已支付的订单全额退款（回补库存）。
func (s *Service) ExpireGroupbuys(ctx context.Context, now time.Time, limit int) (failed int, refunded int, err error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	// 与 expire 同理：expire_at 存的是 UTC，入参先归一化。
	now = now.UTC()
	skip := tenant.Skip(ctx)
	var acts []GroupbuyActivity
	if err := s.db.WithContext(skip).
		Where("status = ? AND expire_at < ?", GBForming, now).
		Order("id").Limit(limit).Find(&acts).Error; err != nil {
		return 0, 0, err
	}
	for _, act := range acts {
		res := s.db.WithContext(skip).Exec(
			"UPDATE biz_groupbuy_activity SET status = ?, updated_at = ? WHERE id = ? AND status = ?",
			GBFailed, now, int64(act.ID), GBForming,
		)
		if res.Error != nil {
			return failed, refunded, res.Error
		}
		if res.RowsAffected == 0 {
			continue
		}
		failed++
		var joins []GroupbuyJoin
		if err := s.db.WithContext(skip).Where("activity_id = ?", int64(act.ID)).Find(&joins).Error; err != nil {
			return failed, refunded, err
		}
		var qty int64
		for _, j := range joins {
			qty += j.Qty
		}
		if qty > 0 {
			if err := s.db.WithContext(skip).Exec(
				"UPDATE biz_groupbuy SET sold_qty = GREATEST(sold_qty - ?, 0), updated_at = ? WHERE id = ?",
				qty, now, int64(act.GroupbuyID),
			).Error; err != nil {
				return failed, refunded, err
			}
		}
		// 已支付订单全额退款并回补库存；未支付订单交给超时关单任务处理。
		var orders []Order
		if err := s.db.WithContext(skip).Where("group_id = ?", int64(act.GroupID)).Find(&orders).Error; err != nil {
			return failed, refunded, err
		}
		for _, o := range orders {
			if o.Status != OrderPaid {
				continue
			}
			_, rerr := s.Refund(ctx, o.ID, RefundForm{
				AmountMinor: 0, Reason: "group buy expired",
				IdemKey: "gb-" + strconv.FormatInt(int64(act.ID), 10) + "-" + strconv.FormatInt(int64(o.ID), 10), Restock: true,
			})
			if rerr == nil {
				refunded++
			}
		}
	}
	return failed, refunded, nil
}

// gbNextStatus 决定活动状态：凑满即成功，否则仍在进行中。
func gbNextStatus(joined, target int) string {
	if target > 0 && joined >= target {
		return GBSuccess
	}
	return GBForming
}

func (s *Service) groupbuyFromForm(ctx context.Context, f GroupbuyForm) (*Groupbuy, error) {
	skuID, err := idgen.Parse(strings.TrimSpace(f.SKUID))
	if err != nil || skuID == 0 {
		return nil, response.BadRequest("error.bad_request")
	}
	start, end, err := parseWindow(f.StartAt, f.EndAt)
	if err != nil {
		return nil, err
	}
	sell, err := catalog.NewService(s.db).Sellable(ctx, skuID)
	if err != nil {
		return nil, err
	}
	cur, _ := tenant.From(ctx)
	if cur != 0 && sell.TenantID != cur {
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
	min := f.MinMembers
	if min < 2 {
		min = 2
	}
	status := f.Status
	if status == "" {
		status = "active"
	}
	return &Groupbuy{
		SKUID: skuID, Title: strings.TrimSpace(f.Title), PriceMinor: f.PriceMinor,
		Currency: cur2, CurrencyExpert: money.Exponent(cur2), MinMembers: min,
		PerOrderLimit: limit, StartAt: start, EndAt: end, Quota: f.Quota, Status: status,
	}, nil
}

func parseWindow(startRaw, endRaw string) (time.Time, time.Time, error) {
	parse := func(raw string) (time.Time, error) {
		v := strings.TrimSpace(raw)
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			return t.UTC(), nil
		}
		if t, err := time.Parse("2006-01-02 15:04", v); err == nil {
			return t.UTC(), nil
		}
		return time.Time{}, response.BadRequest("pricing.time_invalid")
	}
	start, err := parse(startRaw)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	end, err := parse(endRaw)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	if !end.After(start) {
		return time.Time{}, time.Time{}, response.BadRequest("pricing.time_invalid")
	}
	return start, end, nil
}

func gbView(m *Groupbuy) GroupbuyView {
	remaining := int64(-1)
	if m.Quota > 0 {
		remaining = m.Quota - m.SoldQty
		if remaining < 0 {
			remaining = 0
		}
	}
	return GroupbuyView{
		ID: m.ID, SKUID: m.SKUID, Title: m.Title, PriceMinor: m.PriceMinor,
		Currency: m.Currency, CurrencyExpert: m.CurrencyExpert, MinMembers: m.MinMembers,
		PerOrderLimit: m.PerOrderLimit, StartAt: m.StartAt, EndAt: m.EndAt,
		Quota: m.Quota, SoldQty: m.SoldQty, Status: m.Status, Remaining: remaining,
	}
}

// ActivityByID 返回单个团的状态（跨租户：分享链接可能来自其他访客的上下文）。
func (s *Service) ActivityByID(ctx context.Context, id idgen.ID) (*ActivityView, error) {
	var a GroupbuyActivity
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(id)).Take(&a).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.groupbuy_activity_not_found")
		}
		return nil, err
	}
	v := ActivityView{ID: a.ID, Joined: a.Joined, Target: a.Target, Status: a.Status, ExpireAt: a.ExpireAt}
	return &v, nil
}
