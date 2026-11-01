package fulfillment

import (
	"regexp"
	"strings"
	"unicode/utf8"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
)

// countryCodeRe 是 ISO 3166-1 alpha-2 国家码（大写两位字母）。
var countryCodeRe = regexp.MustCompile(`^[A-Z]{2}$`)

// CanShipOrder 只有已支付（paid）的订单允许发货；其它状态一律不可发。
func CanShipOrder(orderStatus string) bool { return orderStatus == trade.OrderPaid }

// ShipmentStatusAllowed 发货单手工流转只接受 in_transit / delivered 两个目标状态。
func ShipmentStatusAllowed(status string) bool {
	return status == ShipmentInTransit || status == ShipmentDelivered
}

// NextShipmentStatus 计算发货单状态流转，返回是否真的需要写库：
//   - 目标状态只允许 in_transit / delivered，其它返回 400；
//   - delivered 是终态，再次置 delivered 视为幂等（changed=false, err=nil），不重复写库；
//   - 从 delivered 回退到 in_transit 返回 409。
func NextShipmentStatus(current, next string) (changed bool, err error) {
	if !ShipmentStatusAllowed(next) {
		return false, response.BadRequest("fulfillment.invalid_status")
	}
	if current == ShipmentDelivered {
		if next == ShipmentDelivered {
			return false, nil
		}
		return false, response.Conflict("fulfillment.status_regression")
	}
	return current != next, nil
}

// ValidateTemplateForm 校验并规整运费模板表单（空值 / 负数金额 / 国家码 / 状态）。
func ValidateTemplateForm(f *TemplateForm) error {
	f.Name = strings.TrimSpace(f.Name)
	f.Country = strings.ToUpper(strings.TrimSpace(f.Country))
	f.Status = strings.ToLower(strings.TrimSpace(f.Status))
	if f.Name == "" {
		return response.BadRequest("fulfillment.template_name_required")
	}
	if utf8.RuneCountInString(f.Name) > 100 {
		return response.BadRequest("fulfillment.template_name_too_long")
	}
	if f.Country != "" && !countryCodeRe.MatchString(f.Country) {
		return response.BadRequest("fulfillment.country_invalid")
	}
	if f.BaseMinor < 0 || f.PerKgMinor < 0 || f.FreeOverMinor < 0 {
		return response.BadRequest("fulfillment.amount_invalid")
	}
	if f.Status == "" {
		f.Status = TemplateActive
	}
	if f.Status != TemplateActive && f.Status != TemplateDisabled {
		return response.BadRequest("fulfillment.template_status_invalid")
	}
	return nil
}

// ValidateShipForm 校验并规整发货请求：承运商与运单号都必填，去掉首尾空白。
func ValidateShipForm(f *ShipForm) error {
	f.Carrier = strings.TrimSpace(f.Carrier)
	f.TrackingNo = strings.TrimSpace(f.TrackingNo)
	if f.Carrier == "" {
		return response.BadRequest("fulfillment.carrier_required")
	}
	if utf8.RuneCountInString(f.Carrier) > 64 {
		return response.BadRequest("fulfillment.carrier_too_long")
	}
	if f.TrackingNo == "" {
		return response.BadRequest("fulfillment.tracking_no_required")
	}
	if utf8.RuneCountInString(f.TrackingNo) > 64 {
		return response.BadRequest("fulfillment.tracking_no_too_long")
	}
	return nil
}
