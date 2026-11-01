package trade

import (
	"context"
	"encoding/csv"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/internal/pkg/money"
)

// ExportLimit 是单次导出的订单上限，避免一次查询打爆内存。
const ExportLimit = 10000

// ExportOrders 导出本租户订单为 CSV（UTF-8 BOM，Excel 可直接打开）。
// status 为空表示全部；from/to 为可选的时间下界（含）与上界（不含）。
func (s *Service) ExportOrders(ctx context.Context, status string, from, to time.Time) ([]byte, error) {
	q := s.db.WithContext(ctx).Model(&Order{})
	if strings.TrimSpace(status) != "" {
		q = q.Where("status = ?", strings.TrimSpace(status))
	}
	if !from.IsZero() {
		q = q.Where("created_at >= ?", from.UTC())
	}
	if !to.IsZero() {
		q = q.Where("created_at < ?", to.UTC())
	}
	var rows []Order
	if err := q.Order("id DESC").Limit(ExportLimit).Find(&rows).Error; err != nil {
		return nil, err
	}

	var b strings.Builder
	b.WriteString("\xEF\xBB\xBF")
	w := csv.NewWriter(&b)
	_ = w.Write([]string{"order_no", "status", "total", "currency", "refunded", "created_at"})
	for _, o := range rows {
		_ = w.Write([]string{
			o.OrderNo,
			o.Status,
			formatMinor(o.TotalMinor, o.Currency, o.CurrencyExpert),
			o.Currency,
			formatMinor(o.RefundedMinor, o.Currency, o.CurrencyExpert),
			o.CreatedAt.UTC().Format(time.RFC3339),
		})
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return nil, err
	}
	return []byte(b.String()), nil
}

// ExportOrders GET /orders/export.csv?status=&from=&to=
func (h *Handler) ExportOrders(c *gin.Context) {
	from, err := parseOptionalTime(c.Query("from"))
	if err != nil {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	to, err := parseOptionalTime(c.Query("to"))
	if err != nil {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	data, err := h.svc.ExportOrders(c.Request.Context(), c.Query("status"), from, to)
	if err != nil {
		response.Fail(c, err)
		return
	}
	c.Header("Content-Type", "text/csv; charset=utf-8")
	c.Header("Content-Disposition", `attachment; filename="orders.csv"`)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(http.StatusOK, "text/csv; charset=utf-8", data)
}

func parseOptionalTime(raw string) (time.Time, error) {
	v := strings.TrimSpace(raw)
	if v == "" {
		return time.Time{}, nil
	}
	t, err := time.Parse(time.RFC3339, v)
	if err != nil {
		return time.Time{}, err
	}
	return t.UTC(), nil
}

// formatMinor 把最小货币单位格式化为固定小数位的十进制字符串。
func formatMinor(minor int64, currency string, expert int) string {
	exp := expert
	if exp < 0 || exp > 6 {
		exp = money.Exponent(currency)
	}
	if exp == 0 {
		return strconv.FormatInt(minor, 10)
	}
	sign := ""
	if minor < 0 {
		sign, minor = "-", -minor
	}
	pow := int64(1)
	for i := 0; i < exp; i++ {
		pow *= 10
	}
	return fmt.Sprintf("%s%d.%0*d", sign, minor/pow, exp, minor%pow)
}
