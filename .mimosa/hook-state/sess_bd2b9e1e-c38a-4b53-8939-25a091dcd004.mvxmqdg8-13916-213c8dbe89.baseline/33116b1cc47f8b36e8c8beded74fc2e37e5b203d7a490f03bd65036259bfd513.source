package pricing

import (
	"time"

	"nextMall--git/pkg/idgen"
)

// MarketView 是市场的接口表示。
type MarketView struct {
	ID           idgen.ID  `json:"id"`
	Code         string    `json:"code"`
	Name         string    `json:"name"`
	BaseCurrency string    `json:"baseCurrency"`
	PriceDisplay string    `json:"priceDisplay"`
	MarkupBp     int64     `json:"markupBp"`
	RoundingStep int64     `json:"roundingStep"`
	Timezone     string    `json:"timezone"`
	Status       string    `json:"status"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

func marketView(m *Market) MarketView {
	return MarketView{
		ID: m.ID, Code: m.Code, Name: m.Name, BaseCurrency: m.BaseCurrency,
		PriceDisplay: m.PriceDisplay, MarkupBp: m.MarkupBp, RoundingStep: m.RoundingStep,
		Timezone: m.Timezone, Status: m.Status, CreatedAt: m.CreatedAt, UpdatedAt: m.UpdatedAt,
	}
}
