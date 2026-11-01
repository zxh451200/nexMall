package mail

import (
	"context"
	"os"
	"strings"
	"testing"
)

// TestSMTPLive 只有显式配置收件人时才真发一封邮件；默认 skip。
// 用法：
//
//	NEXMALL_SMTP_TEST_TO=you@example.com \
//	NEXMALL_MAIL_DRIVER=smtp NEXMALL_MAIL_HOST=smtp.qq.com NEXMALL_MAIL_PORT=465 \
//	NEXMALL_MAIL_TLS=implicit NEXMALL_MAIL_USER=you@qq.com NEXMALL_MAIL_PASS=<授权码> \
//	NEXMALL_MAIL_FROM=you@qq.com \
//	go test ./internal/pkg/mail -run TestSMTPLive -v
func TestSMTPLive(t *testing.T) {
	to := strings.TrimSpace(os.Getenv("NEXMALL_SMTP_TEST_TO"))
	host := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_HOST"))
	user := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_USER"))
	if to == "" || host == "" || user == "" {
		t.Skip("set NEXMALL_SMTP_TEST_TO / NEXMALL_MAIL_HOST / NEXMALL_MAIL_USER to run")
	}
	if os.Getenv("NEXMALL_MAIL_DRIVER") != "smtp" {
		t.Setenv("NEXMALL_MAIL_DRIVER", "smtp")
	}
	if err := Send(context.Background(), to, "NexMall SMTP test", "This is a NexMall SMTP connectivity test.\n"); err != nil {
		t.Fatalf("Send: %v", err)
	}
}
