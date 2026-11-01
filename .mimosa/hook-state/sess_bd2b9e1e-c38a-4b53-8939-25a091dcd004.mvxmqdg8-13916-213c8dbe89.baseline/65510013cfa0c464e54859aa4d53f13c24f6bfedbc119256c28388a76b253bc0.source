package member

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"go.uber.org/zap"

	"nextMall--git/core/cache"
	"nextMall--git/core/config"
	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
	"nextMall--git/pkg/sms"
)

const (
	phoneCodeTTL    = 5 * time.Minute
	phoneCooldown   = 60 * time.Second
	phoneMaxAttempt = 5
)

// phoneOTP 是会员绑定手机号的验证码能力；未配置 sms.provider 时 Enabled()=false。
type phoneOTP struct {
	cache    cache.Cache
	prov     sms.Provider
	template string
	log      *zap.Logger
	now      func() time.Time
	mu       sync.Mutex
}

func newPhoneOTP(cfg *config.Config, c cache.Cache, log *zap.Logger) *phoneOTP {
	o := &phoneOTP{cache: c, log: log, now: time.Now}
	if cfg == nil || c == nil {
		return o
	}
	prov, err := sms.New(sms.Config{
		Provider: cfg.SMS.Provider, Log: log, Proxy: cfg.Auth.Proxy,
		WebhookURL: config.ExpandEnv(cfg.SMS.Webhook.URL), WebhookSecret: config.ExpandEnv(cfg.SMS.Webhook.Secret),
		AliyunKeyID: config.ExpandEnv(cfg.SMS.Aliyun.AccessKeyID), AliyunKeySecret: config.ExpandEnv(cfg.SMS.Aliyun.AccessKeySecret),
		AliyunSignName: cfg.SMS.Aliyun.SignName, AliyunEndpoint: cfg.SMS.Aliyun.Endpoint,
		TencentSecretID: config.ExpandEnv(cfg.SMS.Tencent.SecretID), TencentSecretKey: config.ExpandEnv(cfg.SMS.Tencent.SecretKey),
		TencentSDKAppID: config.ExpandEnv(cfg.SMS.Tencent.SDKAppID), TencentSignName: cfg.SMS.Tencent.SignName,
		TencentRegion: config.ExpandEnv(cfg.SMS.Tencent.Region), TencentEndpoint: config.ExpandEnv(cfg.SMS.Tencent.Endpoint),
		TencentParamOrder: cfg.SMS.Tencent.ParamOrder,
	})
	if err != nil {
		if log != nil {
			log.Error("member phone binding disabled: invalid sms config", zap.Error(err))
		}
		return o
	}
	o.prov = prov
	o.template = cfg.SMS.Template
	if o.template == "" {
		o.template = "login"
	}
	if prov != nil && cfg.SMS.Provider == "log" && cfg.IsProduction() && log != nil {
		log.Warn("member phone binding uses sms.provider=log: verification codes are written to the log")
	}
	return o
}

func (o *phoneOTP) enabled() bool { return o != nil && o.cache != nil && o.prov != nil }

func normalizeMemberPhone(raw string) (string, error) {
	p := strings.NewReplacer(" ", "", "-", "", "(", "", ")", "", ".", "").Replace(strings.TrimSpace(raw))
	if strings.HasPrefix(p, "00") {
		p = "+" + p[2:]
	}
	// 中国大陆 11 位手机号自动补 +86；其它号码必须带国家码。
	if len(p) == 11 && p[0] == '1' {
		p = "+86" + p
	}
	if !validPhone(p) {
		return "", response.BadRequest("member.phone_invalid")
	}
	return p, nil
}

func validPhone(p string) bool {
	digits := strings.TrimPrefix(p, "+")
	if len(digits) < 7 || len(digits) > 15 || digits[0] == '0' {
		return false
	}
	for i := range digits {
		if digits[i] < '0' || digits[i] > '9' {
			return false
		}
	}
	return true
}

func phoneDigest(phone string) string {
	sum := sha256.Sum256([]byte(phone))
	return hex.EncodeToString(sum[:])
}

func phoneCodeKey(phone string) string {
	return cache.GlobalKey("member", "phone", "code", phoneDigest(phone))
}

func phoneCoolKey(phone string) string {
	return cache.GlobalKey("member", "phone", "cool", phoneDigest(phone))
}

func codeHash(salt, phone, code string) string {
	sum := sha256.Sum256([]byte(salt + "|" + phone + "|" + code))
	return hex.EncodeToString(sum[:])
}

// SendPhoneCode 给当前会员发送绑定验证码；同一号码 60 秒内只能发一次。
func (s *Service) SendPhoneCode(ctx context.Context, phone string) (int, error) {
	phone, err := normalizeMemberPhone(phone)
	if err != nil {
		return 0, err
	}
	o := s.otp
	if !o.enabled() {
		return 0, response.Unavailable("member.sms_unavailable")
	}
	o.mu.Lock()
	defer o.mu.Unlock()
	if ok, err := o.cache.Exists(ctx, phoneCoolKey(phone)); err != nil {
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
	record := fmt.Sprintf("%s|%s|0|%d", saltHex, codeHash(saltHex, phone, code), o.now().Add(phoneCodeTTL).Unix())
	if err := o.cache.Set(ctx, phoneCodeKey(phone), record, phoneCodeTTL); err != nil {
		return 0, err
	}
	if err := o.cache.Set(ctx, phoneCoolKey(phone), "1", phoneCooldown); err != nil {
		return 0, err
	}
	if err := o.prov.Send(ctx, phone, o.template, map[string]string{"code": code}); err != nil {
		_ = o.cache.Del(ctx, phoneCodeKey(phone))
		if o.log != nil {
			o.log.Error("send member phone code failed", zap.String("phone", sms.MaskPhone(phone)), zap.Error(err))
		}
		return 0, response.Unavailable("member.sms_unavailable")
	}
	return int(phoneCooldown.Seconds()), nil
}

// VerifyPhone 校验验证码并绑定手机号；验证码 5 分钟有效，连续错 5 次作废。
func (s *Service) VerifyPhone(ctx context.Context, memberID idgen.ID, phone, code string) (*MemberView, error) {
	phone, err := normalizeMemberPhone(phone)
	if err != nil {
		return nil, err
	}
	code = strings.TrimSpace(code)
	o := s.otp
	if !o.enabled() {
		return nil, response.Unavailable("member.sms_unavailable")
	}
	o.mu.Lock()
	defer o.mu.Unlock()
	key := phoneCodeKey(phone)
	raw, err := o.cache.Get(ctx, key)
	if err != nil {
		if errors.Is(err, cache.ErrNotFound) {
			return nil, response.BadRequest("member.code_invalid")
		}
		return nil, err
	}
	parts := strings.SplitN(raw, "|", 4)
	if len(parts) != 4 {
		_ = o.cache.Del(ctx, key)
		return nil, response.BadRequest("member.code_invalid")
	}
	salt, want := parts[0], parts[1]
	attempts := 0
	_, _ = fmt.Sscanf(parts[2], "%d", &attempts)
	var exp int64
	_, _ = fmt.Sscanf(parts[3], "%d", &exp)
	if exp <= 0 || o.now().Unix() >= exp {
		_ = o.cache.Del(ctx, key)
		return nil, response.BadRequest("member.code_invalid")
	}
	got := codeHash(salt, phone, code)
	if subtle.ConstantTimeCompare([]byte(got), []byte(want)) != 1 {
		attempts++
		if attempts >= phoneMaxAttempt {
			_ = o.cache.Del(ctx, key)
		} else {
			record := fmt.Sprintf("%s|%s|%d|%d", salt, want, attempts, exp)
			_ = o.cache.Set(ctx, key, record, time.Unix(exp, 0).Sub(o.now()))
		}
		return nil, response.BadRequest("member.code_invalid")
	}
	_ = o.cache.Del(ctx, key)

	var other int64
	if err := s.db.WithContext(ctx).Model(&Member{}).
		Where("phone_e164 = ? AND id <> ?", phone, int64(memberID)).Count(&other).Error; err != nil {
		return nil, err
	}
	if other > 0 {
		return nil, response.Conflict("member.phone_taken")
	}
	if err := s.db.WithContext(ctx).Model(&Member{}).Where("id = ?", int64(memberID)).
		Update("phone_e164", phone).Error; err != nil {
		return nil, err
	}
	m, err := s.memberByID(ctx, memberID)
	if err != nil {
		return nil, err
	}
	v := memberView(m)
	return &v, nil
}

// SendPhoneCodeHandler POST /mall/member/phone/code
func (h *Handler) SendPhoneCodeHandler(c *gin.Context) {
	var in struct {
		Phone string `json:"phone" binding:"required,max=32"`
	}
	if !response.BindJSON(c, &in) {
		return
	}
	cooldown, err := h.svc.SendPhoneCode(c.Request.Context(), in.Phone)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"cooldown": cooldown})
}

// VerifyPhoneHandler POST /mall/member/phone/verify
func (h *Handler) VerifyPhoneHandler(c *gin.Context) {
	var in struct {
		Phone string `json:"phone" binding:"required,max=32"`
		Code  string `json:"code" binding:"required,max=10"`
	}
	if !response.BindJSON(c, &in) {
		return
	}
	v, err := h.svc.VerifyPhone(c.Request.Context(), MemberID(c), in.Phone, in.Code)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
