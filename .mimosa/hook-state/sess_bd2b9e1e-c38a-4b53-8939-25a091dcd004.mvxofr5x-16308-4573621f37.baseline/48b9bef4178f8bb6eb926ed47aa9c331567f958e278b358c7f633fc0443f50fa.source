// Package privacy 承载数据主体权利（GDPR Art.15 访问权 / Art.17 删除权）：
// 消费者导出自己的全部数据、注销账号并匿名化。
// 交易与账务记录按法定留存要求保留，但会清掉其中的个人联系信息。
package privacy

import (
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/pkg/reqid"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "privacy" }

// Register 只挂消费者自助接口：导出与注销都必须先登录（会员令牌）。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	h := NewHandler(NewService(d.DB))
	g := d.Public.Group("/mall", reqid.Middleware(), member.OptionalMember())
	me := g.Group("/member", member.RequireMember())
	// 按 IP 限流：消费者令牌不是框架 claims，ByUser 会退化成同一个共享 key。
	me.GET("/me/export",
		middleware.RateLimit(d.Cache, d.Log, "mall-export", middleware.ByIP(), 5, 10*time.Minute), h.Export)
	me.DELETE("/me", h.Erase)
}
