package trade

import (
	"context"
	"os"
	"strconv"
	"strings"
	"time"

	"go.uber.org/zap"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/cache"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/modules/pricing"
)

// DefaultOrderTTL 是待支付订单的默认存活时间；可用 NEXMALL_ORDER_TTL_MINUTES 覆盖。
const DefaultOrderTTL = 30 * time.Minute

// MinOrderTTL 是下限：太小会把正常支付中的订单误关。
const MinOrderTTL = 5 * time.Minute

// ExpireTTL 读取订单超时时间（分钟），非法值回落到默认值，小于下限时取下限。
func ExpireTTL() time.Duration {
	minutes := int(DefaultOrderTTL / time.Minute)
	if v := strings.TrimSpace(os.Getenv("NEXMALL_ORDER_TTL_MINUTES")); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			minutes = n
		}
	}
	ttl := time.Duration(minutes) * time.Minute
	if ttl < MinOrderTTL {
		return MinOrderTTL
	}
	return ttl
}

// expireCutoff 返回「创建时间早于该时刻」即视为超时。
func expireCutoff(now time.Time, ttl time.Duration) time.Time { return now.Add(-ttl) }

// ExpirePending 关闭超时未支付的父单：解锁库存、取消子单、退回券的已用次数。
// 每张父单独立事务，条件更新保证与支付并发时只会有一方生效。
func (s *Service) ExpirePending(ctx context.Context, now time.Time, limit int) (expired int, released int, err error) {
	return s.ExpireBefore(ctx, expireCutoff(now, ExpireTTL()), limit)
}

// ExpireBefore 关闭创建时间早于 cutoff 且仍未支付的父单。
// 抽出来是为了让超管演练接口能指定截止时间（生产定时任务用 ExpirePending）。
func (s *Service) ExpireBefore(ctx context.Context, cutoff time.Time, limit int) (expired int, released int, err error) {
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	// 库里的 created_at 统一是 UTC；调用方可能传本地时区的时间，先归一化再比较，
	// 否则在东八区会把「刚创建」的订单误判为已超时（曾经真实发生）。
	cutoff = cutoff.UTC()
	skip := tenant.Skip(ctx)
	var groups []Group
	if err := s.db.WithContext(skip).
		Where("status = ? AND pay_status = ? AND created_at < ?", GroupPending, PayUnpaid, cutoff).
		Order("id").Limit(limit).Find(&groups).Error; err != nil {
		return 0, 0, err
	}
	for _, g := range groups {
		var rel int
		err := s.db.WithContext(skip).Transaction(func(tx *gorm.DB) error {
			res := tx.Exec(
				"UPDATE biz_trade_group SET status = ?, updated_at = ? WHERE id = ? AND status = ?",
				GroupClosed, time.Now().UTC(), int64(g.ID), GroupPending,
			)
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected == 0 { // 已被支付或已被其它实例关闭
				return nil
			}
			var items []OrderItem
			if err := tx.Where("group_id = ?", int64(g.ID)).Find(&items).Error; err != nil {
				return err
			}
			for _, it := range items {
				if err := catalog.UnlockInTx(tx, it.TenantID, it.SKUID, it.Qty); err != nil {
					return err
				}
				if err := pricing.ReleaseFlashInTx(tx, it.FlashSaleID, it.Qty); err != nil {
					return err
				}
				rel++
			}
			if err := tx.Exec(
				"UPDATE biz_trade_order SET status = ?, updated_at = ? WHERE group_id = ? AND status = ?",
				OrderCancel, time.Now().UTC(), int64(g.ID), OrderPending,
			).Error; err != nil {
				return err
			}
			// 券在结算时已扣次，关单要把次数退回去；核销记录也删掉，
			// 否则 per_member 计数与卡包 usedQty 会把这张废单一直算进去。
			if err := tx.Exec(
				"UPDATE biz_coupon SET used_qty = GREATEST(used_qty - 1, 0) WHERE id IN (SELECT coupon_id FROM biz_coupon_use WHERE group_id = ?)",
				int64(g.ID),
			).Error; err != nil {
				return err
			}
			return tx.Exec("DELETE FROM biz_coupon_use WHERE group_id = ?", int64(g.ID)).Error
		})
		if err != nil {
			return expired, released, err
		}
		if rel > 0 {
			expired++
			released += rel
		}
	}
	return expired, released, nil
}

// startExpireLoop 启动后台超时关单协程；多实例通过缓存租约实现单实例执行。
func startExpireLoop(svc *Service, d *core.Deps) {
	stop := make(chan struct{})
	if d.OnClose != nil {
		d.OnClose(func() { close(stop) })
	}
	go func() {
		t := time.NewTicker(time.Minute)
		defer t.Stop()
		for {
			select {
			case <-stop:
				return
			case now := <-t.C:
				if lk, ok := cache.As[cache.Locker](d.Cache); ok {
					held, err := lk.SetNX(context.Background(), "trade:expire:lock", "1", 50*time.Second)
					if err != nil || !held {
						continue
					}
				}
				if _, _, err := svc.ExpirePending(context.Background(), now, 100); err != nil && d.Log != nil {
					d.Log.Warn("trade: expire pending failed", zap.Error(err))
				}
				if _, _, err := svc.ExpireGroupbuys(context.Background(), now, 50); err != nil && d.Log != nil {
					d.Log.Warn("trade: expire groupbuys failed", zap.Error(err))
				}
			}
		}
	}()
}
