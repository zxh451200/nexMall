package search

import (
	"context"
	"os"
	"testing"
	"time"
)

// TestMeiliIntegration 只在设置 NEXMALL_SEARCH_URL（可加 KEY/INDEX）时运行，需要真实 Meilisearch。
// 重点验证写任务是同步等待的：Upsert 返回后立刻搜索必须能命中，不能依赖测试端 sleep。
func TestMeiliIntegration(t *testing.T) {
	if os.Getenv("NEXMALL_SEARCH_URL") == "" {
		t.Skip("NEXMALL_SEARCH_URL not set")
	}
	c := FromEnv()
	if c == nil {
		t.Fatal("FromEnv returned nil with NEXMALL_SEARCH_URL set")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()

	if err := c.EnsureSettings(ctx); err != nil {
		t.Fatalf("EnsureSettings: %v", err)
	}
	if err := c.Clear(ctx); err != nil {
		t.Fatalf("Clear: %v", err)
	}
	docs := []ProductDoc{
		{ID: "1", Title: "AlphaWidget", Description: "widget first", SKUCodes: []string{"SKU-UNIQ-1"}, CategoryID: "cat-a", BaseAmount: 300, Currency: "USD", UpdatedAt: 100},
		{ID: "2", Title: "BetaGadget", Description: "widget second", SKUCodes: []string{"SKU-UNIQ-2"}, CategoryID: "cat-b", BaseAmount: 100, Currency: "USD", UpdatedAt: 200},
		{ID: "3", Title: "GammaWidget", Description: "widget third", SKUCodes: []string{"SKU-UNIQ-3"}, CategoryID: "cat-a", BaseAmount: 200, Currency: "USD", UpdatedAt: 300},
	}
	if err := c.Upsert(ctx, docs); err != nil {
		t.Fatalf("Upsert: %v", err)
	}
	// 不 sleep：写任务已由客户端等到 succeeded，这里立刻搜索必须命中。
	res, err := c.Search(ctx, Query{Keyword: "AlphaWidget", Page: 1, PageSize: 10})
	if err != nil {
		t.Fatalf("Search keyword: %v", err)
	}
	if res.Total != 1 || len(res.IDs) != 1 || res.IDs[0] != "1" {
		t.Fatalf("keyword result = %+v, want id 1 only", res)
	}

	res, err = c.Search(ctx, Query{Keyword: "widget", CategoryID: "cat-a", Page: 1, PageSize: 10, Sort: "price_desc"})
	if err != nil {
		t.Fatalf("Search filtered: %v", err)
	}
	if res.Total != 2 {
		t.Fatalf("filtered total = %d, want 2", res.Total)
	}
	if len(res.IDs) != 2 || res.IDs[0] != "1" || res.IDs[1] != "3" {
		t.Fatalf("sort/filter ids = %v, want [1 3]", res.IDs)
	}
	if got := res.CategoryFacets["cat-a"]; got != 2 {
		t.Fatalf("facet cat-a = %d, want 2 (%v)", got, res.CategoryFacets)
	}

	res, err = c.Search(ctx, Query{CategoryID: "cat-b", Page: 1, PageSize: 10})
	if err != nil {
		t.Fatalf("Search category: %v", err)
	}
	if res.Total != 1 || len(res.IDs) != 1 || res.IDs[0] != "2" {
		t.Fatalf("category result = %+v, want id 2", res)
	}

	res, err = c.Search(ctx, Query{Keyword: "sku-uniq-2", Page: 1, PageSize: 10})
	if err != nil {
		t.Fatalf("Search sku code: %v", err)
	}
	if res.Total != 1 || len(res.IDs) != 1 || res.IDs[0] != "2" {
		t.Fatalf("sku code result = %+v, want id 2", res)
	}

	if err := c.Clear(ctx); err != nil {
		t.Fatalf("cleanup Clear: %v", err)
	}
	res, err = c.Search(ctx, Query{Page: 1, PageSize: 10})
	if err != nil {
		t.Fatalf("Search after clear: %v", err)
	}
	if res.Total != 0 || len(res.IDs) != 0 {
		t.Fatalf("after clear result = %+v, want empty", res)
	}
}
