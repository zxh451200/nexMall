package customs

import (
	"regexp"
	"strings"
	"unicode/utf8"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
)

// hsCodeRe 限制 HS 编码为 4 / 6 / 8 / 10 位纯数字：
// 4 位章 + 最多 3 组 2 位（6 / 8 / 10 位是各国实际使用的编码层级）。
var hsCodeRe = regexp.MustCompile(`^\d{4}(\d{2}){0,3}$`)

// countryCodeRe 是 ISO 3166-1 alpha-2 国家码（大写两位字母）。
var countryCodeRe = regexp.MustCompile(`^[A-Z]{2}$`)

// maxDeclarationItems 限制一张报关单的明细条数，避免一次请求打爆事务。
const maxDeclarationItems = 200

// MatchedItem 是通过订单行匹配校验的报关明细：数量与单价来自订单行快照，不接受前端传值。
type MatchedItem struct {
	SKUID          idgen.ID
	HSCode         string
	OriginCountry  string
	DescEN         string
	UnitWeightG    int
	Qty            int64
	UnitValueMinor int64
}

// ValidHSCode 判断编码是否满足 4 / 6 / 8 / 10 位数字。
func ValidHSCode(code string) bool { return hsCodeRe.MatchString(code) }

// CanDeclareOrder 只有已支付 / 已发货 / 已完成的订单允许报关。
func CanDeclareOrder(orderStatus string) bool {
	switch orderStatus {
	case trade.OrderPaid, trade.OrderShipped, trade.OrderDone:
		return true
	default:
		return false
	}
}

// CanSubmitDeclaration 报关单只能是 draft -> submitted；已提交（或其它状态）一律 409。
func CanSubmitDeclaration(status string) error {
	if status != DeclDraft {
		return response.Conflict("customs.invalid_state")
	}
	return nil
}

// ValidateHSCodeForm 校验并规整 HS 编码表单（编码格式 / 父级编码 / 税率基点 / 状态）。
func ValidateHSCodeForm(f *HSCodeForm) error {
	f.Code = strings.TrimSpace(f.Code)
	f.ParentCode = strings.TrimSpace(f.ParentCode)
	f.DescEN = strings.TrimSpace(f.DescEN)
	f.Status = strings.ToLower(strings.TrimSpace(f.Status))
	if !ValidHSCode(f.Code) {
		return response.BadRequest("customs.hs_code_invalid")
	}
	if f.ParentCode != "" && !ValidHSCode(f.ParentCode) {
		return response.BadRequest("customs.parent_code_invalid")
	}
	if utf8.RuneCountInString(f.DescEN) > 255 {
		return response.BadRequest("customs.desc_en_too_long")
	}
	if f.DutyDefaultBp < 0 || f.DutyDefaultBp > 10000 {
		return response.BadRequest("customs.duty_invalid")
	}
	if f.Status == "" {
		f.Status = HSStatusActive
	}
	if f.Status != HSStatusActive && f.Status != HSStatusDisabled {
		return response.BadRequest("customs.hs_status_invalid")
	}
	return nil
}

// ValidateDeclarationForm 校验并规整报关请求：贸易术语、随附单证字段与每条明细的申报要素。
// skuId 是否属于订单、hsCode 是否存在都需要查库 / 订单快照，放到 MatchDeclarationItems 与 Service 里。
func ValidateDeclarationForm(f *DeclarationForm) error {
	f.Incoterm = strings.ToUpper(strings.TrimSpace(f.Incoterm))
	if f.Incoterm != IncotermDDP && f.Incoterm != IncotermDDU {
		return response.BadRequest("customs.incoterm_invalid")
	}
	f.SellerVATNo = strings.TrimSpace(f.SellerVATNo)
	f.BuyerTaxID = strings.TrimSpace(f.BuyerTaxID)
	f.ResponsiblePerson = strings.TrimSpace(f.ResponsiblePerson)
	if utf8.RuneCountInString(f.SellerVATNo) > 40 {
		return response.BadRequest("customs.seller_vat_no_too_long")
	}
	if utf8.RuneCountInString(f.BuyerTaxID) > 40 {
		return response.BadRequest("customs.buyer_tax_id_too_long")
	}
	if utf8.RuneCountInString(f.ResponsiblePerson) > 120 {
		return response.BadRequest("customs.responsible_person_too_long")
	}
	if len(f.Items) == 0 {
		return response.BadRequest("customs.items_required")
	}
	if len(f.Items) > maxDeclarationItems {
		return response.BadRequest("customs.items_too_many")
	}
	for i := range f.Items {
		it := &f.Items[i]
		it.HSCode = strings.TrimSpace(it.HSCode)
		it.DescEN = strings.TrimSpace(it.DescEN)
		it.OriginCountry = strings.ToUpper(strings.TrimSpace(it.OriginCountry))
		if !countryCodeRe.MatchString(it.OriginCountry) {
			return response.BadRequest("customs.origin_country_invalid")
		}
		if it.DescEN == "" {
			return response.BadRequest("customs.desc_en_required")
		}
		if utf8.RuneCountInString(it.DescEN) > 255 {
			return response.BadRequest("customs.desc_en_too_long")
		}
		if it.UnitWeightG < 0 {
			return response.BadRequest("customs.weight_invalid")
		}
	}
	return nil
}

// MatchDeclarationItems 把报关明细匹配到订单行：skuId 必须属于该订单且不能重复，
// 数量与单价取订单行快照（UnitMinor），据此生成待落库的明细。
func MatchDeclarationItems(items []DeclarationItemForm, order *trade.OrderView) ([]MatchedItem, error) {
	if len(items) == 0 {
		return nil, response.BadRequest("customs.items_required")
	}
	if order == nil {
		return nil, response.BadRequest("error.bad_request")
	}
	lines := make(map[idgen.ID]trade.OrderItemView, len(order.Items))
	for _, line := range order.Items {
		if _, ok := lines[line.SKUID]; !ok {
			lines[line.SKUID] = line
		}
	}
	seen := make(map[idgen.ID]struct{}, len(items))
	out := make([]MatchedItem, len(items))
	for i, it := range items {
		if _, dup := seen[it.SKUID]; dup {
			return nil, response.BadRequest("customs.duplicate_item")
		}
		seen[it.SKUID] = struct{}{}
		line, ok := lines[it.SKUID]
		if !ok {
			return nil, response.BadRequest("customs.sku_not_in_order")
		}
		out[i] = MatchedItem{
			SKUID:          it.SKUID,
			HSCode:         it.HSCode,
			OriginCountry:  it.OriginCountry,
			DescEN:         it.DescEN,
			UnitWeightG:    it.UnitWeightG,
			Qty:            line.Qty,
			UnitValueMinor: line.UnitMinor,
		}
	}
	return out, nil
}
