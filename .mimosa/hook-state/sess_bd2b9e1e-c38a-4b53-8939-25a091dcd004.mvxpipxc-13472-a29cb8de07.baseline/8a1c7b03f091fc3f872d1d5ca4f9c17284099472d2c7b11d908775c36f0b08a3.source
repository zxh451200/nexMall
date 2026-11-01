package trade

import (
	"errors"
	"net/http"
	"testing"

	"nextMall--git/core/response"
)

// 本文件只测地址校验与快照转换这两个纯函数，不连数据库；
// 事务里「每个子订单写一条地址」的落库行为需要真实库，见文件末尾的跳过用例。

func TestNormalizeAddress(t *testing.T) {
	full := AddressForm{
		RecipientName: "  Ada Lovelace  ",
		Phone:         " +14155550123 ",
		Country:       " us ",
		Region1:       "California",
		Region2:       "San Francisco County",
		Locality:      "San Francisco",
		PostalCode:    "94107",
		Street1:       "1 Market St",
		Street2:       "Suite 100",
		FreeText:      "Leave at the front desk",
	}
	cases := []struct {
		name       string
		form       *AddressForm
		wantNil    bool
		wantStatus int // 0 表示不报错
		wantKey    string
		after      func(t *testing.T, a *addressSnapshot)
	}{
		{
			name:    "nil address is optional",
			form:    nil,
			wantNil: true,
		},
		{
			name:    "zero value address is treated as absent",
			form:    &AddressForm{},
			wantNil: true,
		},
		{
			name: "whitespace only is treated as absent",
			form: &AddressForm{
				RecipientName: "   ", Phone: "\t", Country: " ", Region1: "  ",
				Region2: " ", Locality: "  ", PostalCode: " ", Street1: "   ",
				Street2: " ", FreeText: "   ",
			},
			wantNil: true,
		},
		{
			name: "full address normalized",
			form: &full,
			after: func(t *testing.T, a *addressSnapshot) {
				t.Helper()
				if a.RecipientName != "Ada Lovelace" {
					t.Fatalf("recipient = %q, want trimmed", a.RecipientName)
				}
				if a.PhoneE164 != "+14155550123" {
					t.Fatalf("phone = %q, want trimmed", a.PhoneE164)
				}
				if a.Country != "US" {
					t.Fatalf("country = %q, want US", a.Country)
				}
				if a.Region1 != "California" || a.Region2 != "San Francisco County" ||
					a.Locality != "San Francisco" || a.PostalCode != "94107" {
					t.Fatalf("region/locality not preserved: %+v", a)
				}
				if a.Street1 != "1 Market St" || a.Street2 != "Suite 100" {
					t.Fatalf("street not preserved: %+v", a)
				}
				if a.FreeText != "Leave at the front desk" {
					t.Fatalf("free text = %q", a.FreeText)
				}
			},
		},
		{
			name: "free text alone counts as an address",
			form: &AddressForm{FreeText: "  hand to the doorman  "},
			after: func(t *testing.T, a *addressSnapshot) {
				t.Helper()
				if a.FreeText != "hand to the doorman" {
					t.Fatalf("free text = %q", a.FreeText)
				}
			},
		},
		{
			name: "country is optional",
			form: &AddressForm{RecipientName: "Ada", Street1: "1 Market St"},
			after: func(t *testing.T, a *addressSnapshot) {
				t.Helper()
				if a.Country != "" {
					t.Fatalf("country = %q, want empty", a.Country)
				}
			},
		},
		{
			name:       "country must be two letters",
			form:       &AddressForm{RecipientName: "Ada", Country: "USA"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_country_invalid",
		},
		{
			name:       "country with digit rejected",
			form:       &AddressForm{Country: "U1"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_country_invalid",
		},
		{
			name:       "country with single letter rejected",
			form:       &AddressForm{Country: "U"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_country_invalid",
		},
		{
			name: "phone allows optional plus and digits",
			form: &AddressForm{Phone: "+8613800138000"},
			after: func(t *testing.T, a *addressSnapshot) {
				t.Helper()
				if a.PhoneE164 != "+8613800138000" {
					t.Fatalf("phone = %q", a.PhoneE164)
				}
			},
		},
		{
			name: "phone without plus is allowed",
			form: &AddressForm{Phone: "13800138000"},
			after: func(t *testing.T, a *addressSnapshot) {
				t.Helper()
				if a.PhoneE164 != "13800138000" {
					t.Fatalf("phone = %q", a.PhoneE164)
				}
			},
		},
		{
			name:       "phone with spaces rejected",
			form:       &AddressForm{Phone: "+1 415 555 0123"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_phone_invalid",
		},
		{
			name:       "phone with dashes rejected",
			form:       &AddressForm{Phone: "415-555-0123"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_phone_invalid",
		},
		{
			name:       "phone with letters rejected",
			form:       &AddressForm{Phone: "abc123"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_phone_invalid",
		},
		{
			name:       "phone plus must be leading only",
			form:       &AddressForm{Phone: "+1+2"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_phone_invalid",
		},
		{
			name:       "phone longer than column rejected",
			form:       &AddressForm{Phone: "12345678901234567890"},
			wantStatus: http.StatusBadRequest, wantKey: "trade.address_phone_invalid",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := normalizeAddress(tc.form)
			if tc.wantStatus != 0 {
				if got != nil {
					t.Fatalf("snapshot = %+v, want nil on error", got)
				}
				requireTradeError(t, err, tc.wantStatus, tc.wantKey)
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if tc.wantNil {
				if got != nil {
					t.Fatalf("snapshot = %+v, want nil", got)
				}
				return
			}
			if got == nil {
				t.Fatal("snapshot = nil, want value")
			}
			if tc.after != nil {
				tc.after(t, got)
			}
		})
	}
}

func TestAddressSnapshotModelAndView(t *testing.T) {
	a, err := normalizeAddress(&AddressForm{
		RecipientName: "Ada", Phone: "+14155550123", Country: "us",
		Region1: "CA", Locality: "SF", PostalCode: "94107", Street1: "1 Market St",
	})
	if err != nil || a == nil {
		t.Fatalf("normalize: snapshot=%v err=%v", a, err)
	}

	m := a.model(testOrderID, testTenantID)
	if m.OrderID != testOrderID {
		t.Fatalf("order id = %d, want %d", int64(m.OrderID), int64(testOrderID))
	}
	// TenantID 必须显式赋值：结算事务里 context 可能没有租户，BeforeCreate 不会兜底。
	if m.TenantID != testTenantID {
		t.Fatalf("tenant id = %d, want %d", int64(m.TenantID), int64(testTenantID))
	}
	if m.TableName() != "biz_order_address" {
		t.Fatalf("table = %q", m.TableName())
	}

	v := m.view()
	if v.RecipientName != "Ada" || v.Phone != "+14155550123" || v.Country != "US" ||
		v.Region1 != "CA" || v.Locality != "SF" || v.PostalCode != "94107" || v.Street1 != "1 Market St" {
		t.Fatalf("view = %+v", v)
	}
}

// TestCheckoutAddressAgainstRealDatabase 需要真实数据库与已执行的 014_order_address.sql：
// 验证事务里每个子订单各写一条地址、唯一索引与地址缺失时不写行。单测不连库。
func TestCheckoutAddressAgainstRealDatabase(t *testing.T) {
	t.Skip("需要真实数据库与已执行的 014_order_address.sql：本仓库单测不连库，留给集成测试环境")
}

func requireTradeError(t *testing.T, err error, status int, key string) {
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
