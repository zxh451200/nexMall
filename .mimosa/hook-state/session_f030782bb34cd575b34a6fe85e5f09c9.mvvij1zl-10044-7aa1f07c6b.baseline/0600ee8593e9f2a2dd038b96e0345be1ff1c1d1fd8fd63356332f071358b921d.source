package reqid

import (
	"net/http"
	"net/http/httptest"
	"regexp"
	"testing"

	"github.com/gin-gonic/gin"
)

var hex32 = regexp.MustCompile(`^[0-9a-f]{32}$`)

func TestMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)

	cases := []struct {
		name     string
		header   string
		wantEcho string // 非空表示期望原样透传
		wantNew  bool   // true 表示期望生成新的 16 字节 hex
	}{
		{"合法头透传", "req-ABC_123.4", "req-ABC_123.4", false},
		{"非法头被替换", "bad id with spaces!", "", true},
		{"无头时生成", "", "", true},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r := gin.New()
			r.Use(Middleware())

			var fromCtx, fromHandler string
			r.GET("/ping", func(c *gin.Context) {
				fromCtx = From(c)
				fromHandler = c.GetString("request_id")
				c.String(http.StatusOK, "pong")
			})

			req := httptest.NewRequest(http.MethodGet, "/ping", nil)
			if tc.header != "" {
				req.Header.Set(Header, tc.header)
			}
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			got := w.Header().Get(Header)
			if got == "" {
				t.Fatal("response header X-Request-ID is empty")
			}
			if tc.wantEcho != "" && got != tc.wantEcho {
				t.Fatalf("header = %q, want passthrough %q", got, tc.wantEcho)
			}
			if tc.wantNew && !hex32.MatchString(got) {
				t.Fatalf("header = %q, want 16-byte hex (32 chars)", got)
			}
			if fromCtx != got {
				t.Fatalf("From = %q, response header = %q", fromCtx, got)
			}
			if fromHandler != got {
				t.Fatalf("context request_id = %q, response header = %q", fromHandler, got)
			}
		})
	}
}
