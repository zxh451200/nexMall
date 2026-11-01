package catalog

import (
	"errors"
	"testing"
)

func TestIsDuplicateKey(t *testing.T) {
	cases := []struct {
		name string
		err  error
		want bool
	}{
		{"nil", nil, false},
		{"mysql 1062", errors.New("Error 1062 (23000): Duplicate entry 'SKU-1' for key 'uk_biz_sku_code'"), true},
		{"postgres 23505", errors.New(`pq: duplicate key value violates unique constraint "uk_biz_sku_code"`), true},
		{"postgres localized 23505", errors.New(`错误: 重复键违反唯一约束"uk_biz_sku_code" (SQLSTATE 23505)`), true},
		{"other", errors.New("dial tcp: connection refused"), false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := isDuplicateKey(tc.err); got != tc.want {
				t.Fatalf("isDuplicateKey(%v) = %v, want %v", tc.err, got, tc.want)
			}
		})
	}
}
