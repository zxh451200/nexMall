package promo

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"strings"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/database"
	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// EarnRateBp 是下单积分比例（基点）：100 = 1%，按订单实付金额向下取整。
const EarnRateBp int64 = 100

const (
	// 流水原因：order_earn 下单获得、redeem 积分抵扣。
	ReasonOrderEarn = "order_earn"
	ReasonRedeem    = "redeem"

	// 流水关联单据类型：trade_group 指向结算父单；manual 表示没有外部单据（手工扣减）。
	RefTradeGroup = "trade_group"
	RefManual     = "manual"

	defaultLedgerLimit = 20
	maxLedgerLimit     = 100

	// pointsCouponDays 是积分兑换券的有效天数；minorPerPoint 是 1 积分折合的券面额（minor units）。
	pointsCouponDays = 30
	minorPerPoint    = 1

	bpScale int64 = 10000
)

// PointsAccount 是会员积分账户（平台级）：一个会员一行，balance 为当前可用积分。
type PointsAccount struct {
	database.PlatformModel
	MemberID    idgen.ID `gorm:"column:member_id"`
	Balance     int64    `gorm:"column:balance"`
	EarnedTotal int64    `gorm:"column:earned_total"`
	UsedTotal   int64    `gorm:"column:used_total"`
}

func (PointsAccount) TableName() string { return "biz_points_account" }

// PointsLedger 是一条积分流水（平台级）：delta 正为获得、负为扣减，balance_after 是入账后的账户余额。
type PointsLedger struct {
	database.PlatformModel
	MemberID     idgen.ID `gorm:"column:member_id"`
	Delta        int64    `gorm:"column:delta"`
	Reason       string   `gorm:"column:reason"`
	RefType      string   `gorm:"column:ref_type"`
	RefID        idgen.ID `gorm:"column:ref_id"`
	BalanceAfter int64    `gorm:"column:balance_after"`
}

func (PointsLedger) TableName() string { return "biz_points_ledger" }

// PointsView 是会员积分账户的对外表示。
type PointsView struct {
	Balance     int64 `json:"balance"`
	EarnedTotal int64 `json:"earnedTotal"`
	UsedTotal   int64 `json:"usedTotal"`
}

// LedgerView 是一条积分流水的对外表示。
type LedgerView struct {
	Delta        int64     `json:"delta"`
	Reason       string    `json:"reason"`
	RefType      string    `json:"refType"`
	RefID        idgen.ID  `json:"refId"`
	BalanceAfter int64     `json:"balanceAfter"`
	CreatedAt    time.Time `json:"createdAt"`
}

// Account 返回会员积分账户；从未获得积分（没有账户行）时返回 0 余额，而不是 404。
func (s *Service) Account(ctx context.Context, memberID idgen.ID) (*PointsView, error) {
	out := &PointsView{}
	if memberID == 0 {
		return out, nil
	}
	var a PointsAccount
	err := s.db.WithContext(ctx).Where("member_id = ?", int64(memberID)).Take(&a).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return out, nil
	}
	if err != nil {
		return nil, err
	}
	out.Balance, out.EarnedTotal, out.UsedTotal = a.Balance, a.EarnedTotal, a.UsedTotal
	return out, nil
}

// Ledger 返回会员最近的积分流水，按 id 倒序；limit 缺省 20、上限 100。
func (s *Service) Ledger(ctx context.Context, memberID idgen.ID, limit int) ([]LedgerView, error) {
	if limit <= 0 {
		limit = defaultLedgerLimit
	}
	if limit > maxLedgerLimit {
		limit = maxLedgerLimit
	}
	if memberID == 0 {
		return []LedgerView{}, nil
	}
	var rows []PointsLedger
	if err := s.db.WithContext(ctx).
		Where("member_id = ?", int64(memberID)).
		Order("id DESC").Limit(limit).Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]LedgerView, len(rows))
	for i := range rows {
		r := &rows[i]
		out[i] = LedgerView{
			Delta: r.Delta, Reason: r.Reason, RefType: r.RefType,
			RefID: r.RefID, BalanceAfter: r.BalanceAfter, CreatedAt: r.CreatedAt,
		}
	}
	return out, nil
}

// EarnInTx 在调用方事务内记一笔「下单获得积分」。
// 同一 (member, order_earn, trade_group, groupID) 只记一次：唯一键兜底，冲突视为已发放并返回 0。
func (s *Service) EarnInTx(tx *gorm.DB, memberID, groupID idgen.ID, paidMinor int64) (int64, error) {
	points := EarnPoints(paidMinor)
	// 匿名单、无实付金额都不产生积分，也不写流水。
	if points <= 0 || memberID == 0 || groupID == 0 {
		return 0, nil
	}
	if err := ensurePointsAccount(tx, memberID); err != nil {
		return 0, err
	}
	// 锁住账户行：同一会员的积分变动串行化，balance_after 才严格等于入账后的余额。
	var acc PointsAccount
	if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
		Where("member_id = ?", int64(memberID)).Take(&acc).Error; err != nil {
		return 0, err
	}
	row := &PointsLedger{
		MemberID: memberID, Delta: points, Reason: ReasonOrderEarn,
		RefType: RefTradeGroup, RefID: groupID, BalanceAfter: acc.Balance + points,
	}
	// 唯一键 (member_id, reason, ref_type, ref_id) 是幂等闸门：冲突说明这笔订单已经发过积分。
	res := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(row)
	if res.Error != nil {
		return 0, res.Error
	}
	if res.RowsAffected == 0 {
		return 0, nil
	}
	upd := tx.Model(&PointsAccount{}).Where("member_id = ?", int64(memberID)).
		Updates(map[string]any{
			"balance":      gorm.Expr("balance + ?", points),
			"earned_total": gorm.Expr("earned_total + ?", points),
			"updated_at":   time.Now().UTC(),
		})
	if upd.Error != nil {
		return 0, upd.Error
	}
	if upd.RowsAffected == 0 {
		return 0, fmt.Errorf("promo: points account of member %s missing after upsert", memberID)
	}
	return points, nil
}

// RedeemInTx 在调用方事务内扣减积分并返回扣减后的余额；余额不足返回 409 points.insufficient。
func (s *Service) RedeemInTx(tx *gorm.DB, memberID idgen.ID, points int64) (int64, error) {
	if points <= 0 {
		return 0, response.BadRequest("error.bad_request")
	}
	if memberID == 0 {
		return 0, response.Conflict("points.insufficient")
	}
	// 条件更新是并发安全的唯一闸门：余额不足时 RowsAffected=0，余额不会被扣成负数。
	res := tx.Exec(
		"UPDATE biz_points_account SET balance = balance - ?, used_total = used_total + ?, updated_at = ? WHERE member_id = ? AND balance >= ?",
		points, points, time.Now().UTC(), int64(memberID), points,
	)
	if res.Error != nil {
		return 0, res.Error
	}
	if res.RowsAffected == 0 {
		return 0, response.Conflict("points.insufficient")
	}
	// 上面的 UPDATE 已持有行锁，本事务内读到的就是扣减后的余额（其他事务要等本事务提交）。
	var acc PointsAccount
	if err := tx.Where("member_id = ?", int64(memberID)).Take(&acc).Error; err != nil {
		return 0, err
	}
	// 手工扣减没有外部单据：ref_id 取本条流水的雪花 ID 占位，唯一键不会误伤下一次扣减。
	lid, err := idgen.Next()
	if err != nil {
		return 0, err
	}
	l := &PointsLedger{
		PlatformModel: database.PlatformModel{ID: lid},
		MemberID:      memberID,
		Delta:         -points,
		Reason:        ReasonRedeem,
		RefType:       RefManual,
		RefID:         lid,
		BalanceAfter:  acc.Balance,
	}
	if err := tx.Create(l).Error; err != nil {
		return 0, err
	}
	return acc.Balance, nil
}

// IssuePointsCoupon 在调用方事务内为会员生成一张个人券：fixed、面额 = points × 1 minor、
// total_qty=1、per_member=1、30 天有效，券码形如 PT-XXXXXXXX。
func (s *Service) IssuePointsCoupon(tx *gorm.DB, memberID idgen.ID, points int64) (*Coupon, error) {
	value := pointsToMinor(points)
	if memberID == 0 || value <= 0 || value > maxFixedValue {
		return nil, response.BadRequest("error.bad_request")
	}
	code, err := pointsCouponCode()
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	ends := now.AddDate(0, 0, pointsCouponDays)
	c := &Coupon{
		Code: code, Name: fmt.Sprintf("%d points coupon", points),
		Type: TypeFixed, Value: value,
		StartsAt: now, EndsAt: &ends, TotalQty: 1, PerMember: 1, Status: StatusActive,
	}
	if err := tx.Create(c).Error; err != nil {
		if isDuplicate(err) {
			// 8 位随机码撞车概率极低，交给调用方换一次重试即可。
			return nil, response.Conflict("promo.code_taken")
		}
		return nil, err
	}
	return c, nil
}

// EarnPoints 把订单实付金额（minor units）换算成积分：按 1% 向下取整（1999 分得 19 积分）。
// money.MulBp 是 half-even 舍入（1999 会得 20、99 会得 1），积分必须向下取整，所以用 big.Int 自己算。
func EarnPoints(paidMinor int64) int64 {
	if paidMinor <= 0 {
		return 0
	}
	return mulDivFloor(paidMinor, EarnRateBp, bpScale)
}

// pointsToMinor 把积分换算成券面额（minor units）：1 积分 = 1 minor，非正数一律为 0。
func pointsToMinor(points int64) int64 {
	if points <= 0 {
		return 0
	}
	return points * minorPerPoint
}

// pointsCouponCode 生成个人券码 PT-XXXXXXXX（8 位大写十六进制）。
func pointsCouponCode() (string, error) {
	var b [4]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}
	return "PT-" + strings.ToUpper(hex.EncodeToString(b[:])), nil
}

// ensurePointsAccount 保证账户行存在：并发下由 uk_biz_points_member 兜底，先到者插入、后到者忽略。
func ensurePointsAccount(tx *gorm.DB, memberID idgen.ID) error {
	a := &PointsAccount{MemberID: memberID}
	return tx.Clauses(clause.OnConflict{DoNothing: true}).Create(a).Error
}

// mulDivFloor 计算 a*b/c 的向下取整（a、b、c 均为正），用 big.Int 避免大额金额乘出 int64 溢出。
func mulDivFloor(a, b, c int64) int64 {
	product := new(big.Int).Mul(big.NewInt(a), big.NewInt(b))
	return product.Quo(product, big.NewInt(c)).Int64()
}
