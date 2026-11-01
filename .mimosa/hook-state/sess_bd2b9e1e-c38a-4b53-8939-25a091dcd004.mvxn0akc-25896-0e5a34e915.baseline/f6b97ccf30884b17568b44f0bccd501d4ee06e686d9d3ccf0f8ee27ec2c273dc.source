package catalog

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"sort"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/core/tenant"
	shopmod "nextMall--git/internal/modules/shop"
	"nextMall--git/internal/pkg/money"
	"nextMall--git/internal/pkg/search"
	"nextMall--git/pkg/idgen"
)

// Service 是商品业务层。商家侧查询自动受 tenant_id 约束；
// 商城前台需要跨店铺读取，显式使用 tenant.Skip。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// PublicProduct 是商城前台看到的一条商品，附带店铺展示信息。
type PublicProduct struct {
	ProductView
	ShopName   string `json:"shopName"`
	ShopHandle string `json:"shopHandle"`
	// Rating / ReviewCount 是已发布评价的聚合（无评价时为零值不出现在 JSON），
	// 供前台商品卡片展示星级；详情页的评价列表走 review 模块。
	Rating      float64 `json:"rating,omitempty"`
	ReviewCount int64   `json:"reviewCount,omitempty"`
	// DefaultSkuID 是快捷加购用的默认 SKU：在售且有可售余量的 SKU 里价格最低的一条
	// （同价取最早创建）。没有可下单 SKU 的商品不返回该字段，前台据此隐藏加购按钮。
	DefaultSkuID idgen.ID `json:"defaultSkuId,omitempty"`
}

func (s *Service) List(ctx context.Context, keyword, status string, page, size int) ([]ProductView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Product{})
	q = keywordFilter(q, keyword)
	if status != "" {
		q = q.Where("status = ?", status)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Product
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]ProductView, len(rows))
	for i := range rows {
		out[i] = productView(&rows[i])
	}
	return out, total, nil
}

func (s *Service) Get(ctx context.Context, id idgen.ID) (*ProductView, error) {
	var p Product
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&p).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("catalog.product_not_found")
		}
		return nil, err
	}
	v := productView(&p)
	skus, err := s.skusOf(ctx, []idgen.ID{p.ID})
	if err != nil {
		return nil, err
	}
	v.SKUs = skus[p.ID]
	return &v, nil
}

// Create 在调用方事务外创建商品、SKU 与初始库存；三者在同一事务里落库。
func (s *Service) Create(ctx context.Context, f ProductForm) (*ProductView, error) {
	p, skus, err := s.build(ctx, f)
	if err != nil {
		return nil, err
	}
	// skus 可能比 f.SKUs 多一条（自动补的默认 SKU），库存数量单独成表，避免越界。
	qtys := make([]int64, len(f.SKUs))
	for i := range f.SKUs {
		qtys[i] = f.SKUs[i].Qty
	}
	if len(qtys) == 0 {
		qtys = []int64{f.Qty}
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(p).Error; err != nil {
			return err
		}
		for i := range skus {
			skus[i].ProductID = p.ID
			skus[i].TenantID = p.TenantID
			if err := tx.Create(&skus[i]).Error; err != nil {
				return err
			}
			inv := Inventory{SKUID: skus[i].ID, WarehouseID: 0, QtyOnHand: qtys[i]}
			inv.TenantID = p.TenantID
			if err := tx.Create(&inv).Error; err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		if isDuplicateKey(err) {
			return nil, response.Conflict("catalog.sku_code_exists")
		}
		return nil, err
	}
	s.syncSearchProducts(ctx, p.ID)
	return s.Get(ctx, p.ID)
}

func (s *Service) Update(ctx context.Context, id idgen.ID, f ProductForm) (*ProductView, error) {
	var p Product
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&p).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("catalog.product_not_found")
		}
		return nil, err
	}
	cur := f
	updated, skus, err := s.build(ctx, cur)
	if err != nil {
		return nil, err
	}
	p.Title = updated.Title
	p.Status = updated.Status
	p.CategoryID = updated.CategoryID
	p.Cover = updated.Cover
	p.Description = updated.Description
	p.BaseAmount = updated.BaseAmount
	p.Currency = updated.Currency
	p.CurrencyExpert = updated.CurrencyExpert

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(&p).Error; err != nil {
			return err
		}
		keep := make([]int64, 0, len(f.SKUs))
		for _, in := range f.SKUs {
			if in.ID == "" {
				continue
			}
			if id, err := idgen.Parse(in.ID); err == nil && id != 0 {
				keep = append(keep, int64(id))
			}
		}
		if len(f.SKUs) > 0 {
			// 表单提交的是完整规格集合：没出现在里面的旧 SKU 要下架，不能继续可售。
			q := tx.Model(&SKU{}).Where("product_id = ?", int64(p.ID))
			if len(keep) > 0 {
				q = q.Where("id NOT IN ?", keep)
			}
			if err := q.Update("status", StatusArchived).Error; err != nil {
				return err
			}
		}
		if len(f.SKUs) == 0 {
			// 单规格商品：改价必须同步到那个唯一 SKU，否则前台仍按旧价卖。
			var sku SKU
			if err := tx.Where("product_id = ?", int64(p.ID)).Order("id").Take(&sku).Error; err == nil {
				if err := tx.Model(&SKU{}).Where("id = ?", int64(sku.ID)).Updates(map[string]any{
					"title":           p.Title,
					"base_amount":     p.BaseAmount,
					"currency":        p.Currency,
					"currency_expert": p.CurrencyExpert,
					"status":          StatusActive,
				}).Error; err != nil {
					return err
				}
			} else if err != gorm.ErrRecordNotFound {
				return err
			}
		}
		for i := range f.SKUs {
			in := f.SKUs[i]
			if in.ID != "" { // 已有 SKU：只改可编辑字段
				skuID, err := idgen.Parse(in.ID)
				if err != nil {
					return response.BadRequest("error.bad_request")
				}
				res := tx.Model(&SKU{}).Where("id = ? AND product_id = ?", int64(skuID), int64(p.ID)).
					Updates(map[string]any{
						"sku_code":        in.SKUCode,
						"title":           in.Title,
						"base_amount":     in.BaseAmount,
						"currency":        strings.ToUpper(in.Currency),
						"currency_expert": money.Exponent(strings.ToUpper(in.Currency)),
						"weight_g":        in.WeightG,
					})
				if res.Error != nil {
					return res.Error
				}
				if res.RowsAffected == 0 {
					return response.NotFound("catalog.sku_not_found")
				}
				if in.Qty > 0 {
					if err := tx.Model(&Inventory{}).Where("sku_id = ?", int64(skuID)).
						Update("qty_on_hand", in.Qty).Error; err != nil {
						return err
					}
				}
				continue
			}
			skus[i].ProductID = p.ID
			skus[i].TenantID = p.TenantID
			if err := tx.Create(&skus[i]).Error; err != nil {
				return err
			}
			inv := Inventory{SKUID: skus[i].ID, WarehouseID: 0, QtyOnHand: in.Qty}
			inv.TenantID = p.TenantID
			if err := tx.Create(&inv).Error; err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		if isDuplicateKey(err) {
			return nil, response.Conflict("catalog.sku_code_exists")
		}
		return nil, err
	}
	s.syncSearchProducts(ctx, p.ID)
	return s.Get(ctx, p.ID)
}

// Archive 下架商品（不物理删除，订单行要能回溯）。
func (s *Service) Archive(ctx context.Context, ids []idgen.ID) error {
	if len(ids) == 0 {
		return response.BadRequest("error.bad_request")
	}
	raw := make([]int64, len(ids))
	for i, id := range ids {
		raw[i] = int64(id)
	}
	if err := s.db.WithContext(ctx).Model(&Product{}).Where("id IN ?", raw).
		Update("status", StatusArchived).Error; err != nil {
		return err
	}
	s.syncSearchProducts(ctx, ids...)
	return nil
}

// PublicFilter 是前台商品筛选；Sort 只接受白名单，非法值回落最新。
type PublicFilter struct {
	Keyword    string
	CategoryID idgen.ID
	Sort       string
	// Market 是可选的市场编码（如 US/EU/SA/CN）：传入时列表价格换算成市场币种，
	// 与详情页报价同口径；不传或市场不可用则保持商品基准价。
	Market string
}

// FacetCategory 是分类分面。
type FacetCategory struct {
	ID    idgen.ID `json:"id"`
	Name  string   `json:"name"`
	Count int64    `json:"count"`
	// Children 是该一级分类下的二级分类（含各自的子树在售数）；无子分类时不返回。
	Children []FacetCategory `json:"children,omitempty"`
}

// PublicFacets 是搜索分面：分类计数与基准价区间。
type PublicFacets struct {
	Total         int64           `json:"total"`
	Categories    []FacetCategory `json:"categories"`
	MinPriceMinor int64           `json:"minPriceMinor"`
	MaxPriceMinor int64           `json:"maxPriceMinor"`
}

func publicOrder(sort string) string {
	switch strings.ToLower(strings.TrimSpace(sort)) {
	case "price_asc", "price-asc":
		return "base_amount ASC, id DESC"
	case "price_desc", "price-desc":
		return "base_amount DESC, id DESC"
	default:
		return "id DESC"
	}
}

// PublicList 跨店铺列出在售商品。
func (s *Service) PublicList(ctx context.Context, keyword string, page, size int) ([]PublicProduct, int64, error) {
	return s.PublicListFiltered(ctx, PublicFilter{Keyword: keyword}, page, size)
}

// PublicListFiltered 支持分类与价格排序；配置了 Meilisearch 时优先走索引，失败回落数据库。
func (s *Service) PublicListFiltered(ctx context.Context, f PublicFilter, page, size int) ([]PublicProduct, int64, error) {
	if client := search.FromEnv(); client != nil {
		res, err := client.Search(ctx, search.Query{
			Keyword: f.Keyword, CategoryID: idString(f.CategoryID), Sort: f.Sort, Page: page, PageSize: size,
		})
		if err == nil {
			if len(res.IDs) == 0 {
				return []PublicProduct{}, res.Total, nil
			}
			rows, err := s.productsByIDs(ctx, res.IDs)
			if err == nil {
				out, err := s.publicFromRows(ctx, rows)
				if err != nil {
					return nil, 0, err
				}
				return s.applyMarketPricing(ctx, out, f.Market), res.Total, nil
			}
		}
	}

	q := s.db.WithContext(tenant.Skip(ctx)).Model(&Product{}).Where("status = ?", StatusActive)
	q = keywordFilter(q, f.Keyword)
	if f.CategoryID != 0 {
		subtree, err := s.categorySubtree(ctx, f.CategoryID)
		if err != nil {
			return nil, 0, err
		}
		q = q.Where("category_id IN ?", subtree)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Product
	if err := q.Order(publicOrder(f.Sort)).Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out, err := s.publicFromRows(ctx, rows)
	if err != nil {
		return nil, 0, err
	}
	return s.applyMarketPricing(ctx, out, f.Market), total, nil
}

func idString(id idgen.ID) string {
	if id == 0 {
		return ""
	}
	return strconv.FormatInt(int64(id), 10)
}

// categorySubtree 返回该分类自身连同其子、孙分类 ID（商城分类按两级设计，
// 第三层只是防御性多取一层）。biz_category 是平台级表，不受租户约束。
func (s *Service) categorySubtree(ctx context.Context, id idgen.ID) ([]int64, error) {
	ids := []int64{int64(id)}
	level := []int64{int64(id)}
	for depth := 0; depth < 2 && len(level) > 0; depth++ {
		var children []Category
		if err := s.db.WithContext(ctx).Select("id").Where("parent_id IN ?", level).Find(&children).Error; err != nil {
			return nil, err
		}
		level = level[:0]
		for i := range children {
			ids = append(ids, int64(children[i].ID))
			level = append(level, int64(children[i].ID))
		}
	}
	return ids, nil
}

func (s *Service) productsByIDs(ctx context.Context, ids []string) ([]Product, error) {
	parsed := make([]idgen.ID, 0, len(ids))
	for _, raw := range ids {
		id, err := idgen.Parse(raw)
		if err == nil && id != 0 {
			parsed = append(parsed, id)
		}
	}
	if len(parsed) == 0 {
		return []Product{}, nil
	}
	var rows []Product
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Where("id IN ? AND status = ?", parsed, StatusActive).Find(&rows).Error; err != nil {
		return nil, err
	}
	byID := make(map[idgen.ID]Product, len(rows))
	for i := range rows {
		byID[rows[i].ID] = rows[i]
	}
	out := make([]Product, 0, len(parsed))
	for _, id := range parsed {
		if row, ok := byID[id]; ok {
			out = append(out, row)
		}
	}
	return out, nil
}

// RankedProduct 是热销榜上的一条商品：卡片字段 + 已支付订单里的累计销量。
type RankedProduct struct {
	PublicProduct
	SoldQty int64 `json:"soldQty"`
}

// PublicRanking 按已支付订单的销量给出在售商品榜（首页热销楼层）。
// 与 attachRatings 同一套路：直接对 trade 的表做只读聚合，不导入 trade 包（会成模块循环依赖）。
func (s *Service) PublicRanking(ctx context.Context, market string, limit int) ([]RankedProduct, error) {
	if limit <= 0 {
		limit = 10
	}
	if limit > 20 {
		limit = 20
	}
	type soldRow struct {
		ProductID idgen.ID `gorm:"column:product_id"`
		Sold      int64    `gorm:"column:sold"`
	}
	var rows []soldRow
	// 多取一倍：榜上可能含已下架商品，过滤后仍要尽量凑满 limit。
	if err := s.db.WithContext(tenant.Skip(ctx)).Raw(
		"SELECT i.product_id, SUM(i.qty) AS sold FROM biz_trade_order_item i "+
			"JOIN biz_trade_group g ON g.id = i.group_id "+
			"WHERE g.pay_status = 'paid' GROUP BY i.product_id "+
			"ORDER BY sold DESC, i.product_id DESC LIMIT ?", limit*2).
		Scan(&rows).Error; err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return []RankedProduct{}, nil
	}
	ids := make([]string, 0, len(rows))
	qtyByID := make(map[idgen.ID]int64, len(rows))
	for _, r := range rows {
		if r.ProductID == 0 {
			continue
		}
		ids = append(ids, r.ProductID.String())
		qtyByID[r.ProductID] = r.Sold
	}
	products, err := s.productsByIDs(ctx, ids)
	if err != nil {
		return nil, err
	}
	out, err := s.publicFromRows(ctx, products)
	if err != nil {
		return nil, err
	}
	out = s.applyMarketPricing(ctx, out, market)
	ranked := make([]RankedProduct, 0, len(out))
	for _, p := range out {
		ranked = append(ranked, RankedProduct{PublicProduct: p, SoldQty: qtyByID[p.ID]})
		if len(ranked) >= limit {
			break
		}
	}
	return ranked, nil
}

// CardsByProductIDs 按商品 ID 集合返回在售商品卡片（收藏列表用）；下架/删除的商品跳过。
func (s *Service) CardsByProductIDs(ctx context.Context, ids []idgen.ID) ([]PublicProduct, error) {
	if len(ids) == 0 {
		return []PublicProduct{}, nil
	}
	var rows []Product
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Where("id IN ? AND status = ?", ids, StatusActive).Order("id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	out, err := s.publicFromRows(ctx, rows)
	if err != nil {
		return nil, err
	}
	s.attachRatings(ctx, out)
	return out, nil
}

// CoversByProductIDs 跨租户取商品封面（cover 列的 JSON 原文），供秒杀/拼团等
// 公开列表接口拼营销卡片；查不到的商品不在返回里。
func (s *Service) CoversByProductIDs(ctx context.Context, ids []idgen.ID) map[idgen.ID]string {
	out := make(map[idgen.ID]string, len(ids))
	if len(ids) == 0 {
		return out
	}
	var rows []Product
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Select("id", "cover").
		Where("id IN ?", ids).Find(&rows).Error; err != nil {
		return out
	}
	for i := range rows {
		if strings.TrimSpace(rows[i].Cover) != "" {
			out[rows[i].ID] = rows[i].Cover
		}
	}
	return out
}

func (s *Service) publicFromRows(ctx context.Context, rows []Product) ([]PublicProduct, error) {
	out := make([]PublicProduct, len(rows))
	tids := make([]idgen.ID, 0, len(rows))
	seen := map[idgen.ID]bool{}
	for i := range rows {
		out[i] = PublicProduct{ProductView: productView(&rows[i])}
		if !seen[rows[i].TenantID] {
			seen[rows[i].TenantID] = true
			tids = append(tids, rows[i].TenantID)
		}
	}
	briefs, err := shopmod.NewService(s.db).BriefsByOwner(ctx, tids)
	if err != nil {
		return nil, err
	}
	for i := range out {
		if b, ok := briefs[rows[i].TenantID]; ok {
			out[i].ShopName, out[i].ShopHandle = b.Name, b.Handle
		}
	}
	s.attachRatings(ctx, out)
	s.attachDefaultSkus(ctx, out)
	return out, nil
}

// attachDefaultSkus 给公开列表补「快捷加购」用的默认 SKU：只认在售且有可售余量的 SKU，
// 取价格最低的一条（查询已按 base_amount, id 排序，同价即最早创建的那条）。
// 库存/ SKU 查询失败按「没有默认 SKU」处理，不阻塞列表。
func (s *Service) attachDefaultSkus(ctx context.Context, rows []PublicProduct) {
	if len(rows) == 0 {
		return
	}
	productIDs := make([]int64, 0, len(rows))
	seen := make(map[int64]bool, len(rows))
	for i := range rows {
		id := int64(rows[i].ID)
		if id != 0 && !seen[id] {
			seen[id] = true
			productIDs = append(productIDs, id)
		}
	}
	if len(productIDs) == 0 {
		return
	}
	var skus []SKU
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Select("id", "product_id", "base_amount").
		Where("product_id IN ? AND status = ?", productIDs, StatusActive).
		Order("base_amount, id").Find(&skus).Error; err != nil {
		return
	}
	if len(skus) == 0 {
		return
	}
	skuIDs := make([]int64, len(skus))
	for i := range skus {
		skuIDs[i] = int64(skus[i].ID)
	}
	var invs []Inventory
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Select("sku_id", "qty_on_hand", "qty_locked", "qty_reserved").
		Where("sku_id IN ?", skuIDs).Find(&invs).Error; err != nil {
		return
	}
	avail := make(map[idgen.ID]int64, len(invs))
	for i := range invs {
		avail[invs[i].SKUID] += invs[i].QtyOnHand - invs[i].QtyLocked - invs[i].QtyReserved
	}
	pick := make(map[idgen.ID]idgen.ID, len(rows))
	for i := range skus {
		if avail[skus[i].ID] <= 0 {
			continue
		}
		if _, ok := pick[skus[i].ProductID]; !ok {
			pick[skus[i].ProductID] = skus[i].ID
		}
	}
	for i := range rows {
		if id, ok := pick[rows[i].ID]; ok {
			rows[i].DefaultSkuID = id
		}
	}
}
// facetCount 是一次按 category_id 聚合出来的一行。
type facetCount struct {
	CategoryID idgen.ID `gorm:"column:category_id"`
	Count      int64    `gorm:"column:count"`
}

// buildCategoryFacets 把叶子分类的在售数汇总成「一级 + 其下二级」两级结构：
// 前台左栏、顶栏大菜单与商城侧栏都吃这一份，点一级时后端按子树取商品。
// 找不到分类定义（被删除）的计数直接丢弃，总数仍按商品表算。
func (s *Service) buildCategoryFacets(ctx context.Context, counts []facetCount) ([]FacetCategory, error) {
	if len(counts) == 0 {
		return []FacetCategory{}, nil
	}
	var all []Category
	if err := s.db.WithContext(ctx).Order("sort, id").Find(&all).Error; err != nil {
		return nil, err
	}
	byID := make(map[idgen.ID]*Category, len(all))
	for i := range all {
		byID[all[i].ID] = &all[i]
	}
	// locate 向上追溯到一级分类，并记下它下面的直接子级（两级设计，多出的层级照样归到根）。
	locate := func(id idgen.ID) (root, child idgen.ID) {
		prev, cur := idgen.ID(0), id
		for depth := 0; depth < 5; depth++ {
			c := byID[cur]
			if c == nil {
				return 0, 0
			}
			if c.ParentID == 0 {
				return cur, prev
			}
			prev, cur = cur, c.ParentID
		}
		return cur, prev
	}
	rootTotal := make(map[idgen.ID]int64, len(all))
	childTotal := make(map[idgen.ID]int64, len(all))
	for _, row := range counts {
		root, child := locate(row.CategoryID)
		if root == 0 {
			continue
		}
		rootTotal[root] += row.Count
		if child != 0 {
			childTotal[child] += row.Count
		}
	}
	out := make([]FacetCategory, 0, len(rootTotal))
	for i := range all {
		top := &all[i]
		if top.ParentID != 0 || rootTotal[top.ID] == 0 {
			continue
		}
		node := FacetCategory{ID: top.ID, Name: top.Name, Count: rootTotal[top.ID]}
		for j := range all {
			sub := &all[j]
			if sub.ParentID != top.ID || childTotal[sub.ID] == 0 {
				continue
			}
			node.Children = append(node.Children, FacetCategory{ID: sub.ID, Name: sub.Name, Count: childTotal[sub.ID]})
		}
		sort.SliceStable(node.Children, func(a, b int) bool { return node.Children[a].Count > node.Children[b].Count })
		out = append(out, node)
	}
	sort.SliceStable(out, func(a, b int) bool { return out[a].Count > out[b].Count })
	return out, nil
}

// PublicFacets 汇总在售商品的分类计数与基准价区间；分类名来自平台类目表。
func (s *Service) PublicFacets(ctx context.Context, f PublicFilter) (*PublicFacets, error) {
	if client := search.FromEnv(); client != nil {
		if out, ok := s.searchFacets(ctx, f, client); ok {
			return out, nil
		}
	}
	base := func() *gorm.DB {
		q := s.db.WithContext(tenant.Skip(ctx)).Model(&Product{}).Where("status = ?", StatusActive)
		return keywordFilter(q, f.Keyword)
	}
	var total int64
	if err := base().Count(&total).Error; err != nil {
		return nil, err
	}
	out := &PublicFacets{Total: total, Categories: []FacetCategory{}}

	var counts []facetCount
	if err := base().Select("category_id, COUNT(*) AS count").
		Where("category_id <> 0").Group("category_id").Order("count DESC, category_id").Scan(&counts).Error; err != nil {
		return nil, err
	}
	categories, err := s.buildCategoryFacets(ctx, counts)
	if err != nil {
		return nil, err
	}
	out.Categories = categories

	var rangeRow struct {
		Min int64
		Max int64
	}
	if err := base().Select("COALESCE(MIN(base_amount),0) AS min, COALESCE(MAX(base_amount),0) AS max").Scan(&rangeRow).Error; err != nil {
		return nil, err
	}
	out.MinPriceMinor, out.MaxPriceMinor = rangeRow.Min, rangeRow.Max
	return out, nil
}

// searchFacets 从索引取分类计数；价格区间仍以数据库为准，索引失败时整块回落数据库。
func (s *Service) searchFacets(ctx context.Context, f PublicFilter, client search.Client) (*PublicFacets, bool) {
	res, err := client.Search(ctx, search.Query{Keyword: f.Keyword, Page: 1, PageSize: 1})
	if err != nil {
		return nil, false
	}
	out := &PublicFacets{Total: res.Total, Categories: []FacetCategory{}}
	ids := make([]idgen.ID, 0, len(res.CategoryFacets))
	counts := make(map[idgen.ID]int64, len(res.CategoryFacets))
	for raw, count := range res.CategoryFacets {
		id, err := idgen.Parse(raw)
		if err != nil || id == 0 || count <= 0 {
			continue
		}
		ids = append(ids, id)
		counts[id] = count
	}
	if len(ids) > 0 {
		var categories []Category
		if err := s.db.WithContext(ctx).Where("id IN ?", ids).Find(&categories).Error; err != nil {
			return nil, false
		}
		names := make(map[idgen.ID]string, len(categories))
		for i := range categories {
			names[categories[i].ID] = categories[i].Name
		}
		for id, count := range counts {
			name := names[id]
			if name == "" {
				name = "#" + strconv.FormatInt(int64(id), 10)
			}
			out.Categories = append(out.Categories, FacetCategory{ID: id, Name: name, Count: count})
		}
		sort.Slice(out.Categories, func(i, j int) bool {
			if out.Categories[i].Count != out.Categories[j].Count {
				return out.Categories[i].Count > out.Categories[j].Count
			}
			return out.Categories[i].ID < out.Categories[j].ID
		})
	}

	var rangeRow struct {
		Min int64
		Max int64
	}
	rangeQuery := s.db.WithContext(tenant.Skip(ctx)).Model(&Product{}).Where("status = ?", StatusActive)
	rangeQuery = keywordFilter(rangeQuery, f.Keyword)
	if err := rangeQuery.Select("COALESCE(MIN(base_amount),0) AS min, COALESCE(MAX(base_amount),0) AS max").Scan(&rangeRow).Error; err != nil {
		return nil, false
	}
	out.MinPriceMinor, out.MaxPriceMinor = rangeRow.Min, rangeRow.Max
	return out, true
}

// ReindexSearch 全量重建商品索引：先清空再分批写入在售商品；未配置索引时 503。
func (s *Service) ReindexSearch(ctx context.Context) (int, error) {
	client := search.FromEnv()
	if client == nil {
		return 0, response.Unavailable("catalog.search_not_configured")
	}
	var products []Product
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("status = ?", StatusActive).
		Order("id").Limit(10000).Find(&products).Error; err != nil {
		return 0, err
	}
	if err := client.EnsureSettings(ctx); err != nil {
		return 0, err
	}
	if err := client.Clear(ctx); err != nil {
		return 0, err
	}
	// SKU 编码也进索引，保证开启搜索后与数据库路径的 keyword 口径一致。
	sub := s.db.WithContext(tenant.Skip(ctx)).Model(&Product{}).Select("id").Where("status = ?", StatusActive)
	var skus []SKU
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("product_id IN (?)", sub).Find(&skus).Error; err != nil {
		return 0, err
	}
	skuCodes := map[idgen.ID][]string{}
	for i := range skus {
		if skus[i].SKUCode != "" {
			skuCodes[skus[i].ProductID] = append(skuCodes[skus[i].ProductID], skus[i].SKUCode)
		}
	}
	docs := make([]search.ProductDoc, 0, len(products))
	for i := range products {
		docs = append(docs, search.ProductDoc{
			ID: products[i].ID.String(), Title: products[i].Title, Description: products[i].Description,
			SKUCodes:   skuCodes[products[i].ID],
			CategoryID: idString(products[i].CategoryID), BaseAmount: products[i].BaseAmount,
			Currency: products[i].Currency, UpdatedAt: products[i].UpdatedAt.Unix(),
		})
	}
	for start := 0; start < len(docs); start += 500 {
		end := start + 500
		if end > len(docs) {
			end = len(docs)
		}
		if err := client.Upsert(ctx, docs[start:end]); err != nil {
			return 0, err
		}
	}
	return len(docs), nil
}

// syncSearchProducts 在商品增删改后做单条增量同步：在售商品写入/更新文档，
// 下架或删除的从索引移除。未配置索引或同步失败时静默，搜索仍回退数据库，
// 管理端可用全量重建兜底；外部 IO 放在事务提交之后，失败不影响商品保存。
func (s *Service) syncSearchProducts(ctx context.Context, ids ...idgen.ID) {
	if len(ids) == 0 {
		return
	}
	client := search.FromEnv()
	if client == nil {
		return
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	raw := make([]int64, len(ids))
	for i, id := range ids {
		raw[i] = int64(id)
	}
	var rows []Product
	if err := s.db.WithContext(ctx).Where("id IN ?", raw).Find(&rows).Error; err != nil {
		return
	}
	active := make(map[idgen.ID]Product, len(rows))
	for i := range rows {
		if rows[i].Status == StatusActive {
			active[rows[i].ID] = rows[i]
		}
	}
	deleted := make([]string, 0, len(ids))
	for _, id := range ids {
		if _, ok := active[id]; !ok {
			deleted = append(deleted, id.String())
		}
	}
	if len(deleted) > 0 {
		_ = client.Delete(ctx, deleted)
	}
	if len(active) == 0 {
		return
	}
	var skus []SKU
	if err := s.db.WithContext(ctx).Where("product_id IN ?", raw).Find(&skus).Error; err != nil {
		return
	}
	skuCodes := map[idgen.ID][]string{}
	for i := range skus {
		if skus[i].SKUCode == "" {
			continue
		}
		if _, ok := active[skus[i].ProductID]; ok {
			skuCodes[skus[i].ProductID] = append(skuCodes[skus[i].ProductID], skus[i].SKUCode)
		}
	}
	docs := make([]search.ProductDoc, 0, len(active))
	for _, p := range active {
		docs = append(docs, search.ProductDoc{
			ID: p.ID.String(), Title: p.Title, Description: p.Description,
			SKUCodes:   skuCodes[p.ID],
			CategoryID: idString(p.CategoryID), BaseAmount: p.BaseAmount,
			Currency: p.Currency, UpdatedAt: p.UpdatedAt.Unix(),
		})
	}
	if err := client.EnsureSettings(ctx); err != nil {
		return
	}
	_ = client.Upsert(ctx, docs)
}

// isDuplicateKey 识别唯一索引冲突（MySQL 1062 / PostgreSQL 23505）。
// 商品写入里唯一约束只有「同租户 SKU 编码」一处，统一映射成可读的业务错误。
func isDuplicateKey(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "duplicate") ||
		strings.Contains(msg, "unique constraint") ||
		strings.Contains(msg, "unique violation") ||
		strings.Contains(msg, "sqlstate 23505") ||
		strings.Contains(msg, "error 1062")
}

// PublicGet 按 ID 取在售商品详情。
func (s *Service) PublicGet(ctx context.Context, id idgen.ID) (*PublicProduct, error) {
	var p Product
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ? AND status = ?", int64(id), StatusActive).Take(&p).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("catalog.product_not_found")
		}
		return nil, err
	}
	out := PublicProduct{ProductView: productView(&p)}
	// 商品在本店，但前台请求可能来自默认租户，SKU/库存查询同样要跨租户。
	skus, err := s.skusOf(tenant.Skip(ctx), []idgen.ID{p.ID})
	if err != nil {
		return nil, err
	}
	out.SKUs = skus[p.ID]
	briefs, err := shopmod.NewService(s.db).BriefsByOwner(ctx, []idgen.ID{p.TenantID})
	if err != nil {
		return nil, err
	}
	if b, ok := briefs[p.TenantID]; ok {
		out.ShopName, out.ShopHandle = b.Name, b.Handle
	}
	return &out, nil
}

// LockInTx 在调用方事务内锁定库存。条件更新保证不会超卖：
// RowsAffected == 0 表示可售数不足，调用方必须整体回滚。
func LockInTx(tx *gorm.DB, tenantID, skuID idgen.ID, qty int64) error {
	if qty <= 0 {
		return response.BadRequest("error.bad_request")
	}
	res := tx.Exec(`UPDATE biz_inventory SET qty_locked = qty_locked + ?, updated_at = ?
		WHERE tenant_id = ? AND sku_id = ? AND warehouse_id = 0
		  AND qty_on_hand - qty_locked - qty_reserved >= ?`,
		qty, time.Now().UTC(), int64(tenantID), int64(skuID), qty)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return response.Conflict("catalog.out_of_stock")
	}
	return nil
}

// UnlockInTx 在订单取消 / 支付失败时释放锁定。
func UnlockInTx(tx *gorm.DB, tenantID, skuID idgen.ID, qty int64) error {
	if qty <= 0 {
		return nil
	}
	return tx.Exec(`UPDATE biz_inventory SET qty_locked = GREATEST(qty_locked - ?, 0), updated_at = ?
		WHERE tenant_id = ? AND sku_id = ? AND warehouse_id = 0`,
		qty, time.Now().UTC(), int64(tenantID), int64(skuID)).Error
}

// ConsumeInTx 在支付成功时把锁定转为实际扣减。
func ConsumeInTx(tx *gorm.DB, tenantID, skuID idgen.ID, qty int64) error {
	if qty <= 0 {
		return nil
	}
	return tx.Exec(`UPDATE biz_inventory
		SET qty_on_hand = qty_on_hand - ?, qty_locked = GREATEST(qty_locked - ?, 0), updated_at = ?
		WHERE tenant_id = ? AND sku_id = ? AND warehouse_id = 0`,
		qty, qty, time.Now().UTC(), int64(tenantID), int64(skuID)).Error
}

// Sellable 是下单时需要的 SKU 快照（跨租户读取，供交易模块使用）。
type Sellable struct {
	SKUID         idgen.ID
	ProductID     idgen.ID
	TenantID      idgen.ID
	Title         string
	UnitAmount    int64
	Currency      string
	Expert        int
	Available     int64
	ProductStatus string
	SKUStatus     string
}

// Sellable 按 ID 取可售 SKU；跨店铺查询，显式跳过租户隔离。
// SellableMany 一次取回多个 SKU 的可售价，避免结算按行做 N+1 查询（固定 3 条查询）。
// 返回的 map 只包含存在的 SKU；任一 SKU 指向的商品不存在时返回 product_not_found。
func (s *Service) SellableMany(ctx context.Context, skuIDs []idgen.ID) (map[idgen.ID]*Sellable, error) {
	out := make(map[idgen.ID]*Sellable, len(skuIDs))
	if len(skuIDs) == 0 {
		return out, nil
	}
	uniq := make([]idgen.ID, 0, len(skuIDs))
	seen := make(map[idgen.ID]bool, len(skuIDs))
	for _, id := range skuIDs {
		if id != 0 && !seen[id] {
			seen[id] = true
			uniq = append(uniq, id)
		}
	}
	var skus []SKU
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id IN ?", uniq).Find(&skus).Error; err != nil {
		return nil, err
	}
	if len(skus) == 0 {
		return out, nil
	}
	productIDs := make([]idgen.ID, 0, len(skus))
	for _, sku := range skus {
		productIDs = append(productIDs, sku.ProductID)
	}
	var products []Product
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id IN ?", productIDs).Find(&products).Error; err != nil {
		return nil, err
	}
	prodByID := make(map[idgen.ID]*Product, len(products))
	for i := range products {
		prodByID[products[i].ID] = &products[i]
	}
	var invs []Inventory
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("sku_id IN ?", uniq).Order("id").Find(&invs).Error; err != nil {
		return nil, err
	}
	invBySKU := make(map[idgen.ID]*Inventory, len(invs))
	for i := range invs {
		if _, ok := invBySKU[invs[i].SKUID]; !ok {
			invBySKU[invs[i].SKUID] = &invs[i]
		}
	}
	for _, sku := range skus {
		p := prodByID[sku.ProductID]
		if p == nil {
			return nil, response.NotFound("catalog.product_not_found")
		}
		var avail int64
		if inv := invBySKU[sku.ID]; inv != nil {
			avail = inv.QtyOnHand - inv.QtyLocked - inv.QtyReserved
		}
		out[sku.ID] = &Sellable{
			SKUID: sku.ID, ProductID: p.ID, TenantID: sku.TenantID, Title: p.Title,
			UnitAmount: sku.BaseAmount, Currency: sku.Currency, Expert: sku.CurrencyExpert,
			Available: avail, ProductStatus: p.Status, SKUStatus: sku.Status,
		}
	}
	return out, nil
}

func (s *Service) Sellable(ctx context.Context, skuID idgen.ID) (*Sellable, error) {
	var sku SKU
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(skuID)).Take(&sku).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("catalog.sku_not_found")
		}
		return nil, err
	}
	var p Product
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("id = ?", int64(sku.ProductID)).Take(&p).Error; err != nil {
		return nil, response.NotFound("catalog.product_not_found")
	}
	var inv Inventory
	var avail int64
	if err := s.db.WithContext(tenant.Skip(ctx)).Where("sku_id = ?", int64(sku.ID)).Take(&inv).Error; err == nil {
		avail = inv.QtyOnHand - inv.QtyLocked - inv.QtyReserved
	} else if err != gorm.ErrRecordNotFound {
		return nil, err
	}
	return &Sellable{
		SKUID: sku.ID, ProductID: p.ID, TenantID: sku.TenantID, Title: p.Title,
		UnitAmount: sku.BaseAmount, Currency: sku.Currency, Expert: sku.CurrencyExpert,
		Available: avail, ProductStatus: p.Status, SKUStatus: sku.Status,
	}, nil
}

// LowStockView 是一条低库存预警：avail = qty_on_hand - qty_locked - qty_reserved。
type LowStockView struct {
	SKUID     idgen.ID `json:"skuId"`
	ProductID idgen.ID `json:"productId"`
	Title     string   `json:"title"`
	SKUCode   string   `json:"skuCode"`
	Available int64    `json:"available"`
}

// LowStock 列出可售数 <= threshold 的 SKU（按可售数升序），只返回本租户的数据。
func (s *Service) LowStock(ctx context.Context, threshold, limit int64) ([]LowStockView, error) {
	if threshold < 0 {
		threshold = 0
	}
	if threshold > 100000 {
		threshold = 100000
	}
	if limit <= 0 || limit > 200 {
		limit = 20
	}
	var invs []Inventory
	if err := s.db.WithContext(ctx).
		Where("qty_on_hand - qty_locked - qty_reserved <= ?", threshold).
		Order("qty_on_hand - qty_locked - qty_reserved").
		Limit(int(limit)).Find(&invs).Error; err != nil {
		return nil, err
	}
	out := make([]LowStockView, 0, len(invs))
	if len(invs) == 0 {
		return out, nil
	}
	skuIDs := make([]int64, 0, len(invs))
	for i := range invs {
		skuIDs = append(skuIDs, int64(invs[i].SKUID))
	}
	var skus []SKU
	if err := s.db.WithContext(ctx).Where("id IN ?", skuIDs).Find(&skus).Error; err != nil {
		return nil, err
	}
	skuByID := make(map[idgen.ID]SKU, len(skus))
	prodIDs := make([]int64, 0, len(skus))
	for i := range skus {
		skuByID[skus[i].ID] = skus[i]
		prodIDs = append(prodIDs, int64(skus[i].ProductID))
	}
	var prods []Product
	if len(prodIDs) > 0 {
		if err := s.db.WithContext(ctx).Where("id IN ?", prodIDs).Find(&prods).Error; err != nil {
			return nil, err
		}
	}
	titleByID := make(map[idgen.ID]string, len(prods))
	for i := range prods {
		titleByID[prods[i].ID] = prods[i].Title
	}
	for i := range invs {
		sku, ok := skuByID[invs[i].SKUID]
		if !ok {
			continue
		}
		out = append(out, LowStockView{
			SKUID: sku.ID, ProductID: sku.ProductID, Title: titleByID[sku.ProductID],
			SKUCode:   sku.SKUCode,
			Available: invs[i].QtyOnHand - invs[i].QtyLocked - invs[i].QtyReserved,
		})
	}
	return out, nil
}

func (s *Service) build(ctx context.Context, f ProductForm) (*Product, []SKU, error) {
	title := strings.TrimSpace(f.Title)
	if title == "" {
		return nil, nil, response.BadRequest("catalog.title_required")
	}
	status := f.Status
	if status == "" {
		status = StatusDraft
	}
	var categoryID idgen.ID
	if f.CategoryID != "" {
		id, err := idgen.Parse(f.CategoryID)
		if err != nil {
			return nil, nil, response.BadRequest("error.bad_request")
		}
		categoryID = id
	}
	skus := make([]SKU, 0, len(f.SKUs))
	var minAmount int64
	var currency string
	var expert int
	for i, in := range f.SKUs {
		cur := strings.ToUpper(strings.TrimSpace(in.Currency))
		if _, err := money.New(0, cur); err != nil {
			return nil, nil, response.BadRequest("catalog.currency_invalid")
		}
		if i == 0 {
			minAmount, currency, expert = in.BaseAmount, cur, money.Exponent(cur)
		} else if in.BaseAmount < minAmount {
			minAmount = in.BaseAmount
		}
		if currency != cur {
			return nil, nil, response.BadRequest("catalog.currency_mismatch")
		}
		skus = append(skus, SKU{
			SKUCode:        strings.TrimSpace(in.SKUCode),
			Title:          strings.TrimSpace(in.Title),
			BaseAmount:     in.BaseAmount,
			Currency:       cur,
			CurrencyExpert: money.Exponent(cur),
			WeightG:        in.WeightG,
			Status:         StatusActive,
		})
	}
	if len(skus) == 0 { // 没填规格就按单规格商品处理
		cur := strings.ToUpper(strings.TrimSpace(f.Currency))
		if _, err := money.New(0, cur); err != nil {
			return nil, nil, response.BadRequest("catalog.currency_invalid")
		}
		if f.BaseAmount <= 0 {
			return nil, nil, response.BadRequest("catalog.amount_required")
		}
		minAmount, currency, expert = f.BaseAmount, cur, money.Exponent(cur)
		skus = append(skus, SKU{
			SKUCode: "DEFAULT-" + randomCode(), Title: title, BaseAmount: f.BaseAmount,
			Currency: cur, CurrencyExpert: money.Exponent(cur), Status: StatusActive,
		})
	}
	p := &Product{
		Title:          title,
		Status:         status,
		CategoryID:     categoryID,
		Cover:          jsonText(f.Cover),
		BaseAmount:     minAmount,
		Currency:       currency,
		CurrencyExpert: expert,
		Description:    f.Description,
	}
	return p, skus, nil
}

// RestoreInTx 在退款回补库存时把数量加回现存（不经过锁定列）。
func RestoreInTx(tx *gorm.DB, tenantID, skuID idgen.ID, qty int64) error {
	if qty <= 0 {
		return nil
	}
	return tx.Exec(`UPDATE biz_inventory SET qty_on_hand = qty_on_hand + ?, updated_at = ?
		WHERE tenant_id = ? AND sku_id = ? AND warehouse_id = 0`,
		qty, time.Now().UTC(), int64(tenantID), int64(skuID)).Error
}

// randomCode 给自动生成的默认 SKU 一个租户内唯一编码。
func randomCode() string {
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func (s *Service) skusOf(ctx context.Context, productIDs []idgen.ID) (map[idgen.ID][]SKUView, error) {
	if len(productIDs) == 0 {
		return map[idgen.ID][]SKUView{}, nil
	}
	raw := make([]int64, len(productIDs))
	for i, id := range productIDs {
		raw[i] = int64(id)
	}
	var skus []SKU
	if err := s.db.WithContext(ctx).Where("product_id IN ?", raw).Order("id").Find(&skus).Error; err != nil {
		return nil, err
	}
	var invs []Inventory
	if len(skus) > 0 {
		skuIDs := make([]int64, len(skus))
		for i := range skus {
			skuIDs[i] = int64(skus[i].ID)
		}
		if err := s.db.WithContext(ctx).Where("sku_id IN ?", skuIDs).Find(&invs).Error; err != nil {
			return nil, err
		}
	}
	avail := make(map[idgen.ID]int64, len(invs))
	for i := range invs {
		avail[invs[i].SKUID] += invs[i].QtyOnHand - invs[i].QtyLocked - invs[i].QtyReserved
	}
	out := map[idgen.ID][]SKUView{}
	for i := range skus {
		v := skuView(&skus[i])
		v.Available = avail[skus[i].ID]
		out[skus[i].ProductID] = append(out[skus[i].ProductID], v)
	}
	return out, nil
}

func productView(p *Product) ProductView {
	return ProductView{
		ID: p.ID, ShopTid: p.TenantID, Title: p.Title, Status: p.Status, CategoryID: p.CategoryID,
		Cover: rawJSON(p.Cover), BaseAmount: p.BaseAmount, Currency: p.Currency, CurrencyExpert: p.CurrencyExpert,
		Description: p.Description, CreatedAt: p.CreatedAt, UpdatedAt: p.UpdatedAt,
	}
}

func skuView(s *SKU) SKUView {
	return SKUView{
		ID: s.ID, ProductID: s.ProductID, SKUCode: s.SKUCode, Title: s.Title,
		BaseAmount: s.BaseAmount, Currency: s.Currency, CurrencyExpert: s.CurrencyExpert,
		WeightG: s.WeightG, Status: s.Status,
	}
}

// keywordFilter 让关键词同时匹配标题、描述与 SKU 编码。
// LOWER 保证 PostgreSQL（LIKE 区分大小写）与 MySQL 的行为一致；通配符按字面转义。
func keywordFilter(q *gorm.DB, keyword string) *gorm.DB {
	kw := strings.TrimSpace(keyword)
	if kw == "" {
		return q
	}
	like := "%" + strings.ToLower(escapeLike(kw)) + "%"
	return q.Where(
		`(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR EXISTS (
			SELECT 1 FROM biz_product_sku s WHERE s.product_id = biz_product.id AND LOWER(s.sku_code) LIKE ?
		))`, like, like, like)
}

// escapeLike 转义 LIKE 通配符，避免用户输入 % / _ 时把查询放大成全表匹配。
func escapeLike(s string) string {
	return strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(s)
}
