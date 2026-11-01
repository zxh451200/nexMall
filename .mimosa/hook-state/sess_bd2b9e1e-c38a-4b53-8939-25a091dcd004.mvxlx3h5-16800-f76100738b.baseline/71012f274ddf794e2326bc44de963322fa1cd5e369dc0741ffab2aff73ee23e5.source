package member

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// RegisterForm 是消费者注册请求。
type RegisterForm struct {
	Email    string `json:"email" binding:"required,max=100"` // 账号标识符：邮箱或手机号（含 @ 走邮箱，否则按手机号查）
	Password string `json:"password" binding:"required,min=8,max=72"`
	Nickname string `json:"nickname" binding:"max=64"`
	Locale   string `json:"locale" binding:"max=10"`
}

// LoginForm 是消费者登录请求。
type LoginForm struct {
	Email    string `json:"email" binding:"required,max=100"` // 账号标识符：邮箱或手机号（含 @ 走邮箱，否则按手机号查）
	Password string `json:"password" binding:"required,max=72"`
}

// RefreshForm 用 refresh 换一对新令牌。
type RefreshForm struct {
	RefreshToken string `json:"refreshToken" binding:"required,max=2048"`
}

// MemberView 是会员公开信息，字段与接口契约一致。
type MemberView struct {
	ID            idgen.ID `json:"id"`
	Email         string   `json:"email"`
	Nickname      string   `json:"nickname"`
	Locale        string   `json:"locale"`
	Phone         string   `json:"phone"`
	EmailVerified bool     `json:"emailVerified"`
}

// AuthView 是注册 / 登录 / 刷新的统一响应。
type AuthView struct {
	AccessToken  string     `json:"accessToken"`
	RefreshToken string     `json:"refreshToken"`
	Member       MemberView `json:"member"`
}

// AddressForm 是新建 / 全量更新地址的请求；phone 对应 phone_e164，freeText 对应整段自由文本。
type AddressForm struct {
	Country    string   `json:"country" binding:"required,len=2"`
	Region1    string   `json:"region1" binding:"max=100"`
	Region2    string   `json:"region2" binding:"max=100"`
	Locality   string   `json:"locality" binding:"max=100"`
	PostalCode string   `json:"postalCode" binding:"max=20"`
	Street1    string   `json:"street1" binding:"max=200"`
	Street2    string   `json:"street2" binding:"max=200"`
	FreeText   string   `json:"freeText" binding:"max=500"`
	Phone      string   `json:"phone" binding:"max=20"`
	NativeName string   `json:"nativeName" binding:"max=100"`
	Lat        *float64 `json:"lat" binding:"omitempty,gte=-90,lte=90"`
	Lng        *float64 `json:"lng" binding:"omitempty,gte=-180,lte=180"`
	IsDefault  bool     `json:"isDefault"`
}

// AddressView 是地址簿条目的公开表示。
type AddressView struct {
	ID         idgen.ID  `json:"id"`
	Country    string    `json:"country"`
	Region1    string    `json:"region1"`
	Region2    string    `json:"region2"`
	Locality   string    `json:"locality"`
	PostalCode string    `json:"postalCode"`
	Street1    string    `json:"street1"`
	Street2    string    `json:"street2"`
	FreeText   string    `json:"freeText"`
	Phone      string    `json:"phone"`
	NativeName string    `json:"nativeName"`
	Lat        *float64  `json:"lat"`
	Lng        *float64  `json:"lng"`
	IsDefault  bool      `json:"isDefault"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
}

// TierView 是会员等级视图：nextCode 为空表示已是最高档，nextAtMinor 是升到下一档所需的累计实付。
// 没有命中任何档位（档位表为空或配置了非零起步门槛）时 code / name 为空、discountBp 为 0。
type TierView struct {
	Code        string `json:"code"`
	Name        string `json:"name"`
	DiscountBp  int    `json:"discountBp"`
	SpendMinor  int64  `json:"spendMinor"`
	NextCode    string `json:"nextCode"`
	NextAtMinor int64  `json:"nextAtMinor"`
}

// CountryView 是国家地址画像，前端据此渲染地址表单。
type CountryView struct {
	Country       string   `json:"country"`
	Mode          string   `json:"mode"`
	PostalPattern string   `json:"postalPattern"`
	PhonePattern  string   `json:"phonePattern"`
	Required      []string `json:"required"`
	TaxScheme     string   `json:"taxScheme"`
	DefaultLocale string   `json:"defaultLocale"`
	RTL           bool     `json:"rtl"`
	CODAllowed    bool     `json:"codAllowed"`
}
