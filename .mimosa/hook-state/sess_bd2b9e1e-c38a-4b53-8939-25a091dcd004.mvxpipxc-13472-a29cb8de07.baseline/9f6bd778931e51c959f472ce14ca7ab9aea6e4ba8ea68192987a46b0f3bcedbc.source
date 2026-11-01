package analytics

import (
	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// Event 是一条前台行为事件（租户级）。不存 IP、不存 UA；props 只放业务最小信息。
type Event struct {
	database.TenantModel
	Name      string   `gorm:"column:name"`
	Path      string   `gorm:"column:path"`
	AnonID    string   `gorm:"column:anon_id"`
	MemberID  idgen.ID `gorm:"column:member_id"`
	ProductID idgen.ID `gorm:"column:product_id"`
	SKUID     idgen.ID `gorm:"column:sku_id"`
	GroupID   idgen.ID `gorm:"column:group_id"`
	Props     string   `gorm:"column:props"`
}

func (Event) TableName() string { return "biz_event" }
