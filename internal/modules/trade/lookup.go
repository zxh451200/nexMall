package trade

import (
	"context"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

// LookupItemView 是订单查询里的一行商品。
type LookupItemView struct {
	Title      string `json:"title"`
	Qty        int64  `json:"qty"`
	TotalMinor int64  `json:"totalMinor"`
}

// LookupOrderView 是订单查询里的子订单。
type LookupOrderView struct {
	OrderNo    string           `json:"orderNo"`
	Status     string           `json:"status"`
	TotalMinor int64            `json:"totalMinor"`
	Items      []LookupItemView `json:"items"`
}

// LookupView 是「订单号 + 邮箱」查到的订单概况。
type LookupView struct {
	GroupNo        string            `json:"groupNo"`
	Status         string            `json:"status"`
	PayStatus      string            `json:"payStatus"`
	TotalMinor     int64             `json:"totalMinor"`
	Currency       string            `json:"currency"`
	CurrencyExpert int               `json:"currencyExpert"`
	CreatedAt      time.Time         `json:"createdAt"`
	Orders         []LookupOrderView `json:"orders"`
}

// Lookup 按订单号 + 下单邮箱查订单；两者不匹配与不存在返回同一个 404，避免枚举。
func (s *Service) Lookup(ctx context.Context, groupNo, email string) (*LookupView, error) {
	groupNo = strings.TrimSpace(groupNo)
	email = strings.ToLower(strings.TrimSpace(email))
	if groupNo == "" || email == "" {
		return nil, response.BadRequest("error.bad_request")
	}
	skip := tenant.Skip(ctx)
	var g Group
	if err := s.db.WithContext(skip).Where("group_no = ?", groupNo).Take(&g).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	if !strings.EqualFold(strings.TrimSpace(g.BuyerEmail), email) {
		return nil, response.NotFound("trade.order_not_found")
	}
	var orders []Order
	if err := s.db.WithContext(skip).Where("group_id = ?", int64(g.ID)).Order("id").Find(&orders).Error; err != nil {
		return nil, err
	}
	out := &LookupView{
		GroupNo: g.GroupNo, Status: g.Status, PayStatus: g.PayStatus,
		TotalMinor: g.TotalMinor, Currency: g.Currency, CurrencyExpert: g.CurrencyExpert,
		CreatedAt: g.CreatedAt, Orders: make([]LookupOrderView, 0, len(orders)),
	}
	for _, o := range orders {
		var items []OrderItem
		if err := s.db.WithContext(skip).Where("trade_order_id = ?", int64(o.ID)).Order("id").Find(&items).Error; err != nil {
			return nil, err
		}
		v := LookupOrderView{OrderNo: o.OrderNo, Status: o.Status, TotalMinor: o.TotalMinor}
		for _, it := range items {
			v.Items = append(v.Items, LookupItemView{Title: it.Title, Qty: it.Qty, TotalMinor: it.TotalMinor})
		}
		if v.Items == nil {
			v.Items = []LookupItemView{}
		}
		out.Orders = append(out.Orders, v)
	}
	return out, nil
}

// OrderByNo 按子订单号取订单（跨租户；调用方必须自己校验归属）。
func (s *Service) OrderByNo(ctx context.Context, orderNo string) (*OrderView, error) {
	var o Order
	err := s.db.WithContext(tenant.Skip(ctx)).Where("order_no = ?", strings.TrimSpace(orderNo)).Take(&o).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	v := orderView(&o, nil)
	return &v, nil
}

// BuyerEmailOf 取订单所属父单的下单邮箱，供物流查询校验归属。
func (s *Service) BuyerEmailOf(ctx context.Context, orderID idgen.ID) (string, error) {
	skip := tenant.Skip(ctx)
	var o Order
	if err := s.db.WithContext(skip).Where("id = ?", int64(orderID)).Take(&o).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return "", response.NotFound("trade.order_not_found")
		}
		return "", err
	}
	var g Group
	if err := s.db.WithContext(skip).Where("id = ?", int64(o.GroupID)).Take(&g).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return "", response.NotFound("trade.order_not_found")
		}
		return "", err
	}
	return g.BuyerEmail, nil
}

// Lookup GET /mall/orders/lookup?groupNo=&email= —— 消费者按订单号 + 邮箱查订单。
func (h *Handler) Lookup(c *gin.Context) {
	v, err := h.svc.Lookup(c.Request.Context(), c.Query("groupNo"), c.Query("email"))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// Expire POST /admin/orders/expire?beforeMinutes=N —— 超管手动触发一次超时关单（运维演练用）。
// 不带 beforeMinutes 时按 NEXMALL_ORDER_TTL_MINUTES 的截止时间；带 0 表示立即关掉所有未支付单。
func (h *Handler) Expire(c *gin.Context) {
	cutoff := expireCutoff(time.Now(), ExpireTTL())
	if raw := strings.TrimSpace(c.Query("beforeMinutes")); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n < 0 || n > 100000 {
			response.Fail(c, response.BadRequest("error.bad_request"))
			return
		}
		cutoff = time.Now().Add(-time.Duration(n) * time.Minute)
	}
	expired, released, err := h.svc.ExpireBefore(c.Request.Context(), cutoff, 200)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"expired": expired, "released": released})
}
