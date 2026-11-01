package trade

import (
	"time"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

const (
	CartOpen    = "open"
	CartChecked = "checked_out"
	// CartMerged 标记已并入会员车的游客车：不再能被 anonToken 取到，避免合并后复活。
	CartMerged = "merged"

	GroupPending = "pending"
	GroupPaid    = "paid"
	GroupClosed  = "closed"

	OrderPending  = "pending"
	OrderPaid     = "paid"
	OrderShipped  = "shipped"
	OrderDone     = "completed"
	OrderCancel   = "cancelled"
	OrderRefunded = "refunded"

	PayUnpaid = "unpaid"
	PayPaid   = "paid"

	// RefundPending 退款单已创建、等待渠道结果；落账后置 RefundSucceeded。
	RefundPending   = "pending"
	RefundSucceeded = "succeeded"

	// 拼团活动状态
	GBForming = "forming"
	GBSuccess = "success"
	GBFailed  = "failed"
)

// Cart 是购物车。游客用 anon_token 标识，登录后改为 member_id。
// 平台级表：一个车可以装多家店铺的商品，所以 shop 维度在 cart_item 上。
type Cart struct {
	database.PlatformModel
	AnonToken      string   `gorm:"column:anon_token"`
	MemberID       idgen.ID `gorm:"column:member_id"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
	Status         string   `gorm:"column:status"`
}

func (Cart) TableName() string { return "biz_cart" }

// CartItem 保存加入时的价格快照；结算时以报价为准，快照只用于确定 SKU 与数量。
type CartItem struct {
	database.PlatformModel
	CartID         idgen.ID `gorm:"column:cart_id"`
	ShopTID        idgen.ID `gorm:"column:shop_tid"`
	SKUID          idgen.ID `gorm:"column:sku_id"`
	ProductID      idgen.ID `gorm:"column:product_id"`
	Title          string   `gorm:"column:title"`
	Qty            int64    `gorm:"column:qty"`
	UnitMinor      int64    `gorm:"column:unit_minor"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
}

func (CartItem) TableName() string { return "biz_cart_item" }

// Group 是一次结算的父单：一个支付、一个金额、可能拆分到多家店铺。
type Group struct {
	database.PlatformModel
	GroupNo           string   `gorm:"column:group_no"`
	IdemKey           string   `gorm:"column:idem_key"`
	AnonToken         string   `gorm:"column:anon_token"`
	BuyerEmail        string   `gorm:"column:buyer_email"`
	MemberID          idgen.ID `gorm:"column:member_id"`
	TotalMinor        int64    `gorm:"column:total_minor"`
	DiscountMinor     int64    `gorm:"column:discount_minor"`
	TierDiscountMinor int64    `gorm:"column:tier_discount_minor"`
	TaxMinor          int64    `gorm:"column:tax_minor"`
	Currency          string   `gorm:"column:currency"`
	CurrencyExpert    int      `gorm:"column:currency_expert"`
	Status            string   `gorm:"column:status"`
	PayStatus         string   `gorm:"column:pay_status"`
	// PaymentNo 是支付插件里的支付单号（发起支付后回填，用于对账关联）。
	PaymentNo string `gorm:"column:payment_no"`
}

func (Group) TableName() string { return "biz_trade_group" }

// Order 是拆给单个店铺的子订单（租户级）。
type Order struct {
	database.TenantModel
	GroupID           idgen.ID `gorm:"column:group_id"`
	ShopTID           idgen.ID `gorm:"column:shop_tid"`
	OrderNo           string   `gorm:"column:order_no"`
	Status            string   `gorm:"column:status"`
	TotalMinor        int64    `gorm:"column:total_minor"`
	DiscountMinor     int64    `gorm:"column:discount_minor"`
	TierDiscountMinor int64    `gorm:"column:tier_discount_minor"`
	TaxMinor          int64    `gorm:"column:tax_minor"`
	RefundedMinor     int64    `gorm:"column:refunded_minor"`
	Currency          string   `gorm:"column:currency"`
	CurrencyExpert    int      `gorm:"column:currency_expert"`
}

func (Order) TableName() string { return "biz_trade_order" }

// OrderItem 是子订单行，金额与标题都是下单时快照。
type OrderItem struct {
	database.TenantModel
	OrderID        idgen.ID `gorm:"column:trade_order_id"`
	GroupID        idgen.ID `gorm:"column:group_id"`
	SKUID          idgen.ID `gorm:"column:sku_id"`
	ProductID      idgen.ID `gorm:"column:product_id"`
	Title          string   `gorm:"column:title"`
	Qty            int64    `gorm:"column:qty"`
	UnitMinor      int64    `gorm:"column:unit_minor"`
	TotalMinor     int64    `gorm:"column:total_minor"`
	TaxMinor       int64    `gorm:"column:tax_minor"`
	FxRate         string   `gorm:"column:fx_rate"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
	FlashSaleID    idgen.ID `gorm:"column:flash_sale_id"`
}

func (OrderItem) TableName() string { return "biz_trade_order_item" }

// Refund 是一次退款记录；Restocked 表示本次退款是否回补了库存。
type Refund struct {
	database.TenantModel
	OrderID        idgen.ID `gorm:"column:order_id"`
	GroupID        idgen.ID `gorm:"column:group_id"`
	AmountMinor    int64    `gorm:"column:amount_minor"`
	Currency       string   `gorm:"column:currency"`
	CurrencyExpert int      `gorm:"column:currency_expert"`
	Reason         string   `gorm:"column:reason"`
	Status         string   `gorm:"column:status"`
	IdemKey        string   `gorm:"column:idem_key"`
	Restocked      bool     `gorm:"column:restocked"`
}

func (Refund) TableName() string { return "biz_refund" }

// OrderAddress 是下单时的收货地址快照（一单一地址，同一次结算的各店铺各存一行）。
type OrderAddress struct {
	database.TenantModel
	OrderID       idgen.ID `gorm:"column:order_id"`
	RecipientName string   `gorm:"column:recipient_name"`
	PhoneE164     string   `gorm:"column:phone_e164"`
	Country       string   `gorm:"column:country"`
	Region1       string   `gorm:"column:region1"`
	Region2       string   `gorm:"column:region2"`
	Locality      string   `gorm:"column:locality"`
	PostalCode    string   `gorm:"column:postal_code"`
	Street1       string   `gorm:"column:street1"`
	Street2       string   `gorm:"column:street2"`
	FreeText      string   `gorm:"column:free_text"`
}

func (OrderAddress) TableName() string { return "biz_order_address" }

// Idem 是请求幂等记录：同一 key 只处理一次，重放直接返回首次结果。
type Idem struct {
	database.PlatformModel
	Scope    string `gorm:"column:scope"`
	IdemKey  string `gorm:"column:idem_key"`
	ReqHash  string `gorm:"column:req_hash"`
	RespJSON string `gorm:"column:resp_json"`
}

func (Idem) TableName() string { return "biz_idem" }

// Groupbuy 是拼团规则（租户级）：某个 SKU 在时间窗内以拼团价出售，达到 min_members 人成团。
type Groupbuy struct {
	database.TenantModel
	SKUID          idgen.ID  `gorm:"column:sku_id"`
	Title          string    `gorm:"column:title"`
	PriceMinor     int64     `gorm:"column:price_minor"`
	Currency       string    `gorm:"column:currency"`
	CurrencyExpert int       `gorm:"column:currency_expert"`
	MinMembers     int       `gorm:"column:min_members"`
	PerOrderLimit  int       `gorm:"column:per_order_limit"`
	StartAt        time.Time `gorm:"column:start_at"`
	EndAt          time.Time `gorm:"column:end_at"`
	Quota          int64     `gorm:"column:quota"`
	SoldQty        int64     `gorm:"column:sold_qty"`
	Status         string    `gorm:"column:status"`
}

func (Groupbuy) TableName() string { return "biz_groupbuy" }

// GroupbuyActivity 是一次具体开团：关联一次下单的父单，24 小时内凑满 target 人即成功。
type GroupbuyActivity struct {
	database.TenantModel
	GroupbuyID  idgen.ID  `gorm:"column:groupbuy_id"`
	GroupID     idgen.ID  `gorm:"column:group_id"`
	LeaderEmail string    `gorm:"column:leader_email"`
	Target      int       `gorm:"column:target"`
	Joined      int       `gorm:"column:joined"`
	Status      string    `gorm:"column:status"`
	ExpireAt    time.Time `gorm:"column:expire_at"`
}

func (GroupbuyActivity) TableName() string { return "biz_groupbuy_activity" }

// GroupbuyJoin 是一条参团记录；同一活动同一邮箱只能参与一次。
type GroupbuyJoin struct {
	database.TenantModel
	ActivityID idgen.ID `gorm:"column:activity_id"`
	GroupID    idgen.ID `gorm:"column:group_id"`
	Email      string   `gorm:"column:email"`
	Qty        int64    `gorm:"column:qty"`
}

func (GroupbuyJoin) TableName() string { return "biz_groupbuy_join" }
