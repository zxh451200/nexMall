package member

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/auth"
	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// Service 是消费者账号与地址簿的业务层。
type Service struct {
	db  *gorm.DB
	tm  *TokenManager
	otp *phoneOTP
}

func NewService(db *gorm.DB, tm *TokenManager) *Service { return &Service{db: db, tm: tm} }

// Register 创建消费者账号并直接登录；邮箱统一小写存储，唯一索引兜底并发注册。
func (s *Service) Register(ctx context.Context, f RegisterForm) (*AuthView, error) {
	// bcrypt 只接受 <=72 字节的密码，按字节判断比按字符更准确。
	if len([]byte(f.Password)) < 8 || len([]byte(f.Password)) > 72 {
		return nil, response.BadRequest("member.password_length")
	}
	hash, err := auth.HashPassword(f.Password)
	if err != nil {
		return nil, err
	}
	locale := strings.TrimSpace(f.Locale)
	if locale == "" {
		locale = "zh-CN"
	}
	m := &Member{
		Email:        normalizeEmail(f.Email),
		PasswordHash: hash,
		Nickname:     strings.TrimSpace(f.Nickname),
		Locale:       locale,
		Status:       StatusActive,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		if isDuplicate(err) {
			return nil, response.Conflict("member.email_taken")
		}
		return nil, err
	}
	// 验证邮件失败不阻塞注册：用户可在账户页重新发送。
	s.sendVerificationQuietly(ctx, m)
	return s.authView(m)
}

// Login 校验账号密码：identifier 兼容邮箱与手机号（含 '@' 走邮箱，否则按手机号查）；
// 账号不存在、密码错误、账号停用一律返回同一个 401，避免枚举账号。
func (s *Service) Login(ctx context.Context, f LoginForm) (*AuthView, error) {
	identifier := strings.TrimSpace(f.Email)
	var (
		m   Member
		err error
	)
	if strings.Contains(identifier, "@") {
		err = s.db.WithContext(ctx).Where("email = ?", normalizeEmail(identifier)).Take(&m).Error
	} else {
		phone, perr := normalizeMemberPhone(identifier)
		if perr != nil {
			return nil, response.Unauthorized("member.invalid_credentials")
		}
		err = s.db.WithContext(ctx).Where("phone_e164 = ?", phone).Order("id").Take(&m).Error
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.Unauthorized("member.invalid_credentials")
	}
	if err != nil {
		return nil, err
	}
	if m.Status != StatusActive || !auth.CheckPassword(m.PasswordHash, f.Password) {
		return nil, response.Unauthorized("member.invalid_credentials")
	}
	return s.authView(&m)
}

// Refresh 用 refresh 换新的一对令牌；access 不能当 refresh 用。
func (s *Service) Refresh(ctx context.Context, f RefreshForm) (*AuthView, error) {
	info, err := s.tm.InspectRefresh(f.RefreshToken)
	if err != nil {
		return nil, response.Unauthorized("member.invalid_token")
	}
	if tokenRevoked(ctx, info.JTI) {
		return nil, response.Unauthorized("member.invalid_token")
	}
	id := info.MemberID
	m, err := s.memberByID(ctx, id)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.Unauthorized("member.invalid_token")
	}
	if err != nil {
		return nil, err
	}
	if m.Status != StatusActive || info.Version != m.TokenVersion {
		return nil, response.Unauthorized("member.invalid_token")
	}
	return s.authView(m)
}

// MemberAuth 返回会员是否 active 以及当前令牌版本；一次主键查询同时覆盖注销与密码重置。
func (s *Service) MemberAuth(ctx context.Context, id idgen.ID) (bool, int) {
	var m Member
	if err := s.db.WithContext(ctx).Select("status, token_version").Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		return false, 0
	}
	return m.Status == StatusActive, m.TokenVersion
}

// MemberActive 报告会员是否仍处于 active；注销（status=deleted）后令牌必须立即失效。
// 每次受保护请求一次主键查询：消费者流量下可接受，换来的是注销即时生效（不依赖缓存/重启）。
func (s *Service) MemberActive(ctx context.Context, id idgen.ID) bool {
	ok, _ := s.MemberAuth(ctx, id)
	return ok
}

// Me 返回当前登录会员。
func (s *Service) Me(ctx context.Context, memberID idgen.ID) (*MemberView, error) {
	m, err := s.memberByID(ctx, memberID)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.Unauthorized("member.unauthorized")
	}
	if err != nil {
		return nil, err
	}
	v := memberView(m)
	return &v, nil
}

// Logout 吊销当前 access（以及可选的 refresh）令牌：把 jti 写入 cache，过期时间与令牌一致。
// 需要 cache 可用；未装配写入器时退化为无状态登出（客户端丢弃令牌）。
func (s *Service) Logout(ctx context.Context, memberID idgen.ID, accessToken, refreshToken string) error {
	now := time.Now().UTC()
	if info, err := s.tm.InspectAccess(accessToken); err == nil && info.MemberID == memberID {
		_ = revokeToken(ctx, info.JTI, RevocationTTL(info.ExpiresAt, now))
	}
	if strings.TrimSpace(refreshToken) != "" {
		if info, err := s.tm.InspectRefresh(refreshToken); err == nil && info.MemberID == memberID {
			_ = revokeToken(ctx, info.JTI, RevocationTTL(info.ExpiresAt, now))
		}
	}
	return nil
}

// RevocationTTL 返回吊销记录应保留的时长；已过期返回 0。
func RevocationTTL(exp, now time.Time) time.Duration {
	ttl := exp.Sub(now)
	if ttl <= 0 {
		return 0
	}
	return ttl
}

// ListAddresses 只返回当前会员自己的地址，默认地址排在最前。
func (s *Service) ListAddresses(ctx context.Context, memberID idgen.ID) ([]AddressView, error) {
	var rows []Address
	if err := s.db.WithContext(ctx).
		Where("member_id = ?", int64(memberID)).
		Order("is_default DESC, updated_at DESC").
		Find(&rows).Error; err != nil {
		return nil, err
	}
	list := make([]AddressView, 0, len(rows))
	for i := range rows {
		list = append(list, addressView(&rows[i]))
	}
	return list, nil
}

// CreateAddress 新建地址；isDefault=true 时在同一事务里清掉该会员其他默认地址。
func (s *Service) CreateAddress(ctx context.Context, memberID idgen.ID, f AddressForm) (*AddressView, error) {
	a, err := s.addressFromForm(ctx, memberID, f)
	if err != nil {
		return nil, err
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(a).Error; err != nil {
			return err
		}
		if a.IsDefault {
			return tx.Model(&Address{}).
				Where("member_id = ? AND id <> ?", int64(memberID), int64(a.ID)).
				Update("is_default", false).Error
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	v := addressView(a)
	return &v, nil
}

// UpdateAddress 全量更新自己的地址。查询条件带 member_id：别人的地址一律 404，不泄露存在性。
func (s *Service) UpdateAddress(ctx context.Context, memberID, addressID idgen.ID, f AddressForm) (*AddressView, error) {
	var existing Address
	err := s.db.WithContext(ctx).
		Where("id = ? AND member_id = ?", int64(addressID), int64(memberID)).
		Take(&existing).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.NotFound("member.address_not_found")
	}
	if err != nil {
		return nil, err
	}
	updated, err := s.addressFromForm(ctx, memberID, f)
	if err != nil {
		return nil, err
	}
	updated.ID = existing.ID
	updated.CreatedAt = existing.CreatedAt
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if updated.IsDefault {
			if err := tx.Model(&Address{}).
				Where("member_id = ? AND id <> ?", int64(memberID), int64(updated.ID)).
				Update("is_default", false).Error; err != nil {
				return err
			}
		}
		return tx.Save(updated).Error
	})
	if err != nil {
		return nil, err
	}
	v := addressView(updated)
	return &v, nil
}

// DeleteAddress 删除自己的地址；不属于当前会员时同样返回 404。
func (s *Service) DeleteAddress(ctx context.Context, memberID, addressID idgen.ID) error {
	res := s.db.WithContext(ctx).
		Where("id = ? AND member_id = ?", int64(addressID), int64(memberID)).
		Delete(&Address{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("member.address_not_found")
	}
	return nil
}

// Countries 返回全部国家地址画像（启动种子维护）。
func (s *Service) Countries(ctx context.Context) ([]CountryView, error) {
	var rows []CountryProfile
	if err := s.db.WithContext(ctx).Order("country ASC").Find(&rows).Error; err != nil {
		return nil, err
	}
	list := make([]CountryView, 0, len(rows))
	for i := range rows {
		v, err := countryView(&rows[i])
		if err != nil {
			return nil, err
		}
		list = append(list, v)
	}
	return list, nil
}

func (s *Service) memberByID(ctx context.Context, id idgen.ID) (*Member, error) {
	var m Member
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		return nil, err
	}
	return &m, nil
}

func (s *Service) authView(m *Member) (*AuthView, error) {
	pair, err := s.tm.IssuePairVersion(m.ID, m.TokenVersion)
	if err != nil {
		return nil, err
	}
	return &AuthView{
		AccessToken:  pair.AccessToken,
		RefreshToken: pair.RefreshToken,
		Member:       memberView(m),
	}, nil
}

// addressFromForm 校验并转换地址；国家画像不存在、必填项缺失、邮编/电话格式不符都返回 400。
func (s *Service) addressFromForm(ctx context.Context, memberID idgen.ID, f AddressForm) (*Address, error) {
	country := strings.ToUpper(strings.TrimSpace(f.Country))
	if len(country) != 2 {
		return nil, response.BadRequest("error.bad_request")
	}
	var p CountryProfile
	err := s.db.WithContext(ctx).Where("country = ?", country).Take(&p).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, response.BadRequest("member.country_unsupported")
	}
	if err != nil {
		return nil, err
	}
	a := &Address{
		MemberID:   memberID,
		Country:    country,
		Region1:    strings.TrimSpace(f.Region1),
		Region2:    strings.TrimSpace(f.Region2),
		Locality:   strings.TrimSpace(f.Locality),
		PostalCode: strings.TrimSpace(f.PostalCode),
		Street1:    strings.TrimSpace(f.Street1),
		Street2:    strings.TrimSpace(f.Street2),
		FreeText:   strings.TrimSpace(f.FreeText),
		PhoneE164:  strings.TrimSpace(f.Phone),
		NativeName: strings.TrimSpace(f.NativeName),
		Lat:        f.Lat,
		Lng:        f.Lng,
		IsDefault:  f.IsDefault,
	}
	if err := validateAddress(a, &p); err != nil {
		return nil, err
	}
	return a, nil
}

func validateAddress(a *Address, p *CountryProfile) error {
	switch p.Mode {
	case AddressStructured:
	case AddressFreeText:
		if a.FreeText == "" {
			return response.BadRequest("member.address_required", "freeText")
		}
	default:
		return fmt.Errorf("member: country %s has unknown address mode %q", p.Country, p.Mode)
	}

	var required []string
	if strings.TrimSpace(p.RequiredJSON) != "" {
		if err := json.Unmarshal([]byte(p.RequiredJSON), &required); err != nil {
			return fmt.Errorf("member: country %s required_json: %w", p.Country, err)
		}
	}
	for _, name := range required {
		if addressField(a, name) == "" {
			return response.BadRequest("member.address_required", name)
		}
	}
	if p.PostalPattern != "" && a.PostalCode != "" {
		ok, err := regexp.MatchString(p.PostalPattern, a.PostalCode)
		if err != nil {
			return fmt.Errorf("member: country %s postal_pattern: %w", p.Country, err)
		}
		if !ok {
			return response.BadRequest("member.address_postal_invalid")
		}
	}
	if p.PhonePattern != "" && a.PhoneE164 != "" {
		ok, err := regexp.MatchString(p.PhonePattern, a.PhoneE164)
		if err != nil {
			return fmt.Errorf("member: country %s phone_pattern: %w", p.Country, err)
		}
		if !ok {
			return response.BadRequest("member.address_phone_invalid")
		}
	}
	if (a.Lat == nil) != (a.Lng == nil) {
		return response.BadRequest("member.address_coordinates_invalid")
	}
	return nil
}

func addressField(a *Address, name string) string {
	switch name {
	case "country":
		return a.Country
	case "region1":
		return a.Region1
	case "region2":
		return a.Region2
	case "locality":
		return a.Locality
	case "postalCode":
		return a.PostalCode
	case "street1":
		return a.Street1
	case "street2":
		return a.Street2
	case "freeText":
		return a.FreeText
	case "phone":
		return a.PhoneE164
	case "nativeName":
		return a.NativeName
	default:
		return ""
	}
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func isDuplicate(err error) bool {
	if err == nil {
		return false
	}
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		return true
	}
	s := strings.ToLower(err.Error())
	return strings.Contains(s, "duplicate") || strings.Contains(s, "unique constraint") || strings.Contains(s, "unique violation")
}

func memberView(m *Member) MemberView {
	email := m.Email
	if IsWechatPlaceholder(email) || IsPhonePlaceholder(email) {
		email = "" // 占位邮箱（小程序微信 / 手机号账户）不对用户展示
	}
	return MemberView{
		ID: m.ID, Email: email, Nickname: m.Nickname, Locale: m.Locale,
		Phone: m.PhoneE164, EmailVerified: m.EmailVerified,
	}
}

func addressView(a *Address) AddressView {
	return AddressView{
		ID:         a.ID,
		Country:    a.Country,
		Region1:    a.Region1,
		Region2:    a.Region2,
		Locality:   a.Locality,
		PostalCode: a.PostalCode,
		Street1:    a.Street1,
		Street2:    a.Street2,
		FreeText:   a.FreeText,
		Phone:      a.PhoneE164,
		NativeName: a.NativeName,
		Lat:        a.Lat,
		Lng:        a.Lng,
		IsDefault:  a.IsDefault,
		CreatedAt:  a.CreatedAt,
		UpdatedAt:  a.UpdatedAt,
	}
}

func countryView(p *CountryProfile) (CountryView, error) {
	required := make([]string, 0)
	if strings.TrimSpace(p.RequiredJSON) != "" {
		if err := json.Unmarshal([]byte(p.RequiredJSON), &required); err != nil {
			return CountryView{}, fmt.Errorf("member: country %s required_json: %w", p.Country, err)
		}
	}
	return CountryView{
		Country:       p.Country,
		Mode:          p.Mode,
		PostalPattern: p.PostalPattern,
		PhonePattern:  p.PhonePattern,
		Required:      required,
		TaxScheme:     p.TaxScheme,
		DefaultLocale: p.DefaultLocale,
		RTL:           p.RTL,
		CODAllowed:    p.CODAllowed,
	}, nil
}
