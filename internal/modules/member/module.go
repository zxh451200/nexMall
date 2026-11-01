package member

import (
	"context"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/internal/pkg/audit"
	"nextMall--git/internal/pkg/mail"
	"nextMall--git/internal/pkg/reqid"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "member" }

// SeedOnStartup 每次启动补齐缺失的国家地址画像与会员等级档位。
func (module) SeedOnStartup(db *gorm.DB) error {
	if err := seedCountryProfiles(db); err != nil {
		return err
	}
	if err := seedTiers(db); err != nil {
		return err
	}
	return seedMenus(db)
}

// Seed 首次初始化时补菜单。
func (module) Seed(db *gorm.DB) error { return seedMenus(db) }

// Register 挂前台消费者接口（公开组 + 消费者自己的 JWT）与后台会员管理路由。
// 消费者令牌的密钥、aud、签名都与 core/auth 独立，不会顶掉后台登录。
func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	tm, err := NewTokenManager(d.Config)
	if err != nil {
		panic("member: init token manager: " + err.Error())
	}
	// 供包级 OptionalMember() 复用：trade 的 /mall 分组要识别会员但不强制登录。
	defaultTokenManager.Store(tm)
	svc := NewService(d.DB, tm)
	svc.otp = newPhoneOTP(d.Config, d.Cache, d.Log)
	h := NewHandler(svc)
	// 注销即时生效：所有守卫（本包与其它模块的包级守卫）都走同一次状态检查。
	setActiveCheck(h.svc.MemberAuth)
	// 登出吊销：jti 黑名单存在 cache 里，TTL 与令牌一致。
	setRevocation(
		func(ctx context.Context, jti string) bool {
			if d.Cache == nil {
				return false
			}
			ok, err := d.Cache.Exists(ctx, "member:revoked:"+jti)
			return err == nil && ok
		},
		func(ctx context.Context, jti string, ttl time.Duration) error {
			if d.Cache == nil {
				return nil
			}
			return d.Cache.Set(ctx, "member:revoked:"+jti, "1", ttl)
		},
	)
	// 停机时把邮件队列里剩余的验证 / 重置邮件发完（最多等 5 秒）。
	if d.OnClose != nil {
		d.OnClose(func() {
			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			defer cancel()
			_ = mail.Shutdown(ctx)
		})
	}

	mall := d.Public.Group("/mall", reqid.Middleware())
	authLimit := middleware.RateLimit(d.Cache, d.Log, "mall-member-auth", middleware.ByIPAndPath(), 10, time.Minute)
	// 写操作单独限流：地址与积分兑换都是可被脚本放大的接口。
	writeLimit := middleware.RateLimit(d.Cache, d.Log, "mall-member-write", middleware.ByIP(), 60, time.Minute)

	mall.POST("/member/register", authLimit, h.Register)
	mall.POST("/member/register/phone", authLimit, h.PhoneRegister)
	mall.POST("/member/login", authLimit, h.Login)
	mall.POST("/member/phone/login", authLimit, h.PhoneLogin)
	mall.POST("/member/phone/login/code",
		middleware.RateLimit(d.Cache, d.Log, "mall-member-phone-login-code", middleware.ByIP(), 5, 10*time.Minute),
		h.PhoneLoginCode)
	mall.POST("/member/wechat/login", authLimit, h.WeChatLogin)

	// 第三方快捷登录（OAuth 授权码流程）：providers 查询 + start/callback 跳转，公开可访问。
	mall.GET("/member/oauth/providers", h.OAuthProviders)
	mall.GET("/member/oauth/:provider/start",
		middleware.RateLimit(d.Cache, d.Log, "mall-member-oauth-start", middleware.ByIP(), 20, time.Minute),
		h.OAuthStart)
	mall.GET("/member/oauth/:provider/callback",
		middleware.RateLimit(d.Cache, d.Log, "mall-member-oauth-callback", middleware.ByIP(), 20, time.Minute),
		h.OAuthCallback)
	mall.POST("/member/refresh", authLimit, h.Refresh)
	mall.POST("/member/password/forgot",
		middleware.RateLimit(d.Cache, d.Log, "mall-member-forgot", middleware.ByIP(), 5, 10*time.Minute), h.ForgotPassword)
	mall.POST("/member/password/reset",
		middleware.RateLimit(d.Cache, d.Log, "mall-member-reset", middleware.ByIP(), 10, 10*time.Minute), h.ResetPassword)
	mall.POST("/member/email/verify",
		middleware.RateLimit(d.Cache, d.Log, "mall-member-verify", middleware.ByIP(), 10, 10*time.Minute), h.VerifyEmail)
	mall.POST("/member/email/resend", h.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-member-verify-send", middleware.ByIP(), 3, 10*time.Minute), h.ResendVerification)
	mall.GET("/member/me", h.RequireMember(), h.Me)
	mall.POST("/member/logout", h.RequireMember(), h.Logout)

	mall.GET("/member/points", h.RequireMember(), h.Points)
	mall.POST("/member/points/redeem", h.RequireMember(), writeLimit, h.RedeemPoints)
	mall.POST("/member/phone/code", h.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-member-phone-code", middleware.ByIP(), 5, 10*time.Minute), h.SendPhoneCodeHandler)
	mall.POST("/member/phone/verify", h.RequireMember(),
		middleware.RateLimit(d.Cache, d.Log, "mall-member-phone-verify", middleware.ByIP(), 10, 10*time.Minute), h.VerifyPhoneHandler)
	mall.GET("/member/tier", h.RequireMember(), h.Tier)
	mall.GET("/member/coupons", h.RequireMember(), h.Coupons)
	mall.POST("/member/coupons/claim", h.RequireMember(), writeLimit, h.ClaimCoupon)

	mall.GET("/member/addresses", h.RequireMember(), h.ListAddresses)
	mall.POST("/member/addresses", h.RequireMember(), writeLimit, h.CreateAddress)
	mall.PUT("/member/addresses/:id", h.RequireMember(), writeLimit, h.UpdateAddress)
	mall.DELETE("/member/addresses/:id", h.RequireMember(), writeLimit, h.DeleteAddress)

	// 收藏（心愿单）：列表/ID 集合只读，增删走写限流。
	mall.GET("/member/favorites", h.RequireMember(), h.ListFavorites)
	mall.GET("/member/favorites/ids", h.RequireMember(), h.FavoriteIDs)
	mall.POST("/member/favorites", h.RequireMember(), writeLimit, h.AddFavorite)
	mall.DELETE("/member/favorites/:productId", h.RequireMember(), writeLimit, h.RemoveFavorite)

	mall.GET("/countries", h.Countries)

	// 后台会员管理：列表检索与启用/停用；停用即令牌失效，写操作走操作日志。
	r.GET("/members", core.Perm("member:list"), h.AdminList)
	r.PUT("/members/:id/status", core.Perm("member:edit"),
		audit.Middleware("会员管理", "update"), h.AdminSetStatus)
}
