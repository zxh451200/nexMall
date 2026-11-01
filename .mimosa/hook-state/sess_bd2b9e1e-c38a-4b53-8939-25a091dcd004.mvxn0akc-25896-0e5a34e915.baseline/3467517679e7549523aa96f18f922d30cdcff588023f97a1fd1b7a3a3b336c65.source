package analytics

import (
	"encoding/json"
	"strings"
	"testing"

	"nextMall--git/pkg/idgen"
)

func TestPrepareEventsAcceptsWhitelisted(t *testing.T) {
	rows, err := prepareEvents(42, []EventInput{{
		Name: "product_view", Path: "/p/1", AnonID: "anon-1",
		ProductID: "1001", Props: json.RawMessage(`{"source":"home"}`),
	}})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(rows) != 1 || rows[0].Name != "product_view" || rows[0].MemberID != idgen.ID(42) {
		t.Fatalf("unexpected rows: %+v", rows)
	}
	if string(rows[0].Props) != `{"source":"home"}` {
		t.Fatalf("props not preserved: %s", rows[0].Props)
	}
}

func TestPrepareEventsRejects(t *testing.T) {
	cases := []struct {
		name   string
		events []EventInput
	}{
		{name: "empty", events: nil},
		{name: "unknown name", events: []EventInput{{Name: "drop table"}}},
		{name: "bad product id", events: []EventInput{{Name: "page_view", ProductID: "abc"}}},
		{name: "bad props", events: []EventInput{{Name: "page_view", Props: json.RawMessage(`{`)}}},
		{name: "props too large", events: []EventInput{{Name: "page_view", Props: json.RawMessage(`{"x":"` + strings.Repeat("a", 5000) + `"}`)}}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := prepareEvents(0, tc.events); err == nil {
				t.Fatal("expected error")
			}
		})
	}

	tooMany := make([]EventInput, MaxBatch+1)
	for i := range tooMany {
		tooMany[i] = EventInput{Name: "page_view"}
	}
	if _, err := prepareEvents(0, tooMany); err == nil {
		t.Fatal("expected too many events error")
	}
}

func TestPrepareEventsTruncates(t *testing.T) {
	rows, err := prepareEvents(0, []EventInput{{
		Name: "page_view", Path: strings.Repeat("p", 300), AnonID: strings.Repeat("a", 80),
	}})
	if err != nil {
		t.Fatal(err)
	}
	if len(rows[0].Path) != 255 || len(rows[0].AnonID) != 64 {
		t.Fatalf("unexpected truncation: %d/%d", len(rows[0].Path), len(rows[0].AnonID))
	}
	if rows[0].Props != "{}" {
		t.Fatalf("default props = %q", rows[0].Props)
	}
}
