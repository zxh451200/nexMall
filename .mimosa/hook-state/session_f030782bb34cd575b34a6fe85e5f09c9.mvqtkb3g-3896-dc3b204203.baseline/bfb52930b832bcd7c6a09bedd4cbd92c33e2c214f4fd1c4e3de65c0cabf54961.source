package shop

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// View 是接口返回的店铺表示（ID 一律为字符串，前端不做数值运算）。
type View struct {
	ID           idgen.ID  `json:"id"`
	Name         string    `json:"name"`
	Handle       string    `json:"handle"`
	Status       string    `json:"status"`
	OwnerTid     idgen.ID  `json:"ownerTid"`
	MarketCode   string    `json:"marketCode"`
	ContactEmail string    `json:"contactEmail"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

// Form 是平台运营修改店铺的请求体；店铺由入驻流程创建，运营侧不新增。
type Form struct {
	Name         string `json:"name" binding:"required,max=100"`
	Status       string `json:"status" binding:"omitempty,oneof=active suspended closed"`
	MarketCode   string `json:"marketCode" binding:"max=16"`
	ContactEmail string `json:"contactEmail" binding:"omitempty,max=100"`
}

// OnboardForm 是商家自助入驻（公开接口）。
type OnboardForm struct {
	Name       string `json:"name" binding:"required,max=100"`
	Handle     string `json:"handle" binding:"required,max=63"`
	Email      string `json:"email" binding:"required,max=100"`
	Password   string `json:"password" binding:"required,min=8,max=72"`
	MarketCode string `json:"marketCode" binding:"max=16"`
}

// CreateForm 是平台运营代建店铺：租户已存在，只补一条店铺档案。
type CreateForm struct {
	Name       string `json:"name" binding:"required,max=100"`
	Handle     string `json:"handle" binding:"required,max=63"`
	Status     string `json:"status" binding:"omitempty,oneof=active suspended closed"`
	OwnerTid   string `json:"ownerTid" binding:"required"`
	MarketCode string `json:"marketCode" binding:"max=16"`
}
