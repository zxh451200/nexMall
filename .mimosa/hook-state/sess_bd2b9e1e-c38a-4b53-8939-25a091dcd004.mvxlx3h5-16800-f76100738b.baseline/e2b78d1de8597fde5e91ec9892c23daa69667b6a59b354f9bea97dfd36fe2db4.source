package carrier

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func Test17TrackParsesAndSigns(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/track/v2.2/gettrackinfo" {
			t.Errorf("unexpected path %s", r.URL.Path)
		}
		if r.Header.Get("17token") != "secret" {
			t.Errorf("missing 17token header")
		}
		body, _ := io.ReadAll(r.Body)
		if !strings.Contains(string(body), "1ZTEST") {
			t.Errorf("tracking number not sent: %s", body)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
  "code": 0,
  "data": {"accepted": [{"number": "1ZTEST", "track_info": {"tracking": {"providers": [{"events": [
    {"time_iso": "2026-01-02T10:00:00Z", "stage": "Delivered", "description": "Delivered", "location": "Shanghai"},
    {"time_iso": "2026-01-01T10:00:00Z", "stage": "InTransit", "description": "Picked up", "location": "Shenzhen"}
  ]}]}}}]}
}`))
	}))
	defer server.Close()

	t.Setenv("NEXMALL_TRACKER_PROVIDER", "17track")
	t.Setenv("NEXMALL_TRACKER_API_KEY", "secret")
	t.Setenv("NEXMALL_TRACKER_API_BASE", server.URL)
	tracker := FromEnv()
	if tracker == nil || tracker.Name() != "17track" {
		t.Fatalf("unexpected tracker: %#v", tracker)
	}
	events, err := tracker.Track(context.Background(), "UPS", "1ZTEST")
	if err != nil {
		t.Fatalf("track error: %v", err)
	}
	if len(events) != 2 {
		t.Fatalf("events = %d", len(events))
	}
	if events[0].Description != "Picked up" || events[1].Status != "delivered" {
		t.Fatalf("unexpected order/content: %+v", events)
	}
	if events[0].Key == "" || events[0].Key == events[1].Key {
		t.Fatalf("event keys invalid: %q/%q", events[0].Key, events[1].Key)
	}
}

func Test17TrackErrors(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer server.Close()
	t.Setenv("NEXMALL_TRACKER_PROVIDER", "17track")
	t.Setenv("NEXMALL_TRACKER_API_KEY", "secret")
	t.Setenv("NEXMALL_TRACKER_API_BASE", server.URL)
	if _, err := FromEnv().Track(context.Background(), "", "X"); err == nil {
		t.Fatal("expected HTTP error")
	}

	server2 := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"code":401,"message":"unauthorized"}`))
	}))
	defer server2.Close()
	t.Setenv("NEXMALL_TRACKER_API_BASE", server2.URL)
	if _, err := FromEnv().Track(context.Background(), "", "X"); err == nil {
		t.Fatal("expected API code error")
	}
}

func TestFromEnv(t *testing.T) {
	t.Setenv("NEXMALL_TRACKER_PROVIDER", "")
	t.Setenv("NEXMALL_TRACKER_API_KEY", "")
	if FromEnv() != nil {
		t.Fatal("no key and no provider must be unconfigured")
	}

	t.Setenv("NEXMALL_TRACKER_PROVIDER", "mock")
	tracker := FromEnv()
	if tracker == nil || tracker.Name() != "mock" {
		t.Fatal("mock provider not selected")
	}
	events, err := tracker.Track(context.Background(), "UPS", "X")
	if err != nil || len(events) != 2 {
		t.Fatalf("mock events: %v %v", events, err)
	}
	again, _ := tracker.Track(context.Background(), "UPS", "X")
	if again[0].Key != events[0].Key {
		t.Fatal("mock event keys must be stable")
	}
}
