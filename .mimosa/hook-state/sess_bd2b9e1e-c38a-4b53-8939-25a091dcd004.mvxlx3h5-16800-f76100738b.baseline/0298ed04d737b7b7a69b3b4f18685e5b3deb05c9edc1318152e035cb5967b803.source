// Package carrier 封装物流轨迹服务：当前实现 17TRACK v2.2 兼容接口与本地 mock。
// 未配置 key 且未显式启用 mock 时返回 ErrNotConfigured，由业务层映射为 503，不伪造轨迹。
package carrier

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"strings"
	"time"
)

// ErrNotConfigured 表示没有可用的轨道查询服务。
var ErrNotConfigured = errors.New("carrier: tracker not configured")

// Event 是归一化后的轨迹节点。
type Event struct {
	Key         string
	Status      string
	Description string
	Location    string
	OccurredAt  time.Time
	Raw         string
}

// Tracker 是物流轨迹查询契约；新增承运商/聚合服务实现此接口即可。
type Tracker interface {
	Name() string
	Track(ctx context.Context, carrierCode, trackingNo string) ([]Event, error)
}

// FromEnv 按环境变量构建 tracker：
//   - NEXMALL_TRACKER_PROVIDER=mock → 本地 mock（仅验证用）
//   - 17track（默认，有 key 时）→ 17TRACK v2.2
//   - 其余/无 key → nil
func FromEnv() Tracker {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("NEXMALL_TRACKER_PROVIDER"))) {
	case "mock":
		return mockTracker{}
	case "", "17track":
		key := strings.TrimSpace(os.Getenv("NEXMALL_TRACKER_API_KEY"))
		if key == "" {
			return nil
		}
		return new17Track(key, strings.TrimSpace(os.Getenv("NEXMALL_TRACKER_API_BASE")))
	default:
		return nil
	}
}

type mockTracker struct{}

func (mockTracker) Name() string { return "mock" }

func (mockTracker) Track(_ context.Context, _, _ string) ([]Event, error) {
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	return []Event{
		{Key: "mock-picked-up", Status: "in_transit", Description: "Package picked up", Location: "Shenzhen", OccurredAt: base.Add(24 * time.Hour), Raw: `{"source":"mock"}`},
		{Key: "mock-delivered", Status: "delivered", Description: "Delivered", Location: "Shanghai", OccurredAt: base.Add(48 * time.Hour), Raw: `{"source":"mock"}`},
	}, nil
}

type seventeenTrack struct {
	key  string
	url  string
	http *http.Client
}

func new17Track(key, base string) *seventeenTrack {
	url := strings.TrimSpace(base)
	if url == "" {
		url = "https://api.17track.net/track/v2.2/gettrackinfo"
	}
	if !strings.HasSuffix(url, "/gettrackinfo") {
		url = strings.TrimRight(url, "/") + "/track/v2.2/gettrackinfo"
	}
	return &seventeenTrack{key: key, url: url, http: &http.Client{Timeout: 10 * time.Second}}
}

func (c *seventeenTrack) Name() string { return "17track" }

type trackRequest struct {
	Number string `json:"number"`
}

type trackResponse struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    struct {
		Accepted []struct {
			Number    string `json:"number"`
			TrackInfo struct {
				Tracking struct {
					Providers []struct {
						Events []struct {
							TimeISO     string `json:"time_iso"`
							TimeUTC     string `json:"time_utc"`
							Description string `json:"description"`
							Location    string `json:"location"`
							Stage       string `json:"stage"`
						} `json:"events"`
					} `json:"providers"`
				} `json:"tracking"`
			} `json:"track_info"`
		} `json:"accepted"`
	} `json:"data"`
}

func (c *seventeenTrack) Track(ctx context.Context, _ string, trackingNo string) ([]Event, error) {
	body, err := json.Marshal([]trackRequest{{Number: trackingNo}})
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.url, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("17token", c.key)
	res, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	payload, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return nil, err
	}
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("carrier: 17track HTTP %d", res.StatusCode)
	}
	var parsed trackResponse
	if err := json.Unmarshal(payload, &parsed); err != nil {
		return nil, fmt.Errorf("carrier: 17track decode: %w", err)
	}
	if parsed.Code != 0 {
		return nil, fmt.Errorf("carrier: 17track code %d: %s", parsed.Code, parsed.Message)
	}

	events := make([]Event, 0)
	for _, item := range parsed.Data.Accepted {
		for _, provider := range item.TrackInfo.Tracking.Providers {
			for _, raw := range provider.Events {
				occurred := parseTrackTime(raw.TimeISO)
				if occurred.IsZero() {
					occurred = parseTrackTime(raw.TimeUTC)
				}
				if occurred.IsZero() {
					continue
				}
				status := strings.TrimSpace(strings.ToLower(raw.Stage))
				description := strings.TrimSpace(raw.Description)
				location := strings.TrimSpace(raw.Location)
				key := eventKey(occurred, status, description, location)
				events = append(events, Event{
					Key: key, Status: status, Description: description, Location: location,
					OccurredAt: occurred, Raw: string(payload),
				})
			}
		}
	}
	sort.Slice(events, func(i, j int) bool { return events[i].OccurredAt.Before(events[j].OccurredAt) })
	return events, nil
}

func parseTrackTime(value string) time.Time {
	value = strings.TrimSpace(value)
	if value == "" {
		return time.Time{}
	}
	for _, layout := range []string{time.RFC3339Nano, time.RFC3339, "2006-01-02 15:04:05"} {
		if parsed, err := time.Parse(layout, value); err == nil {
			return parsed.UTC()
		}
	}
	return time.Time{}
}

func eventKey(occurred time.Time, status, description, location string) string {
	sum := sha256.Sum256([]byte(occurred.UTC().Format(time.RFC3339Nano) + "|" + status + "|" + description + "|" + location))
	return hex.EncodeToString(sum[:])[:24]
}
