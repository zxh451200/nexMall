package catalog

import "testing"

func TestPublicOrder(t *testing.T) {
	cases := map[string]string{
		"":           "id DESC",
		"newest":     "id DESC",
		"price_asc":  "base_amount ASC, id DESC",
		"price-desc": "base_amount DESC, id DESC",
		"DROP TABLE": "id DESC",
	}
	for input, want := range cases {
		if got := publicOrder(input); got != want {
			t.Fatalf("publicOrder(%q) = %q, want %q", input, got, want)
		}
	}
}
