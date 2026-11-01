package settlement

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/database"
	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// 打款批次状态：draft 可取消/可打款；paid / cancelled 终态。
const (
	PayoutDraft     = "draft"
	PayoutPaid      = "paid"
	PayoutCancelled = "cancelled"
)

// PayoutBatch 是一次人工/银行打款的头部快照（租户级）。
type PayoutBatch struct {
	database.TenantModel
	BatchNo         string     `gorm:"column:batch_no"`
	Status          string     `gorm:"column:status"`
	TotalMinor      int64      `gorm:"column:total_minor"`
	Currency        string     `gorm:"column:currency"`
	CurrencyExpert  int        `gorm:"column:currency_expert"`
	SettlementCount int        `gorm:"column:settlement_count"`
	Method          string     `gorm:"column:method"`
	Note            string     `gorm:"column:note"`
	ReceiptNo       string     `gorm:"column:receipt_no"`
	PaidAt          *time.Time `gorm:"column:paid_at"`
}

func (PayoutBatch) TableName() string { return "biz_payout_batch" }

// PayoutItem 把结算单绑定到批次；唯一索引保证同一结算单只能入批一次。
type PayoutItem struct {
	database.TenantModel
	BatchID        idgen.ID `gorm:"column:batch_id"`
	SettlementID   idgen.ID `gorm:"column:settlement_id"`
	AmountMinor    int64    `gorm:"column:amount_minor"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
}

func (PayoutItem) TableName() string { return "biz_payout_item" }

// CreatePayoutForm 是新建打款批次：结算单必须是 confirmed 且同币种。
type CreatePayoutForm struct {
	SettlementIDs []string `json:"settlementIds" binding:"required,min=1,max=100"`
	Method        string   `json:"method" binding:"max=32"`
	Note          string   `json:"note" binding:"max=255"`
}

// PayPayoutForm 标记已打款；回执号人工填写，用于对账与审计。
type PayPayoutForm struct {
	ReceiptNo string `json:"receiptNo" binding:"required,max=100"`
	Note      string `json:"note" binding:"max=255"`
}

// PayoutView 是批次接口表示；列表不带 items，详情带。
type PayoutView struct {
	ID              idgen.ID         `json:"id"`
	BatchNo         string           `json:"batchNo"`
	Status          string           `json:"status"`
	TotalMinor      int64            `json:"totalMinor"`
	Currency        string           `json:"currency"`
	CurrencyExpert  int              `json:"currencyExpert"`
	SettlementCount int              `json:"settlementCount"`
	Method          string           `json:"method"`
	Note            string           `json:"note"`
	ReceiptNo       string           `json:"receiptNo"`
	PaidAt          *time.Time       `json:"paidAt"`
	CreatedAt       time.Time        `json:"createdAt"`
	Items           []PayoutItemView `json:"items,omitempty"`
}

// PayoutItemView 是批次明细；账期来自结算单，便于人工复核。
type PayoutItemView struct {
	SettlementID   idgen.ID `json:"settlementId"`
	PeriodStart    string   `json:"periodStart"`
	PeriodEnd      string   `json:"periodEnd"`
	AmountMinor    int64    `json:"amountMinor"`
	Currency       string   `json:"currency"`
	CurrencyExpert int      `json:"currencyExpert"`
}

func parsePayoutSettlementIDs(values []string) ([]idgen.ID, error) {
	out := make([]idgen.ID, 0, len(values))
	seen := make(map[idgen.ID]bool, len(values))
	for _, raw := range values {
		id, err := idgen.Parse(strings.TrimSpace(raw))
		if err != nil || id == 0 {
			return nil, response.BadRequest("error.bad_request")
		}
		if seen[id] {
			continue
		}
		seen[id] = true
		out = append(out, id)
	}
	if len(out) == 0 {
		return nil, response.BadRequest("settlement.payout_empty")
	}
	if len(out) > 100 {
		return nil, response.BadRequest("settlement.payout_empty")
	}
	return out, nil
}

func newPayoutNo() string {
	buf := make([]byte, 3)
	_, _ = rand.Read(buf)
	return "PO-" + time.Now().UTC().Format("20060102") + "-" + strings.ToUpper(hex.EncodeToString(buf))
}

func payoutView(row *PayoutBatch) PayoutView {
	return PayoutView{
		ID: row.ID, BatchNo: row.BatchNo, Status: row.Status,
		TotalMinor: row.TotalMinor, Currency: row.Currency,
		CurrencyExpert: row.CurrencyExpert, SettlementCount: row.SettlementCount,
		Method: row.Method, Note: row.Note, ReceiptNo: row.ReceiptNo,
		PaidAt: row.PaidAt, CreatedAt: row.CreatedAt,
	}
}

// CreatePayout 创建草稿批次：锁定结算单、校验状态/币种/重复入批，汇总金额。
func (s *Service) CreatePayout(ctx context.Context, f CreatePayoutForm) (*PayoutView, error) {
	ids, err := parsePayoutSettlementIDs(f.SettlementIDs)
	if err != nil {
		return nil, err
	}

	var created *PayoutBatch
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var settlements []Settlement
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id IN ?", ids).Find(&settlements).Error; err != nil {
			return err
		}
		if len(settlements) != len(ids) {
			return response.NotFound("settlement.not_found")
		}

		currency := settlements[0].Currency
		expert := settlements[0].CurrencyExpert
		var total int64
		for i := range settlements {
			if settlements[i].Status != StatusConfirmed {
				return response.Conflict("settlement.settlement_not_confirmed")
			}
			if settlements[i].Currency != currency {
				return response.Conflict("settlement.settlement_currency_mismatch")
			}
			total += settlements[i].NetMinor
		}

		var used int64
		if err := tx.Model(&PayoutItem{}).Where("settlement_id IN ?", ids).Count(&used).Error; err != nil {
			return err
		}
		if used > 0 {
			return response.Conflict("settlement.settlement_already_in_payout")
		}

		batch := &PayoutBatch{
			BatchNo: newPayoutNo(), Status: PayoutDraft, TotalMinor: total,
			Currency: currency, CurrencyExpert: expert, SettlementCount: len(settlements),
			Method: strings.TrimSpace(f.Method), Note: strings.TrimSpace(f.Note),
		}
		if err := tx.Create(batch).Error; err != nil {
			return err
		}
		items := make([]PayoutItem, len(settlements))
		for i := range settlements {
			items[i] = PayoutItem{
				BatchID: batch.ID, SettlementID: settlements[i].ID,
				AmountMinor: settlements[i].NetMinor,
				Currency:    settlements[i].Currency, CurrencyExpert: settlements[i].CurrencyExpert,
			}
			items[i].TenantID = settlements[i].TenantID
		}
		if err := tx.Create(&items).Error; err != nil {
			if isDuplicateKey(err) {
				return response.Conflict("settlement.settlement_already_in_payout")
			}
			return err
		}
		created = batch
		return nil
	})
	if err != nil {
		return nil, err
	}
	return s.payoutDetail(ctx, created.ID)
}

// ListPayouts 分页列出本租户打款批次。
func (s *Service) ListPayouts(ctx context.Context, status string, page, size int) ([]PayoutView, int64, error) {
	q := s.db.WithContext(ctx).Model(&PayoutBatch{})
	if st := strings.ToLower(strings.TrimSpace(status)); st != "" {
		q = q.Where("status = ?", st)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []PayoutBatch
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]PayoutView, len(rows))
	for i := range rows {
		out[i] = payoutView(&rows[i])
	}
	return out, total, nil
}

// GetPayout 取批次详情（含结算单账期与金额）。
func (s *Service) GetPayout(ctx context.Context, id idgen.ID) (*PayoutView, error) {
	return s.payoutDetail(ctx, id)
}

// PayPayout 标记已打款：批次与结算单在同一事务内变为 paid，任何结算单状态变化都回滚整批。
func (s *Service) PayPayout(ctx context.Context, id idgen.ID, f PayPayoutForm) (*PayoutView, error) {
	receipt := strings.TrimSpace(f.ReceiptNo)
	if receipt == "" {
		return nil, response.BadRequest("settlement.payout_receipt_required")
	}
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var batch PayoutBatch
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(id)).Take(&batch).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return response.NotFound("settlement.payout_not_found")
			}
			return err
		}
		if batch.Status != PayoutDraft {
			return response.Conflict("settlement.payout_not_draft")
		}
		var items []PayoutItem
		if err := tx.Where("batch_id = ?", int64(batch.ID)).Find(&items).Error; err != nil {
			return err
		}
		if len(items) == 0 {
			return response.Conflict("settlement.payout_empty")
		}
		ids := make([]idgen.ID, len(items))
		for i := range items {
			ids[i] = items[i].SettlementID
		}
		res := tx.Model(&Settlement{}).
			Where("id IN ? AND status = ?", ids, StatusConfirmed).
			Update("status", StatusPaid)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected != int64(len(items)) {
			return response.Conflict("settlement.payout_settlement_changed")
		}
		now := time.Now().UTC()
		updates := map[string]any{
			"status": PayoutPaid, "receipt_no": receipt, "paid_at": now,
		}
		if note := strings.TrimSpace(f.Note); note != "" {
			updates["note"] = note
		}
		changed := tx.Model(&PayoutBatch{}).
			Where("id = ? AND status = ?", int64(batch.ID), PayoutDraft).
			Updates(updates)
		if changed.Error != nil {
			return changed.Error
		}
		if changed.RowsAffected == 0 {
			return response.Conflict("settlement.payout_not_draft")
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return s.payoutDetail(ctx, id)
}

// CancelPayout 取消草稿批次：删除明细，结算单回到可重新入批状态；批次头保留快照。
func (s *Service) CancelPayout(ctx context.Context, id idgen.ID) (*PayoutView, error) {
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var batch PayoutBatch
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(id)).Take(&batch).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return response.NotFound("settlement.payout_not_found")
			}
			return err
		}
		if batch.Status != PayoutDraft {
			return response.Conflict("settlement.payout_not_draft")
		}
		if err := tx.Where("batch_id = ?", int64(batch.ID)).Delete(&PayoutItem{}).Error; err != nil {
			return err
		}
		return tx.Model(&PayoutBatch{}).
			Where("id = ? AND status = ?", int64(batch.ID), PayoutDraft).
			Update("status", PayoutCancelled).Error
	})
	if err != nil {
		return nil, err
	}
	return s.payoutDetail(ctx, id)
}

func (s *Service) payoutDetail(ctx context.Context, id idgen.ID) (*PayoutView, error) {
	var batch PayoutBatch
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&batch).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("settlement.payout_not_found")
		}
		return nil, err
	}
	view := payoutView(&batch)
	var items []PayoutItem
	if err := s.db.WithContext(ctx).Where("batch_id = ?", int64(batch.ID)).Order("id").Find(&items).Error; err != nil {
		return nil, err
	}
	if len(items) == 0 {
		return &view, nil
	}
	ids := make([]idgen.ID, len(items))
	for i := range items {
		ids[i] = items[i].SettlementID
	}
	var settlements []Settlement
	if err := s.db.WithContext(ctx).Where("id IN ?", ids).Find(&settlements).Error; err != nil {
		return nil, err
	}
	byID := make(map[idgen.ID]Settlement, len(settlements))
	for i := range settlements {
		byID[settlements[i].ID] = settlements[i]
	}
	view.Items = make([]PayoutItemView, 0, len(items))
	for i := range items {
		item := PayoutItemView{
			SettlementID: items[i].SettlementID, AmountMinor: items[i].AmountMinor,
			Currency: items[i].Currency, CurrencyExpert: items[i].CurrencyExpert,
		}
		if settlement, ok := byID[items[i].SettlementID]; ok {
			item.PeriodStart = settlement.PeriodStart.Format("2006-01-02")
			item.PeriodEnd = settlement.PeriodEnd.Format("2006-01-02")
		}
		view.Items = append(view.Items, item)
	}
	return &view, nil
}

func isDuplicateKey(err error) bool {
	if err == nil {
		return false
	}
	text := strings.ToLower(err.Error())
	return strings.Contains(text, "duplicate") || strings.Contains(text, "unique constraint")
}

// ---- HTTP ----

// CreatePayout POST /payouts
func (h *Handler) CreatePayout(c *gin.Context) {
	var f CreatePayoutForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreatePayout(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ListPayouts GET /payouts?status=
func (h *Handler) ListPayouts(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListPayouts(c.Request.Context(), c.Query("status"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// GetPayout GET /payouts/:id
func (h *Handler) GetPayout(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.GetPayout(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// PayPayout POST /payouts/:id/pay
func (h *Handler) PayPayout(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	var f PayPayoutForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.PayPayout(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// CancelPayout POST /payouts/:id/cancel
func (h *Handler) CancelPayout(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.CancelPayout(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
