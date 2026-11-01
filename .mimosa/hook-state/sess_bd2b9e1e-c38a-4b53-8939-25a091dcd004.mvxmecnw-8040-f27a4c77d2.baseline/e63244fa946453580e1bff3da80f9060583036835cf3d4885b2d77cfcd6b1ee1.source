package analytics

import (
	"bytes"
	"context"
	"encoding/json"
	"strings"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
)

// MaxBatch 是单次上报的事件上限；批量太大直接拒绝，避免一次请求拖住 worker。
const MaxBatch = 20

const maxPropsBytes = 4096

// allowedEvents 是唯一允许上报的事件名；新增事件必须同步前端白名单与看板。
var allowedEvents = map[string]bool{
	"page_view":      true,
	"product_view":   true,
	"add_to_cart":    true,
	"begin_checkout": true,
	"purchase":       true,
	"search":         true,
}

// EventInput 是单条事件；ID 用字符串接收（雪花 ID 在 JSON 里永远是字符串）。
type EventInput struct {
	Name      string          `json:"name"`
	Path      string          `json:"path"`
	AnonID    string          `json:"anonId"`
	ProductID string          `json:"productId"`
	SKUID     string          `json:"skuId"`
	GroupID   string          `json:"groupId"`
	Props     json.RawMessage `json:"props"`
}

// IngestForm 是一次批量上报；最多 20 条。
type IngestForm struct {
	Events []EventInput `json:"events" binding:"required,min=1,max=20"`
}

// EventView 是后台查询的事件表示。
type EventView struct {
	ID        idgen.ID        `json:"id"`
	Name      string          `json:"name"`
	Path      string          `json:"path"`
	AnonID    string          `json:"anonId"`
	MemberID  idgen.ID        `json:"memberId"`
	ProductID idgen.ID        `json:"productId"`
	SKUID     idgen.ID        `json:"skuId"`
	GroupID   idgen.ID        `json:"groupId"`
	Props     json.RawMessage `json:"props"`
	CreatedAt time.Time       `json:"createdAt"`
}

// SummaryItem 是按天 × 事件名的计数。
type SummaryItem struct {
	Day   string `json:"day"`
	Name  string `json:"name"`
	Count int64  `json:"count"`
}

type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

func cut(value string, max int) string {
	if len(value) <= max {
		return value
	}
	return value[:max]
}

func optionalID(raw string) (idgen.ID, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return 0, nil
	}
	id, err := idgen.Parse(value)
	if err != nil || id == 0 {
		return 0, response.BadRequest("error.bad_request")
	}
	return id, nil
}

// prepareEvents 校验并规整批量事件；纯函数，便于单测。
func prepareEvents(memberID idgen.ID, inputs []EventInput) ([]Event, error) {
	if len(inputs) == 0 {
		return nil, response.BadRequest("analytics.empty_batch")
	}
	if len(inputs) > MaxBatch {
		return nil, response.BadRequest("analytics.too_many_events")
	}
	rows := make([]Event, 0, len(inputs))
	for _, input := range inputs {
		name := strings.TrimSpace(input.Name)
		if !allowedEvents[name] {
			return nil, response.BadRequest("analytics.unknown_event")
		}
		props := "{}"
		if raw := bytes.TrimSpace(input.Props); len(raw) > 0 {
			if len(raw) > maxPropsBytes || !json.Valid(raw) {
				return nil, response.BadRequest("analytics.invalid_props")
			}
			props = string(raw)
		}
		productID, err := optionalID(input.ProductID)
		if err != nil {
			return nil, err
		}
		skuID, err := optionalID(input.SKUID)
		if err != nil {
			return nil, err
		}
		groupID, err := optionalID(input.GroupID)
		if err != nil {
			return nil, err
		}
		rows = append(rows, Event{
			Name: name, Path: cut(strings.TrimSpace(input.Path), 255),
			AnonID:   cut(strings.TrimSpace(input.AnonID), 64),
			MemberID: memberID, ProductID: productID, SKUID: skuID, GroupID: groupID,
			Props: props,
		})
	}
	return rows, nil
}

// Ingest 批量写事件；会员令牌可选，匿名事件只留 anonId。
func (s *Service) Ingest(ctx context.Context, memberID idgen.ID, f IngestForm) (int, error) {
	rows, err := prepareEvents(memberID, f.Events)
	if err != nil {
		return 0, err
	}
	if err := s.db.WithContext(ctx).Create(&rows).Error; err != nil {
		return 0, err
	}
	return len(rows), nil
}

// List 分页查看事件，可按事件名过滤。
func (s *Service) List(ctx context.Context, name string, page, size int) ([]EventView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Event{})
	if value := strings.TrimSpace(name); value != "" {
		q = q.Where("name = ?", value)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Event
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	out := make([]EventView, len(rows))
	for i := range rows {
		props := json.RawMessage(rows[i].Props)
		if !json.Valid(props) {
			props = json.RawMessage("{}")
		}
		out[i] = EventView{
			ID: rows[i].ID, Name: rows[i].Name, Path: rows[i].Path, AnonID: rows[i].AnonID,
			MemberID: rows[i].MemberID, ProductID: rows[i].ProductID,
			SKUID: rows[i].SKUID, GroupID: rows[i].GroupID,
			Props: props, CreatedAt: rows[i].CreatedAt,
		}
	}
	return out, total, nil
}

type summaryScan struct {
	Day   time.Time
	Name  string
	Count int64
}

// Summary 返回最近 days 天按天 × 事件名的计数；CAST 写法兼容 MySQL/MariaDB/PG。
func (s *Service) Summary(ctx context.Context, days int) ([]SummaryItem, error) {
	if days <= 0 {
		days = 7
	}
	if days > 90 {
		days = 90
	}
	now := time.Now().UTC()
	since := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC).AddDate(0, 0, -(days - 1))
	var rows []summaryScan
	err := s.db.WithContext(ctx).Model(&Event{}).
		Select("CAST(created_at AS DATE) AS day, name, COUNT(*) AS count").
		Where("created_at >= ?", since).
		Group("CAST(created_at AS DATE), name").
		Order("day, name").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	out := make([]SummaryItem, len(rows))
	for i := range rows {
		out[i] = SummaryItem{Day: rows[i].Day.Format("2006-01-02"), Name: rows[i].Name, Count: rows[i].Count}
	}
	return out, nil
}
