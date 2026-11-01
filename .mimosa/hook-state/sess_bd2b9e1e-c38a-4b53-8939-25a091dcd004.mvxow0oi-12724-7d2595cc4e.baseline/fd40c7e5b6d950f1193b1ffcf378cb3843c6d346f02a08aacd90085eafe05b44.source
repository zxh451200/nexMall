package search

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSearchParsesFacetsAndSigns(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer key" {
			t.Errorf("missing bearer key")
		}
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/indexes/products/search":
			body, _ := io.ReadAll(r.Body)
			if !strings.Contains(string(body), `"categoryId = \"7\""`) {
				t.Errorf("filter not sent: %s", body)
			}
			_, _ = w.Write([]byte(`{"hits":[{"id":"2"},{"id":"1"}],"estimatedTotalHits":2,"facetDistribution":{"categoryId":{"7":2}}}`))
		case r.Method == http.MethodPatch && r.URL.Path == "/indexes/products/settings":
			_, _ = w.Write([]byte(`{}`))
		case r.Method == http.MethodDelete && r.URL.Path == "/indexes/products/documents":
			_, _ = w.Write([]byte(`{}`))
		case r.Method == http.MethodPost && r.URL.Path == "/indexes/products/documents":
			_, _ = w.Write([]byte(`{}`))
		case r.Method == http.MethodPost && r.URL.Path == "/indexes/products/documents/delete-batch":
			body, _ := io.ReadAll(r.Body)
			if !strings.Contains(string(body), `"1"`) {
				t.Errorf("delete ids not sent: %s", body)
			}
			_, _ = w.Write([]byte(`{}`))
		default:
			t.Errorf("unexpected call %s %s", r.Method, r.URL.Path)
			w.WriteHeader(404)
		}
	}))
	defer server.Close()
	t.Setenv("NEXMALL_SEARCH_URL", server.URL)
	t.Setenv("NEXMALL_SEARCH_KEY", "key")
	t.Setenv("NEXMALL_SEARCH_INDEX", "products")
	client := FromEnv()
	if client == nil {
		t.Fatal("client not configured")
	}
	res, err := client.Search(context.Background(), Query{Keyword: "tee", CategoryID: "7", Page: 2, PageSize: 10})
	if err != nil {
		t.Fatal(err)
	}
	if res.Total != 2 || len(res.IDs) != 2 || res.CategoryFacets["7"] != 2 {
		t.Fatalf("unexpected result: %+v", res)
	}
	if err := client.EnsureSettings(context.Background()); err != nil {
		t.Fatal(err)
	}
	if err := client.Clear(context.Background()); err != nil {
		t.Fatal(err)
	}
	if err := client.Upsert(context.Background(), []ProductDoc{{ID: "1"}}); err != nil {
		t.Fatal(err)
	}
	if err := client.Delete(context.Background(), []string{"1"}); err != nil {
		t.Fatal(err)
	}
}

func TestFromEnvUnconfigured(t *testing.T) {
	t.Setenv("NEXMALL_SEARCH_URL", "")
	if FromEnv() != nil {
		t.Fatal("must be nil without URL")
	}
}
