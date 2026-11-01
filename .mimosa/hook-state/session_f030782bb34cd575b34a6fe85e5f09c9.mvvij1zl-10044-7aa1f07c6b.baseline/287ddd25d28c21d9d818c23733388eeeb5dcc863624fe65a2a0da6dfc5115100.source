package fulfillment

import (
	"errors"
	"net/http"
	"strings"
	"testing"

	"nextMall--git/core/response"
)

// 本文件只测纯函数（状态机与表单校验），不连数据库。
// 需要真实库的用例（唯一索引冲突 -> 409、跨租户 404、订单状态推进失败后的补偿删除）
// 见文件末尾的 TestServiceAgainstDatabase，默认跳过。

func TestCanShipOrder(t *testing.T) {
	cases := []struct {
		status string
		want   bool
	}{
		{"paid", true},
		{"pending", false},
		{"shipped", false},
		{"completed", false},
		{"cancelled", false},
		{"refunded", false},
		{"", false},
		{"PAID", false},
	}
	for _, tc := range cases {
		if got := CanShipOrder(tc.status); got != tc.want {
			t.Errorf("CanShipOrder(%q) = %v, want %v", tc.status, got, tc.want)
		}
	}
}

func TestShipmentStatusAllowed(t *testing.T) {
	for _, s := range []string{"in_transit", "delivered"} {
		if !ShipmentStatusAllowed(s) {
			t.Errorf("ShipmentStatusAllowed(%q) = false, want true", s)
		}
	}
	for _, s := range []string{"created", "shipped", "", "DELIVERED", "picked_up"} {
		if ShipmentStatusAllowed(s) {
			t.Errorf("ShipmentStatusAllowed(%q) = true, want false", s)
		}
	}
}

func TestNextShipmentStatus(t *testing.T) {
	cases := []struct {
		name        string
		current     string
		next        string
		wantChanged bool
		wantStatus  int // 0 表示不报错
		wantKey     string
	}{
		{name: "created to in_transit", current: "created", next: "in_transit", wantChanged: true},
		{name: "created to delivered", current: "created", next: "delivered", wantChanged: true},
		{name: "in_transit to delivered", current: "in_transit", next: "delivered", wantChanged: true},
		{name: "in_transit again is noop", current: "in_transit", next: "in_transit", wantChanged: false},
		{name: "delivered is idempotent", current: "delivered", next: "delivered", wantChanged: false},
		{name: "delivered cannot regress", current: "delivered", next: "in_transit",
			wantStatus: http.StatusConflict, wantKey: "fulfillment.status_regression"},
		{name: "created is not a manual target", current: "created", next: "created",
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.invalid_status"},
		{name: "shipped is not a target", current: "created", next: "shipped",
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.invalid_status"},
		{name: "empty is rejected", current: "created", next: "",
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.invalid_status"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			changed, err := NextShipmentStatus(tc.current, tc.next)
			if tc.wantStatus == 0 {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				if changed != tc.wantChanged {
					t.Fatalf("changed = %v, want %v", changed, tc.wantChanged)
				}
				return
			}
			if changed {
				t.Fatalf("changed = true, want false on error")
			}
			requireHTTPError(t, err, tc.wantStatus, tc.wantKey)
		})
	}
}

func TestValidateTemplateForm(t *testing.T) {
	longName := strings.Repeat("a", 101)
	cases := []struct {
		name       string
		form       TemplateForm
		wantStatus int
		wantKey    string
		after      func(t *testing.T, f TemplateForm)
	}{
		{
			name: "minimal valid defaults to active",
			form: TemplateForm{Name: "Standard"},
			after: func(t *testing.T, f TemplateForm) {
				if f.Status != TemplateActive {
					t.Fatalf("status = %q, want %q", f.Status, TemplateActive)
				}
				if f.Country != "" {
					t.Fatalf("country = %q, want empty", f.Country)
				}
			},
		},
		{
			name: "country and status normalized",
			form: TemplateForm{Name: "  US Ground  ", Country: "us", Status: " DISABLED ",
				BaseMinor: 800, PerKgMinor: 300, FreeOverMinor: 5000},
			after: func(t *testing.T, f TemplateForm) {
				if f.Name != "US Ground" || f.Country != "US" || f.Status != TemplateDisabled {
					t.Fatalf("normalized = %+v", f)
				}
			},
		},
		{
			name: "free over zero is allowed",
			form: TemplateForm{Name: "Free", BaseMinor: 0, PerKgMinor: 0, FreeOverMinor: 0},
		},
		{
			name:       "empty name rejected",
			form:       TemplateForm{Name: "   "},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.template_name_required",
		},
		{
			name:       "name too long rejected",
			form:       TemplateForm{Name: longName},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.template_name_too_long",
		},
		{
			name:       "country must be two letters",
			form:       TemplateForm{Name: "X", Country: "USA"},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.country_invalid",
		},
		{
			name:       "negative base rejected",
			form:       TemplateForm{Name: "X", BaseMinor: -1},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.amount_invalid",
		},
		{
			name:       "negative per kg rejected",
			form:       TemplateForm{Name: "X", PerKgMinor: -1},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.amount_invalid",
		},
		{
			name:       "negative free over rejected",
			form:       TemplateForm{Name: "X", FreeOverMinor: -1},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.amount_invalid",
		},
		{
			name:       "unknown status rejected",
			form:       TemplateForm{Name: "X", Status: "paused"},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.template_status_invalid",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := tc.form
			err := ValidateTemplateForm(&f)
			if tc.wantStatus == 0 {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				if tc.after != nil {
					tc.after(t, f)
				}
				return
			}
			requireHTTPError(t, err, tc.wantStatus, tc.wantKey)
		})
	}
}

func TestValidateShipForm(t *testing.T) {
	cases := []struct {
		name       string
		form       ShipForm
		wantStatus int
		wantKey    string
		after      func(t *testing.T, f ShipForm)
	}{
		{
			name: "trims carrier and tracking no",
			form: ShipForm{Carrier: "  UPS  ", TrackingNo: " 1Z999  "},
			after: func(t *testing.T, f ShipForm) {
				if f.Carrier != "UPS" || f.TrackingNo != "1Z999" {
					t.Fatalf("normalized = %+v", f)
				}
			},
		},
		{
			name:       "empty carrier rejected",
			form:       ShipForm{Carrier: " ", TrackingNo: "1Z999"},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.carrier_required",
		},
		{
			name:       "empty tracking no rejected",
			form:       ShipForm{Carrier: "UPS", TrackingNo: " "},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.tracking_no_required",
		},
		{
			name:       "carrier too long rejected",
			form:       ShipForm{Carrier: strings.Repeat("c", 65), TrackingNo: "1Z999"},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.carrier_too_long",
		},
		{
			name:       "tracking no too long rejected",
			form:       ShipForm{Carrier: "UPS", TrackingNo: strings.Repeat("t", 65)},
			wantStatus: http.StatusBadRequest, wantKey: "fulfillment.tracking_no_too_long",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := tc.form
			err := ValidateShipForm(&f)
			if tc.wantStatus == 0 {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				if tc.after != nil {
					tc.after(t, f)
				}
				return
			}
			requireHTTPError(t, err, tc.wantStatus, tc.wantKey)
		})
	}
}

func TestIsDuplicate(t *testing.T) {
	cases := []struct {
		err  error
		want bool
	}{
		{nil, false},
		{errors.New("Error 1062 (23000): Duplicate entry '1-2' for key 'uk_biz_shipment_order'"), true},
		{errors.New(`pq: duplicate key value violates unique constraint "uk_biz_shipment_order"`), true},
		{errors.New("some other failure"), false},
	}
	for _, tc := range cases {
		if got := isDuplicate(tc.err); got != tc.want {
			t.Errorf("isDuplicate(%v) = %v, want %v", tc.err, got, tc.want)
		}
	}
}

// TestServiceAgainstDatabase 覆盖唯一索引并发冲突、跨租户 404 与补偿删除，
// 必须连真实库（MySQL/MariaDB/PostgreSQL 任一）且执行过 migrations/business/*/010_shipment.sql。
func TestServiceAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库与已执行的 010_shipment.sql：本仓库单测不连库，留给集成测试环境")
}

func requireHTTPError(t *testing.T, err error, status int, key string) {
	t.Helper()
	var e *response.Error
	if !errors.As(err, &e) {
		t.Fatalf("want *response.Error, got %T: %v", err, err)
	}
	if e.Status != status {
		t.Fatalf("status = %d, want %d (key %q)", e.Status, status, e.Key)
	}
	if key != "" && e.Key != key {
		t.Fatalf("key = %q, want %q", e.Key, key)
	}
}
