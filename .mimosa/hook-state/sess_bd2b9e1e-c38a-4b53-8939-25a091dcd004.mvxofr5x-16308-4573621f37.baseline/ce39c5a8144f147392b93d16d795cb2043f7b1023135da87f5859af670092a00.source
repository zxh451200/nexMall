package catalog

import (
	"context"
	"math"

	"nextMall--git/core/tenant"
	"nextMall--git/pkg/idgen"
)

// attachRatings 就地为商品列表补充评价聚合（biz_review 是 review 模块的平台级表，
// 这里只读；评分四舍五入到 1 位小数，无评价的商品保持零值，JSON 里不出现）。
// 一次 GROUP BY 查询覆盖整页商品，避免逐商品 N+1。
func (s *Service) attachRatings(ctx context.Context, rows []PublicProduct) {
	ids := make([]idgen.ID, 0, len(rows))
	seen := make(map[idgen.ID]bool, len(rows))
	for i := range rows {
		if rows[i].ID != 0 && !seen[rows[i].ID] {
			seen[rows[i].ID] = true
			ids = append(ids, rows[i].ID)
		}
	}
	if len(ids) == 0 {
		return
	}
	type agg struct {
		ProductID idgen.ID `gorm:"column:product_id"`
		Avg       float64  `gorm:"column:avg"`
		Cnt       int64    `gorm:"column:cnt"`
	}
	var aggs []agg
	if err := s.db.WithContext(tenant.Skip(ctx)).
		Raw("SELECT product_id, AVG(rating) AS avg, COUNT(*) AS cnt FROM biz_review WHERE status = 'published' AND product_id IN ? GROUP BY product_id", ids).
		Scan(&aggs).Error; err != nil {
		return // 聚合失败按无评分处理，不阻塞列表
	}
	byProduct := make(map[idgen.ID]agg, len(aggs))
	for _, a := range aggs {
		byProduct[a.ProductID] = a
	}
	for i := range rows {
		if a, ok := byProduct[rows[i].ID]; ok && a.Cnt > 0 {
			rows[i].Rating = math.Round(a.Avg*10) / 10
			rows[i].ReviewCount = a.Cnt
		}
	}
}
