package member

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

const (
	// StatusActive 是唯一允许登录的状态；注册出来的账号一律 active。
	StatusActive   = "active"
	StatusDisabled = "disabled"

	// AddressStructured 表示地址按国家行政区划字段填写；AddressFreeText 表示整段自由文本。
	AddressStructured = "structured"
	AddressFreeText   = "free_text"
)

// Member 是商城消费者账号（平台级）：与后台 sys_user 完全独立，互不影响登录态。
type Member struct {
	database.PlatformModel
	Email        string `gorm:"column:email"`
	PasswordHash string `gorm:"column:password_hash"`
	Nickname     string `gorm:"column:nickname"`
	PhoneE164    string `gorm:"column:phone_e164"`
	Locale       string `gorm:"column:locale"`
	MarketCode   string `gorm:"column:market_code"`
	Status       string `gorm:"column:status"`
	// SpendMinor 是累计实付金额（minor units），支付成功后由 trade 累加，用于决定会员等级。
	SpendMinor int64 `gorm:"column:spend_minor"`
	// TokenVersion 在密码重置时 +1：旧 access / refresh 的 ver 对不上后立即失效。
	TokenVersion int `gorm:"column:token_version"`
	// EmailVerified 表示是否点击过验证邮件；不阻塞下单，只用于账号安全提示。
	EmailVerified bool `gorm:"column:email_verified"`
}

func (Member) TableName() string { return "biz_member" }

// MemberWechat 是会员与微信小程序的绑定：一个会员最多绑定一个 openid。
type MemberWechat struct {
	database.PlatformModel
	MemberID idgen.ID `gorm:"column:member_id"`
	OpenID   string   `gorm:"column:openid"`
	UnionID  string   `gorm:"column:unionid"`
}

func (MemberWechat) TableName() string { return "biz_member_wechat" }

// MemberToken 是一次性令牌（目前只用于密码重置），只存 SHA-256，不落明文。
type MemberToken struct {
	database.PlatformModel
	MemberID  idgen.ID   `gorm:"column:member_id"`
	Purpose   string     `gorm:"column:purpose"`
	TokenHash string     `gorm:"column:token_hash"`
	ExpiresAt time.Time  `gorm:"column:expires_at"`
	UsedAt    *time.Time `gorm:"column:used_at"`
}

func (MemberToken) TableName() string { return "biz_member_token" }

// Tier 是会员等级档位（平台级）：min_spend_minor 是达到该档所需的累计实付，
// discount_bp 是该档的下单折扣（基点，500 = 5%）。档位由启动种子维护，顺序看 sort。
type Tier struct {
	database.PlatformModel
	Code          string `gorm:"column:code"`
	Name          string `gorm:"column:name"`
	MinSpendMinor int64  `gorm:"column:min_spend_minor"`
	DiscountBp    int    `gorm:"column:discount_bp"`
	Sort          int    `gorm:"column:sort"`
	Status        string `gorm:"column:status"`
}

func (Tier) TableName() string { return "biz_member_tier" }

// Address 是消费者地址簿条目；归属由 member_id 决定，查询时必须带 member_id 防越权。
type Address struct {
	database.PlatformModel
	MemberID   idgen.ID `gorm:"column:member_id"`
	Country    string   `gorm:"column:country"`
	Region1    string   `gorm:"column:region1"`
	Region2    string   `gorm:"column:region2"`
	Locality   string   `gorm:"column:locality"`
	PostalCode string   `gorm:"column:postal_code"`
	Street1    string   `gorm:"column:street1"`
	Street2    string   `gorm:"column:street2"`
	FreeText   string   `gorm:"column:free_text"`
	PhoneE164  string   `gorm:"column:phone_e164"`
	NativeName string   `gorm:"column:native_name"`
	Lat        *float64 `gorm:"column:lat"`
	Lng        *float64 `gorm:"column:lng"`
	IsDefault  bool     `gorm:"column:is_default"`
}

func (Address) TableName() string { return "biz_member_address" }

// CountryProfile 描述一个国家/市场的地址填写方式与校验规则，由启动种子维护。
// RequiredJSON 是 JSON 字符串数组，元素为地址字段名（如 region1 / phone）。
type CountryProfile struct {
	database.PlatformModel
	Country       string `gorm:"column:country"`
	Mode          string `gorm:"column:mode"`
	PostalPattern string `gorm:"column:postal_pattern"`
	PhonePattern  string `gorm:"column:phone_pattern"`
	RequiredJSON  string `gorm:"column:required_json"`
	TaxScheme     string `gorm:"column:tax_scheme"`
	DefaultLocale string `gorm:"column:default_locale"`
	RTL           bool   `gorm:"column:rtl"`
	CODAllowed    bool   `gorm:"column:cod_allowed"`
}

func (CountryProfile) TableName() string { return "biz_country_profile" }
