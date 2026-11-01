package trade

import (
	"regexp"
	"strings"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

var (
	// addressCountryRe 是 ISO 3166-1 alpha-2 国家码：转大写后必须是两位英文字母。
	addressCountryRe = regexp.MustCompile(`^[A-Z]{2}$`)
	// addressPhoneRe 只允许可选的 + 前缀加数字（最多 19 位，连同 + 不超过 phone_e164 的 20 字符）。
	addressPhoneRe = regexp.MustCompile(`^\+?[0-9]{1,19}$`)
)

// addressSnapshot 是校验并去掉首尾空白后的收货地址，字段与 biz_order_address 的列一一对应。
type addressSnapshot struct {
	RecipientName string
	PhoneE164     string
	Country       string
	Region1       string
	Region2       string
	Locality      string
	PostalCode    string
	Street1       string
	Street2       string
	FreeText      string
}

// empty 判断是否全部为空：全空（含只传空白）视为调用方没有提供地址，不做快照。
func (a *addressSnapshot) empty() bool {
	return a.RecipientName == "" && a.PhoneE164 == "" && a.Country == "" && a.Region1 == "" &&
		a.Region2 == "" && a.Locality == "" && a.PostalCode == "" && a.Street1 == "" &&
		a.Street2 == "" && a.FreeText == ""
}

// normalizeAddress 校验并规整结算地址：nil 或全空返回 nil, nil（地址是可选的）。
// 规则：country 为空或两位字母（大小写不敏感，统一转大写）；
// phone 为空或只允许可选的 + 前缀与数字。
func normalizeAddress(f *AddressForm) (*addressSnapshot, error) {
	if f == nil {
		return nil, nil
	}
	a := &addressSnapshot{
		RecipientName: strings.TrimSpace(f.RecipientName),
		PhoneE164:     strings.TrimSpace(f.Phone),
		Country:       strings.ToUpper(strings.TrimSpace(f.Country)),
		Region1:       strings.TrimSpace(f.Region1),
		Region2:       strings.TrimSpace(f.Region2),
		Locality:      strings.TrimSpace(f.Locality),
		PostalCode:    strings.TrimSpace(f.PostalCode),
		Street1:       strings.TrimSpace(f.Street1),
		Street2:       strings.TrimSpace(f.Street2),
		FreeText:      strings.TrimSpace(f.FreeText),
	}
	if a.empty() {
		return nil, nil
	}
	if a.Country != "" && !addressCountryRe.MatchString(a.Country) {
		return nil, response.BadRequest("trade.address_country_invalid")
	}
	if a.PhoneE164 != "" && !addressPhoneRe.MatchString(a.PhoneE164) {
		return nil, response.BadRequest("trade.address_phone_invalid")
	}
	return a, nil
}

// model 生成落库用的地址快照行；tenantID 显式赋值（与子订单同租户，BeforeCreate 不覆盖非零值）。
func (a *addressSnapshot) model(orderID, tenantID idgen.ID) *OrderAddress {
	m := &OrderAddress{
		OrderID:       orderID,
		RecipientName: a.RecipientName,
		PhoneE164:     a.PhoneE164,
		Country:       a.Country,
		Region1:       a.Region1,
		Region2:       a.Region2,
		Locality:      a.Locality,
		PostalCode:    a.PostalCode,
		Street1:       a.Street1,
		Street2:       a.Street2,
		FreeText:      a.FreeText,
	}
	m.TenantID = tenantID
	return m
}

// view 转成接口返回结构。
func (a *addressSnapshot) view() *AddressView {
	return &AddressView{
		RecipientName: a.RecipientName,
		Phone:         a.PhoneE164,
		Country:       a.Country,
		Region1:       a.Region1,
		Region2:       a.Region2,
		Locality:      a.Locality,
		PostalCode:    a.PostalCode,
		Street1:       a.Street1,
		Street2:       a.Street2,
		FreeText:      a.FreeText,
	}
}

// view 把库里的地址快照转成接口结构。
func (m *OrderAddress) view() *AddressView {
	return &AddressView{
		RecipientName: m.RecipientName,
		Phone:         m.PhoneE164,
		Country:       m.Country,
		Region1:       m.Region1,
		Region2:       m.Region2,
		Locality:      m.Locality,
		PostalCode:    m.PostalCode,
		Street1:       m.Street1,
		Street2:       m.Street2,
		FreeText:      m.FreeText,
	}
}
