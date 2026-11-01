// Package reqid 为每个请求分配/透传请求 ID，便于日志关联与问题排查。
package reqid

import (
	"crypto/rand"
	"encoding/hex"

	"github.com/gin-gonic/gin"
)

const (
	// Header 是请求头与响应头共用的字段名。
	Header = "X-Request-ID"

	// contextKey 是存入 gin.Context 的键。
	contextKey = "request_id"

	// idLen 是随机 ID 的字节数（转 hex 后 32 位）。
	idLen = 16

	// maxLen 是客户端传入 ID 的最大长度，超长一律忽略。
	maxLen = 64
)

// Middleware 读取合法的 X-Request-ID 并透传，否则生成新的请求 ID；
// 值会写回响应头并存入 gin.Context，供 From 读取。
func Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.GetHeader(Header)
		if !valid(id) {
			id = newID()
		}
		c.Set(contextKey, id)
		c.Header(Header, id)
		c.Next()
	}
}

// From 返回当前请求的 ID，未经过 Middleware 时返回空串。
func From(c *gin.Context) string {
	if c == nil {
		return ""
	}
	return c.GetString(contextKey)
}

// valid 只接受 1..64 位且仅含 [A-Za-z0-9._-] 的值，其余忽略（防注入与超长头）。
func valid(id string) bool {
	if len(id) == 0 || len(id) > maxLen {
		return false
	}
	for i := 0; i < len(id); i++ {
		ch := id[i]
		switch {
		case ch >= 'a' && ch <= 'z', ch >= 'A' && ch <= 'Z', ch >= '0' && ch <= '9':
		case ch == '.', ch == '_', ch == '-':
		default:
			return false
		}
	}
	return true
}

// newID 返回 16 字节随机数的 hex 编码；Go 1.24+ 起 crypto/rand.Read 不会失败。
func newID() string {
	var b [idLen]byte
	_, _ = rand.Read(b[:])
	return hex.EncodeToString(b[:])
}
