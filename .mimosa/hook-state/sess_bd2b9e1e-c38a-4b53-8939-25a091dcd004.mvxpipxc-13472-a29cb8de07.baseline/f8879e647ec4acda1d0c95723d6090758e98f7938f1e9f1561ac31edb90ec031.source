package review

import (
	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// 评价状态：published 正常展示；hidden 预留给后台隐藏，前台查询只看 published。
const (
	StatusPublished = "published"
	StatusHidden    = "hidden"
)

// Review 是商品评价（平台级）：shop_tid 指向商品所属店铺，读取时不需要租户隔离。
type Review struct {
	database.PlatformModel
	ProductID idgen.ID `gorm:"column:product_id"`
	ShopTID   idgen.ID `gorm:"column:shop_tid"`
	SKUID     idgen.ID `gorm:"column:sku_id"`
	MemberID  idgen.ID `gorm:"column:member_id"`
	OrderID   idgen.ID `gorm:"column:order_id"`
	Rating    int      `gorm:"column:rating"`
	Content   string   `gorm:"column:content"`
	// AuthorName 是创建时的昵称 / 脱敏邮箱快照：注销后仍能展示，但不再关联账号。
	AuthorName string `gorm:"column:author_name"`
	Status     string `gorm:"column:status"`
}

func (Review) TableName() string { return "biz_review" }
