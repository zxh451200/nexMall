package content

import "time"

// pickLang 在文章的语言行里选一条对外展示：请求语言 → zh-CN → 任意一条。
// 最后一档取 lang 字典序最小的那条，保证同样的数据每次返回同样的结果（便于缓存与测试）。
func pickLang(rows []ArticleLang, lang string) *ArticleLang {
	if len(rows) == 0 {
		return nil
	}
	want := normalizeLang(lang)
	for i := range rows {
		if rows[i].Lang == want {
			return &rows[i]
		}
	}
	for i := range rows {
		if rows[i].Lang == DefaultLang {
			return &rows[i]
		}
	}
	best := 0
	for i := 1; i < len(rows); i++ {
		if rows[i].Lang < rows[best].Lang {
			best = i
		}
	}
	return &rows[best]
}

// isBannerLive 判断 banner 在 now 是否处于投放窗口：
// status 必须是 active；start_at 为空视为已开始，end_at 为空视为不结束，边界按 [start, end) 处理。
func isBannerLive(b *Banner, now time.Time) bool {
	if b.Status != StatusActive {
		return false
	}
	if b.StartAt != nil && b.StartAt.After(now) {
		return false
	}
	if b.EndAt != nil && !b.EndAt.After(now) {
		return false
	}
	return true
}

// pickLegal 在候选里挑一条生效中的法务页：market 精确匹配优先，其次全局（market_code = ""）。
// 同一档内取 effective_at 最新的一条（为空视为早已生效），时间相同取 ID 大者（后写入的版本）。
// effective_at 晚于 now 的候选一律跳过。
func pickLegal(rows []LegalDoc, market string, now time.Time) *LegalDoc {
	var best *LegalDoc
	for i := range rows {
		doc := &rows[i]
		if doc.EffectiveAt != nil && doc.EffectiveAt.After(now) {
			continue
		}
		if market != "" && doc.MarketCode != market && doc.MarketCode != "" {
			continue
		}
		if market == "" && doc.MarketCode != "" {
			continue
		}
		if best == nil || legalBetter(doc, best, market) {
			best = doc
		}
	}
	return best
}

// legalBetter 先比市场优先级（请求市场 > 全局），再比 effective_at（新者优先），最后比 ID（大者优先）。
func legalBetter(a, b *LegalDoc, market string) bool {
	if ra, rb := legalMarketRank(a, market), legalMarketRank(b, market); ra != rb {
		return ra > rb
	}
	at, bt := effectiveAt(a), effectiveAt(b)
	if !at.Equal(bt) {
		return at.After(bt)
	}
	return a.ID > b.ID
}

// legalMarketRank 把候选按市场优先级分档：请求市场 1，全局 0。
func legalMarketRank(doc *LegalDoc, market string) int {
	if market != "" && doc.MarketCode == market {
		return 1
	}
	return 0
}

// effectiveAt 把可空生效时间折成可比较的值：空视为零值（最旧）。
func effectiveAt(doc *LegalDoc) time.Time {
	if doc.EffectiveAt == nil {
		return time.Time{}
	}
	return doc.EffectiveAt.UTC()
}
