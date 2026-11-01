package trade

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// CartItemView 是购物车行。
type CartItemView struct {
	SKUID          idgen.ID `json:"skuId"`
	ShopTid        idgen.ID `json:"shopTid"`
	Title          string   `json:"title"`
	Qty            int64    `json:"qty"`
	UnitMinor      int64    `json:"unitMinor"`
	TotalMinor     int64    `json:"totalMinor"`
	Currency       string   `json:"currency"`
	CurrencyExpert int      `json:"currencyExpert"`
}

// CartView 是购物车整体，游客用 anonToken 贯穿后续请求。
type CartView struct {
	AnonToken      string         `json:"anonToken"`
	Items          []CartItemView `json:"items"`
	TotalMinor     int64          `json:"totalMinor"`
	Currency       string         `json:"currency"`
	CurrencyExpert int            `json:"currencyExpert"`
}

// AddItemForm 是加入购物车请求；anonToken 为空时由服务端新建并返回。
type AddItemForm struct {
	AnonToken string `json:"anonToken" binding:"max=64"`
	SKUID     string `json:"skuId" binding:"required"`
	Qty       int64  `json:"qty" binding:"required,min=1,max=99"`
}

// UpdateCartItemForm 修改购物车中某规格的数量（覆盖而不是累加）。
type UpdateCartItemForm struct {
	AnonToken string `json:"anonToken" binding:"max=64"`
	Qty       int64  `json:"qty" binding:"required,min=1,max=99"`
}

// MergeCartForm 是登录后合并游客车的请求：只需当前设备的 anonToken，会员身份从令牌取。
type MergeCartForm struct {
	AnonToken string `json:"anonToken" binding:"required,max=64"`
}

// CheckoutForm 是结算请求。idemKey 可选，带上即可安全重试。
// market / country 可选，缺省由 pricing 按 US 报价；couponCode 可选，空串表示不用券。
// email 对游客必填；登录会员可留空（由服务端取会员邮箱，小程序占位邮箱视为空）。
type CheckoutForm struct {
	AnonToken  string       `json:"anonToken" binding:"required,max=64"`
	Email      string       `json:"email" binding:"max=100"`
	IdemKey    string       `json:"idemKey" binding:"max=64"`
	Market     string       `json:"market" binding:"max=16"`
	Country    string       `json:"country" binding:"max=2"`
	CouponCode string       `json:"couponCode" binding:"max=32"`
	Address    *AddressForm `json:"address"`
}

// AddressForm 是结算时可选的收货地址。country 为 ISO 3166-1 alpha-2（两位字母，
// 大小写不敏感，入库前统一转大写）；phone 非空时只允许可选的 + 前缀与数字。
// 所有字段都留空（含只传空白）时视为没有地址，不做快照。
type AddressForm struct {
	RecipientName string `json:"recipientName" binding:"max=100"`
	Phone         string `json:"phone" binding:"max=20"`
	Country       string `json:"country" binding:"max=2"`
	Region1       string `json:"region1" binding:"max=100"`
	Region2       string `json:"region2" binding:"max=100"`
	Locality      string `json:"locality" binding:"max=100"`
	PostalCode    string `json:"postalCode" binding:"max=20"`
	Street1       string `json:"street1" binding:"max=200"`
	Street2       string `json:"street2" binding:"max=200"`
	FreeText      string `json:"freeText" binding:"max=500"`
}

// AddressView 是子订单的收货地址快照。字段与请求的 address 一一对应，phone 是规整后的值。
type AddressView struct {
	RecipientName string `json:"recipientName"`
	Phone         string `json:"phone"`
	Country       string `json:"country"`
	Region1       string `json:"region1"`
	Region2       string `json:"region2"`
	Locality      string `json:"locality"`
	PostalCode    string `json:"postalCode"`
	Street1       string `json:"street1"`
	Street2       string `json:"street2"`
	FreeText      string `json:"freeText"`
}

// OrderItemView 是子订单行快照。
type OrderItemView struct {
	SKUID      idgen.ID `json:"skuId"`
	Title      string   `json:"title"`
	Qty        int64    `json:"qty"`
	UnitMinor  int64    `json:"unitMinor"`
	TotalMinor int64    `json:"totalMinor"`
	TaxMinor   int64    `json:"taxMinor"`
}

// OrderView 是子订单。couponCode 属于父单级信息，同一父单下各子单相同。
// address 是下单时的收货地址快照；没传地址时为 null。
type OrderView struct {
	ID            idgen.ID `json:"id"`
	OrderNo       string   `json:"orderNo"`
	GroupID       idgen.ID `json:"groupId"`
	CouponCode    string   `json:"couponCode"`
	Status        string   `json:"status"`
	TotalMinor    int64    `json:"totalMinor"`
	DiscountMinor int64    `json:"discountMinor"`
	// TierDiscountMinor 是会员等级折扣（会员单才有，游客单为 0），与券折扣 discountMinor 分开返回。
	TierDiscountMinor int64           `json:"tierDiscountMinor"`
	TaxMinor          int64           `json:"taxMinor"`
	RefundedMinor     int64           `json:"refundedMinor"`
	Currency          string          `json:"currency"`
	CurrencyExpert    int             `json:"currencyExpert"`
	Address           *AddressView    `json:"address"`
	Items             []OrderItemView `json:"items,omitempty"`
	Refunds           []RefundView    `json:"refunds"`
	CreatedAt         time.Time       `json:"createdAt"`
}

// RefundForm 是退款请求。amountMinor 为 0 表示退剩余可退全额；idemKey 可选，带上即可安全重试。
// restock=true 时同时把订单行数量回补到库存（已发货订单由操作者确认货已退回）。
type RefundForm struct {
	AmountMinor int64  `json:"amountMinor" binding:"gte=0"`
	Reason      string `json:"reason" binding:"max=255"`
	IdemKey     string `json:"idemKey" binding:"max=64"`
	Restock     bool   `json:"restock"`
}

// RefundView 是一次退款记录。
type RefundView struct {
	ID             idgen.ID  `json:"id"`
	OrderID        idgen.ID  `json:"orderId"`
	AmountMinor    int64     `json:"amountMinor"`
	Currency       string    `json:"currency"`
	CurrencyExpert int       `json:"currencyExpert"`
	Reason         string    `json:"reason"`
	Status         string    `json:"status"`
	Restocked      bool      `json:"restocked"`
	CreatedAt      time.Time `json:"createdAt"`
}

// CheckoutResult 是结算结果：父单 + 按店铺拆出的子单。totalMinor 为折后含税总额。
// discountMinor 是券折扣，tierDiscountMinor 是会员等级折扣，二者已从 totalMinor 里扣除。
type CheckoutResult struct {
	GroupID           idgen.ID    `json:"groupId"`
	GroupNo           string      `json:"groupNo"`
	TotalMinor        int64       `json:"totalMinor"`
	DiscountMinor     int64       `json:"discountMinor"`
	TierDiscountMinor int64       `json:"tierDiscountMinor"`
	TaxMinor          int64       `json:"taxMinor"`
	CouponCode        string      `json:"couponCode"`
	Currency          string      `json:"currency"`
	CurrencyExpert    int         `json:"currencyExpert"`
	Orders            []OrderView `json:"orders"`
}

// PayForm 触发模拟支付（P0 只有一个 mock provider）。
type PayForm struct {
	GroupID string `json:"groupId" binding:"required"`
}

// PayResult 是发起支付的结果：P0 起支付是异步的——返回支付单号与收银台跳转地址，
// 支付结果由 payment.succeeded 事件落账，前端用 GET /mall/pay/status 轮询。
// pointsEarned 仅在返回时已支付（幂等重放）的旧语义保留，新流程下恒为 0。
type PayResult struct {
	GroupID        idgen.ID          `json:"groupId"`
	Status         string            `json:"status"`
	PayStatus      string            `json:"payStatus"`
	PaymentNo      string            `json:"paymentNo"`
	PayURL         string            `json:"payUrl,omitempty"`
	PayParams      map[string]string `json:"payParams,omitempty"`
	Provider       string            `json:"provider"`
	ProviderTxnID  string            `json:"providerTxnId"`
	TotalMinor     int64             `json:"totalMinor"`
	Currency       string            `json:"currency"`
	CurrencyExpert int               `json:"currencyExpert"`
	PointsEarned   int64             `json:"pointsEarned"`
}

// StatusForm 是商家改单状态：发货 / 完成 / 取消。
type StatusForm struct {
	Status string `json:"status" binding:"required,oneof=shipped completed cancelled"`
}

// OrderStatsView 是本租户的订单统计（工作台卡片用）：
// ordersByStatus 补齐已知状态（没有订单的状态为 0），last7d 固定 7 天、按 UTC 日期升序、缺的日期补 0。
// currency / currencyExpert 取出现次数最多的币种；mixedCurrency=true 表示本租户订单跨多个币种。
type OrderStatsView struct {
	Currency        string           `json:"currency"`
	CurrencyExpert  int              `json:"currencyExpert"`
	MixedCurrency   bool             `json:"mixedCurrency"`
	OrdersByStatus  map[string]int64 `json:"ordersByStatus"`
	PaidAmountMinor int64            `json:"paidAmountMinor"`
	TodayPaidMinor  int64            `json:"todayPaidMinor"`
	Last7d          []DailyStatView  `json:"last7d"`
}

// DailyStatView 是最近 7 天里的一天：date 为 UTC 日期（YYYY-MM-DD），
// count 是当天创建的已付款订单数，amountMinor 是这些订单的 total_minor 之和。
type DailyStatView struct {
	Date        string `json:"date"`
	AmountMinor int64  `json:"amountMinor"`
	Count       int64  `json:"count"`
}

// MemberOrderGroupView 是消费者订单列表的一项：父单金额/状态 + 按店铺拆分的子单。
// 消费者只能通过会员令牌获取，不再依赖「订单号 + 邮箱」查询。
type MemberOrderGroupView struct {
	ID                idgen.ID    `json:"id"`
	GroupNo           string      `json:"groupNo"`
	Status            string      `json:"status"`
	PayStatus         string      `json:"payStatus"`
	TotalMinor        int64       `json:"totalMinor"`
	DiscountMinor     int64       `json:"discountMinor"`
	TierDiscountMinor int64       `json:"tierDiscountMinor"`
	TaxMinor          int64       `json:"taxMinor"`
	Currency          string      `json:"currency"`
	CurrencyExpert    int         `json:"currencyExpert"`
	CreatedAt         time.Time   `json:"createdAt"`
	Orders            []OrderView `json:"orders"`
}
