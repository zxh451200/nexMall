package trade

import (
	"context"
	"errors"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/database"
	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/member"
	"nextMall--git/pkg/idgen"
)

const (
	ReturnRequested = "requested"
	ReturnApproved  = "approved"
	ReturnRejected  = "rejected"
	ReturnCancelled = "cancelled"
)

// ReturnRequest 是会员发起的退货/退款申请。审核通过后才创建 biz_refund 并调用支付渠道退款，
// 申请本身不冻结金额；open_order_id 只在 requested 时等于 order_id，用于唯一约束防止重复申请。
type ReturnRequest struct {
	database.TenantModel
	OrderID        idgen.ID   `gorm:"column:order_id"`
	GroupID        idgen.ID   `gorm:"column:group_id"`
	MemberID       idgen.ID   `gorm:"column:member_id"`
	Reason         string     `gorm:"column:reason"`
	AmountMinor    int64      `gorm:"column:amount_minor"`
	Currency       string     `gorm:"column:currency"`
	CurrencyExpert int        `gorm:"column:currency_expert"`
	Status         string     `gorm:"column:status"`
	DecisionNote   string     `gorm:"column:decision_note"`
	RefundID       idgen.ID   `gorm:"column:refund_id"`
	OpenOrderID    *int64     `gorm:"column:open_order_id"`
	DecidedAt      *time.Time `gorm:"column:decided_at"`
}

func (ReturnRequest) TableName() string { return "biz_return_request" }

// CreateReturnForm 是会员退货申请；amountMinor=0 表示按当前剩余可退金额申请全额。
type CreateReturnForm struct {
	Reason      string `json:"reason" binding:"required,max=255"`
	AmountMinor int64  `json:"amountMinor" binding:"gte=0"`
}

// DecideReturnForm 是商家审核参数；restock=true 时在退款成功后把订单行回补库存。
type DecideReturnForm struct {
	Note    string `json:"note" binding:"max=255"`
	Restock bool   `json:"restock"`
}

// ReturnView 是退货申请的公开表示；orderNo 便于两端口展示。
type ReturnView struct {
	ID             idgen.ID   `json:"id"`
	OrderID        idgen.ID   `json:"orderId"`
	GroupID        idgen.ID   `json:"groupId"`
	OrderNo        string     `json:"orderNo"`
	MemberID       idgen.ID   `json:"memberId"`
	Reason         string     `json:"reason"`
	AmountMinor    int64      `json:"amountMinor"`
	Currency       string     `json:"currency"`
	CurrencyExpert int        `json:"currencyExpert"`
	Status         string     `json:"status"`
	DecisionNote   string     `json:"decisionNote"`
	RefundID       idgen.ID   `json:"refundId"`
	DecidedAt      *time.Time `json:"decidedAt"`
	CreatedAt      time.Time  `json:"createdAt"`
}

func returnableStatus(status string) bool {
	return status == OrderPaid || status == OrderShipped || status == OrderDone
}

// returnAmount 校验申请金额：0 表示剩余全额；其余必须落在 (0, remaining]。
func returnAmount(total, refunded, requested int64) (int64, error) {
	remaining := total - refunded
	if remaining <= 0 {
		return 0, response.Conflict("trade.order_refunded")
	}
	if requested < 0 || requested > remaining {
		return 0, response.BadRequest("trade.refund_exceeded")
	}
	if requested == 0 {
		return remaining, nil
	}
	return requested, nil
}

func isUniqueViolation(err error) bool {
	if err == nil {
		return false
	}
	text := strings.ToLower(err.Error())
	return strings.Contains(text, "duplicate") || strings.Contains(text, "unique constraint")
}

func returnView(row *ReturnRequest, orderNo string) ReturnView {
	return ReturnView{
		ID: row.ID, OrderID: row.OrderID, GroupID: row.GroupID, OrderNo: orderNo,
		MemberID: row.MemberID,
		Reason:   row.Reason, AmountMinor: row.AmountMinor,
		Currency: row.Currency, CurrencyExpert: row.CurrencyExpert,
		Status: row.Status, DecisionNote: row.DecisionNote,
		RefundID: row.RefundID, DecidedAt: row.DecidedAt, CreatedAt: row.CreatedAt,
	}
}

// CreateReturn 会员对某个子订单发起退货/退款申请；同一订单同时只能有一个待审核申请。
func (s *Service) CreateReturn(ctx context.Context, memberID, orderID idgen.ID, f CreateReturnForm) (*ReturnView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	reason := strings.TrimSpace(f.Reason)
	if reason == "" {
		return nil, response.BadRequest("trade.return_reason_required")
	}

	skip := tenant.Skip(ctx)
	var created *ReturnRequest
	var orderNo string
	err := s.db.WithContext(skip).Transaction(func(tx *gorm.DB) error {
		var order Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(orderID)).Take(&order).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return response.NotFound("trade.order_not_found")
			}
			return err
		}
		var group Group
		if err := tx.Where("id = ? AND member_id = ?", int64(order.GroupID), int64(memberID)).Take(&group).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return response.NotFound("trade.order_not_found")
			}
			return err
		}
		if !returnableStatus(order.Status) {
			return response.Conflict("trade.order_not_returnable")
		}
		amount, err := returnAmount(order.TotalMinor, order.RefundedMinor, f.AmountMinor)
		if err != nil {
			return err
		}

		var open int64
		if err := tx.Model(&ReturnRequest{}).
			Where("order_id = ? AND status = ?", int64(order.ID), ReturnRequested).
			Count(&open).Error; err != nil {
			return err
		}
		if open > 0 {
			return response.Conflict("trade.return_already_open")
		}

		openID := int64(order.ID)
		row := &ReturnRequest{
			OrderID: order.ID, GroupID: order.GroupID, MemberID: memberID,
			Reason: reason, AmountMinor: amount,
			Currency: order.Currency, CurrencyExpert: order.CurrencyExpert,
			Status: ReturnRequested, OpenOrderID: &openID,
		}
		row.TenantID = order.TenantID
		if err := tx.Create(row).Error; err != nil {
			if isUniqueViolation(err) {
				return response.Conflict("trade.return_already_open")
			}
			return err
		}
		created = row
		orderNo = order.OrderNo
		return nil
	})
	if err != nil {
		return nil, err
	}
	view := returnView(created, orderNo)
	return &view, nil
}

// MemberReturns 列出会员自己的全部退货申请。
func (s *Service) MemberReturns(ctx context.Context, memberID idgen.ID, page, size int) ([]ReturnView, int64, error) {
	if memberID == 0 {
		return nil, 0, response.Unauthorized("member.unauthorized")
	}
	skip := tenant.Skip(ctx)
	q := s.db.WithContext(skip).Model(&ReturnRequest{}).Where("member_id = ?", int64(memberID))
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []ReturnRequest
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	views, err := s.returnViews(ctx, rows)
	return views, total, err
}

// MemberOrderReturns 返回某会员某子订单的退货申请记录。
func (s *Service) MemberOrderReturns(ctx context.Context, memberID, orderID idgen.ID) ([]ReturnView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	skip := tenant.Skip(ctx)
	var order Order
	if err := s.db.WithContext(skip).Where("id = ?", int64(orderID)).Take(&order).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	var group Group
	if err := s.db.WithContext(skip).Where("id = ? AND member_id = ?", int64(order.GroupID), int64(memberID)).Take(&group).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	var rows []ReturnRequest
	if err := s.db.WithContext(skip).Where("order_id = ?", int64(orderID)).Order("id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	return s.returnViews(ctx, rows)
}

// MemberReturn 取会员自己的一个申请。
func (s *Service) MemberReturn(ctx context.Context, memberID, id idgen.ID) (*ReturnView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	var row ReturnRequest
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Where("id = ? AND member_id = ?", int64(id), int64(memberID)).Take(&row).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("trade.return_not_found")
		}
		return nil, err
	}
	return s.returnViewOne(ctx, row)
}

// CancelReturn 会员撤销待审核申请；已审核的申请不可撤销。
func (s *Service) CancelReturn(ctx context.Context, memberID, id idgen.ID) (*ReturnView, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	now := time.Now().UTC()
	res := s.db.WithContext(tenant.Skip(ctx)).Model(&ReturnRequest{}).
		Where("id = ? AND member_id = ? AND status = ?", int64(id), int64(memberID), ReturnRequested).
		Updates(map[string]any{
			"status": ReturnCancelled, "open_order_id": nil,
			"decided_at": now, "decision_note": "cancelled by member",
		})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		var row ReturnRequest
		if err := s.db.WithContext(tenant.Skip(ctx)).
			Where("id = ? AND member_id = ?", int64(id), int64(memberID)).Take(&row).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return nil, response.NotFound("trade.return_not_found")
			}
			return nil, err
		}
		return nil, response.Conflict("trade.return_not_pending")
	}
	return s.MemberReturn(ctx, memberID, id)
}

// ListReturns 商家按状态分页查看本租户的退货申请。
func (s *Service) ListReturns(ctx context.Context, status string, page, size int) ([]ReturnView, int64, error) {
	q := s.db.WithContext(ctx).Model(&ReturnRequest{})
	if status = strings.TrimSpace(status); status != "" {
		q = q.Where("status = ?", status)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []ReturnRequest
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	views, err := s.returnViews(ctx, rows)
	return views, total, err
}

// GetReturn 商家查看本租户的一个申请。
func (s *Service) GetReturn(ctx context.Context, id idgen.ID) (*ReturnView, error) {
	var row ReturnRequest
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&row).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("trade.return_not_found")
		}
		return nil, err
	}
	return s.returnViewOne(ctx, row)
}

// ApproveReturn 审核通过：复用 Refund（渠道退款 + 可选库存回补），再把申请置 approved。
// 退款与状态更新不在同一事务：通过后若状态更新失败，重试会命中同一退款幂等键，不会重复打款。
func (s *Service) ApproveReturn(ctx context.Context, id idgen.ID, f DecideReturnForm) (*ReturnView, error) {
	var req ReturnRequest
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&req).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("trade.return_not_found")
		}
		return nil, err
	}
	if req.Status != ReturnRequested {
		return nil, response.Conflict("trade.return_not_pending")
	}
	refund, err := s.Refund(ctx, req.OrderID, RefundForm{
		AmountMinor: req.AmountMinor, Reason: req.Reason,
		IdemKey: "rma_" + strconv.FormatInt(int64(req.ID), 10),
		Restock: f.Restock,
	})
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	note := strings.TrimSpace(f.Note)
	if note == "" {
		note = "approved"
	}
	res := s.db.WithContext(ctx).Model(&ReturnRequest{}).
		Where("id = ? AND status = ?", int64(req.ID), ReturnRequested).
		Updates(map[string]any{
			"status": ReturnApproved, "refund_id": int64(refund.ID),
			"decided_at": now, "open_order_id": nil, "decision_note": note,
		})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, response.Conflict("trade.return_already_decided")
	}
	return s.GetReturn(ctx, req.ID)
}

// RejectReturn 审核驳回；仅待审核申请可驳回。
func (s *Service) RejectReturn(ctx context.Context, id idgen.ID, f DecideReturnForm) (*ReturnView, error) {
	now := time.Now().UTC()
	note := strings.TrimSpace(f.Note)
	if note == "" {
		note = "rejected"
	}
	res := s.db.WithContext(ctx).Model(&ReturnRequest{}).
		Where("id = ? AND status = ?", int64(id), ReturnRequested).
		Updates(map[string]any{
			"status": ReturnRejected, "decided_at": now,
			"open_order_id": nil, "decision_note": note,
		})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		if _, err := s.GetReturn(ctx, id); err != nil {
			return nil, err
		}
		return nil, response.Conflict("trade.return_not_pending")
	}
	return s.GetReturn(ctx, id)
}

func (s *Service) returnViewOne(ctx context.Context, row ReturnRequest) (*ReturnView, error) {
	orderNos := map[idgen.ID]string{}
	var order Order
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(row.OrderID)).Take(&order).Error; err == nil {
		orderNos[order.ID] = order.OrderNo
	}
	view := returnView(&row, orderNos[row.OrderID])
	return &view, nil
}

// returnViews 批量补订单号，避免列表 N+1。
func (s *Service) returnViews(ctx context.Context, rows []ReturnRequest) ([]ReturnView, error) {
	out := make([]ReturnView, 0, len(rows))
	if len(rows) == 0 {
		return out, nil
	}
	ids := make([]idgen.ID, 0, len(rows))
	seen := make(map[idgen.ID]bool, len(rows))
	for i := range rows {
		if !seen[rows[i].OrderID] {
			seen[rows[i].OrderID] = true
			ids = append(ids, rows[i].OrderID)
		}
	}
	var orders []Order
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id IN ?", ids).Find(&orders).Error; err != nil {
		return nil, err
	}
	orderNos := make(map[idgen.ID]string, len(orders))
	for i := range orders {
		orderNos[orders[i].ID] = orders[i].OrderNo
	}
	for i := range rows {
		out = append(out, returnView(&rows[i], orderNos[rows[i].OrderID]))
	}
	return out, nil
}

// ---- HTTP ----

// CreateReturn POST /mall/member/orders/:id/returns
func (h *Handler) CreateReturn(c *gin.Context) {
	memberID := member.MemberID(c)
	orderID, err := idgen.Parse(c.Param("id"))
	if err != nil || orderID == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	var f CreateReturnForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.CreateReturn(c.Request.Context(), memberID, orderID, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// MemberReturns GET /mall/member/returns
func (h *Handler) MemberReturns(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.MemberReturns(c.Request.Context(), member.MemberID(c), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// MemberOrderReturns GET /mall/member/orders/:id/returns
func (h *Handler) MemberOrderReturns(c *gin.Context) {
	orderID, err := idgen.Parse(c.Param("id"))
	if err != nil || orderID == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	list, err := h.svc.MemberOrderReturns(c.Request.Context(), member.MemberID(c), orderID)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, list)
}

// MemberReturn GET /mall/member/returns/:id
func (h *Handler) MemberReturn(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.MemberReturn(c.Request.Context(), member.MemberID(c), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// CancelReturn POST /mall/member/returns/:id/cancel
func (h *Handler) CancelReturn(c *gin.Context) {
	id, err := idgen.Parse(c.Param("id"))
	if err != nil || id == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	v, err := h.svc.CancelReturn(c.Request.Context(), member.MemberID(c), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ListReturns GET /returns?status=
func (h *Handler) ListReturns(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListReturns(c.Request.Context(), c.Query("status"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// GetReturn GET /returns/:id
func (h *Handler) GetReturn(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	v, err := h.svc.GetReturn(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// ApproveReturn POST /returns/:id/approve
func (h *Handler) ApproveReturn(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f DecideReturnForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.ApproveReturn(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// RejectReturn POST /returns/:id/reject
func (h *Handler) RejectReturn(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f DecideReturnForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.RejectReturn(c.Request.Context(), id, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
