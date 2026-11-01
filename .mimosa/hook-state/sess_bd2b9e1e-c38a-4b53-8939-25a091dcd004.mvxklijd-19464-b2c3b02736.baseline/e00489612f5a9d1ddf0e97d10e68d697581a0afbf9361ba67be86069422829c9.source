package member

import (
	"context"
	"strings"
	"sync/atomic"
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

const memberIDKey = "mall_member_id"

// defaultTokenManager 是 member 模块 Register 时创建的令牌管理器，供包级 OptionalMember() 复用。
// 其它模块（如 trade）的 /mall 分组需要识别会员，但拿不到 member 的 Handler。
// 所有模块的 Register 都在服务开始接请求之前跑完，且请求时才取值，不依赖注册顺序；
// member 被 disabled_modules 停用时保持 nil，中间件按匿名处理。
var defaultTokenManager atomic.Pointer[TokenManager]

// defaultActiveCheck 由 member 模块注册时注入：注销后的账号即使令牌未过期也必须失效；
// 同时返回 token_version，密码重置后旧令牌因版本不符立即失效。
var defaultActiveCheck atomic.Pointer[func(context.Context, idgen.ID) (bool, int)]

// setActiveCheck 只在本包注册时调用。
func setActiveCheck(f func(context.Context, idgen.ID) (bool, int)) { defaultActiveCheck.Store(&f) }

// jti 黑名单：登出的令牌在到期前一律拒绝。检查器与写入器都由 Register 注入（依赖 cache）。
var defaultRevokedCheck atomic.Pointer[func(context.Context, string) bool]
var defaultRevokeWriter atomic.Pointer[func(context.Context, string, time.Duration) error]

func setRevocation(check func(context.Context, string) bool, write func(context.Context, string, time.Duration) error) {
	defaultRevokedCheck.Store(&check)
	defaultRevokeWriter.Store(&write)
}

func tokenRevoked(ctx context.Context, jti string) bool {
	f := defaultRevokedCheck.Load()
	if f == nil || jti == "" {
		return false
	}
	return (*f)(ctx, jti)
}

func revokeToken(ctx context.Context, jti string, ttl time.Duration) error {
	w := defaultRevokeWriter.Load()
	if w == nil || jti == "" || ttl <= 0 {
		return nil
	}
	return (*w)(ctx, jti, ttl)
}

// memberAuth 查询会员是否仍可登录与当前令牌版本；未装配检查器时保持旧行为（仅验签，版本 0）。
func memberAuth(ctx context.Context, id idgen.ID) (bool, int) {
	f := defaultActiveCheck.Load()
	if f == nil {
		return true, 0
	}
	return (*f)(ctx, id)
}

// MemberID 返回 OptionalMember / RequireMember 注入的会员 ID；没有有效登录时返回 0。
// 仅供服务端中间件之后的 handler / 其它模块读取，gin context 的 key 不对外暴露。
func MemberID(c *gin.Context) idgen.ID {
	id, _ := memberID(c)
	return id
}

// memberID 是 MemberID 的内部形态：ok=false 表示 context 里没有有效会员。
func memberID(c *gin.Context) (idgen.ID, bool) {
	v, ok := c.Get(memberIDKey)
	if !ok {
		return 0, false
	}
	id, ok := v.(idgen.ID)
	if !ok || id == 0 {
		return 0, false
	}
	return id, true
}

// OptionalMember 解析 Authorization: Bearer <access>；令牌有效就注入会员，否则按匿名继续。
// 不绑定具体 Handler，供其它业务模块的 /mall 分组挂载（trade 下单识别会员但不强制登录）。
func OptionalMember() gin.HandlerFunc { return optionalMember(defaultTokenManager.Load) }

// OptionalMember 解析 Authorization: Bearer <access>；令牌有效就注入会员，否则按匿名继续。
func (h *Handler) OptionalMember() gin.HandlerFunc {
	return optionalMember(func() *TokenManager { return h.svc.tm })
}

// optionalMember 是两种入口共用的实现；tm 延迟到请求时才取，避免构造中间件时受模块注册顺序影响。
func optionalMember(tm func() *TokenManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		if m := tm(); m != nil {
			if raw := bearerToken(c.GetHeader("Authorization")); raw != "" {
				if info, err := m.InspectAccess(raw); err == nil &&
					!tokenRevoked(c.Request.Context(), info.JTI) {
					if active, ver := memberAuth(c.Request.Context(), info.MemberID); active && ver == info.Version {
						c.Set(memberIDKey, info.MemberID)
					}
				}
			}
		}
		c.Next()
	}
}

// RequireMember 要求有效的消费者 access 令牌；无效、过期、aud 不对或把 refresh 当 access 都返回 401。
func (h *Handler) RequireMember() gin.HandlerFunc {
	return func(c *gin.Context) {
		info, err := h.svc.tm.InspectAccess(bearerToken(c.GetHeader("Authorization")))
		if err != nil || tokenRevoked(c.Request.Context(), info.JTI) {
			response.Fail(c, response.Unauthorized("member.unauthorized"))
			return
		}
		id := info.MemberID
		if active, ver := h.svc.MemberAuth(c.Request.Context(), id); !active || ver != info.Version {
			response.Fail(c, response.Unauthorized("member.unauthorized"))
			return
		}
		c.Set(memberIDKey, id)
		c.Next()
	}
}

// RequireMember 是本包的守卫版本，供其它模块（如 privacy）挂在自己的 /mall/member 子组上；
// 与 Handler 方法语义一致，令牌在请求时才取，避免模块注册顺序影响。
func RequireMember() gin.HandlerFunc {
	return func(c *gin.Context) {
		tm := defaultTokenManager.Load()
		if tm == nil {
			response.Fail(c, response.Unauthorized("member.unauthorized"))
			return
		}
		info, err := tm.InspectAccess(bearerToken(c.GetHeader("Authorization")))
		if err != nil || tokenRevoked(c.Request.Context(), info.JTI) {
			response.Fail(c, response.Unauthorized("member.unauthorized"))
			return
		}
		id := info.MemberID
		if active, ver := memberAuth(c.Request.Context(), id); !active || ver != info.Version {
			response.Fail(c, response.Unauthorized("member.unauthorized"))
			return
		}
		c.Set(memberIDKey, id)
		c.Next()
	}
}

func bearerToken(header string) string {
	const prefix = "bearer "
	s := strings.TrimSpace(header)
	if len(s) <= len(prefix) || !strings.EqualFold(s[:len(prefix)], prefix) {
		return ""
	}
	return strings.TrimSpace(s[len(prefix):])
}
