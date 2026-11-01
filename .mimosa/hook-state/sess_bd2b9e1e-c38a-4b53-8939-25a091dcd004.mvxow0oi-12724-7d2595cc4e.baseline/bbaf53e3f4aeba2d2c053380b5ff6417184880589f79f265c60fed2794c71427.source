package member

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/internal/pkg/wechat"
	"nextMall--git/pkg/idgen"
)

const wechatEmailSuffix = "@wechat.invalid"

// WeChatLoginForm 是小程序静默登录请求：code 来自 Taro.login()/wx.login()。
type WeChatLoginForm struct {
	Code string `json:"code" binding:"required,max=128"`
}

// LoginWithWeChat 用小程序的 code 换 openid，首次登录创建会员并绑定，之后复用同一会员。
// 新会员使用不可投递的占位邮箱（现有 biz_member.email 是 NOT NULL 唯一键），
// 会员视图会隐藏它，找回密码也会跳过它。
func (s *Service) LoginWithWeChat(ctx context.Context, code string) (*AuthView, error) {
	client := wechat.NewClientFromEnv()
	if !client.Configured() {
		return nil, response.Unavailable("member.wechat_not_configured")
	}
	sess, err := client.Code2Session(ctx, strings.TrimSpace(code))
	if err != nil {
		return nil, response.BadRequest("member.wechat_login_failed").Wrap(err)
	}

	var link MemberWechat
	lookup := s.db.WithContext(ctx).Where("openid = ?", sess.OpenID).Take(&link).Error
	if errors.Is(lookup, gorm.ErrRecordNotFound) {
		m := &Member{
			Email:        wechatPlaceholderEmail(sess.OpenID),
			PasswordHash: "",
			Nickname:     "微信用户",
			Locale:       "zh-CN",
			Status:       StatusActive,
		}
		err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
			if err := tx.Create(m).Error; err != nil {
				return err
			}
			link = MemberWechat{MemberID: m.ID, OpenID: sess.OpenID, UnionID: sess.UnionID}
			return tx.Create(&link).Error
		})
		if err == nil {
			return s.authView(m)
		}
		if !isDuplicate(err) {
			return nil, err
		}
		// 同一 openid 并发首登：另一个请求已建好，重新读取绑定继续。
		if err := s.db.WithContext(ctx).Where("openid = ?", sess.OpenID).Take(&link).Error; err != nil {
			return nil, err
		}
	} else if lookup != nil {
		return nil, lookup
	}

	var m Member
	if err := s.db.WithContext(ctx).Where("id = ?", int64(link.MemberID)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.Unauthorized("member.unauthorized")
		}
		return nil, err
	}
	if m.Status != StatusActive {
		return nil, response.Unauthorized("member.unauthorized")
	}
	// unionid 可能首次为空，后续登录补全，便于同主体多端合并。
	if link.UnionID == "" && sess.UnionID != "" {
		_ = s.db.WithContext(ctx).Model(&MemberWechat{}).Where("id = ?", int64(link.ID)).
			Update("unionid", sess.UnionID).Error
	}
	return s.authView(&m)
}

// wechatPlaceholderEmail 生成稳定的占位邮箱：同一 openid 永远得到同一地址，满足唯一键。
func wechatPlaceholderEmail(openid string) string {
	sum := sha256.Sum256([]byte(openid))
	return "wx_" + hex.EncodeToString(sum[:])[:24] + wechatEmailSuffix
}

// IsWechatPlaceholder 判断是否为小程序占位邮箱：不展示、不发信、不支持找回密码。
func IsWechatPlaceholder(email string) bool {
	return strings.HasSuffix(strings.ToLower(strings.TrimSpace(email)), wechatEmailSuffix)
}

// WeChatLogin POST /mall/member/wechat/login
func (h *Handler) WeChatLogin(c *gin.Context) {
	var f WeChatLoginForm
	if !response.BindJSON(c, &f) {
		return
	}
	v, err := h.svc.LoginWithWeChat(c.Request.Context(), f.Code)
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, v)
}

// OpenIDForMember 返回会员绑定的微信 openid；未绑定返回空字符串（不是错误）。
func (s *Service) OpenIDForMember(ctx context.Context, memberID idgen.ID) (string, error) {
	if memberID == 0 {
		return "", nil
	}
	var link MemberWechat
	err := s.db.WithContext(ctx).Where("member_id = ?", int64(memberID)).Take(&link).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return "", nil
	}
	if err != nil {
		return "", err
	}
	return link.OpenID, nil
}
