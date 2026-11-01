package shop

import (
	"context"
	"os"
	"regexp"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	tenantmod "nextMall--git/modules/system/tenant"
	"nextMall--git/pkg/idgen"
)

const (
	// merchantPackageName 是入驻默认套餐名，不存在时自动创建。
	merchantPackageName = "商家标准"
	// defaultShopBaseDomain 是店铺子域名后缀，可用 NEXMALL_SHOP_BASE_DOMAIN 覆盖。
	defaultShopBaseDomain = "shops.nexmall.dev"
	// defaultMarket 是 P0 的唯一市场；P1 起由 biz_market 决定。
	defaultMarket = "US"
)

// handle 作为店铺子域名标签，规则与域名标签一致。
var handleRe = regexp.MustCompile(`^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$`)

// Service 是店铺业务层。biz_shop 是平台级表，不需要租户上下文。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

func toView(m *Shop) View {
	return View{
		ID:           m.ID,
		Name:         m.Name,
		Handle:       m.Handle,
		Status:       m.Status,
		OwnerTid:     m.OwnerTID,
		MarketCode:   m.MarketCode,
		ContactEmail: m.ContactEmail,
		CreatedAt:    m.CreatedAt,
		UpdatedAt:    m.UpdatedAt,
	}
}

// List 列出所有店铺（平台运营视角，跨租户）。
func (s *Service) List(ctx context.Context, keyword string, page, size int) ([]View, int64, error) {
	q := s.db.WithContext(ctx).Model(&Shop{})
	if kw := strings.TrimSpace(keyword); kw != "" {
		like := "%" + kw + "%"
		q = q.Where("name LIKE ? OR handle LIKE ?", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Shop
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]View, len(rows))
	for i := range rows {
		out[i] = toView(&rows[i])
	}
	return out, total, nil
}

// Get 按 ID 取店铺。
func (s *Service) Get(ctx context.Context, id idgen.ID) (*View, error) {
	var m Shop
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("shop.not_found")
		}
		return nil, err
	}
	v := toView(&m)
	return &v, nil
}

// ByHandle 按店铺标识取店铺，供商城前台与入驻查重使用。
func (s *Service) ByHandle(ctx context.Context, handle string) (*Shop, error) {
	var m Shop
	if err := s.db.WithContext(ctx).Where("handle = ?", strings.ToLower(strings.TrimSpace(handle))).Take(&m).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("shop.not_found")
		}
		return nil, err
	}
	return &m, nil
}

// Brief 是给其它模块（如商城前台）用的店铺摘要，不含联系方式。
type Brief struct {
	ID       idgen.ID
	Name     string
	Handle   string
	Status   string
	OwnerTID idgen.ID
}

// BriefsByOwner 按租户 ID 批量取店铺摘要，供商品列表拼店铺名。
func (s *Service) BriefsByOwner(ctx context.Context, tids []idgen.ID) (map[idgen.ID]Brief, error) {
	out := make(map[idgen.ID]Brief, len(tids))
	if len(tids) == 0 {
		return out, nil
	}
	raw := make([]int64, len(tids))
	for i, id := range tids {
		raw[i] = int64(id)
	}
	var rows []Shop
	if err := s.db.WithContext(ctx).Where("owner_tid IN ?", raw).Find(&rows).Error; err != nil {
		return nil, err
	}
	for i := range rows {
		out[rows[i].OwnerTID] = Brief{
			ID: rows[i].ID, Name: rows[i].Name, Handle: rows[i].Handle,
			Status: rows[i].Status, OwnerTID: rows[i].OwnerTID,
		}
	}
	return out, nil
}

// Create 是平台运营代建店铺：校验租户存在且未被占用，只写店铺档案。
func (s *Service) Create(ctx context.Context, f CreateForm) (*View, error) {
	handle := strings.ToLower(strings.TrimSpace(f.Handle))
	if !handleRe.MatchString(handle) {
		return nil, response.BadRequest("shop.handle_invalid")
	}
	owner, err := idgen.Parse(f.OwnerTid)
	if err != nil || owner == 0 {
		return nil, response.BadRequest("error.bad_request")
	}
	ts := tenantmod.NewService(s.db)
	if _, err := ts.GetTenant(ctx, owner); err != nil {
		return nil, response.BadRequest("shop.owner_not_found")
	}
	var n int64
	if err := s.db.WithContext(ctx).Model(&Shop{}).
		Where("handle = ? OR owner_tid = ?", handle, int64(owner)).Count(&n).Error; err != nil {
		return nil, err
	}
	if n > 0 {
		return nil, response.Conflict("shop.handle_taken")
	}
	m := &Shop{
		Name: strings.TrimSpace(f.Name), Handle: handle, Status: statusOr(f.Status),
		OwnerTID: owner, MarketCode: marketOr(f.MarketCode),
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		return nil, err
	}
	v := toView(m)
	return &v, nil
}

// Update 由平台运营修改店铺资料与状态。
func (s *Service) Update(ctx context.Context, id idgen.ID, f Form) (*View, error) {
	var m Shop
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("shop.not_found")
		}
		return nil, err
	}
	m.Name = strings.TrimSpace(f.Name)
	if f.Status != "" {
		m.Status = f.Status
	}
	if f.MarketCode != "" {
		m.MarketCode = f.MarketCode
	}
	if f.ContactEmail != "" {
		m.ContactEmail = strings.TrimSpace(f.ContactEmail)
	}
	if err := s.db.WithContext(ctx).Save(&m).Error; err != nil {
		return nil, err
	}
	v := toView(&m)
	return &v, nil
}

// Delete 是关闭店铺而非物理删除：订单与账务必须可追溯。
func (s *Service) Delete(ctx context.Context, ids []idgen.ID) error {
	if len(ids) == 0 {
		return response.BadRequest("error.bad_request")
	}
	raw := make([]int64, len(ids))
	for i, id := range ids {
		raw[i] = int64(id)
	}
	return s.db.WithContext(ctx).Model(&Shop{}).Where("id IN ?", raw).
		Updates(map[string]any{"status": StatusClosed}).Error
}

// Onboard 是商家自助入驻：创建一个租户（含租户管理员账号）并落一条店铺档案。
// 租户由框架租户服务创建，绝不在业务代码里手写 sys_* 表。
func (s *Service) Onboard(ctx context.Context, f OnboardForm) (*View, error) {
	name := strings.TrimSpace(f.Name)
	handle := strings.ToLower(strings.TrimSpace(f.Handle))
	email := strings.ToLower(strings.TrimSpace(f.Email))
	if name == "" {
		return nil, response.BadRequest("shop.name_required")
	}
	if !handleRe.MatchString(handle) {
		return nil, response.BadRequest("shop.handle_invalid")
	}

	var taken int64
	if err := s.db.WithContext(ctx).Model(&Shop{}).Where("handle = ?", handle).Count(&taken).Error; err != nil {
		return nil, err
	}
	if taken > 0 {
		return nil, response.Conflict("shop.handle_taken")
	}

	pkg, err := s.ensureMerchantPackage(ctx)
	if err != nil {
		return nil, err
	}

	ts := tenantmod.NewService(s.db)
	t, err := ts.CreateTenant(ctx, tenantmod.TenantInput{
		Name:          name,
		Domain:        handle + "." + shopBaseDomain(),
		PackageID:     pkg.ID,
		ExpireAt:      time.Now().AddDate(1, 0, 0).Format("2006-01-02"),
		Status:        tenantmod.StatusActive,
		CreateAdmin:   true,
		AdminUsername: email,
		AdminPassword: f.Password,
		AdminEmail:    email,
	})
	if err != nil {
		return nil, err
	}

	m := &Shop{
		Name:         name,
		Handle:       handle,
		Status:       StatusActive,
		OwnerTID:     t.ID,
		MarketCode:   marketOr(f.MarketCode),
		ContactEmail: email,
	}
	if err := s.db.WithContext(ctx).Create(m).Error; err != nil {
		// 店铺没建成就不留半个租户；补偿失败也不掩盖原始错误。
		_ = ts.DeleteTenants(ctx, []idgen.ID{t.ID})
		return nil, err
	}
	v := toView(m)
	return &v, nil
}

// ensureMerchantPackage 保证入驻可用的套餐存在。套餐菜单范围留空表示不限制，
// 商家能用哪些功能仍由角色权限与菜单数据决定。
func (s *Service) ensureMerchantPackage(ctx context.Context) (*tenantmod.Package, error) {
	ts := tenantmod.NewService(s.db)
	list, _, err := ts.ListPackages(ctx, tenantmod.ListQuery{}, 1, 200)
	if err != nil {
		return nil, err
	}
	for i := range list {
		if list[i].Name == merchantPackageName {
			return &list[i], nil
		}
	}
	p, err := ts.CreatePackage(ctx, tenantmod.PackageInput{
		Name:         merchantPackageName,
		MaxUsers:     5,
		MaxRoles:     10,
		MaxStorageMb: 2048,
		AiDailyQuota: 100,
		Status:       "1",
		Remark:       "商家入驻默认套餐",
	})
	if err != nil {
		// 并发入驻时可能已被另一个请求创建，再查一次。
		if again, _, lerr := ts.ListPackages(ctx, tenantmod.ListQuery{}, 1, 200); lerr == nil {
			for i := range again {
				if again[i].Name == merchantPackageName {
					return &again[i], nil
				}
			}
		}
		return nil, err
	}
	return p, nil
}

func shopBaseDomain() string {
	if v := strings.TrimSpace(os.Getenv("NEXMALL_SHOP_BASE_DOMAIN")); v != "" {
		return strings.ToLower(strings.TrimPrefix(v, "."))
	}
	return defaultShopBaseDomain
}

func marketOr(v string) string {
	if v = strings.TrimSpace(strings.ToUpper(v)); v != "" {
		return v
	}
	return defaultMarket
}

func statusOr(v string) string {
	if v = strings.TrimSpace(v); v != "" {
		return v
	}
	return StatusActive
}
