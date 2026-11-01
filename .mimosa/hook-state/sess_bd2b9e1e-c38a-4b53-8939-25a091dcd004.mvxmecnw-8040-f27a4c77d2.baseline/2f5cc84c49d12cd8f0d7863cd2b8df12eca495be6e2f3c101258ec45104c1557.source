package member

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
)

// OAuthProviders GET /mall/member/oauth/providers —— 已配置凭据的渠道列表（前台据此渲染按钮/提示）。
func (h *Handler) OAuthProviders(c *gin.Context) {
	response.OK(c, gin.H{"providers": h.svc.ConfiguredOauthProviders()})
}

// OAuthStart GET /mall/member/oauth/:provider/start?redirect_uri=&return= —— 302 到授权页。
func (h *Handler) OAuthStart(c *gin.Context) {
	authorize, err := h.svc.StartOAuth(
		c.Request.Context(),
		c.Param("provider"),
		c.Query("redirect_uri"),
		c.Query("return"),
	)
	if err != nil {
		response.Fail(c, err)
		return
	}
	c.Redirect(http.StatusFound, authorize)
}

// OAuthCallback GET /mall/member/oauth/:provider/callback?code=&state= —— 302 回前台带 fragment 令牌。
func (h *Handler) OAuthCallback(c *gin.Context) {
	target, err := h.svc.HandleOAuthCallback(
		c.Request.Context(),
		c.Param("provider"),
		c.Query("code"),
		c.Query("state"),
	)
	if err != nil {
		// 错误也回前台账户页，让页面 toast；带原 return path 才能定位回跳地址。
		response.Fail(c, err)
		return
	}
	c.Redirect(http.StatusFound, target)
}

// PhoneLoginCode POST /mall/member/phone/login/code —— 公开发码（与绑定验证码不同的用途命名空间）。
func (h *Handler) PhoneLoginCode(c *gin.Context) {
	var f struct {
		Phone string `json:"phone" binding:"required,max=20"`
	}
	if !response.BindJSON(c, &f) {
		return
	}
	cooldown, err := h.svc.SendPhoneLoginCode(c.Request.Context(), f.Phone)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"cooldown": cooldown})
}

// PhoneLogin POST /mall/member/phone/login —— 手机号 + 验证码登录。
func (h *Handler) PhoneLogin(c *gin.Context) {
	var f struct {
		Phone string `json:"phone" binding:"required,max=20"`
		Code  string `json:"code" binding:"required,max=6"`
	}
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.LoginByPhoneCode(c.Request.Context(), f.Phone, f.Code)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// PhoneRegister POST /mall/member/register/phone —— 手机号 + 验证码注册（密码可选）。
func (h *Handler) PhoneRegister(c *gin.Context) {
	var f PhoneRegisterForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.RegisterByPhone(c.Request.Context(), f)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}
