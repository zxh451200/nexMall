package settlement

import (
	"context"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// ReconLine 是对账视图里的一笔订单快照，金额均为 minor units。
type ReconLine struct {
	OrderID         idgen.ID `json:"orderId"`
	OrderNo         string   `json:"orderNo"`
	GrossMinor      int64    `json:"grossMinor"`
	CommissionMinor int64    `json:"commissionMinor"`
	RefundedMinor   int64    `json:"refundedMinor"`
	NetMinor        int64    `json:"netMinor"`
}

// Reconciliation 是一张结算单的对账视图：明细取自 biz_settlement_item，
// 汇总取自 biz_settlement。两者必须一致，否则视为坏账（见 Balanced）。
//
// Discrepancies 是与订单 / 支付流水逐行比对的差异，只用于人工核对：
// 差异不影响 Balanced 闸门，也不会把返回码从 200 变成 409。
type Reconciliation struct {
	SettlementID     idgen.ID      `json:"settlementId"`
	Currency         string        `json:"currency"`
	CurrencyExpert   int           `json:"currencyExpert"`
	Lines            []ReconLine   `json:"lines"`
	GrossMinor       int64         `json:"grossMinor"`
	CommissionMinor  int64         `json:"commissionMinor"`
	RefundMinor      int64         `json:"refundMinor"`
	NetMinor         int64         `json:"netMinor"`
	OrderCount       int           `json:"orderCount"`
	Discrepancies    []Discrepancy `json:"discrepancies"`
	DiscrepancyCount int           `json:"discrepancyCount"`
	GeneratedAt      time.Time     `json:"generatedAt"`
}

// Balanced 是对账闸门：明细四项累加必须等于单据头四项总额，且明细条数等于 order_count。
// 空明细的空单据（0 == 0）算平账。
func (r *Reconciliation) Balanced() bool {
	if r == nil || len(r.Lines) != r.OrderCount {
		return false
	}
	var gross, commission, refunded, net int64
	for _, l := range r.Lines {
		gross += l.GrossMinor
		commission += l.CommissionMinor
		refunded += l.RefundedMinor
		net += l.NetMinor
	}
	return gross == r.GrossMinor &&
		commission == r.CommissionMinor &&
		refunded == r.RefundMinor &&
		net == r.NetMinor
}

// Reconciliation 组装一张结算单的对账视图。明细与单据头必须对得上，
// 不一致返回 409 settlement.recon_mismatch——不平的账不交给导出，也不静默修正。
// GeneratedAt 是本次取数时间，统一用 UTC。
//
// 平账之后再做逐行差异归类（订单 / 支付流水），差异只写进 JSON 供人工核对，
// 刻意不参与上面的 409 闸门：闸门守的是账内四项守恒，差异描述的是账外对不上。
func (s *Service) Reconciliation(ctx context.Context, id idgen.ID) (*Reconciliation, error) {
	var m Settlement
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, response.NotFound("settlement.not_found")
		}
		return nil, err
	}
	var items []SettlementItem
	if err := s.db.WithContext(ctx).Where("settlement_id = ?", int64(id)).
		Order("id ASC").Find(&items).Error; err != nil {
		return nil, err
	}
	r := &Reconciliation{
		SettlementID:    m.ID,
		Currency:        trimCurrency(m.Currency),
		CurrencyExpert:  m.CurrencyExpert,
		GrossMinor:      m.GrossMinor,
		CommissionMinor: m.CommissionMinor,
		RefundMinor:     m.RefundMinor,
		NetMinor:        m.NetMinor,
		OrderCount:      m.OrderCount,
		GeneratedAt:     time.Now().UTC(),
		Lines:           make([]ReconLine, len(items)),
	}
	for i := range items {
		it := &items[i]
		r.Lines[i] = ReconLine{
			OrderID:         it.OrderID,
			OrderNo:         it.OrderNo,
			GrossMinor:      it.GrossMinor,
			CommissionMinor: it.CommissionMinor,
			RefundedMinor:   it.RefundedMinor,
			NetMinor:        it.NetMinor,
		}
	}
	if !r.Balanced() {
		return nil, response.Conflict("settlement.recon_mismatch").Wrap(fmt.Errorf(
			"settlement %s: header gross=%d commission=%d refund=%d net=%d orderCount=%d, lines=%d",
			id.String(), m.GrossMinor, m.CommissionMinor, m.RefundMinor, m.NetMinor, m.OrderCount, len(items)))
	}
	if err := s.collectDiscrepancies(ctx, r); err != nil {
		return nil, err
	}
	return r, nil
}

const (
	// csvBOM 是 UTF-8 BOM：Excel 打开无 BOM 的 UTF-8 CSV 会把中文显示成乱码。
	csvBOM = "\xEF\xBB\xBF"
	// csvTotalLabel 是汇总行的首列标识（订单号列位置）。
	csvTotalLabel = "TOTAL"
	// maxCSVExponent 是格式化的精度上限，防止脏数据把小数位拉得过长。
	maxCSVExponent = 6
)

// csvHeader 是对账 CSV 的表头。
var csvHeader = []string{"order_no", "gross", "commission", "refunded", "net", "currency"}

// RenderCSV 把对账视图渲染成 CSV 文本：UTF-8 BOM + 表头 + 每单一行 + TOTAL 行。
// 金额按币种精度（minor units / 10^expert）写成固定小数位的十进制字符串，全程整数运算，
// 不经过浮点；字段含逗号、双引号、换行时按 RFC 4180 加引号并把内部双引号写成两个。
// 空明细也输出表头与 TOTAL 行（金额取单据头，正常为 0）。
//
// CSV 列保持稳定，不新增差异列：差异（Discrepancies）只走 JSON 接口与后台详情，
// 导出文件继续是"结算行 + TOTAL"的原始账，避免列结构变化打断既有的对账脚本。
func RenderCSV(r *Reconciliation) string {
	if r == nil {
		r = &Reconciliation{}
	}
	exp := clampExponent(r.CurrencyExpert)
	currency := r.Currency
	var b strings.Builder
	b.Grow(len(r.Lines) * 48)
	b.WriteString(csvBOM)
	writeCSVRow(&b, csvHeader)
	for _, l := range r.Lines {
		writeCSVRow(&b, []string{
			l.OrderNo,
			formatMinor(l.GrossMinor, exp),
			formatMinor(l.CommissionMinor, exp),
			formatMinor(l.RefundedMinor, exp),
			formatMinor(l.NetMinor, exp),
			currency,
		})
	}
	writeCSVRow(&b, []string{
		csvTotalLabel,
		formatMinor(r.GrossMinor, exp),
		formatMinor(r.CommissionMinor, exp),
		formatMinor(r.RefundMinor, exp),
		formatMinor(r.NetMinor, exp),
		currency,
	})
	return b.String()
}

// writeCSVRow 写一行 CSV，字段间用逗号分隔，行尾 LF。
func writeCSVRow(b *strings.Builder, fields []string) {
	for i, f := range fields {
		if i > 0 {
			b.WriteByte(',')
		}
		b.WriteString(csvField(f))
	}
	b.WriteByte('\n')
}

// csvField 按 RFC 4180 转义单个字段：只在含逗号 / 双引号 / CR / LF 时加引号。
func csvField(s string) string {
	if !strings.ContainsAny(s, ",\"\r\n") {
		return s
	}
	return `"` + strings.ReplaceAll(s, `"`, `""`) + `"`
}

// formatMinor 把 minor units 展开成 exp 位小数的十进制字符串，如 (3998, 2) -> "39.98"、
// (12345, 3) -> "12.345"、(1999, 0) -> "1999"。负号单独处理，Math.MinInt64 也不会溢出。
func formatMinor(minor int64, exp int) string {
	exp = clampExponent(exp)
	neg := minor < 0
	var u uint64
	if neg {
		u = uint64(-(minor + 1)) + 1
	} else {
		u = uint64(minor)
	}
	if exp == 0 {
		s := strconv.FormatUint(u, 10)
		if neg {
			return "-" + s
		}
		return s
	}
	pow := uint64(1)
	for i := 0; i < exp; i++ {
		pow *= 10
	}
	frac := strconv.FormatUint(u%pow, 10)
	s := strconv.FormatUint(u/pow, 10) + "." + strings.Repeat("0", exp-len(frac)) + frac
	if neg {
		return "-" + s
	}
	return s
}

// clampExponent 把精度限制在 0..6，脏数据不会产生异常长的小数位。
func clampExponent(exp int) int {
	if exp < 0 {
		return 0
	}
	if exp > maxCSVExponent {
		return maxCSVExponent
	}
	return exp
}
