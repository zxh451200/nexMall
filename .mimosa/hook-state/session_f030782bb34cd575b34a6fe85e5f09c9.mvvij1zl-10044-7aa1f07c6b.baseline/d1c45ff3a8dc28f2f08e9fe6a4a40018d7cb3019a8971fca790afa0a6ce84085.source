package trade

import (
	"context"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"go.uber.org/zap"

	"nextMall--git/core"
	"nextMall--git/core/cache"
	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

// DefaultAutoCompleteAfter 是发货后自动完成的默认时长；可用 NEXMALL_ORDER_AUTOCOMPLETE_DAYS 覆盖。
const DefaultAutoCompleteAfter = 7 * 24 * time.Hour

// MinAutoCompleteAfter 是下限：当天发货当天完成没有意义，也会让售后窗口形同虚设。
const MinAutoCompleteAfter = 24 * time.Hour

// AutoCompleteAfter 读取自动完成时长（天），非法值回落默认值，小于下限时取下限。
func AutoCompleteAfter() time.Duration {
	days := int(DefaultAutoCompleteAfter / (24 * time.Hour))
	if v := strings.TrimSpace(os.Getenv("NEXMALL_ORDER_AUTOCOMPLETE_DAYS")); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			days = n
		}
	}
	after := time.Duration(days) * 24 * time.Hour
	if after < MinAutoCompleteAfter {
		return MinAutoCompleteAfter
	}
	return after
}

// AutoCompleteBefore 把「已发货且发货时间早于 cutoff」的订单置为 completed。
// 发货时间优先取 delivered_at，其次 shipped_at，最后发货单 created_at；与退款 / 手工完成
// 并发时用 `WHERE status='shipped'` 条件更新兜底。完成只改状态，不动金额与积分。
func (s *Service) AutoCompleteBefore(ctx context.Context, cutoff time.Time, limit int, dryRun bool) (int, error) {
	if limit <= 0 || limit > 500 {
		limit = 200
	}
	cutoff = cutoff.UTC()
	skip := tenant.Skip(ctx)
	var ids []idgen.ID
	err := s.db.WithContext(skip).Model(&Order{}).
		Where("status = ?", OrderShipped).
		Where(`EXISTS (SELECT 1 FROM biz_shipment s WHERE s.order_id = biz_trade_order.id
			AND COALESCE(s.delivered_at, s.shipped_at, s.created_at) <= ?)`, cutoff).
		Order("id").Limit(limit).Pluck("id", &ids).Error
	if err != nil {
		return 0, err
	}
	done := 0
	for _, id := range ids {
		if dryRun {
			done++ // 演练只报「会完成多少单」，不写库
			continue
		}
		res := s.db.WithContext(skip).Model(&Order{}).
			Where("id = ? AND status = ?", int64(id), OrderShipped).
			Update("status", OrderDone)
		if res.Error != nil {
			return done, res.Error
		}
		if res.RowsAffected > 0 {
			done++
		}
	}
	return done, nil
}

// AutoComplete 是超管演练 / 补跑入口：缺省按配置的时长，beforeMinutes=0 表示立即完成所有已发货订单。
func (h *Handler) AutoComplete(c *gin.Context) {
	after := AutoCompleteAfter()
	if raw := strings.TrimSpace(c.Query("beforeMinutes")); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n < 0 || n > 525600 {
			response.Fail(c, response.BadRequest("error.bad_request"))
			return
		}
		after = time.Duration(n) * time.Minute
	}
	dryRun := c.Query("dryRun") == "1" || strings.EqualFold(c.Query("dryRun"), "true")
	done, err := h.svc.AutoCompleteBefore(c.Request.Context(), time.Now().Add(-after), 200, dryRun)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"completed": done, "afterMinutes": int(after / time.Minute), "dryRun": dryRun})
}

// startAutoCompleteLoop 每小时扫一次已发货订单；多实例靠缓存租约保证单实例执行。
func startAutoCompleteLoop(svc *Service, d *core.Deps) {
	stop := make(chan struct{})
	if d.OnClose != nil {
		d.OnClose(func() { close(stop) })
	}
	go func() {
		t := time.NewTicker(time.Hour)
		defer t.Stop()
		for {
			select {
			case <-stop:
				return
			case now := <-t.C:
				if lk, ok := cache.As[cache.Locker](d.Cache); ok {
					held, err := lk.SetNX(context.Background(), "trade:autocomplete:lock", "1", 50*time.Minute)
					if err != nil || !held {
						continue
					}
				}
				if _, err := svc.AutoCompleteBefore(context.Background(), now.Add(-AutoCompleteAfter()), 200, false); err != nil && d.Log != nil {
					d.Log.Warn("trade: autocomplete failed", zap.Error(err))
				}
			}
		}
	}()
}
