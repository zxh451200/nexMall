package privacy

import (
	"context"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

// 导出结构与数据库列一一对应；只用本模块声明，避免和 member/trade 的模型耦合。
type memberRow struct {
	ID         int64     `json:"id" gorm:"column:id"`
	Email      string    `json:"email" gorm:"column:email"`
	Nickname   string    `json:"nickname" gorm:"column:nickname"`
	Phone      string    `json:"phone" gorm:"column:phone_e164"`
	Locale     string    `json:"locale" gorm:"column:locale"`
	MarketCode string    `json:"marketCode" gorm:"column:market_code"`
	Status     string    `json:"status" gorm:"column:status"`
	SpendMinor int64     `json:"spendMinor" gorm:"column:spend_minor"`
	CreatedAt  time.Time `json:"createdAt" gorm:"column:created_at"`
}

type addressRow struct {
	Country    string  `json:"country"`
	Region1    string  `json:"region1"`
	Region2    string  `json:"region2"`
	Locality   string  `json:"locality"`
	PostalCode string  `json:"postalCode"`
	Street1    string  `json:"street1"`
	Street2    string  `json:"street2"`
	FreeText   string  `json:"freeText"`
	Phone      string  `json:"phone"`
	NativeName string  `json:"nativeName"`
	IsDefault  bool    `json:"isDefault"`
	Lat        float64 `json:"lat,omitempty"`
	Lng        float64 `json:"lng,omitempty"`
}

type pointsAccountRow struct {
	Balance     int64 `json:"balance" gorm:"column:balance"`
	EarnedTotal int64 `json:"earnedTotal" gorm:"column:earned_total"`
	UsedTotal   int64 `json:"usedTotal" gorm:"column:used_total"`
}

type pointsLedgerRow struct {
	Delta        int64     `json:"delta" gorm:"column:delta"`
	Reason       string    `json:"reason" gorm:"column:reason"`
	RefType      string    `json:"refType" gorm:"column:ref_type"`
	RefID        int64     `json:"refId" gorm:"column:ref_id"`
	BalanceAfter int64     `json:"balanceAfter" gorm:"column:balance_after"`
	CreatedAt    time.Time `json:"createdAt" gorm:"column:created_at"`
}

type groupRow struct {
	ID         int64      `json:"-" gorm:"column:id"`
	GroupNo    string     `json:"groupNo" gorm:"column:group_no"`
	Status     string     `json:"status" gorm:"column:status"`
	PayStatus  string     `json:"payStatus" gorm:"column:pay_status"`
	TotalMinor int64      `json:"totalMinor" gorm:"column:total_minor"`
	Currency   string     `json:"currency" gorm:"column:currency"`
	CreatedAt  time.Time  `json:"createdAt" gorm:"column:created_at"`
	Orders     []orderRow `json:"orders" gorm:"-"`
}

type orderRow struct {
	OrderNo    string    `json:"orderNo" gorm:"column:order_no"`
	Status     string    `json:"status" gorm:"column:status"`
	TotalMinor int64     `json:"totalMinor" gorm:"column:total_minor"`
	CreatedAt  time.Time `json:"createdAt" gorm:"column:created_at"`
	Items      []itemRow `json:"items" gorm:"-"`
	OrderID    int64     `json:"-" gorm:"column:id"`
}

type itemRow struct {
	Title      string `json:"title" gorm:"column:title"`
	Qty        int64  `json:"qty" gorm:"column:qty"`
	TotalMinor int64  `json:"totalMinor" gorm:"column:total_minor"`
}

// reviewRow 是会员发表过的商品评价；注销后保留正文但不再关联账号。
type reviewRow struct {
	ProductID int64     `json:"productId" gorm:"column:product_id"`
	Rating    int       `json:"rating" gorm:"column:rating"`
	Content   string    `json:"content" gorm:"column:content"`
	Status    string    `json:"status" gorm:"column:status"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

// memberCouponRow 是卡包里的券；couponUseRow 是已核销记录。
type memberCouponRow struct {
	Code      string    `json:"code" gorm:"column:code"`
	Qty       int       `json:"qty" gorm:"column:qty"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

// wechatRow 是小程序绑定标识；注销时删除，导出时一并给本人。
type wechatRow struct {
	OpenID  string `json:"openid" gorm:"column:openid"`
	UnionID string `json:"unionid" gorm:"column:unionid"`
}

type couponUseRow struct {
	Code        string    `json:"code" gorm:"column:code"`
	AmountMinor int64     `json:"amountMinor" gorm:"column:amount_minor"`
	CreatedAt   time.Time `json:"createdAt" gorm:"column:created_at"`
}

// ExportData 是数据主体导出包。
type ExportData struct {
	GeneratedAt time.Time         `json:"generatedAt"`
	Member      memberRow         `json:"member"`
	Addresses   []addressRow      `json:"addresses"`
	Points      *pointsAccountRow `json:"pointsAccount"`
	Ledger      []pointsLedgerRow `json:"pointsLedger"`
	Orders      []groupRow        `json:"orders"`
	Reviews     []reviewRow       `json:"reviews"`
	Coupons     []memberCouponRow `json:"coupons"`
	CouponUses  []couponUseRow    `json:"couponUses"`
	WeChat      *wechatRow        `json:"wechatAccount"`
}

// Service 只读导出与匿名化；不持有业务逻辑。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// Export 汇总会员在平台上的个人数据：账号、地址、积分、下单记录（含子单与行）。
func (s *Service) Export(ctx context.Context, memberID idgen.ID) (*ExportData, error) {
	skip := tenant.Skip(ctx)
	out := &ExportData{
		GeneratedAt: time.Now().UTC(), Addresses: []addressRow{}, Ledger: []pointsLedgerRow{},
		Orders: []groupRow{}, Reviews: []reviewRow{}, Coupons: []memberCouponRow{}, CouponUses: []couponUseRow{},
	}

	if err := s.db.WithContext(skip).Table("biz_member").Where("id = ?", int64(memberID)).Take(&out.Member).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("member.not_found")
		}
		return nil, err
	}
	if err := s.db.WithContext(skip).Table("biz_member_address").
		Select("country, region1, region2, locality, postal_code, street1, street2, free_text, phone_e164 AS phone, native_name, is_default, COALESCE(lat,0) AS lat, COALESCE(lng,0) AS lng").
		Where("member_id = ?", int64(memberID)).Order("id").Scan(&out.Addresses).Error; err != nil {
		return nil, err
	}
	var acc pointsAccountRow
	if err := s.db.WithContext(skip).Table("biz_points_account").Where("member_id = ?", int64(memberID)).Take(&acc).Error; err == nil {
		out.Points = &acc
	} else if err != gorm.ErrRecordNotFound {
		return nil, err
	}
	if err := s.db.WithContext(skip).Table("biz_points_ledger").
		Select("delta, reason, ref_type, ref_id, balance_after, created_at").
		Where("member_id = ?", int64(memberID)).Order("id").Scan(&out.Ledger).Error; err != nil {
		return nil, err
	}
	var groups []groupRow
	if err := s.db.WithContext(skip).Table("biz_trade_group").
		Select("id, group_no, status, pay_status, total_minor, currency, created_at").
		Where("member_id = ?", int64(memberID)).Order("id").Scan(&groups).Error; err != nil {
		return nil, err
	}
	for i := range groups {
		var orders []orderRow
		if err := s.db.WithContext(skip).Table("biz_trade_order").
			Select("id, order_no, status, total_minor, created_at").
			Where("group_id = ?", groups[i].ID).Order("id").Scan(&orders).Error; err != nil {
			return nil, err
		}
		for j := range orders {
			var items []itemRow
			if err := s.db.WithContext(skip).Table("biz_trade_order_item").
				Select("title, qty, total_minor").
				Where("trade_order_id = ?", orders[j].OrderID).Order("id").Scan(&items).Error; err != nil {
				return nil, err
			}
			orders[j].Items = items
		}
		groups[i].Orders = orders
	}
	out.Orders = groups
	if err := s.db.WithContext(skip).Table("biz_review").
		Select("product_id, rating, content, status, created_at").
		Where("member_id = ?", int64(memberID)).Order("id").Scan(&out.Reviews).Error; err != nil {
		return nil, err
	}
	if err := s.db.WithContext(skip).Table("biz_member_coupon").
		Select("code, qty, created_at").
		Where("member_id = ?", int64(memberID)).Order("id").Scan(&out.Coupons).Error; err != nil {
		return nil, err
	}
	if err := s.db.WithContext(skip).Table("biz_coupon_use").
		Select("code, amount_minor, created_at").
		Where("member_id = ?", int64(memberID)).Order("id").Scan(&out.CouponUses).Error; err != nil {
		return nil, err
	}
	var wx wechatRow
	if err := s.db.WithContext(skip).Table("biz_member_wechat").
		Select("openid, unionid").Where("member_id = ?", int64(memberID)).Take(&wx).Error; err == nil {
		out.WeChat = &wx
	} else if err != gorm.ErrRecordNotFound {
		return nil, err
	}
	return out, nil
}

// Erase 注销账号：匿名化账号行、删除地址与积分，清空订单上的下单邮箱。
// 订单、支付与结算记录按法定留存要求保留。
func (s *Service) Erase(ctx context.Context, memberID idgen.ID) error {
	skip := tenant.Skip(ctx)
	return s.db.WithContext(skip).Transaction(func(tx *gorm.DB) error {
		res := tx.Exec(`UPDATE biz_member
			SET email = ?, nickname = ?, phone_e164 = '', password_hash = '', status = 'deleted', updated_at = ?
			WHERE id = ? AND status <> 'deleted'`,
			deletedEmail(memberID), deletedNickname, time.Now().UTC(), int64(memberID))
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return response.NotFound("member.not_found")
		}
		if err := tx.Exec("DELETE FROM biz_member_address WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		if err := tx.Exec("DELETE FROM biz_points_ledger WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		if err := tx.Exec("DELETE FROM biz_points_account WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		// 一次性令牌（密码重置 / 邮箱验证）只存哈希，但仍是账号关联数据，注销时一并删除。
		if err := tx.Exec("DELETE FROM biz_member_token WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		if err := tx.Exec("DELETE FROM biz_member_wechat WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		// 卡包是个人数据，直接删除；核销记录属于交易留痕，解绑会员即可。
		if err := tx.Exec("DELETE FROM biz_member_coupon WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		if err := tx.Exec("UPDATE biz_coupon_use SET member_id = 0 WHERE member_id = ?", int64(memberID)).Error; err != nil {
			return err
		}
		// 订单地址快照里还有收件人姓名 / 电话 / 街道，注销时必须一并清掉。
		if err := tx.Exec(`UPDATE biz_order_address
			SET recipient_name = ?, phone_e164 = '', locality = '', postal_code = '',
			    street1 = '', street2 = '', free_text = '', updated_at = ?
			WHERE order_id IN (
				SELECT o.id FROM biz_trade_order o
				JOIN biz_trade_group g ON g.id = o.group_id
				WHERE g.member_id = ?
			)`, deletedNickname, time.Now().UTC(), int64(memberID)).Error; err != nil {
			return err
		}
		// 评价正文可保留，但去掉账号关联与作者名，避免注销后仍可反查到人。
		if err := tx.Exec("UPDATE biz_review SET member_id = 0, author_name = ?, updated_at = ? WHERE member_id = ?",
			deletedNickname, time.Now().UTC(), int64(memberID)).Error; err != nil {
			return err
		}
		return tx.Exec("UPDATE biz_trade_group SET buyer_email = '' WHERE member_id = ?", int64(memberID)).Error
	})
}

const deletedNickname = "Deleted member"

// deletedEmail 生成稳定且不可反查的占位邮箱（保留唯一性，便于排查重复注销）。
func deletedEmail(id idgen.ID) string {
	return "deleted+" + strconv.FormatInt(int64(id), 10) + "@invalid"
}

// maskEmail 仅用于日志与后台展示，不做导出（导出给本人）。
func maskEmail(email string) string {
	at := strings.IndexByte(email, '@')
	if at <= 0 {
		return "***"
	}
	return email[:1] + "***" + email[at:]
}
