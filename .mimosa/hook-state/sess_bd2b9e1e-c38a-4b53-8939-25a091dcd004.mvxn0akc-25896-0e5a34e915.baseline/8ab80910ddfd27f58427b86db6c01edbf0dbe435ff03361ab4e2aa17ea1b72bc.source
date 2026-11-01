package member

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"html"
	"log"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/auth"
	"nextMall--git/core/response"
	"nextMall--git/internal/pkg/mail"
)

const (
	resetPurpose  = "password_reset"
	resetTokenTTL = 30 * time.Minute
)

// ForgotPasswordForm 是申请重置链接的请求体；不存在 / 已注销的邮箱也返回 200，避免枚举账号。
type ForgotPasswordForm struct {
	Email string `json:"email" binding:"required,email,max=100"`
}

// ResetPasswordForm 是一次性令牌 + 新密码。
type ResetPasswordForm struct {
	Token    string `json:"token" binding:"required,max=128"`
	Password string `json:"password" binding:"required,min=8,max=72"`
}

// ForgotPassword 生成一次性重置令牌并发邮件。邮件发送失败只记日志，响应始终成功。
func (s *Service) ForgotPassword(ctx context.Context, email string) error {
	normalized := normalizeEmail(email)
	// 小程序占位邮箱不可投递，也不应通过它重置密码。
	if IsWechatPlaceholder(normalized) {
		return nil
	}
	var m Member
	err := s.db.WithContext(ctx).Where("email = ?", normalized).Take(&m).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	if m.Status != StatusActive {
		return nil
	}
	raw, err := newResetToken()
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	// 同一会员只保留一个未用令牌：再次申请会让旧链接立即失效。
	if err := s.db.WithContext(ctx).Model(&MemberToken{}).
		Where("member_id = ? AND purpose = ? AND used_at IS NULL", int64(m.ID), resetPurpose).
		Update("used_at", now).Error; err != nil {
		return err
	}
	rec := &MemberToken{
		MemberID: m.ID, Purpose: resetPurpose,
		TokenHash: hashToken(raw), ExpiresAt: now.Add(resetTokenTTL),
	}
	if err := s.db.WithContext(ctx).Create(rec).Error; err != nil {
		return err
	}
	link := publicBaseURL() + "/account/reset?token=" + url.QueryEscape(raw)
	subject, body := resetMail(m.Locale, link)
	if err := mail.Enqueue(m.Email, subject, body); err != nil {
		// 不把邮件故障暴露给调用方，否则可据此判断邮箱是否注册。
		log.Printf("member: password reset mail failed: %v", err)
	}
	return nil
}

// ResetPassword 校验一次性令牌并更新密码；token_version +1 让所有旧 access / refresh 立即失效。
func (s *Service) ResetPassword(ctx context.Context, rawToken, password string) error {
	if len([]byte(password)) < 8 || len([]byte(password)) > 72 {
		return response.BadRequest("member.password_length")
	}
	raw := strings.TrimSpace(rawToken)
	if raw == "" {
		return response.BadRequest("member.reset_invalid")
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	var rec MemberToken
	err = s.db.WithContext(ctx).
		Where("token_hash = ? AND purpose = ?", hashToken(raw), resetPurpose).Take(&rec).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return response.BadRequest("member.reset_invalid")
	}
	if err != nil {
		return err
	}
	if rec.UsedAt != nil || !now.Before(rec.ExpiresAt) {
		return response.BadRequest("member.reset_invalid")
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// 条件更新保证同一个令牌只能成功使用一次。
		res := tx.Model(&MemberToken{}).Where("id = ? AND used_at IS NULL", int64(rec.ID)).
			Update("used_at", now)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return response.BadRequest("member.reset_invalid")
		}
		mres := tx.Model(&Member{}).Where("id = ? AND status = ?", int64(rec.MemberID), StatusActive).
			Updates(map[string]any{
				"password_hash": hash,
				"token_version": gorm.Expr("token_version + 1"),
			})
		if mres.Error != nil {
			return mres.Error
		}
		if mres.RowsAffected == 0 {
			return response.BadRequest("member.reset_invalid")
		}
		return tx.Model(&MemberToken{}).
			Where("member_id = ? AND purpose = ? AND used_at IS NULL", int64(rec.MemberID), resetPurpose).
			Update("used_at", now).Error
	})
}

// ForgotPassword POST /mall/member/password/forgot
func (h *Handler) ForgotPassword(c *gin.Context) {
	var f ForgotPasswordForm
	if !response.BindJSON(c, &f) {
		return
	}
	if err := h.svc.ForgotPassword(c.Request.Context(), f.Email); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

// ResetPassword POST /mall/member/password/reset
func (h *Handler) ResetPassword(c *gin.Context) {
	var f ResetPasswordForm
	if !response.BindJSON(c, &f) {
		return
	}
	if err := h.svc.ResetPassword(c.Request.Context(), f.Token, f.Password); err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, nil)
}

func newResetToken() (string, error) {
	var b [32]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b[:]), nil
}

func hashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

func publicBaseURL() string {
	base := strings.TrimSpace(os.Getenv("NEXMALL_PUBLIC_BASE_URL"))
	if base == "" {
		base = "http://localhost:5173"
	}
	return strings.TrimRight(base, "/")
}

func resetMail(locale, link string) (subject, body string) {
	href := html.EscapeString(link)
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(locale)), "zh") {
		return "重置 NexMall 密码", fmt.Sprintf(
			`<p>你好：</p>
<p>请在 30 分钟内点击下面的按钮重置密码：</p>
<p><a href="%s" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#111;color:#fff;text-decoration:none">重置密码</a></p>
<p>如果按钮无法点击，请复制下面的链接到浏览器：<br><a href="%s">%s</a></p>
<p>如果不是你本人操作，请忽略这封邮件。</p>`, href, href, href)
	}
	return "Reset your NexMall password", fmt.Sprintf(
		`<p>Hi,</p>
<p>Click the button below within 30 minutes to reset your password:</p>
<p><a href="%s" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#111;color:#fff;text-decoration:none">Reset password</a></p>
<p>If the button does not work, copy this link into your browser:<br><a href="%s">%s</a></p>
<p>If you did not request this, you can ignore this email.</p>`, href, href, href)
}
