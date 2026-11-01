package review

import (
	"context"
	"math"
	"strings"
	"time"
	"unicode/utf8"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/modules/trade"
	"nextMall--git/pkg/idgen"
)

const (
	// reviewListLimit 是商品详情页一次展示的评价条数：评价区不做分页，先取最新一屏。
	reviewListLimit = 20
	// maxContentRunes 是评价正文上限，按字符（不是字节）计算。
	maxContentRunes = 1000
)

// View 是对外的一条评价；不含会员 ID 与订单号，避免泄露他人订单信息。
type View struct {
	ID         idgen.ID  `json:"id"`
	Rating     int       `json:"rating"`
	Content    string    `json:"content"`
	AuthorName string    `json:"authorName"`
	CreatedAt  time.Time `json:"createdAt"`
}

// ListResult 是商品评价汇总：平均值保留 1 位小数，Count 是全量条数（不是本页条数）。
type ListResult struct {
	Average float64 `json:"average"`
	Count   int64   `json:"count"`
	// Distribution 是 1..5 星各自条数（下标 0 对应 1 星）。
	Distribution [5]int64 `json:"distribution"`
	Items        []View   `json:"items"`
}

// CreateForm 是发表评价的请求体：评分必填 1..5，正文可空（长度按字符数在服务层校验）。
type CreateForm struct {
	Rating  int    `json:"rating" binding:"required,min=1,max=5"`
	Content string `json:"content"`
}

// Service 是评价业务层。biz_review 是平台级表，读取时需要 tenant.Skip。
type Service struct{ db *gorm.DB }

// NewService 构造评价服务。
func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// List 返回商品的最新评价与汇总；商品不存在也返回空列表（详情页已有自己的 404）。
func (s *Service) List(ctx context.Context, productID idgen.ID) (*ListResult, error) {
	if productID == 0 {
		return nil, response.BadRequest("error.bad_request")
	}
	skip := tenant.Skip(ctx)
	var count int64
	if err := s.db.WithContext(skip).Model(&Review{}).
		Where("product_id = ? AND status = ?", int64(productID), StatusPublished).
		Count(&count).Error; err != nil {
		return nil, err
	}
	var avg float64
	if err := s.db.WithContext(skip).Model(&Review{}).
		Select("COALESCE(AVG(rating), 0)").
		Where("product_id = ? AND status = ?", int64(productID), StatusPublished).
		Scan(&avg).Error; err != nil {
		return nil, err
	}
	var rows []Review
	if err := s.db.WithContext(skip).
		Where("product_id = ? AND status = ?", int64(productID), StatusPublished).
		Order("id DESC").Limit(reviewListLimit).Find(&rows).Error; err != nil {
		return nil, err
	}
	out := &ListResult{
		Average: math.Round(avg*10) / 10,
		Count:   count,
		Items:   make([]View, 0, len(rows)),
	}
	var buckets []struct {
		Rating int
		N      int64
	}
	if err := s.db.WithContext(skip).Model(&Review{}).
		Select("rating, COUNT(*) AS n").
		Where("product_id = ? AND status = ?", int64(productID), StatusPublished).
		Group("rating").Scan(&buckets).Error; err != nil {
		return nil, err
	}
	for _, b := range buckets {
		if b.Rating >= 1 && b.Rating <= 5 {
			out.Distribution[b.Rating-1] = b.N
		}
	}
	for i := range rows {
		out.Items = append(out.Items, viewOf(&rows[i]))
	}
	return out, nil
}

// Create 创建一条已验证购买的评价：商品必须上架，会员必须有一笔 paid/shipped/completed
// 且包含该商品的订单。同一订单的同一商品只能评一次（唯一索引兜底）。
func (s *Service) Create(ctx context.Context, memberID, productID idgen.ID, f CreateForm) (*View, error) {
	if memberID == 0 {
		return nil, response.Unauthorized("member.unauthorized")
	}
	if f.Rating < 1 || f.Rating > 5 {
		return nil, response.BadRequest("review.rating_invalid")
	}
	content := strings.TrimSpace(f.Content)
	if utf8.RuneCountInString(content) > maxContentRunes {
		return nil, response.BadRequest("review.content_invalid")
	}
	product, err := catalog.NewService(s.db).PublicGet(ctx, productID)
	if err != nil {
		return nil, err
	}
	orderID, err := trade.NewService(s.db).PurchasedOrderForProduct(ctx, memberID, product.ShopTid, productID)
	if err != nil {
		return nil, err
	}
	if orderID == 0 {
		return nil, response.Forbidden("review.purchase_required")
	}
	r := &Review{
		ProductID: productID, ShopTID: product.ShopTid, MemberID: memberID, OrderID: orderID,
		Rating: f.Rating, Content: content, AuthorName: s.authorName(ctx, memberID),
		Status: StatusPublished,
	}
	if err := s.db.WithContext(ctx).Create(r).Error; err != nil {
		if isDuplicate(err) {
			return nil, response.Conflict("review.already_reviewed")
		}
		return nil, err
	}
	v := viewOf(r)
	return &v, nil
}

// authorName 取昵称快照；没有昵称一律显示 Customer，不暴露邮箱域名。
func (s *Service) authorName(ctx context.Context, memberID idgen.ID) string {
	var m member.Member
	if err := s.db.WithContext(ctx).Where("id = ?", int64(memberID)).Take(&m).Error; err != nil {
		return "Customer"
	}
	if name := strings.TrimSpace(m.Nickname); name != "" {
		return name
	}
	return "Customer"
}

// AdminView 是后台看到的一条评价：保留定位信息（商品/SKU/订单）便于运营判断。
type AdminView struct {
	ID         idgen.ID  `json:"id"`
	ProductID  idgen.ID  `json:"productId"`
	SKUID      idgen.ID  `json:"skuId"`
	MemberID   idgen.ID  `json:"memberId"`
	OrderID    idgen.ID  `json:"orderId"`
	Rating     int       `json:"rating"`
	Content    string    `json:"content"`
	AuthorName string    `json:"authorName"`
	Status     string    `json:"status"`
	CreatedAt  time.Time `json:"createdAt"`
}

// AdminFilter 是后台评价列表的筛选：status 为空表示全部。
type AdminFilter struct {
	Status    string
	ProductID idgen.ID
}

// AdminList 分页列出评价（平台级表，读取跨租户）。
func (s *Service) AdminList(ctx context.Context, f AdminFilter, page, size int) ([]AdminView, int64, error) {
	q := s.db.WithContext(tenant.Skip(ctx)).Model(&Review{})
	if f.Status == StatusPublished || f.Status == StatusHidden {
		q = q.Where("status = ?", f.Status)
	}
	if f.ProductID != 0 {
		q = q.Where("product_id = ?", int64(f.ProductID))
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Review
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]AdminView, 0, len(rows))
	for i := range rows {
		out = append(out, adminViewOf(&rows[i]))
	}
	return out, total, nil
}

// SetStatus 切换评价展示状态（published/hidden）；隐藏后前台立即不可见。
func (s *Service) SetStatus(ctx context.Context, id idgen.ID, status string) (*AdminView, error) {
	if status != StatusPublished && status != StatusHidden {
		return nil, response.BadRequest("review.status_invalid")
	}
	var r Review
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(id)).Take(&r).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("review.not_found")
		}
		return nil, err
	}
	if err := s.db.WithContext(ctx).Model(&Review{}).Where("id = ?", int64(r.ID)).
		Update("status", status).Error; err != nil {
		return nil, err
	}
	r.Status = status
	v := adminViewOf(&r)
	return &v, nil
}

// Delete 物理删除一条评价；biz_review 不被订单引用，可安全删除。
func (s *Service) Delete(ctx context.Context, id idgen.ID) error {
	res := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(id)).Delete(&Review{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.NotFound("review.not_found")
	}
	return nil
}

func adminViewOf(r *Review) AdminView {
	return AdminView{
		ID: r.ID, ProductID: r.ProductID, SKUID: r.SKUID, MemberID: r.MemberID, OrderID: r.OrderID,
		Rating: r.Rating, Content: r.Content, AuthorName: r.AuthorName, Status: r.Status, CreatedAt: r.CreatedAt,
	}
}

func viewOf(r *Review) View {
	return View{
		ID: r.ID, Rating: r.Rating, Content: r.Content,
		AuthorName: r.AuthorName, CreatedAt: r.CreatedAt,
	}
}

// isDuplicate 识别唯一索引冲突（MySQL 1062 / PostgreSQL 23505）。
func isDuplicate(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "duplicate") ||
		strings.Contains(msg, "unique constraint") ||
		strings.Contains(msg, "unique violation")
}
