package member

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/auth"
	"nextMall--git/core/cache"
	"nextMall--git/core/response"
)

// 手机号登录 / 注册：验证码走独立的 login 用途命名空间，与「绑定手机号」的验证码互不相干
//（同一个号码可以同时收到两类码而互不覆盖）。密码可选：只设了验证码登录的会员 PasswordHash 为空。

const (
	phoneLoginCodeTTL    = 5 * time.Minute
	phoneLoginCooldown   = 60 * time.Second
	phoneLoginMaxAttempt = 5
)

func phoneLoginCodeKey(phone string) string {
	return cache.GlobalKey("member", "phone", "login-code", phoneDigest(phone))
}

func phoneLoginCoolKey(phone string) string {
	return cache.GlobalKey("member", "phone", "login-cool", phoneDigest(phone))
}

func phonePlaceholderEmail(phone string) string {
	return "ph_" + phoneDigest(phone)[:24] + "@phone.invalid"
}

// IsPhonePlaceholder 判断是否为手机号账户的占位邮箱：不展示、不发信、不支持找回密码。
func IsPhonePlaceholder(email string) bool {
	return strings.HasSuffix(strings.ToLower(strings.TrimSpace(email)), "@phone.invalid")
}

// SendPhoneLoginCode 给任意手机号发送登录/注册验证码（公开接口，无需登录态）；
// 未注册的号码同样可以收码——验证码在注册接口里消费。返回冷却秒数。
func (s *Service) SendPhoneLoginCode(ctx context.Context, rawPhone string) (int, error) {
	phone, err := normalizeMemberPhone(rawPhone)
	if err != nil {
		return 0, err
	}
	o := s.otp
	if !o.enabled() {
		return 0, response.Unavailable("member.sms_unavailable")
	}
	o.mu.Lock()
	defer o.mu.Unlock()
	if ok, err := o.cache.Exists(ctx, phoneLoginCoolKey(phone)); err != nil {
		return 0, err
	} else if ok {
		return 0, response.New(http.StatusTooManyRequests, "member.code_too_many")
	}
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return 0, err
	}
	code := fmt.Sprintf("%06d", n.Int64())
	salt := make([]byte, 8)
	if _, err := rand.Read(salt); err != nil {
		return 0, err
	}
	saltHex := hex.EncodeToString(salt)
	record := fmt.Sprintf("%s|%s|0|%d", saltHex, codeHash(saltHex, phone, code), o.now().Add(phoneLoginCodeTTL).Unix())
	if err := o.cache.Set(ctx, phoneLoginCodeKey(phone), record, phoneLoginCodeTTL); err != nil {
		return 0, err
	}
	if err := o.cache.Set(ctx, phoneLoginCoolKey(phone), "1", phoneLoginCooldown); err != nil {
		return 0, err
	}
	if err := o.prov.Send(ctx, phone, o.template, map[string]string{"code": code}); err != nil {
		_ = o.cache.Del(ctx, phoneLoginCodeKey(phone))
		return 0, response.Unavailable("member.sms_unavailable")
	}
	return int(phoneLoginCooldown.Seconds()), nil
}

// consumePhoneLoginCode 校验并消费登录/注册验证码；连错 5 次作废。
func (s *Service) consumePhoneLoginCode(ctx context.Context, phone, code string) error {
	o := s.otp
	if !o.enabled() {
		return response.Unavailable("member.sms_unavailable")
	}
	key := phoneLoginCodeKey(phone)
	o.mu.Lock()
	defer o.mu.Unlock()
	raw, err := o.cache.Get(ctx, key)
	if err != nil {
		if errors.Is(err, cache.ErrNotFound) {
			return response.BadRequest("member.code_invalid")
		}
		return err
	}
	parts := strings.SplitN(raw, "|", 4)
	if len(parts) != 4 {
		_ = o.cache.Del(ctx, key)
		return response.BadRequest("member.code_invalid")
	}
	salt, want := parts[0], parts[1]
	var attempts int64
	var exp int64
	_, _ = fmt.Sscanf(parts[2], "%d", &attempts)
	_, _ = fmt.Sscanf(parts[3], "%d", &exp)
	if exp <= 0 || o.now().Unix() >= exp {
		_ = o.cache.Del(ctx, key)
		return response.BadRequest("member.code_invalid")
	}
	if codeHash(salt, phone, strings.TrimSpace(code)) != want {
		attempts++
		if attempts >= phoneLoginMaxAttempt {
			_ = o.cache.Del(ctx, key)
		} else {
			_ = o.cache.Set(ctx, key, fmt.Sprintf("%s|%s|%d|%d", salt, want, attempts, exp),
				time.Unix(exp, 0).Sub(o.now()))
		}
		return response.BadRequest("member.code_invalid")
	}
	_ = o.cache.Del(ctx, key)
	return nil
}

func (s *Service) memberByPhone(ctx context.Context, phone string) (Member, error) {
	var m Member
	err := s.db.WithContext(ctx).Where("phone_e164 = ?", phone).Order("id").Take(&m).Error
	return m, err
}

// LoginByPhonePassword 手机号 + 密码登录；与邮箱密码登录共用同一套防枚举语义。
func (s *Service) LoginByPhonePassword(ctx context.Context, rawPhone, password string) (*AuthView, error) {
	phone, err := normalizeMemberPhone(rawPhone)
	if err != nil {
		return nil, err
	}
	m, err := s.memberByPhone(ctx, phone)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.Unauthorized("member.invalid_credentials")
	}
	if err != nil {
		return nil, err
	}
	if m.Status != StatusActive || m.PasswordHash == "" || !auth.CheckPassword(m.PasswordHash, password) {
		return nil, response.Unauthorized("member.invalid_credentials")
	}
	return s.authView(&m)
}

// LoginByPhoneCode 手机号 + 验证码登录；未注册号码返回明确错误（引导去注册页）。
func (s *Service) LoginByPhoneCode(ctx context.Context, rawPhone, code string) (*AuthView, error) {
	phone, err := normalizeMemberPhone(rawPhone)
	if err != nil {
		return nil, err
	}
	if err := s.consumePhoneLoginCode(ctx, phone, code); err != nil {
		return nil, err
	}
	m, err := s.memberByPhone(ctx, phone)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.NotFound("member.phone_not_registered")
	}
	if err != nil {
		return nil, err
	}
	if m.Status != StatusActive {
		return nil, response.Unauthorized("member.unauthorized")
	}
	return s.authView(&m)
}

// PhoneRegisterForm 是手机号注册请求：密码可选，不设密码就只能用验证码登录。
type PhoneRegisterForm struct {
	Phone    string `json:"phone" binding:"required,max=20"`
	Code     string `json:"code" binding:"required,max=6"`
	Password string `json:"password" binding:"max=72"`
	Nickname string `json:"nickname" binding:"max=64"`
}

// RegisterByPhone 手机号 + 验证码注册。biz_member.email 是 NOT NULL 唯一键：
// 手机账户落稳定的占位邮箱（用户视图隐藏，不发信），手机号直接落在 phone_e164 上。
func (s *Service) RegisterByPhone(ctx context.Context, f PhoneRegisterForm) (*AuthView, error) {
	phone, err := normalizeMemberPhone(f.Phone)
	if err != nil {
		return nil, err
	}
	if strings.TrimSpace(f.Password) != "" && (len(f.Password) < 8 || len(f.Password) > 72) {
		return nil, response.BadRequest("member.password_length")
	}
	if err := s.consumePhoneLoginCode(ctx, phone, f.Code); err != nil {
		return nil, err
	}
	var taken int64
	if err := s.db.WithContext(ctx).Model(&Member{}).
		Where("phone_e164 = ?", phone).Count(&taken).Error; err != nil {
		return nil, err
	}
	if taken > 0 {
		return nil, response.Conflict("member.phone_taken")
	}
	hash := ""
	if strings.TrimSpace(f.Password) != "" {
		hash, err = auth.HashPassword(f.Password)
		if err != nil {
			return nil, err
		}
	}
	nickname := strings.TrimSpace(f.Nickname)
	if nickname == "" {
		nickname = maskPhoneLabel(phone)
	}
	m := &Member{
		Email:        phonePlaceholderEmail(phone),
		PasswordHash: hash,
		Nickname:     nickname,
		PhoneE164:    phone,
		Locale:       "zh-CN",
		Status:       StatusActive,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		return nil, err
	}
	return s.authView(m)
}

// maskPhoneLabel 用打码手机号做默认昵称，如 +86138****8000。
func maskPhoneLabel(phone string) string {
	if len(phone) < 8 {
		return fmt.Sprintf("会员%04d", time.Now().Unix()%10000)
	}
	return phone[:len(phone)-8] + "****" + phone[len(phone)-4:]
}
