package member

import (
	"context"
	"errors"
	"fmt"
	"html"
	"log"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/internal/pkg/mail"
	"nextMall--git/pkg/idgen"
)

const (
	verifyPurpose    = "verify_email"
	verifyTokenTTL   = 24 * time.Hour
	verifyLinkSuffix = "/account/verify?token="
)

// VerifyEmailForm 是邮箱验证请求：token 来自邮件链接，不需要登录态。
type VerifyEmailForm struct {
	Token string `json:"token" binding:"required,max=128"`
}

// VerifyEmail 校验一次性验证令牌并把账号标记为已验证。
func (s *Service) VerifyEmail(ctx context.Context, rawToken string) error {
	raw := strings.TrimSpace(rawToken)
	if raw == "" {
		return response.BadRequest("member.verify_invalid")
	}
	now := time.Now().UTC()
	var rec MemberToken
	err := s.db.WithContext(ctx).
		Where("token_hash = ? AND purpose = ?", hashToken(raw), verifyPurpose).Take(&rec).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return response.BadRequest("member.verify_invalid")
	}
	if err != nil {
		return err
	}
	if rec.UsedAt != nil || !now.Before(rec.ExpiresAt) {
		return response.BadRequest("member.verify_invalid")
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		res := tx.Model(&MemberToken{}).Where("id = ? AND used_at IS NULL", int64(rec.ID)).
			Update("used_at", now)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return response.BadRequest("member.verify_invalid")
		}
		mres := tx.Model(&Member{}).Where("id = ? AND status = ?", int64(rec.MemberID), StatusActive).
			Update("email_verified", true)
		if mres.Error != nil {
			return mres.Error
		}
		if mres.RowsAffected == 0 {
			return response.BadRequest("member.verify_invalid")
		}
		return nil
	})
}

// SendEmailVerification 重新发送验证邮件；已验证的账号直接返回成功且不发信。
func (s *Service) SendEmailVerification(ctx context.Context, memberID idgen.ID) error {
	var m Member
	if err := s.db.WithContext(ctx).Where("id = ?", int64(memberID)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return response.NotFound("member.not_found")
		}
		return err
	}
	if m.Status != StatusActive {
		return response.Unauthorized("member.unauthorized")
	}
	if m.EmailVerified {
		return nil
	}
	return s.sendVerification(ctx, &m)
}

func (s *Service) sendVerificationQuietly(ctx context.Context, m *Member) {
	if err := s.sendVerification(ctx, m); err != nil {
		log.Printf("member: verification mail failed: %v", err)
	}
}

// sendVerification 生成 24 小时有效的验证令牌；再次发送会让旧链接失效。
func (s *Service) sendVerification(ctx context.Context, m *Member) error {
	raw, err := newResetToken()
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	if err := s.db.WithContext(ctx).Model(&MemberToken{}).
		Where("member_id = ? AND purpose = ? AND used_at IS NULL", int64(m.ID), verifyPurpose).
		Update("used_at", now).Error; err != nil {
		return err
	}
	rec := &MemberToken{
		MemberID: m.ID, Purpose: verifyPurpose,
		TokenHash: hashToken(raw), ExpiresAt: now.Add(verifyTokenTTL),
	}
	if err := s.db.WithContext(ctx).Create(rec).Error; err != nil {
		return err
	}
	link := publicBaseURL() + verifyLinkSuffix + url.QueryEscape(raw)
	subject, body := verifyMail(m.Locale, link)
	return mail.Enqueue(m.Email, subject, body)
}

// VerifyEmail POST /mall/member/email/verify
func (h *Handler) VerifyEmail(c *gin.Context) {
	var f VerifyEmailForm
	if !response.BindJSON(c, &f) {
		return
	}
	if err := h.svc.VerifyEmail(c.Request.Context(), f.Token); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// ResendVerification POST /mall/member/email/resend（RequireMember）
func (h *Handler) ResendVerification(c *gin.Context) {
	memberID := MemberID(c)
	if memberID == 0 {
		response.Fail(c, response.Unauthorized("member.unauthorized"))
		return
	}
	if err := h.svc.SendEmailVerification(c.Request.Context(), memberID); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

func verifyMail(locale, link string) (subject, body string) {
	href := html.EscapeString(link)
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(locale)), "zh") {
		return "验证你的 NexMall 邮箱", fmt.Sprintf(
			`<p>你好：</p>
<p>请在 24 小时内点击下面的按钮完成邮箱验证：</p>
<p><a href="%s" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#111;color:#fff;text-decoration:none">验证邮箱</a></p>
<p>如果按钮无法点击，请复制下面的链接到浏览器：<br><a href="%s">%s</a></p>
<p>如果不是你本人注册，请忽略这封邮件。</p>`, href, href, href)
	}
	return "Verify your NexMall email", fmt.Sprintf(
		`<p>Hi,</p>
<p>Click the button below within 24 hours to verify your email address:</p>
<p><a href="%s" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#111;color:#fff;text-decoration:none">Verify email</a></p>
<p>If the button does not work, copy this link into your browser:<br><a href="%s">%s</a></p>
<p>If you did not create this account, you can ignore this email.</p>`, href, href, href)
}
