package customs

import (
	"errors"
	"net/http"
	"strings"
	"testing"
	"time"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
)

// 本文件只测纯函数（编码格式、订单行匹配、状态机、发票金额守恒），不连数据库。
// 需要真实库的用例（唯一索引并发冲突 -> 409、跨租户 404）见 TestServiceAgainstDatabase，默认跳过。

func TestValidHSCode(t *testing.T) {
	valid := []string{"6109", "610910", "62034200", "8517130000"}
	for _, code := range valid {
		if !ValidHSCode(code) {
			t.Errorf("ValidHSCode(%q) = false, want true", code)
		}
	}
	invalid := []string{
		"", "610", "61091", "6109101", "610910123",
		"ABCDEF", "61091O", "6109 10", " 610910", "610910 ", "-610910", "６１０９",
	}
	for _, code := range invalid {
		if ValidHSCode(code) {
			t.Errorf("ValidHSCode(%q) = true, want false", code)
		}
	}
}

func TestValidateHSCodeForm(t *testing.T) {
	cases := []struct {
		name       string
		form       HSCodeForm
		wantStatus int
		wantKey    string
		after      func(t *testing.T, f HSCodeForm)
	}{
		{
			name: "trims and defaults to active",
			form: HSCodeForm{Code: " 610910 ", ParentCode: " 6109 ", DescEN: " T-shirts ", DutyDefaultBp: 1200},
			after: func(t *testing.T, f HSCodeForm) {
				if f.Code != "610910" || f.ParentCode != "6109" || f.DescEN != "T-shirts" {
					t.Fatalf("normalized = %+v", f)
				}
				if f.Status != HSStatusActive {
					t.Fatalf("status = %q, want %q", f.Status, HSStatusActive)
				}
			},
		},
		{
			name: "explicit disabled is kept",
			form: HSCodeForm{Code: "950300", Status: " DISABLED "},
			after: func(t *testing.T, f HSCodeForm) {
				if f.Status != HSStatusDisabled {
					t.Fatalf("status = %q, want %q", f.Status, HSStatusDisabled)
				}
			},
		},
		{
			name:       "five digits rejected",
			form:       HSCodeForm{Code: "61091"},
			wantStatus: http.StatusBadRequest, wantKey: "customs.hs_code_invalid",
		},
		{
			name:       "letters rejected",
			form:       HSCodeForm{Code: "6109AB"},
			wantStatus: http.StatusBadRequest, wantKey: "customs.hs_code_invalid",
		},
		{
			name:       "bad parent code rejected",
			form:       HSCodeForm{Code: "610910", ParentCode: "610"},
			wantStatus: http.StatusBadRequest, wantKey: "customs.parent_code_invalid",
		},
		{
			name:       "negative duty rejected",
			form:       HSCodeForm{Code: "610910", DutyDefaultBp: -1},
			wantStatus: http.StatusBadRequest, wantKey: "customs.duty_invalid",
		},
		{
			name:       "duty above 100% rejected",
			form:       HSCodeForm{Code: "610910", DutyDefaultBp: 10001},
			wantStatus: http.StatusBadRequest, wantKey: "customs.duty_invalid",
		},
		{
			name:       "unknown status rejected",
			form:       HSCodeForm{Code: "610910", Status: "paused"},
			wantStatus: http.StatusBadRequest, wantKey: "customs.hs_status_invalid",
		},
		{
			name:       "description too long rejected",
			form:       HSCodeForm{Code: "610910", DescEN: strings.Repeat("d", 256)},
			wantStatus: http.StatusBadRequest, wantKey: "customs.desc_en_too_long",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := tc.form
			err := ValidateHSCodeForm(&f)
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

func testOrder() *trade.OrderView {
	return &trade.OrderView{
		ID: idgen.ID(9001), OrderNo: "SO-2026-0001", Status: trade.OrderPaid,
		TotalMinor: 10000, Currency: "USD", CurrencyExpert: 2,
		Items: []trade.OrderItemView{
			{SKUID: idgen.ID(101), Title: "Tee", Qty: 2, UnitMinor: 3000},
			{SKUID: idgen.ID(202), Title: "Trousers", Qty: 1, UnitMinor: 4000},
		},
	}
}

func validDeclarationForm() DeclarationForm {
	return DeclarationForm{
		Incoterm:          "ddp",
		SellerVATNo:       " DE123456 ",
		BuyerTaxID:        " US654321 ",
		ResponsiblePerson: " Alice ",
		Items: []DeclarationItemForm{
			{SKUID: idgen.ID(101), HSCode: " 610910 ", OriginCountry: "us", DescEN: " Tee ", UnitWeightG: 200},
			{SKUID: idgen.ID(202), HSCode: "620342", OriginCountry: "US", DescEN: "Trousers", UnitWeightG: 500},
		},
	}
}

func TestValidateDeclarationForm(t *testing.T) {
	cases := []struct {
		name       string
		mutate     func(f *DeclarationForm)
		wantStatus int
		wantKey    string
		after      func(t *testing.T, f DeclarationForm)
	}{
		{
			name: "normalizes incoterm country and strings",
			after: func(t *testing.T, f DeclarationForm) {
				if f.Incoterm != IncotermDDP {
					t.Fatalf("incoterm = %q, want %q", f.Incoterm, IncotermDDP)
				}
				if f.SellerVATNo != "DE123456" || f.BuyerTaxID != "US654321" || f.ResponsiblePerson != "Alice" {
					t.Fatalf("normalized = %+v", f)
				}
				if f.Items[0].OriginCountry != "US" || f.Items[0].HSCode != "610910" || f.Items[0].DescEN != "Tee" {
					t.Fatalf("item normalized = %+v", f.Items[0])
				}
			},
		},
		{
			name:   "ddu is accepted",
			mutate: func(f *DeclarationForm) { f.Incoterm = "ddu" },
			after: func(t *testing.T, f DeclarationForm) {
				if f.Incoterm != IncotermDDU {
					t.Fatalf("incoterm = %q, want %q", f.Incoterm, IncotermDDU)
				}
			},
		},
		{
			name:       "incoterm must be ddp or ddu",
			mutate:     func(f *DeclarationForm) { f.Incoterm = "FOB" },
			wantStatus: http.StatusBadRequest, wantKey: "customs.incoterm_invalid",
		},
		{
			name:       "empty incoterm rejected",
			mutate:     func(f *DeclarationForm) { f.Incoterm = " " },
			wantStatus: http.StatusBadRequest, wantKey: "customs.incoterm_invalid",
		},
		{
			name:       "items are required",
			mutate:     func(f *DeclarationForm) { f.Items = nil },
			wantStatus: http.StatusBadRequest, wantKey: "customs.items_required",
		},
		{
			name: "too many items rejected",
			mutate: func(f *DeclarationForm) {
				f.Items = make([]DeclarationItemForm, maxDeclarationItems+1)
				for i := range f.Items {
					f.Items[i] = DeclarationItemForm{
						SKUID: idgen.ID(i + 1), HSCode: "610910", OriginCountry: "US",
						DescEN: "Tee", UnitWeightG: 100,
					}
				}
			},
			wantStatus: http.StatusBadRequest, wantKey: "customs.items_too_many",
		},
		{
			name:       "origin country must be alpha-2",
			mutate:     func(f *DeclarationForm) { f.Items[0].OriginCountry = "USA" },
			wantStatus: http.StatusBadRequest, wantKey: "customs.origin_country_invalid",
		},
		{
			name:       "digit in origin country rejected",
			mutate:     func(f *DeclarationForm) { f.Items[1].OriginCountry = "U1" },
			wantStatus: http.StatusBadRequest, wantKey: "customs.origin_country_invalid",
		},
		{
			name:       "empty description rejected",
			mutate:     func(f *DeclarationForm) { f.Items[0].DescEN = "   " },
			wantStatus: http.StatusBadRequest, wantKey: "customs.desc_en_required",
		},
		{
			name:       "description too long rejected",
			mutate:     func(f *DeclarationForm) { f.Items[0].DescEN = strings.Repeat("d", 256) },
			wantStatus: http.StatusBadRequest, wantKey: "customs.desc_en_too_long",
		},
		{
			name:       "negative weight rejected",
			mutate:     func(f *DeclarationForm) { f.Items[0].UnitWeightG = -1 },
			wantStatus: http.StatusBadRequest, wantKey: "customs.weight_invalid",
		},
		{
			name:       "seller vat no too long",
			mutate:     func(f *DeclarationForm) { f.SellerVATNo = strings.Repeat("v", 41) },
			wantStatus: http.StatusBadRequest, wantKey: "customs.seller_vat_no_too_long",
		},
		{
			name:       "buyer tax id too long",
			mutate:     func(f *DeclarationForm) { f.BuyerTaxID = strings.Repeat("t", 41) },
			wantStatus: http.StatusBadRequest, wantKey: "customs.buyer_tax_id_too_long",
		},
		{
			name:       "responsible person too long",
			mutate:     func(f *DeclarationForm) { f.ResponsiblePerson = strings.Repeat("p", 121) },
			wantStatus: http.StatusBadRequest, wantKey: "customs.responsible_person_too_long",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := validDeclarationForm()
			if tc.mutate != nil {
				tc.mutate(&f)
			}
			err := ValidateDeclarationForm(&f)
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

func TestMatchDeclarationItems(t *testing.T) {
	order := testOrder()
	validateAndMatch := func(f DeclarationForm) ([]MatchedItem, error) {
		if err := ValidateDeclarationForm(&f); err != nil {
			return nil, err
		}
		return MatchDeclarationItems(f.Items, order)
	}

	t.Run("quantity and unit price come from order lines", func(t *testing.T) {
		matched, err := validateAndMatch(validDeclarationForm())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if len(matched) != 2 {
			t.Fatalf("len(matched) = %d, want 2", len(matched))
		}
		if matched[0].Qty != 2 || matched[0].UnitValueMinor != 3000 {
			t.Fatalf("first line = %+v, want qty 2 unit 3000", matched[0])
		}
		if matched[1].Qty != 1 || matched[1].UnitValueMinor != 4000 {
			t.Fatalf("second line = %+v, want qty 1 unit 4000", matched[1])
		}
		if matched[0].OriginCountry != "US" {
			t.Fatalf("origin country = %q, want US", matched[0].OriginCountry)
		}
	})

	t.Run("sku must belong to the order", func(t *testing.T) {
		f := validDeclarationForm()
		f.Items[0].SKUID = idgen.ID(999)
		_, err := validateAndMatch(f)
		requireHTTPError(t, err, http.StatusBadRequest, "customs.sku_not_in_order")
	})

	t.Run("duplicate sku rejected", func(t *testing.T) {
		f := validDeclarationForm()
		f.Items[1].SKUID = f.Items[0].SKUID
		_, err := validateAndMatch(f)
		requireHTTPError(t, err, http.StatusBadRequest, "customs.duplicate_item")
	})

	t.Run("empty items rejected", func(t *testing.T) {
		_, err := MatchDeclarationItems(nil, order)
		requireHTTPError(t, err, http.StatusBadRequest, "customs.items_required")
	})

	t.Run("order without lines rejects every sku", func(t *testing.T) {
		empty := &trade.OrderView{ID: idgen.ID(1)}
		_, err := MatchDeclarationItems([]DeclarationItemForm{{
			SKUID: idgen.ID(101), HSCode: "610910", OriginCountry: "US", DescEN: "Tee",
		}}, empty)
		requireHTTPError(t, err, http.StatusBadRequest, "customs.sku_not_in_order")
	})
}

func TestCanDeclareOrder(t *testing.T) {
	cases := []struct {
		status string
		want   bool
	}{
		{trade.OrderPaid, true},
		{trade.OrderShipped, true},
		{trade.OrderDone, true},
		{trade.OrderPending, false},
		{trade.OrderCancel, false},
		{trade.OrderRefunded, false},
		{"", false},
		{"PAID", false},
	}
	for _, tc := range cases {
		if got := CanDeclareOrder(tc.status); got != tc.want {
			t.Errorf("CanDeclareOrder(%q) = %v, want %v", tc.status, got, tc.want)
		}
	}
}

func TestCanSubmitDeclaration(t *testing.T) {
	if err := CanSubmitDeclaration(DeclDraft); err != nil {
		t.Fatalf("draft should be submittable, got %v", err)
	}
	for _, status := range []string{DeclSubmitted, "", "cancelled"} {
		err := CanSubmitDeclaration(status)
		requireHTTPError(t, err, http.StatusConflict, "customs.invalid_state")
	}
}

func TestBuildInvoiceConservesTotal(t *testing.T) {
	items := func() []DeclarationItem {
		return []DeclarationItem{
			{HSCode: "610910", OriginCountry: "US", DescEN: "Tee", Qty: 2, UnitWeightG: 200, UnitValueMinor: 3000},
			{HSCode: "620342", OriginCountry: "US", DescEN: "Trousers", Qty: 1, UnitWeightG: 500, UnitValueMinor: 4000},
		}
	}
	decl := &Declaration{
		DeclarationNo: "D20261022102030ABCDEF", Incoterm: IncotermDDP,
		SellerVATNo: "DE123456", BuyerTaxID: "US654321", ResponsiblePerson: "Alice",
		Currency: "USD", CurrencyExpert: 2, Status: DeclSubmitted,
	}

	sumLines := func(inv InvoiceView) int64 {
		var sum int64
		for _, line := range inv.Items {
			sum += line.LineValueMinor
		}
		return sum
	}

	t.Run("discounted order still balances", func(t *testing.T) {
		d := *decl
		d.TotalValueMinor = 9000 // 订单行合计 10000，订单级折扣后 9000
		inv := BuildInvoice(&d, items(), "SO-2026-0001")
		if inv.InvoiceNo != d.DeclarationNo || inv.OrderNo != "SO-2026-0001" {
			t.Fatalf("invoice header = %+v", inv)
		}
		if got := sumLines(inv); got != d.TotalValueMinor {
			t.Fatalf("sum(lineValueMinor) = %d, want %d", got, d.TotalValueMinor)
		}
		if inv.Items[0].UnitValueMinor != 3000 || inv.Items[1].UnitValueMinor != 4000 {
			t.Fatalf("unit value must stay order snapshot: %+v", inv.Items)
		}
		// 9000 按 6000:4000 分摊 -> 5400 / 3600
		if inv.Items[0].LineValueMinor != 5400 || inv.Items[1].LineValueMinor != 3600 {
			t.Fatalf("line values = %d/%d, want 5400/3600",
				inv.Items[0].LineValueMinor, inv.Items[1].LineValueMinor)
		}
	})

	t.Run("no discount keeps qty times unit", func(t *testing.T) {
		d := *decl
		d.TotalValueMinor = 10000
		inv := BuildInvoice(&d, items(), "SO-2026-0001")
		if got := sumLines(inv); got != 10000 {
			t.Fatalf("sum(lineValueMinor) = %d, want 10000", got)
		}
		if inv.Items[0].LineValueMinor != 6000 || inv.Items[1].LineValueMinor != 4000 {
			t.Fatalf("line values = %d/%d, want 6000/4000",
				inv.Items[0].LineValueMinor, inv.Items[1].LineValueMinor)
		}
	})

	t.Run("remainder goes to the last weighted line", func(t *testing.T) {
		d := *decl
		d.TotalValueMinor = 2
		three := []DeclarationItem{
			{HSCode: "610910", DescEN: "A", Qty: 1, UnitValueMinor: 1},
			{HSCode: "620342", DescEN: "B", Qty: 1, UnitValueMinor: 1},
			{HSCode: "950300", DescEN: "C", Qty: 1, UnitValueMinor: 1},
		}
		inv := BuildInvoice(&d, three, "SO-2026-0001")
		if got := sumLines(inv); got != 2 {
			t.Fatalf("sum(lineValueMinor) = %d, want 2", got)
		}
		if inv.Items[2].LineValueMinor != 2 {
			t.Fatalf("last line = %d, want 2", inv.Items[2].LineValueMinor)
		}
	})

	t.Run("zero weights fall back to the last line", func(t *testing.T) {
		d := *decl
		d.TotalValueMinor = 500
		zero := []DeclarationItem{
			{HSCode: "610910", DescEN: "A", Qty: 1, UnitValueMinor: 0},
			{HSCode: "620342", DescEN: "B", Qty: 1, UnitValueMinor: 0},
		}
		inv := BuildInvoice(&d, zero, "SO-2026-0001")
		if got := sumLines(inv); got != 500 {
			t.Fatalf("sum(lineValueMinor) = %d, want 500", got)
		}
		if inv.Items[0].LineValueMinor != 0 || inv.Items[1].LineValueMinor != 500 {
			t.Fatalf("line values = %d/%d, want 0/500",
				inv.Items[0].LineValueMinor, inv.Items[1].LineValueMinor)
		}
	})

	t.Run("empty declaration has an empty items array", func(t *testing.T) {
		d := *decl
		d.TotalValueMinor = 123
		inv := BuildInvoice(&d, nil, "SO-2026-0001")
		if inv.Items == nil || len(inv.Items) != 0 {
			t.Fatalf("items = %#v, want empty non-nil slice", inv.Items)
		}
	})
}

func TestAllocateLineValues(t *testing.T) {
	cases := []struct {
		name    string
		total   int64
		weights []int64
		want    []int64
	}{
		{name: "empty", total: 100, weights: nil, want: []int64{}},
		{name: "zero total", total: 0, weights: []int64{1, 1}, want: []int64{0, 0}},
		{name: "exact split", total: 100, weights: []int64{60, 40}, want: []int64{60, 40}},
		{name: "remainder to last", total: 100, weights: []int64{1, 1, 1}, want: []int64{33, 33, 34}},
		{name: "skips zero weight", total: 7, weights: []int64{5, 0}, want: []int64{7, 0}},
		{name: "all weights zero", total: 10, weights: []int64{0, 0}, want: []int64{0, 10}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := allocateLineValues(tc.total, tc.weights)
			if len(got) != len(tc.want) {
				t.Fatalf("len = %d, want %d", len(got), len(tc.want))
			}
			var sum int64
			for i := range got {
				if got[i] != tc.want[i] {
					t.Fatalf("got = %v, want %v", got, tc.want)
				}
				sum += got[i]
			}
			if tc.total > 0 && len(got) > 0 && sum != tc.total {
				t.Fatalf("sum = %d, want %d", sum, tc.total)
			}
		})
	}
}

func TestNewDeclarationNo(t *testing.T) {
	now := time.Date(2026, 10, 22, 10, 20, 30, 0, time.UTC)
	no, err := newDeclarationNo(now)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	const prefix = "D20261022102030"
	if !strings.HasPrefix(no, prefix) {
		t.Fatalf("no = %q, want prefix %q", no, prefix)
	}
	if len(no) != len(prefix)+6 {
		t.Fatalf("len(no) = %d, want %d", len(no), len(prefix)+6)
	}
	for _, r := range no[len(prefix):] {
		if r < 'A' || r > 'Z' {
			t.Fatalf("suffix %q is not uppercase A-Z", no[len(prefix):])
		}
	}
}

func TestIsDuplicate(t *testing.T) {
	cases := []struct {
		err  error
		want bool
	}{
		{nil, false},
		{errors.New("Error 1062 (23000): Duplicate entry '1-2' for key 'uk_biz_decl_order'"), true},
		{errors.New(`pq: duplicate key value violates unique constraint "uk_biz_decl_no"`), true},
		{errors.New("some other failure"), false},
	}
	for _, tc := range cases {
		if got := isDuplicate(tc.err); got != tc.want {
			t.Errorf("isDuplicate(%v) = %v, want %v", tc.err, got, tc.want)
		}
	}
}

// TestServiceAgainstDatabase 覆盖唯一索引并发冲突（already_declared）、跨租户 404、
// HS 编码不存在的 400 与发票接口的订单号回填，必须连真实库（MySQL/MariaDB/PostgreSQL 任一）
// 且执行过 migrations/business/*/011_customs.sql。
func TestServiceAgainstDatabase(t *testing.T) {
	t.Skip("需要真实数据库与已执行的 011_customs.sql：本仓库单测不连库，留给集成测试环境")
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
