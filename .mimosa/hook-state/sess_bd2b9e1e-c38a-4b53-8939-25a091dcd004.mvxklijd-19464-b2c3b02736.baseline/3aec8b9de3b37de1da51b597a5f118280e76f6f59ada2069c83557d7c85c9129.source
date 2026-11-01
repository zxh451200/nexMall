package shop

import (
	"context"
	"encoding/json"
	"errors"
	"regexp"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

const maxKYCDocuments = 10

var (
	kycEmailRe = regexp.MustCompile(`^[^@\s]+@[^@\s]+\.[^@\s]+$`)
	kycDocURL  = regexp.MustCompile(`^(https://|/)`)
)

// KYCForm 是商家保存资质草稿的请求体；提交时由服务层做完整性校验。
type KYCForm struct {
	LegalName         string   `json:"legalName" binding:"max=200"`
	RegistrationNo    string   `json:"registrationNo" binding:"max=64"`
	Country           string   `json:"country" binding:"max=2"`
	BusinessType      string   `json:"businessType" binding:"max=64"`
	ContactName       string   `json:"contactName" binding:"max=64"`
	ContactPhone      string   `json:"contactPhone" binding:"max=32"`
	ContactEmail      string   `json:"contactEmail" binding:"max=100"`
	DocType           string   `json:"docType" binding:"max=32"`
	DocNo             string   `json:"docNo" binding:"max=64"`
	Documents         []string `json:"documents" binding:"max=10,dive,max=500"`
	PayoutBankName    string   `json:"payoutBankName" binding:"max=100"`
	PayoutAccountName string   `json:"payoutAccountName" binding:"max=100"`
	PayoutAccountNo   string   `json:"payoutAccountNo" binding:"max=64"`
}

// KYCReviewForm 是平台审核请求；驳回时 note 必填。
type KYCReviewForm struct {
	Note string `json:"note" binding:"max=255"`
}

// KYCView 是资质档案的接口表示；editable 由状态推导，前端不要自行拼规则。
type KYCView struct {
	ID                idgen.ID   `json:"id"`
	TenantID          idgen.ID   `json:"tenantId"`
	LegalName         string     `json:"legalName"`
	RegistrationNo    string     `json:"registrationNo"`
	Country           string     `json:"country"`
	BusinessType      string     `json:"businessType"`
	ContactName       string     `json:"contactName"`
	ContactPhone      string     `json:"contactPhone"`
	ContactEmail      string     `json:"contactEmail"`
	DocType           string     `json:"docType"`
	DocNo             string     `json:"docNo"`
	Documents         []string   `json:"documents"`
	PayoutBankName    string     `json:"payoutBankName"`
	PayoutAccountName string     `json:"payoutAccountName"`
	PayoutAccountNo   string     `json:"payoutAccountNo"`
	Status            string     `json:"status"`
	ReviewNote        string     `json:"reviewNote"`
	SubmittedAt       *time.Time `json:"submittedAt"`
	ReviewedAt        *time.Time `json:"reviewedAt"`
	UpdatedAt         time.Time  `json:"updatedAt"`
	Editable          bool       `json:"editable"`
}

func normalizeKYCDocuments(values []string) (string, error) {
	docs := make([]string, 0, len(values))
	for _, raw := range values {
		value := strings.TrimSpace(raw)
		if value == "" {
			continue
		}
		if len(value) > 500 || !kycDocURL.MatchString(value) || strings.ContainsAny(value, "\r\n") {
			return "", response.BadRequest("shop.kyc_docs_invalid")
		}
		docs = append(docs, value)
	}
	if len(docs) > maxKYCDocuments {
		return "", response.BadRequest("shop.kyc_docs_invalid")
	}
	body, err := json.Marshal(docs)
	if err != nil {
		return "", err
	}
	return string(body), nil
}

func parseKYCDocuments(raw string) []string {
	var docs []string
	if err := json.Unmarshal([]byte(raw), &docs); err != nil {
		return []string{}
	}
	return docs
}

func kycEditable(status string) bool {
	return status == "" || status == KYCDraft || status == KYCRejected
}

func kycView(row *MerchantKYC) KYCView {
	return KYCView{
		ID: row.ID, TenantID: row.TenantID, LegalName: row.LegalName,
		RegistrationNo: row.RegistrationNo, Country: row.Country, BusinessType: row.BusinessType,
		ContactName: row.ContactName, ContactPhone: row.ContactPhone, ContactEmail: row.ContactEmail,
		DocType: row.DocType, DocNo: row.DocNo, Documents: parseKYCDocuments(row.Documents),
		PayoutBankName: row.PayoutBankName, PayoutAccountName: row.PayoutAccountName,
		PayoutAccountNo: row.PayoutAccountNo, Status: row.Status, ReviewNote: row.ReviewNote,
		SubmittedAt: row.SubmittedAt, ReviewedAt: row.ReviewedAt, UpdatedAt: row.UpdatedAt,
		Editable: kycEditable(row.Status),
	}
}

func emptyKYCView() KYCView {
	return KYCView{Documents: []string{}, Status: KYCDraft, Editable: true}
}

func (s *Service) GetKYC(ctx context.Context) (*KYCView, error) {
	var row MerchantKYC
	if err := s.db.WithContext(ctx).Order("id").Take(&row).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			view := emptyKYCView()
			return &view, nil
		}
		return nil, err
	}
	view := kycView(&row)
	return &view, nil
}

// SaveKYC 保存草稿；pending/approved 状态不允许改资料。
func (s *Service) SaveKYC(ctx context.Context, f KYCForm) (*KYCView, error) {
	documents, err := normalizeKYCDocuments(f.Documents)
	if err != nil {
		return nil, err
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var row MerchantKYC
		err := tx.Order("id").Take(&row).Error
		create := errors.Is(err, gorm.ErrRecordNotFound)
		if err != nil && !create {
			return err
		}
		if !create && !kycEditable(row.Status) {
			return response.Conflict("shop.kyc_locked")
		}
		row.LegalName = strings.TrimSpace(f.LegalName)
		row.RegistrationNo = strings.TrimSpace(f.RegistrationNo)
		row.Country = strings.ToUpper(strings.TrimSpace(f.Country))
		row.BusinessType = strings.TrimSpace(f.BusinessType)
		row.ContactName = strings.TrimSpace(f.ContactName)
		row.ContactPhone = strings.TrimSpace(f.ContactPhone)
		row.ContactEmail = strings.TrimSpace(f.ContactEmail)
		row.DocType = strings.TrimSpace(f.DocType)
		row.DocNo = strings.TrimSpace(f.DocNo)
		row.Documents = documents
		row.PayoutBankName = strings.TrimSpace(f.PayoutBankName)
		row.PayoutAccountName = strings.TrimSpace(f.PayoutAccountName)
		row.PayoutAccountNo = strings.TrimSpace(f.PayoutAccountNo)
		if create {
			row.Status = KYCDraft
			return tx.Create(&row).Error
		}
		return tx.Save(&row).Error
	})
	if err != nil {
		return nil, err
	}
	return s.GetKYC(ctx)
}

// SubmitKYC 提交审核：完整性校验通过后进入 pending；rejected 可重新提交。
func (s *Service) SubmitKYC(ctx context.Context) (*KYCView, error) {
	var row MerchantKYC
	if err := s.db.WithContext(ctx).Order("id").Take(&row).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.BadRequest("shop.kyc_incomplete")
		}
		return nil, err
	}
	if !kycEditable(row.Status) {
		return nil, response.Conflict("shop.kyc_locked")
	}
	if row.LegalName == "" || row.RegistrationNo == "" || len(row.Country) != 2 ||
		row.ContactName == "" || row.ContactPhone == "" || !kycEmailRe.MatchString(row.ContactEmail) ||
		row.PayoutBankName == "" || row.PayoutAccountName == "" || row.PayoutAccountNo == "" ||
		len(parseKYCDocuments(row.Documents)) == 0 {
		return nil, response.BadRequest("shop.kyc_incomplete")
	}
	now := time.Now().UTC()
	res := s.db.WithContext(ctx).Model(&MerchantKYC{}).
		Where("id = ? AND status IN ?", int64(row.ID), []string{KYCDraft, KYCRejected, ""}).
		Updates(map[string]any{
			"status": KYCPending, "submitted_at": now, "review_note": "",
		})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, response.Conflict("shop.kyc_locked")
	}
	return s.GetKYC(ctx)
}

// ListKYC 平台运营跨租户查看待审核/全部资质。
func (s *Service) ListKYC(ctx context.Context, status string, page, size int) ([]KYCView, int64, error) {
	q := s.db.WithContext(tenant.Skip(ctx)).Model(&MerchantKYC{})
	if value := strings.ToLower(strings.TrimSpace(status)); value != "" {
		q = q.Where("status = ?", value)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []MerchantKYC
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]KYCView, len(rows))
	for i := range rows {
		out[i] = kycView(&rows[i])
	}
	return out, total, nil
}

// GetAdminKYC 平台运营按 ID 查看任一租户资质。
func (s *Service) GetAdminKYC(ctx context.Context, id idgen.ID) (*KYCView, error) {
	var row MerchantKYC
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(id)).Take(&row).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("shop.kyc_not_found")
		}
		return nil, err
	}
	view := kycView(&row)
	return &view, nil
}

// ReviewKYC 平台审核：只允许 pending；驳回必须写原因。
func (s *Service) ReviewKYC(ctx context.Context, id idgen.ID, action string, f KYCReviewForm) (*KYCView, error) {
	note := strings.TrimSpace(f.Note)
	status := ""
	switch action {
	case "approve":
		status = KYCApproved
	case "reject":
		if note == "" {
			return nil, response.BadRequest("shop.kyc_note_required")
		}
		status = KYCRejected
	default:
		return nil, response.BadRequest("error.bad_request")
	}
	now := time.Now().UTC()
	res := s.db.WithContext(tenant.Skip(ctx)).Model(&MerchantKYC{}).
		Where("id = ? AND status = ?", int64(id), KYCPending).
		Updates(map[string]any{"status": status, "review_note": note, "reviewed_at": now})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		if _, err := s.GetAdminKYC(ctx, id); err != nil {
			return nil, err
		}
		return nil, response.Conflict("shop.kyc_not_pending")
	}
	return s.GetAdminKYC(ctx, id)
}

// ---- HTTP ----

// GetKYC GET /merchant/kyc
func (h *Handler) GetKYC(c *gin.Context) {
	view, err := h.svc.GetKYC(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, view)
}

// SaveKYC PUT /merchant/kyc
func (h *Handler) SaveKYC(c *gin.Context) {
	var f KYCForm
	if !response.BindJSON(c, &f) {
		return
	}
	view, err := h.svc.SaveKYC(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, view)
}

// SubmitKYC POST /merchant/kyc/submit
func (h *Handler) SubmitKYC(c *gin.Context) {
	view, err := h.svc.SubmitKYC(c.Request.Context())
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, view)
}

// AdminListKYC GET /admin/kycs?status=
func (h *Handler) AdminListKYC(c *gin.Context) {
	page, size := response.ParsePage(c)
	list, total, err := h.svc.ListKYC(c.Request.Context(), c.Query("status"), page, size)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// AdminGetKYC GET /admin/kycs/:id
func (h *Handler) AdminGetKYC(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	view, err := h.svc.GetAdminKYC(c.Request.Context(), id)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, view)
}

// AdminApproveKYC POST /admin/kycs/:id/approve
func (h *Handler) AdminApproveKYC(c *gin.Context) { h.reviewKYC(c, "approve") }

// AdminRejectKYC POST /admin/kycs/:id/reject
func (h *Handler) AdminRejectKYC(c *gin.Context) { h.reviewKYC(c, "reject") }

func (h *Handler) reviewKYC(c *gin.Context, action string) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var f KYCReviewForm
	if c.Request.ContentLength != 0 {
		if !response.BindJSON(c, &f) {
			return
		}
	}
	view, err := h.svc.ReviewKYC(c.Request.Context(), id, action, f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, view)
}
