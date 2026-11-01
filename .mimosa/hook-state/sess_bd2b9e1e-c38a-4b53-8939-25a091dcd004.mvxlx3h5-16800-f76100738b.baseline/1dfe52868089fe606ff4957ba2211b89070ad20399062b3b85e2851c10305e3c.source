// Package audit 把操作日志中间件包成请求时取 Default() 的形式：
// 业务模块的 init/Register 早于内置 log 模块，启动期直接取 logmod.Default() 会是 nil。
package audit

import (
	"github.com/gin-gonic/gin"

	logmod "nextMall--git/modules/log"
)

// Middleware 返回记录操作日志的 Gin 中间件；模块名与动作类型透传给框架操作日志。
func Middleware(module, typ string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if s := logmod.Default(); s != nil {
			s.Middleware(module, typ)(c)
			return
		}
		c.Next()
	}
}
