package trade

import (
	"context"
	"encoding/json"
	"strconv"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/event"
	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/modules/pricing"
	"nextMall--git/pkg/idgen"
	payclient "nextMall--git/plugins/payment"
)

// 与支付插件对接的幂等键约定：父单用 "trade_group"/<groupID>，退款用 "trade_refund"/<refundID>。
const (
	payBizType    = "trade_group"
	refundBizType = "trade_refund"
)

func formatGroupBizNo(id idgen.ID) string { return strconv.FormatInt(int64(id), 10) }

// 支付插件的调用接缝：生产环境固定指向插件的进程内 API，单元测试可替换以脱离 sqlmock 编排。
var (
	createPaymentFn = payclient.Create
	queryPaymentFn  = payclient.QueryByBiz
	createRefundFn  = payclient.CreateRefund
)

// Pay 发起支付（异步形态）：创建（或幂等取回）支付单，返回收银台跳转地址。
// 支付结果不再由本接口同步返回——渠道回调 → 支付插件翻状态 → payment.succeeded 事件
// → SubscribePayEvents 里落账；事件丢失时由 PayStatus 主动查询兜底。
func (s *Service) Pay(ctx context.Context, groupID idgen.ID) (*PayResult, error) {
	var g Group
	if err := s.db.WithContext(ctx).Where("id = ?", int64(groupID)).Take(&g).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.group_not_found")
		}
		return nil, err
	}
	out := &PayResult{
		GroupID: g.ID, TotalMinor: g.TotalMinor, Currency: g.Currency, CurrencyExpert: g.CurrencyExpert,
	}
	if g.PayStatus == PayPaid { // 幂等：已支付直接返回既有支付单信息
		out.Status, out.PayStatus = g.Status, g.PayStatus
		if pv, err := queryPaymentFn(ctx, payBizType, formatGroupBizNo(g.ID)); err == nil {
			out.PaymentNo, out.Provider, out.ProviderTxnID = pv.PaymentNo, pv.Channel, pv.ChannelTxnID
		}
		return out, nil
	}
	if g.Status != GroupPending {
		return nil, response.Conflict("trade.group_not_payable")
	}
	// 微信 JSAPI 需要付款人 openid；未绑微信的会员留空，由渠道返回“缺少 payer”错误。
	payerID := ""
	if g.MemberID != 0 {
		if openid, oerr := member.NewService(s.db, nil).OpenIDForMember(ctx, g.MemberID); oerr == nil {
			payerID = openid
		}
	}
	pv, err := createPaymentFn(ctx, payclient.CreateInput{
		BizType: payBizType, BizNo: formatGroupBizNo(g.ID),
		Subject:     "Order " + g.GroupNo,
		AmountMinor: g.TotalMinor, Currency: g.Currency,
		// 收银台"返回商家"回到结账页并带上父单号：页面凭它恢复上下文并轮询支付状态。
		ReturnURL: "/checkout?pay=" + formatGroupBizNo(g.ID),
		PayerID:   payerID,
	})
	if err != nil {
		return nil, err
	}
	if g.PaymentNo != pv.PaymentNo {
		if err := s.db.WithContext(ctx).Model(&Group{}).Where("id = ?", int64(g.ID)).
			Update("payment_no", pv.PaymentNo).Error; err != nil {
			return nil, err
		}
	}
	out.PaymentNo, out.PayURL, out.PayParams = pv.PaymentNo, pv.PayURL, pv.PayParams
	out.Status, out.PayStatus, out.Provider = g.Status, g.PayStatus, pv.Channel
	return out, nil
}

// PayStatus 查询支付状态：本地已支付直接返回；否则向支付插件补查一次
// （渠道侧已付但 payment.succeeded 事件丢失的场景），补查到已支付就地落账。
func (s *Service) PayStatus(ctx context.Context, groupID idgen.ID) (*PayResult, error) {
	var g Group
	if err := s.db.WithContext(ctx).Where("id = ?", int64(groupID)).Take(&g).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.group_not_found")
		}
		return nil, err
	}
	out := &PayResult{
		GroupID: g.ID, Status: g.Status, PayStatus: g.PayStatus,
		TotalMinor: g.TotalMinor, Currency: g.Currency, CurrencyExpert: g.CurrencyExpert,
	}
	if g.PayStatus == PayPaid {
		if pv, err := queryPaymentFn(ctx, payBizType, formatGroupBizNo(g.ID)); err == nil {
			out.PaymentNo, out.Provider, out.ProviderTxnID = pv.PaymentNo, pv.Channel, pv.ChannelTxnID
		}
		return out, nil
	}
	pv, err := queryPaymentFn(ctx, payBizType, formatGroupBizNo(g.ID))
	if err != nil {
		// 还没发起过支付（没有支付单）按未支付返回，不算错误。
		if e, ok := err.(*response.Error); ok && e.Status == 404 {
			return out, nil
		}
		return nil, err
	}
	out.PaymentNo, out.Provider = pv.PaymentNo, pv.Channel
	if pv.Status == payclient.StatusPaid {
		if _, err := s.markGroupPaid(ctx, g.ID); err != nil {
			return nil, err
		}
		out.Status, out.PayStatus = GroupPaid, PayPaid
		out.ProviderTxnID = pv.ChannelTxnID
	}
	return out, nil
}

// markGroupPaid 把父单置为已支付并完成后续（子单翻转、库存扣减、积分与会员累计）。
// 幂等：pay_status 已是 paid 直接返回；事件订阅与主动查询两个入口共用，谁先到谁落账。
func (s *Service) markGroupPaid(ctx context.Context, groupID idgen.ID) (bool, error) {
	applied := false
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var g Group
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(groupID)).Take(&g).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return response.NotFound("trade.group_not_found")
			}
			return err
		}
		// 幂等闸门：已支付重放直接返回；非 pending（已关单）也不再翻转。
		if g.PayStatus == PayPaid || g.Status != GroupPending {
			return nil
		}
		if err := tx.Model(&Group{}).Where("id = ?", int64(g.ID)).
			Updates(map[string]any{"status": GroupPaid, "pay_status": PayPaid}).Error; err != nil {
			return err
		}
		if err := tx.WithContext(tenant.Skip(ctx)).Model(&Order{}).
			Where("group_id = ?", int64(g.ID)).Update("status", OrderPaid).Error; err != nil {
			return err
		}
		var items []OrderItem
		if err := tx.WithContext(tenant.Skip(ctx)).Where("group_id = ?", int64(g.ID)).Find(&items).Error; err != nil {
			return err
		}
		for _, it := range items {
			if err := catalog.ConsumeInTx(tx, it.TenantID, it.SKUID, it.Qty); err != nil {
				return err
			}
		}
		// 支付成功、库存扣减之后才发积分：积分是附加权益，失败只记 0，不回滚支付
		//（内部用 SAVEPOINT 隔离，见 earnPoints）。
		if shouldEarn(g.MemberID) {
			_, _ = s.earnPoints(tx, g.MemberID, g.ID, g.TotalMinor)
			s.addMemberSpend(tx, g.MemberID, g.TotalMinor)
		}
		applied = true
		return nil
	})
	return applied, err
}

// finalizeRefund 把本地退款单落账：回补库存、累计 refunded_minor、翻转订单状态。
// 幂等：已 succeeded 的退款单直接返回；由 Refund 同步路径与 payment.refund.succeeded
// 事件两个入口共用（P0 渠道同步返回，事件路径是为异步渠道预留的）。
func (s *Service) finalizeRefund(ctx context.Context, refundID idgen.ID) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var r Refund
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(refundID)).Take(&r).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return response.NotFound("trade.refund_not_found")
			}
			return err
		}
		if r.Status != RefundPending {
			return nil // 幂等：已落账（或已失败）不动
		}
		var o Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(r.OrderID)).Take(&o).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return response.NotFound("trade.order_not_found")
			}
			return err
		}
		if r.Restocked {
			// 回补库存：按订单行数量加回现存，数量口径与下单扣减一致。
			var items []OrderItem
			if err := tx.Where("trade_order_id = ?", int64(o.ID)).Find(&items).Error; err != nil {
				return err
			}
			for _, it := range items {
				if err := catalog.RestoreInTx(tx, it.TenantID, it.SKUID, it.Qty); err != nil {
					return err
				}
				if err := pricing.ReleaseFlashInTx(tx, it.FlashSaleID, it.Qty); err != nil {
					return err
				}
			}
		}
		refunded := o.RefundedMinor + r.AmountMinor
		updates := map[string]any{"refunded_minor": refunded}
		if refunded >= o.TotalMinor {
			updates["status"] = OrderRefunded
		}
		if err := tx.Model(&Order{}).Where("id = ?", int64(o.ID)).Updates(updates).Error; err != nil {
			return err
		}
		return tx.Model(&Refund{}).Where("id = ?", int64(r.ID)).Update("status", RefundSucceeded).Error
	})
}

// SubscribePayEvents 注册 payment.* 事件订阅：支付成功落账、退款成功落账。
// 在 trade 模块 Register 时调用一次；处理器必须幂等（markGroupPaid/finalizeRefund 已保证）。
func SubscribePayEvents(s *Service) {
	event.Subscribe(event.SubscriberFunc(func(e event.Event) {
		raw, err := json.Marshal(e.Data)
		if err != nil {
			return
		}
		var data payclient.EventData
		if json.Unmarshal(raw, &data) != nil {
			return
		}
		switch e.Name {
		case payclient.EventSucceeded:
			if data.BizType != payBizType {
				return
			}
			id, err := idgen.Parse(data.BizNo)
			if err != nil || id == 0 {
				return
			}
			_, _ = s.markGroupPaid(context.Background(), id)
		case payclient.EventRefundOK:
			if data.BizType != refundBizType {
				return
			}
			id, err := idgen.Parse(data.BizNo)
			if err != nil || id == 0 {
				return
			}
			_ = s.finalizeRefund(context.Background(), id)
		}
	}))
}
