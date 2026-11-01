package customs

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// HSCodeView 是 HS 编码对外结构；金额类字段无，dutyDefaultBp 为税率基点（1200 = 12%）。
type HSCodeView struct {
	ID            idgen.ID  `json:"id"`
	Code          string    `json:"code"`
	ParentCode    string    `json:"parentCode"`
	DescEN        string    `json:"descEn"`
	DutyDefaultBp int       `json:"dutyDefaultBp"`
	Restricted    bool      `json:"restricted"`
	Status        string    `json:"status"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

// HSCodeForm 是新建 / 修改 HS 编码的请求体；status 省略时默认 active。
type HSCodeForm struct {
	Code          string `json:"code"`
	ParentCode    string `json:"parentCode"`
	DescEN        string `json:"descEn"`
	DutyDefaultBp int    `json:"dutyDefaultBp"`
	Restricted    bool   `json:"restricted"`
	Status        string `json:"status"`
}

// DeclarationItemForm 是报关明细入参：只填申报要素，数量与单价一律取订单行快照。
type DeclarationItemForm struct {
	SKUID         idgen.ID `json:"skuId"`
	HSCode        string   `json:"hsCode"`
	OriginCountry string   `json:"originCountry"`
	DescEN        string   `json:"descEn"`
	UnitWeightG   int      `json:"unitWeightG"`
}

// DeclarationForm 是创建报关单的请求体。incoterm 只接受 DDP / DDU。
type DeclarationForm struct {
	Incoterm          string                `json:"incoterm"`
	SellerVATNo       string                `json:"sellerVatNo"`
	BuyerTaxID        string                `json:"buyerTaxId"`
	ResponsiblePerson string                `json:"responsiblePerson"`
	Items             []DeclarationItemForm `json:"items"`
}

// DeclarationItemView 是报关明细对外结构（金额单位均为分）。
type DeclarationItemView struct {
	ID             idgen.ID  `json:"id"`
	DeclID         idgen.ID  `json:"declId"`
	SKUID          idgen.ID  `json:"skuId"`
	HSCode         string    `json:"hsCode"`
	OriginCountry  string    `json:"originCountry"`
	DescEN         string    `json:"descEn"`
	Qty            int64     `json:"qty"`
	UnitWeightG    int       `json:"unitWeightG"`
	UnitValueMinor int64     `json:"unitValueMinor"`
	Currency       string    `json:"currency"`
	CurrencyExpert int       `json:"currencyExpert"`
	CreatedAt      time.Time `json:"createdAt"`
	UpdatedAt      time.Time `json:"updatedAt"`
}

// DeclarationView 是报关单对外结构。列表返回时 items 省略，详情接口返回完整明细。
type DeclarationView struct {
	ID                idgen.ID              `json:"id"`
	OrderID           idgen.ID              `json:"orderId"`
	DeclarationNo     string                `json:"declarationNo"`
	Type              string                `json:"type"`
	Incoterm          string                `json:"incoterm"`
	SellerVATNo       string                `json:"sellerVatNo"`
	BuyerTaxID        string                `json:"buyerTaxId"`
	ResponsiblePerson string                `json:"responsiblePerson"`
	TotalValueMinor   int64                 `json:"totalValueMinor"`
	Currency          string                `json:"currency"`
	CurrencyExpert    int                   `json:"currencyExpert"`
	Status            string                `json:"status"`
	CreatedAt         time.Time             `json:"createdAt"`
	UpdatedAt         time.Time             `json:"updatedAt"`
	Items             []DeclarationItemView `json:"items,omitempty"`
}

// InvoiceView 是商业发票数据。JSON 走 GET /declarations/:id/invoice，
// PDF 走 GET /declarations/:id/invoice.pdf（同一结构，ASCII-only 渲染，见 renderInvoicePDF）。
type InvoiceView struct {
	InvoiceNo         string            `json:"invoiceNo"`
	OrderNo           string            `json:"orderNo"`
	Incoterm          string            `json:"incoterm"`
	SellerVATNo       string            `json:"sellerVatNo"`
	BuyerTaxID        string            `json:"buyerTaxId"`
	ResponsiblePerson string            `json:"responsiblePerson"`
	Currency          string            `json:"currency"`
	CurrencyExpert    int               `json:"currencyExpert"`
	TotalMinor        int64             `json:"totalMinor"`
	Items             []InvoiceItemView `json:"items"`
}

// InvoiceItemView 是发票行。unitValueMinor 取订单行单价，lineValueMinor 是分摊后的行金额，
// 二者在订单有折扣时并不满足 lineValueMinor == qty * unitValueMinor，守恒约束见 BuildInvoice。
type InvoiceItemView struct {
	HSCode         string `json:"hsCode"`
	DescEN         string `json:"descEn"`
	OriginCountry  string `json:"originCountry"`
	Qty            int64  `json:"qty"`
	UnitWeightG    int    `json:"unitWeightG"`
	UnitValueMinor int64  `json:"unitValueMinor"`
	LineValueMinor int64  `json:"lineValueMinor"`
}
