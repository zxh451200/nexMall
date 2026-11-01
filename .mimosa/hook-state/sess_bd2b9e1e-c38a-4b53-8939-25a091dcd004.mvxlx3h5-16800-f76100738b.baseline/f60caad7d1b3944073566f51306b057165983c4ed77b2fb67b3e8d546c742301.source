// Package search 是商品搜索适配层：配置 Meilisearch 时走外部索引，未配置/失败时由
// catalog 回落数据库查询。商品增删改后做单条增量同步（失败静默），全量重建用于兜底。
package search

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
)

// ProductDoc 是索引文档；ID 用字符串（雪花 ID 不参与数值运算）。
type ProductDoc struct {
	ID          string   `json:"id"`
	Title       string   `json:"title"`
	Description string   `json:"description"`
	SKUCodes    []string `json:"skuCodes,omitempty"`
	CategoryID  string   `json:"categoryId"`
	BaseAmount  int64    `json:"baseAmount"`
	Currency    string   `json:"currency"`
	UpdatedAt   int64    `json:"updatedAt"`
}

// Query 是搜索请求；CategoryID 空表示不过滤。
type Query struct {
	Keyword    string
	CategoryID string
	Sort       string
	Page       int
	PageSize   int
}

// Result 是归一化结果。
type Result struct {
	IDs            []string
	Total          int64
	CategoryFacets map[string]int64
}

// Client 是搜索索引契约；实现可以是 Meilisearch / OpenSearch / 内存 mock。
type Client interface {
	Search(ctx context.Context, q Query) (*Result, error)
	EnsureSettings(ctx context.Context) error
	Clear(ctx context.Context) error
	Upsert(ctx context.Context, docs []ProductDoc) error
	// Delete 从索引移除文档，用于商品下架/归档后的增量同步。
	Delete(ctx context.Context, ids []string) error
}

// FromEnv 在配置了 NEXMALL_SEARCH_URL 时返回 Meilisearch 客户端，否则 nil。
func FromEnv() Client {
	base := strings.TrimRight(strings.TrimSpace(os.Getenv("NEXMALL_SEARCH_URL")), "/")
	if base == "" {
		return nil
	}
	index := strings.TrimSpace(os.Getenv("NEXMALL_SEARCH_INDEX"))
	if index == "" {
		index = "products"
	}
	return &meili{
		base: base, index: index, key: strings.TrimSpace(os.Getenv("NEXMALL_SEARCH_KEY")),
		http: &http.Client{Timeout: 10 * time.Second},
	}
}

type meili struct {
	base  string
	index string
	key   string
	http  *http.Client
}

func (c *meili) do(ctx context.Context, method, path string, body any) ([]byte, error) {
	var reader io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		reader = bytes.NewReader(raw)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.base+path, reader)
	if err != nil {
		return nil, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if c.key != "" {
		req.Header.Set("Authorization", "Bearer "+c.key)
	}
	res, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	payload, err := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	if err != nil {
		return nil, err
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, fmt.Errorf("search: %s %s -> HTTP %d: %s", method, path, res.StatusCode, strings.TrimSpace(string(payload)))
	}
	return payload, nil
}

func sortParam(sort string) []string {
	switch strings.ToLower(strings.TrimSpace(sort)) {
	case "price_asc", "price-asc":
		return []string{"baseAmount:asc"}
	case "price_desc", "price-desc":
		return []string{"baseAmount:desc"}
	default:
		return []string{"updatedAt:desc"}
	}
}

func (c *meili) Search(ctx context.Context, q Query) (*Result, error) {
	page, size := q.Page, q.PageSize
	if page < 1 {
		page = 1
	}
	if size < 1 {
		size = 20
	}
	body := map[string]any{
		"q": strings.TrimSpace(q.Keyword), "limit": size, "offset": (page - 1) * size,
		"facets": []string{"categoryId"}, "sort": sortParam(q.Sort),
		// 所有词都要命中：否则 "SKU-UNIQ-2" 会把同前缀的其它 SKU 也搜出来。
		"matchingStrategy": "all",
	}
	if strings.TrimSpace(q.CategoryID) != "" {
		body["filter"] = "categoryId = \"" + strings.TrimSpace(q.CategoryID) + "\""
	}
	payload, err := c.do(ctx, http.MethodPost, "/indexes/"+c.index+"/search", body)
	if err != nil {
		return nil, err
	}
	var parsed struct {
		Hits []struct {
			ID string `json:"id"`
		} `json:"hits"`
		EstimatedTotalHits int64                       `json:"estimatedTotalHits"`
		FacetDistribution  map[string]map[string]int64 `json:"facetDistribution"`
	}
	if err := json.Unmarshal(payload, &parsed); err != nil {
		return nil, err
	}
	out := &Result{Total: parsed.EstimatedTotalHits, CategoryFacets: map[string]int64{}}
	for _, hit := range parsed.Hits {
		if hit.ID != "" {
			out.IDs = append(out.IDs, hit.ID)
		}
	}
	if facets, ok := parsed.FacetDistribution["categoryId"]; ok {
		out.CategoryFacets = facets
	}
	return out, nil
}

func (c *meili) EnsureSettings(ctx context.Context) error {
	settings := map[string]any{
		"searchableAttributes": []string{"title", "description", "skuCodes"},
		"filterableAttributes": []string{"categoryId"},
		"sortableAttributes":   []string{"baseAmount", "updatedAt"},
	}
	return c.doTask(ctx, http.MethodPatch, "/indexes/"+c.index+"/settings", settings)
}

func (c *meili) Clear(ctx context.Context) error {
	return c.doTask(ctx, http.MethodDelete, "/indexes/"+c.index+"/documents", nil)
}

func (c *meili) Upsert(ctx context.Context, docs []ProductDoc) error {
	if len(docs) == 0 {
		return nil
	}
	return c.doTask(ctx, http.MethodPost, "/indexes/"+c.index+"/documents?primaryKey=id", docs)
}

func (c *meili) Delete(ctx context.Context, ids []string) error {
	if len(ids) == 0 {
		return nil
	}
	return c.doTask(ctx, http.MethodPost, "/indexes/"+c.index+"/documents/delete-batch", ids)
}

// doTask 提交写任务并等待 Meilisearch 落盘。Meilisearch 的 settings/documents 都是异步任务，
// 不等待就返回会让紧随其后的搜索读不到刚写入的文档（mock 服务是同步的，测不出来）。
func (c *meili) doTask(ctx context.Context, method, path string, body any) error {
	payload, err := c.do(ctx, method, path, body)
	if err != nil {
		return err
	}
	var ack struct {
		TaskUID int64 `json:"taskUid"`
	}
	if err := json.Unmarshal(payload, &ack); err != nil {
		return fmt.Errorf("search: decode task ack: %w", err)
	}
	if ack.TaskUID == 0 {
		return nil
	}
	return c.waitTask(ctx, ack.TaskUID)
}

func (c *meili) waitTask(ctx context.Context, uid int64) error {
	deadline := time.Now().Add(30 * time.Second)
	delay := 50 * time.Millisecond
	for {
		payload, err := c.do(ctx, http.MethodGet, fmt.Sprintf("/tasks/%d", uid), nil)
		if err != nil {
			return err
		}
		var task struct {
			Status string `json:"status"`
			Error  *struct {
				Message string `json:"message"`
			} `json:"error"`
		}
		if err := json.Unmarshal(payload, &task); err != nil {
			return fmt.Errorf("search: decode task %d: %w", uid, err)
		}
		switch task.Status {
		case "succeeded":
			return nil
		case "failed", "canceled":
			msg := task.Status
			if task.Error != nil && task.Error.Message != "" {
				msg = task.Error.Message
			}
			return fmt.Errorf("search: task %d %s", uid, msg)
		}
		if time.Now().After(deadline) {
			return fmt.Errorf("search: task %d timeout", uid)
		}
		timer := time.NewTimer(delay)
		select {
		case <-ctx.Done():
			timer.Stop()
			return ctx.Err()
		case <-timer.C:
		}
		if delay < 500*time.Millisecond {
			delay *= 2
		}
	}
}
