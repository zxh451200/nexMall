package trade

import (
	"gorm.io/gorm"

	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/pkg/money"
	"nextMall--git/pkg/idgen"
)

// tierDiscountOf 按报价总额与会员档位基点计算等级折扣：half-even（与券 / 税费同一舍入口径），
// 结果夹到 [0, 报价总额]。游客或档位折扣为 0 时恒为 0，与不接等级前完全一致。
func tierDiscountOf(totalMinor int64, discountBp int) int64 {
	if totalMinor <= 0 || discountBp <= 0 {
		return 0
	}
	d := money.Amount{Minor: totalMinor}.MulBp(int64(discountBp)).Minor
	if d < 0 {
		return 0
	}
	if d > totalMinor {
		return totalMinor
	}
	return d
}

// allocateShopDiscounts 把等级折扣与券折扣分别按店铺小计比例分摊到子单（整数 floor + 余数补第一单），
// 两份分摊各自之和都恰好等于父单对应折扣，父子总额一致。
func allocateShopDiscounts(tierDiscount, couponDiscount int64, shopSubtotals []int64) (tier, coupon []int64) {
	return splitDiscount(tierDiscount, shopSubtotals), splitDiscount(couponDiscount, shopSubtotals)
}

// checkoutTotal 是父单应付总额：报价总额 - 等级折扣 - 券折扣，下限 0。
func checkoutTotal(totalMinor, tierDiscount, couponDiscount int64) int64 {
	t := totalMinor - tierDiscount - couponDiscount
	if t < 0 {
		return 0
	}
	return t
}

// addMemberSpend 在父事务里用嵌套事务（SAVEPOINT）累计会员实付金额，用于按累计消费升级。
// 与积分一样是附加权益：失败只回滚这一段，已经完成的支付与库存扣减照常提交；
// 重放走 Pay 的已支付分支，不会重复累计。
func (s *Service) addMemberSpend(tx *gorm.DB, memberID idgen.ID, amountMinor int64) {
	if !shouldEarn(memberID) || amountMinor <= 0 {
		return
	}
	_ = tx.Transaction(func(inner *gorm.DB) error {
		return member.NewTierService(s.db).AddSpendInTx(inner, memberID, amountMinor)
	})
}
